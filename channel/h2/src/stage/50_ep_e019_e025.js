  // ================================================================ H2-E019 (CEO, Lumen Towers, 2026-10-30)
  // VEH.minibus (the hotel's white airport minibus), objects skybridge (the Day-30 mass kill), handcart (a two-wheeled cart
  // with a blue water barrel, pulled by an actor's hand), spill (gold watches skidding out over the ground), glint `follow`.
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E019)".
  // linear key value (no easing between keys: the swing / the drop pace their own motion)
  const keyLin = (k, t, d0) => { if (k == null) return d0; if (typeof k === "number") return k; if (!k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], (t - k[i][0]) / (k[i + 1][0] - k[i][0] || 1)); return k[k.length - 1][1]; };
  // the time a key track first leaves 0 / first reaches 1 (null if never)
  const keyStart = (k) => { if (!Array.isArray(k)) return null; for (let i = 0; i < k.length; i++) if (k[i][1] > 0.001) return i ? k[i - 1][0] : k[i][0]; return null; };
  const keyEnd = (k) => { if (!Array.isArray(k)) return null; for (const [t, v] of k) if (v >= 0.999) return t; return null; };
  Object.assign(CARRY, { pitchfork: { upright: true, arm: [11, -46] }, sports_bag: { upright: true }, cake: { upright: true, arm: [16, -58], both: true } });

  // "minibus" = the hotel's white airport minibus (≈ 7 m long, 2.8 m tall: 390 × 156 rig units, high roof, plain — no lettering):
  // short sloping bonnet, raked windscreen, a long row of side windows (riders show through), a SLIDING side door behind the
  // front door — `door: [[t, 0..1]]` slides it back along its rail (1 = open: the dark doorway with the step). Seats: driver,
  // front (beside the driver), s1..s6 (seated along the windows, front → back), a1 (standing in the aisle), door (standing in
  // the open doorway, drawn in front), floor (lying flat on the floor, hidden under the windows). Every vehicle field works
  // (moves, run, lights, hazard, tilt, sink, glass).
  const MB_WIN = [[-178, -128], [-120, -70], [-62, -12], [-4, 26]];
  const mbWin = (x0, x1) => `M${x0 + 4},-142 L${x1 - 4},-142 Q${x1},-142 ${x1},-138 L${x1},-106 Q${x1},-102 ${x1 - 4},-102 L${x0 + 4},-102 Q${x0},-102 ${x0},-106 L${x0},-138 Q${x0},-142 ${x0 + 4},-142 Z`;
  VEH.minibus = { L: 390, color: "#f4f4f0", wheels: [[-118, 22], [122, 22]],
    seats: { driver: [136, -56], front: [112, -56], s1: [66, -56], s2: [12, -56], s3: [-38, -56], s4: [-88, -56], s5: [-136, -56], s6: [-168, -56], a1: [-20, -26], door: [66, -24], floor: [-30, -36] },
    front: ["door"], seatPose: { floor: "lie_back" },
    body: "M-190,-22 L-190,-148 Q-190,-156 -180,-156 L104,-156 Q120,-156 128,-146 L160,-98 Q166,-90 180,-86 L192,-82 Q200,-78 200,-62 L200,-22 Z",
    glass: MB_WIN.map(([a, b]) => mbWin(a, b)).join(" ") + " " + mbWin(40, 92) + " M110,-142 L124,-142 Q129,-142 132,-136 L154,-100 L110,-100 Z",
    detail: "M104,-150 L104,-26 M158,-98 L160,-26 M-190,-96 L200,-96",
    extra: [["M-190,-50 L200,-50 L200,-22 L-190,-22 Z", "shade"], ["M-147,-22 A29,29 0 0,1 -89,-22 Z M93,-22 A29,29 0 0,1 151,-22 Z", "#1c1e20"],
      ["M186,-42 L204,-42 L204,-22 L186,-22 Z M-194,-42 L-178,-42 L-178,-22 L-194,-22 Z", "#34373a"], ["M150,-120 L166,-124 L168,-110 L152,-106 Z", "#2e3134"],
      ["M-192,-80 L-185,-80 L-185,-60 L-192,-60 Z", "#c8322a"], ["M30,-104 L-24,-104 L-24,-100 L30,-100 Z", "#9aa0a5"], ["M140,-88 L152,-88 L152,-84 L140,-84 Z M84,-84 L96,-84 L96,-80 L84,-80 Z", "#8c9196"],
      ["M-176,-156 L96,-156 L96,-160 Q96,-162 92,-162 L-172,-162 Q-176,-162 -176,-160 Z", "shade"]],
    doorRect: [36, -150, 98, -26], light: [194, -68], exhaust: [-190, -24],
    make(V, o) {
      // the sliding leaf (drawn only while it is off its closed place) + the step inside the doorway
      const col = o.color || this.color;
      V.hole = el("path", { d: "M36,-150 L98,-150 L98,-26 L36,-26 Z", fill: "#1d2126", stroke: INK, "stroke-width": 2, opacity: 0 }, V.body); // over the door's window glass
      V.step = el("path", { d: "M38,-40 L96,-40 L96,-28 L38,-28 Z", fill: "#3a3f44", stroke: INK, "stroke-width": 1.6, opacity: 0 }, V.body);
      V.leaf = el("g", { opacity: 0 }, V.body);
      el("path", { d: "M34,-150 L98,-150 L98,-24 L34,-24 Z", fill: col, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, V.leaf);
      el("path", { d: "M34,-50 L98,-50 L98,-24 L34,-24 Z", fill: shadeHex(col, 0.84) }, V.leaf);
      el("path", { d: mbWin(40, 92), fill: o.glassFill || "#8fb3c4", "fill-opacity": 0.55, stroke: INK, "stroke-width": 2 }, V.leaf);
      el("path", { d: "M40,-84 L52,-84 L52,-80 L40,-80 Z", fill: "#8c9196", stroke: INK, "stroke-width": 1 }, V.leaf);
    },
    draw(V, o, t) {
      const v = clamp(keyAt(o.door, t, 0), 0, 1), on = v > 0.01;
      V.leaf.setAttribute("opacity", on ? 1 : 0); V.step.setAttribute("opacity", on ? 1 : 0); V.hole.setAttribute("opacity", on ? 1 : 0);
      // out a hand's width from the body, then back along the rail over the rear windows
      if (on) V.leaf.setAttribute("transform", `translate(${(-66 * smooth(clamp(v * 1.15 - 0.15, 0, 1))).toFixed(1)},${(2.5 * Math.min(1, v * 6)).toFixed(1)})`);
    } };

  // ---- skybridge: { type: "skybridge", a: [x, y], b: [x, y] (the floor line's ends at the two tower faces, stage px), h (tube
  //   height px), lit? (true: warm lit interior, ceiling lights), packed?: 0..1 | [[t, v]] (how full of the dead: tiny dark
  //   silhouettes, reaching), seed?, tear?: [[t, 0..1]] (the end at `a` breaks free — crack, sparks, a puff and falling glass at
  //   `a`; the tube swings down hanging from `b`, a damped wobble when it arrives), swing? (deg, 82), fall?: [[t, 0..1]] (it
  //   drops away, accelerating: down out of frame, or onto `ground`), ground?: y (the landing line: below it the tube is cut
  //   away, a dust + glass burst where it hits), drop? (px of fall when no ground: 1400), color? (steel), glass? (tint) }.
  //   Reads in a wide exterior of the two towers (h ≈ 40–70) and in a closer shot (h ≈ 200–300). Sorted behind the actors.
  function makeSkybridge(g, o, id) {
    const a = o.a, b = o.b, L = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, h = o.h || 60, lw = Math.max(1.2, h * 0.022), r = rng(hash("skybridge:" + (o.seed || 0)));
    const E = { L, h, lw, g: el("g", {}, g) };
    let host = E.g;
    if (o.ground != null) { const cid = String(id || "sb").replace(/[^a-zA-Z0-9_-]/g, "") + "sbg", cp = el("clipPath", { id: cid }, el("defs", {}, g)); el("rect", { x: -20000, y: -20000, width: 40000, height: 20000 + o.ground }, cp); host = el("g", { "clip-path": `url(#${cid})` }, E.g); }
    E.G = el("g", {}, host);
    const R = (x, y, w, hh, fill, extra) => el("rect", { x, y, width: w, height: hh, fill, ...(extra || {}) }, E.G);
    const steel = o.color || "#6b757e";
    // interior: lit back wall + ceiling lights, then the dead (clipped to the inside), then the glass, the frame
    const cid2 = String(id || "sb").replace(/[^a-zA-Z0-9_-]/g, "") + "sbi", cp2 = el("clipPath", { id: cid2 }, el("defs", {}, E.G)); el("rect", { x: 0, y: -h, width: L, height: h }, cp2);
    R(0, -h, L, h, o.lit === false ? "#1d2733" : "#3a3426");
    if (o.lit !== false) { R(0, -h, L, h, "#f2d9a0", { opacity: 0.42 }); for (let x = h * 0.4; x < L - h * 0.2; x += h * 0.7) el("ellipse", { cx: x, cy: -h * 0.9, rx: h * 0.14, ry: h * 0.035, fill: "#fff6d6" }, E.G); }
    const IN = el("g", { "clip-path": `url(#${cid2})` }, E.G), hf = h * 0.6, N = Math.max(4, Math.round(L / (h * 0.24)));
    // two rows of the dead: a darker, smaller back row a little higher (depth), then the front row; packed fills them together
    const fig = (gg, s, ink, head) => {
      const q = (v) => (v * s).toFixed(1);
      el("path", { d: `M${q(-7)},0 L0,${q(-46)} L${q(7)},0 M0,${q(-46)} L0,${q(-78)} M0,${q(-74)} L${q(26)},${q(-80)} M0,${q(-71)} L${q(24)},${q(-71)}`, fill: "none", stroke: ink, "stroke-width": Math.max(1, 5.4 * s).toFixed(2), "stroke-linecap": "round", "stroke-linejoin": "round" }, gg);
      el("circle", { cx: 0, cy: q(-88), r: q(9.5), fill: head, stroke: ink, "stroke-width": Math.max(0.8, 2.6 * s).toFixed(2) }, gg);
    };
    E.dead = [];
    for (const [row, sc, ink, head, y0] of [[1, 0.86, "#2a3330", "#4c5848", 0.2], [0, 1, "#141a17", "#64735e", 0.05]]) for (let i = 0; i < N; i++) {
      const u = (i + 0.2 + r() * 0.6) / N, f = r() < 0.5 ? -1 : 1, yb = -h * (y0 + r() * 0.05), lean = (r() - 0.5) * 16, gg = el("g", {}, IN);
      fig(gg, (hf / 100) * sc * (0.9 + r() * 0.2), ink, head);
      E.dead.push({ gg, u, f, yb, lean, k: (i + (row ? 0.5 : 0)) / N });
    }
    E.dead.sort((p, q) => p.k - q.k);
    // glass + reflections, the steel frame: floor slab, roof, ribs, end frames
    R(0, -h, L, h, o.glass || "#9cc3d9", { opacity: 0.2 });
    let refl = ""; for (let x = h * 0.3; x < L; x += h * 1.35) refl += `M${x.toFixed(1)},${(-h * 0.92).toFixed(1)} L${(x + h * 0.45).toFixed(1)},${(-h * 0.1).toFixed(1)} M${(x + h * 0.22).toFixed(1)},${(-h * 0.92).toFixed(1)} L${(x + h * 0.4).toFixed(1)},${(-h * 0.58).toFixed(1)} `;
    el("path", { d: refl, fill: "none", stroke: "#ffffff", "stroke-width": (lw * 1.4).toFixed(2), opacity: 0.22, "stroke-linecap": "round" }, E.G);
    let ribs = ""; const nr = Math.max(2, Math.round(L / (h * 0.8))); for (let k = 0; k <= nr; k++) { const x = (L * k) / nr; ribs += `M${x.toFixed(1)},${-h} L${x.toFixed(1)},0 `; }
    ribs += `M0,${(-h * 0.5).toFixed(1)} L${L.toFixed(1)},${(-h * 0.5).toFixed(1)} `;
    el("path", { d: ribs, fill: "none", stroke: INK, "stroke-width": (lw * 2.6).toFixed(2), "stroke-linecap": "round" }, E.G);
    el("path", { d: ribs, fill: "none", stroke: steel, "stroke-width": (lw * 1.3).toFixed(2), "stroke-linecap": "round" }, E.G);
    R(-lw, 0, L + 2 * lw, h * 0.14, "#3a3f44", { stroke: INK, "stroke-width": lw.toFixed(2) });
    R(-lw, -h - h * 0.09, L + 2 * lw, h * 0.09, "#4a5058", { stroke: INK, "stroke-width": lw.toFixed(2) });
    R(L - h * 0.06, -h - h * 0.09, h * 0.12, h * 1.23, "#2b3036", { stroke: INK, "stroke-width": lw.toFixed(2) });
    R(-h * 0.06, -h - h * 0.09, h * 0.12, h * 1.23, "#2b3036", { stroke: INK, "stroke-width": lw.toFixed(2) });
    // the torn stub left on tower A (world coords), the burst at A (sparks, puff, glass), the landing burst
    E.stub = el("path", { fill: "#2b3036", stroke: INK, "stroke-width": lw.toFixed(2), "stroke-linejoin": "round", opacity: 0 }, E.g);
    const fx = () => ({ sp: Array.from({ length: 16 }, () => ({ e: el("path", { stroke: r() < 0.5 ? "#ffd25a" : "#fff2b0", "stroke-linecap": "round", opacity: 0 }, E.g), a: r() * 6.283, v: 0.5 + r() * 0.7 })),
      pf: Array.from({ length: 7 }, () => ({ e: el("circle", { fill: r() < 0.5 ? "#9a9c9e" : "#c9c6bf", opacity: 0 }, E.g), a: r() * 6.283, v: 0.4 + r() * 0.6 })),
      gl: Array.from({ length: 14 }, () => ({ e: el("path", { fill: "#cfe6f2", stroke: "#6f93a8", "stroke-width": 0.8, opacity: 0 }, E.g), vx: (r() - 0.5) * 2, vy: -r() * 1.2, s: 0.6 + r() * 0.8, sp: (r() - 0.5) * 900 })) });
    E.fxA = fx(); E.fxG = fx(); E.fxS = fx();
    return E;
  }
  function drawBurst(B, x, y, tau, k, on) {
    const vis = on && tau >= 0 && tau < 1.8;
    B.sp.forEach((p) => { const u = tau / 0.45, ok = vis && u <= 1; p.e.setAttribute("opacity", ok ? (1 - u).toFixed(3) : 0); if (!ok) return; const d0 = u * 70 * k * p.v, d1 = d0 + 16 * k; p.e.setAttribute("d", `M${(x + Math.cos(p.a) * d0).toFixed(1)},${(y + Math.sin(p.a) * d0).toFixed(1)} L${(x + Math.cos(p.a) * d1).toFixed(1)},${(y + Math.sin(p.a) * d1).toFixed(1)}`); p.e.setAttribute("stroke-width", (2.2 * k).toFixed(2)); });
    B.pf.forEach((p) => { const u = tau / 1.4, ok = vis && u <= 1; p.e.setAttribute("opacity", ok ? (0.6 * (1 - u)).toFixed(3) : 0); if (!ok) return; const d = 34 * k * p.v * Math.sqrt(u); p.e.setAttribute("cx", (x + Math.cos(p.a) * d).toFixed(1)); p.e.setAttribute("cy", (y + Math.sin(p.a) * d * 0.6 - 14 * k * u).toFixed(1)); p.e.setAttribute("r", (10 * k + 26 * k * u * p.v).toFixed(1)); });
    B.gl.forEach((p) => { const ok = vis && tau <= 1.8; p.e.setAttribute("opacity", ok ? Math.min(1, (1.8 - tau) * 1.5).toFixed(3) : 0); if (!ok) return; const gx = x + p.vx * 90 * k * tau, gy = y + (p.vy * 120 * tau + 260 * tau * tau) * k, sz = 5 * k * p.s; p.e.setAttribute("d", `M${gx.toFixed(1)},${(gy - sz).toFixed(1)} L${(gx + sz * 0.7).toFixed(1)},${(gy + sz * 0.6).toFixed(1)} L${(gx - sz * 0.6).toFixed(1)},${(gy + sz * 0.3).toFixed(1)} Z`); p.e.setAttribute("transform", `rotate(${(p.sp * tau).toFixed(1)},${gx.toFixed(1)},${gy.toFixed(1)})`); });
  }
  function drawSkybridge(E, o, t, on) {
    const a = o.a, b = o.b, L = E.L, h = E.h, dir = a[0] >= b[0] ? 1 : -1, base = Math.atan2(a[1] - b[1], (a[0] - b[0]) * dir) / D2R;
    const tu = clamp(keyLin(o.tear, t, 0), 0, 1), tS = keyStart(o.tear), tE = keyEnd(o.tear), mx = o.swing ?? 82;
    let sw = mx * (1 - Math.cos((tu * Math.PI) / 2));
    if (tE != null && t > tE) { const s = t - tE; sw += 9 * Math.exp(-s * 2.2) * Math.sin(s * 6.5); }
    const fu = clamp(keyLin(o.fall, t, 0), 0, 1), ang = (base + sw + 8 * fu * fu) * D2R;
    // lowest point of the hanging tube (local corners → world) → how far it may fall
    const W = (x, y) => [b[0] + dir * (x * Math.cos(ang) - y * Math.sin(ang)), b[1] + (x * Math.sin(ang) + y * Math.cos(ang))];
    const low = Math.max(W(L, 0)[1], W(L, -h)[1], W(0, 0)[1]), dist = o.ground != null ? Math.max(0, o.ground - low) : o.drop ?? 1400;
    const dy = dist * fu * fu, fE0 = keyEnd(o.fall);
    if (o.ground != null && o.lie !== false && fE0 != null && t > fE0) {
      // landed on its free end: the top topples over and the tube slams down flat on the ground, crushed (squashed to 60 %)
      const P0 = W(L, 0), pa = [P0[0], P0[1] + dist], tv = clamp((t - fE0) / 0.75, 0, 1), e = tv * tv, a0 = base + sw + 8;
      const th = lerp(a0, 0, e) + (tv >= 1 ? 2.2 * Math.exp(-(t - fE0 - 0.75) * 7) * Math.sin((t - fE0 - 0.75) * 30) : 0), sq = lerp(1, 0.6, smooth(clamp((t - fE0 - 0.6) / 0.3, 0, 1)));
      E.G.setAttribute("transform", `translate(${pa[0].toFixed(1)},${pa[1].toFixed(1)}) scale(${dir},1) rotate(${th.toFixed(2)}) translate(${(-L).toFixed(1)},0) scale(1,${sq.toFixed(3)})`);
      E.slam = { x: pa[0] - dir * L, y: o.ground, t: fE0 + 0.75 };
    } else {
      E.slam = o.ground != null && o.lie !== false && fE0 != null ? { x: W(L, 0)[0] - dir * L, y: o.ground, t: fE0 + 0.75 } : null;
      E.G.setAttribute("transform", `translate(${b[0].toFixed(1)},${(b[1] + dy).toFixed(1)}) scale(${dir},1) rotate(${(base + sw + 8 * fu * fu).toFixed(2)})`);
    }
    E.g.setAttribute("opacity", on ? 1 : 0);
    // the dead: as many as `packed` says; once it tears they slide down toward the free end
    const pk = clamp(keyLin(o.packed, t, o.packed == null ? 0 : 1), 0, 1), sl = smooth(tu);
    E.dead.forEach((m) => { const vis = m.k < pk; m.gg.setAttribute("opacity", vis ? 1 : 0); if (!vis) return; const x = L * lerp(m.u, 0.5 + 0.5 * m.u, sl); m.gg.setAttribute("transform", `translate(${x.toFixed(1)},${(m.yb).toFixed(1)}) rotate(${(m.lean - sw * 0.6 * sl).toFixed(1)}) scale(${m.f},1)`); });
    // the torn stub on tower A + the burst there
    const torn = tS != null && t >= tS;
    if (torn) {
      const nx = -dir * h * 0.12, j = (k) => (k % 2 ? h * 0.06 : -h * 0.04);
      let d = `M${a[0].toFixed(1)},${(a[1] + h * 0.14).toFixed(1)}`; for (let k = 0; k <= 6; k++) { const yy = a[1] + h * 0.14 - (h * 1.23 * k) / 6; d += ` L${(a[0] + nx + dir * j(k)).toFixed(1)},${yy.toFixed(1)}`; } d += ` L${a[0].toFixed(1)},${(a[1] - h * 1.09).toFixed(1)} Z`;
      E.stub.setAttribute("d", d);
    }
    E.stub.setAttribute("opacity", on && torn ? 1 : 0);
    drawBurst(E.fxA, a[0], a[1] - h * 0.5, torn ? t - tS : -1, h / 60, on);
    // landing: when the fall reaches 1 and there is a ground line
    const fE = keyEnd(o.fall), gx = W(L, 0)[0];
    drawBurst(E.fxG, gx, o.ground ?? 0, o.ground != null && fE != null ? t - fE : -1, h / 50, on);
    drawBurst(E.fxS, E.slam ? E.slam.x : 0, E.slam ? E.slam.y : 0, E.slam ? t - E.slam.t : -1, h / 40, on);
  }
  OBJ.skybridge = { make: (g, o, id) => makeSkybridge(g, o, id), draw: (E, o, t, on) => drawSkybridge(E, o, t, on) };

  // ---- handcart: { type: "handcart", x, y (the wheels on the ground), s?, face? (1 = handles to the right), barrel?: false (an
  //   empty cart), color? (barrel, #2f6fd0), drop?: 0..1 | [[t, v]] (1 = the handles down on the ground, resting; static default 1)
  //   | actor: "<key>", pull: true, hand?: 1 — the handle's grip follows that actor's hand every frame and the cart rolls along
  //   behind it (the wheels turn); give the puller its arm back: `hands: [null, [-12, -50]]` facing away from the cart.
  //   drop: [[t0, 0], [t1, 1]] on a pulled cart = let go: it stops where it was at t0 and the handles fall to the ground }.
  //   A two-wheeled wooden hand cart (≈ 1.6 m with the handles) with a blue 60 L water barrel strapped upright on its bed.
  //   Sorted with the actors (z = its wheel line; a pulled cart sits just behind its puller).
  const HC = { R: 15, G: [76, -10] };
  function makeHandcart(g, o) {
    const E = { G: el("g", {}, g) }, C = el("g", {}, E.G);
    E.C = C;
    const P = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }, C);
    const line = (d, w, c) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, C); el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, C); };
    line("M24,-8 L76,-11 M70,-11 L76,-11", 3.2, "#9a6a3a"); // the shafts (one seen side-on) + the grip
    el("circle", { cx: 76, cy: -11, r: 2.6, fill: "#7a5233", stroke: INK, "stroke-width": 1.4 }, C);
    // (no rest leg: a dropped cart rests on its handle tips)
    if (o.barrel !== false) {
      const c = o.color || "#2f6fd0", dk = shadeHex(c, 0.72), lt = shadeHex(c, 1.35);
      P("M-15,-14 L13,-14 L13,-48 Q13,-52 9,-52 L-11,-52 Q-15,-52 -15,-48 Z", c, 1.8);
      P("M-5,-52 L3,-52 L3,-56 L-5,-56 Z", dk, 1.4);
      el("path", { d: "M-15,-24 L13,-24 M-15,-42 L13,-42", stroke: dk, "stroke-width": 1.4 }, C);
      el("path", { d: "M-11,-48 L-11,-18", stroke: lt, "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.8 }, C);
      el("path", { d: "M-17,-33 L15,-33", stroke: "#3a3f44", "stroke-width": 2.2 }, C); // the strap
    }
    P("M-36,-6 L26,-6 L26,-12 L-36,-12 Z", "#a87a4a", 2);   // the bed
    P("M-36,-12 L-36,-24 L-32,-24 L-32,-12 Z", "#8f6438", 1.6); // the low tail board
    el("path", { d: "M-30,-9 L22,-9", stroke: "#7a5233", "stroke-width": 1 }, C);
    E.W = el("g", {}, C);
    el("circle", { r: HC.R, fill: "#2a2a2a", stroke: INK, "stroke-width": 2.2 }, E.W);
    el("circle", { r: HC.R * 0.72, fill: "#8a6a44", stroke: INK, "stroke-width": 1.2 }, E.W);
    E.sp = el("path", { d: `M${-HC.R * 0.7},0 L${HC.R * 0.7},0 M0,${-HC.R * 0.7} L0,${HC.R * 0.7}`, stroke: "#5b4128", "stroke-width": 2 }, E.W);
    el("circle", { r: 2.4, fill: "#9aa1a7", stroke: INK, "stroke-width": 1 }, E.W);
    return E;
  }
  function drawHandcart(E, o, t, on, S) {
    const G = HC.G, Lg = Math.hypot(G[0], G[1]), gA = Math.atan2(G[1], G[0]), R = HC.R;
    // the resting tilt: handle grip down on the ground (axle R above it)
    const rest = Math.asin(clamp(R / Lg, -1, 1)) - gA;
    const A = o.actor && o.pull && S.actors[o.actor];
    let x = o.x, y = o.y, f = o.face || 1, s = o.s, phi = 0;
    const handAt = (tt) => {
      if (!A) return null;
      if (Math.abs(tt - t) < 1e-6 && A.handPx && A.cur) return { h: A.handPx[o.hand ?? 1], y: A.cur.y, f: A.cur.face || 1, s: A.cur.rideS || A.cur.sNow };
      const st = actorState(A, tt, S.plate, 1), J = actorJoints(A, st, tt, 1), hs = st.sNow * (A.spec.height || 1), hh = J.hand[o.hand ?? 1];
      return { h: [st.x + st.face * hh[0] * hs, st.y + hh[1] * hs], y: st.y, f: st.face || 1, s: st.sNow };
    };
    const dv = clamp(keyLin(o.drop, t, A ? 0 : 1), 0, 1), d0 = keyStart(o.drop);
    if (A) {
      const q = handAt(dv > 0 && d0 != null ? d0 : t);
      if (q) {
        f = o.face || q.f; s = o.s || q.s || scaleAt(S.plate, q.y); y = q.y;
        const ay = y - R * s, ddy = q.h[1] - ay, D = Lg * s, ddx = Math.sqrt(Math.max(1, D * D - ddy * ddy));
        x = q.h[0] - f * ddx; phi = Math.atan2(ddy / s, ddx / s) - gA;
      }
    }
    s = s || scaleAt(S.plate, y);
    phi = lerp(phi, rest, smooth(dv));
    o._z = o.z ?? (A ? y - 0.5 : y);
    E.G.setAttribute("transform", `translate(${x.toFixed(1)},${(y - R * s).toFixed(1)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
    E.C.setAttribute("transform", `rotate(${(phi / D2R).toFixed(2)})`);
    E.W.setAttribute("transform", `rotate(${(-phi / D2R + ((x - (o.x ?? 0)) / (R * s) / D2R) * f).toFixed(1)})`);
    E.G.setAttribute("opacity", on ? 1 : 0);
  }
  OBJ.handcart = { make: (g, o) => makeHandcart(g, o), draw: (E, o, t, on, S) => drawHandcart(E, o, t, on, S) };

  // ---- spill: gold watches skidding out across the ground from a point — { type: "spill", x, y (the ground point: the bag's
  //   mouth), t | at (when it bursts), n? (14), spread? (px, 240: how far the furthest skid), dir? (−1 | 1: mostly to that side;
  //   default both ways), s? (size; default the plate's figure scale there), glints?: false (no twinkle), seed?, color? (gold) }.
  //   Each watch (a gold case + bracelet, lying flat) hops once out of the mouth, skids and spins to a stop (0.5–1.1 s), then lies
  //   twinkling now and then. Drawn behind the actors.
  function makeSpill(g, o) {
    const r = rng(hash("spill:" + (o.seed || 0))), n = o.n || 14, c = o.color || "#e0b13a", dk = shadeHex(c, 0.7);
    return { W: Array.from({ length: n }, () => {
      const G = el("g", { opacity: 0 }, g), I = el("g", {}, G);
      el("path", { d: "M-5.4,-0.9 L5.4,-0.9 L5.4,0.9 L-5.4,0.9 Z", fill: c, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, I);
      el("path", { d: "M-4.6,0 L-2.8,0 M2.8,0 L4.6,0", stroke: dk, "stroke-width": 0.5, "stroke-dasharray": "0.5 0.5" }, I);
      el("circle", { r: 2.5, fill: c, stroke: INK, "stroke-width": 0.7 }, I); el("circle", { r: 1.7, fill: r() < 0.5 ? "#f6f0d8" : "#1d2430", stroke: dk, "stroke-width": 0.3 }, I);
      const gl = el("g", { opacity: 0 }, g);
      el("circle", { r: 5, fill: "#fffbe6", opacity: 0.4 }, gl); el("path", { d: "M-7,0 L7,0 M0,-7 L0,7", stroke: "#ffffff", "stroke-width": 1, "stroke-linecap": "round" }, gl);
      const side = o.dir ? o.dir : r() < 0.5 ? -1 : 1, ang = (side > 0 ? 0 : Math.PI) + (r() - 0.5) * 1.6;
      return { G, I, gl, ang, d: 0.3 + r() * 0.7, dur: 0.5 + r() * 0.6, del: r() * 0.15, spin: (r() - 0.5) * 900, rot0: r() * 360, hop: 6 + r() * 10, ph: r(), per: 1.6 + r() * 2.2 };
    }) };
  }
  function drawSpill(E, o, t, on, S) {
    const t0 = o.t ?? o.at ?? 0, s = o.s || scaleAt(S.plate, o.y) * 0.9, sp = o.spread || 240;
    E.W.forEach((w) => {
      const tau = t - t0 - w.del;
      if (!on || tau < 0) { w.G.setAttribute("opacity", 0); w.gl.setAttribute("opacity", 0); return; }
      const u = clamp(tau / w.dur, 0, 1), e = 1 - (1 - u) * (1 - u), hop = u < 0.3 ? Math.sin((u / 0.3) * Math.PI) * w.hop * s : 0;
      const x = o.x + Math.cos(w.ang) * sp * w.d * e, y = o.y + Math.sin(w.ang) * sp * w.d * e * 0.3 - hop;
      w.G.setAttribute("opacity", 1);
      w.G.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s.toFixed(3)},${(s * (u < 0.3 ? 0.9 : 0.55)).toFixed(3)})`);
      w.I.setAttribute("transform", `rotate(${(w.rot0 + w.spin * e).toFixed(1)})`);
      let k = 0;
      if (o.glints !== false) { const ph = ((t + w.ph * w.per) / w.per) % 1; k = u > 0.6 && ph < 0.14 ? Math.sin((ph / 0.14) * Math.PI) : 0; }
      w.gl.setAttribute("opacity", k.toFixed(3)); w.gl.setAttribute("transform", `translate(${x.toFixed(1)},${(y - 1.5 * s).toFixed(1)}) scale(${(s * (0.4 + 0.6 * k)).toFixed(3)})`);
    });
  }
  OBJ.spill = { make: (g, o) => makeSpill(g, o), draw: (E, o, t, on, S) => drawSpill(E, o, t, on, S) };

  // ================================================================ H2-E022 (fighter pilot, Dunmarsh Air Base, 2026-10-30)
  // VEH fighter (+ variants trainer / queen), airliner extras on VEH jet (faces, cockpit view, engineFire, breakup), OBJ missile,
  // VEH crash_truck, bowser, tug (tow bar; a fighter with `tow: "<tug id>"` follows it), OBJ cablecar (riders in / in2 / door),
  // crowd `blast` (the afterburner mass kill), sliding hangar doors (plate door kind "slide" → OBJ slidedoor). Guide: H2_SHOT_GUIDE
  // "H2-E022 engine pass (fighter pilot)". Rig units: a person = 100 (1.8 m).
  let E22N = 0;
  const e22id = (p) => `e22${p}${++E22N}`;
  const rangeAmt = (rs, t, a, b) => { let k = 0; for (const [t0, t1] of rs || []) if (t >= t0 && t <= t1 + b) k = Math.max(k, Math.min(smooth(clamp((t - t0) / a, 0, 1)), 1 - smooth(clamp((t - t1) / b, 0, 1)))); return k; };
  // ---- the fighter (side view, nose right, ≈ 16 m = 905 × 300 units; wheels on y 0; gear legs ≈ 1.2 m)
  const FJ = {
    // H2-E022 rev 2 (owner 2026-10-31: "the black bar under the plane", "too simple"): a real light fighter seen from a little above —
    // short chin intake (no long dark slab), the near wing / tailplane in perspective below the body, ventral fin, petal nozzle
    body: "M458,-118 C430,-128 392,-140 350,-147 C328,-150 312,-151 300,-152 L128,-162 C60,-168 -60,-170 -200,-167 C-280,-164 -360,-156 -420,-140 L-420,-94 C-360,-84 -260,-74 -160,-70 L150,-68 C170,-63 182,-56 200,-54 L290,-54 C298,-56 300,-62 300,-70 L300,-92 C340,-98 400,-106 458,-118 Z",
    intake: "M150,-68 C170,-63 182,-56 200,-54 L290,-54 C298,-56 300,-62 300,-70 L300,-92 L226,-93 C196,-90 168,-80 150,-68 Z",
    mouth: "M292,-90 C300,-88 305,-80 305,-72 C305,-62 300,-56 292,-55 C296,-64 296,-82 292,-90 Z",
    fin: "M-190,-166 C-250,-200 -318,-280 -348,-318 L-404,-318 L-418,-150 Z",
    stab: "M-300,-100 L-410,-68 L-470,-68 L-440,-101 Z",
    wing: "M196,-96 L-118,-46 L-202,-46 L-262,-86 L-250,-94 Z",
    strake: "M330,-104 C292,-101 246,-98 196,-96 L190,-92 C240,-95 290,-99 330,-104 Z",
    nozzle: "M-420,-138 L-470,-130 L-470,-100 L-420,-94 Z",
    ventral: "M-300,-80 L-326,-48 L-350,-48 L-342,-84 Z",
    can: { fighter: "M300,-152 C288,-174 254,-196 212,-198 C176,-199 148,-186 128,-160 Z", trainer: "M330,-150 C318,-172 286,-198 236,-204 C180,-210 112,-200 70,-162 Z" },
    hinge: { fighter: [128, -160], trainer: [70, -162] },
    seats: { fighter: { pilot: [214, -114] }, trainer: { front: [262, -112], back: [158, -124] } },
    missiles: [[-100, -34, 205], [-262, -47, 205]], // rear x, centre y, length (under the wing pylon, on the wing-tip rail)
    look: { fighter: { color: "#7f8992", radome: "#5f676e", fin: null }, trainer: { color: "#f2f2ee", radome: "#c8322a", fin: "#c8322a" }, queen: { color: "#b9bdc0", radome: "#5c6460", fin: null } },
  };
  const missileShape = (g, len, lw) => {
    const P2 = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? lw, "stroke-linejoin": "round" }, g);
    P2(`M4,-6 L22,-6 L12,-17 L2,-17 Z M4,6 L22,6 L12,17 L2,17 Z`, "#e9e9e4", lw * 0.8); // rear fins
    P2(`M${len - 50},-6 L${len - 36},-6 L${len - 44},-13 L${len - 52},-13 Z M${len - 50},6 L${len - 36},6 L${len - 44},13 L${len - 52},13 Z`, "#e9e9e4", lw * 0.8);
    P2(`M0,-6 L${len - 22},-6 C${len - 8},-6 ${len},-2 ${len},0 C${len},2 ${len - 8},6 ${len - 22},6 L0,6 Z`, "#f4f4f0");
    P2(`M${len - 9},-4 C${len - 3},-3 ${len},-1 ${len},0 C${len},1 ${len - 3},3 ${len - 9},4 Z`, "#6b7279", lw * 0.6);
    P2("M0,-4.5 L-5,-3.5 L-5,3.5 L0,4.5 Z", "#3a3f44", lw * 0.6);
    el("path", { d: `M10,-3 L${len - 30},-3`, stroke: "#ffffff", "stroke-width": 1.6, opacity: 0.8 }, g);
  };
  const flyRock = (o, t) => { if (!o.fly) return 0; const F = o.fly === true ? {} : o.fly, r = F.rate ?? 1, ph = F.ph ?? (hash(String(o.id || "f")) % 100) / 16; return (F.pitch ?? 0.9) * Math.sin(t * 1.3 * r + ph + 0.8) + (F.pitch ?? 0.9) * 0.4 * Math.sin(t * 3.1 * r + ph); };
  VEH.fighter = { L: 910, color: "#8b949c", wheels: [], glass: "", glassAlpha: 0, vib: 0.3, pivot: [-74, 0], rock: flyRock,
    seats: { pilot: [214, -114], front: [262, -112], back: [158, -124] }, seatPose: { pilot: "sit_chair", front: "sit_chair", back: "sit_chair" },
    seatFor(o, sk) { const v = o.variant === "trainer" ? "trainer" : "fighter", S2 = FJ.seats[v]; return S2[sk] || (v === "trainer" ? S2.front : S2.pilot); },
    towPt: [236, -15], body: FJ.body, light: [248, -38], exhaust: [-470, -116], exhaustBack: true,
    make(V, o) {
      const vr = o.variant || "fighter", tr = vr === "trainer", qn = vr === "queen", LK = FJ.look[vr] || FJ.look.fighter;
      const col = o.color || LK.color, lite = shadeHex(col, 1.14), dark = shadeHex(col, 0.78), B = V.body, lw = 2.6;
      const P2 = (d, fill, w, parent) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? lw, "stroke-linejoin": "round", "stroke-linecap": "round" }, parent || B);
      B.firstChild.setAttribute("fill", col);
      V.fShadow = el("ellipse", { cx: 40, cy: 0.5, rx: 400, ry: 7, fill: "#000", opacity: 0.2 }); B.parentNode.insertBefore(V.fShadow, B);
      // landing gear: drawn first so the fuselage covers it as it retracts
      V.fGear = el("g", {}, null); B.insertBefore(V.fGear, B.firstChild);
      const leg = (d) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": 8, "stroke-linecap": "round" }, V.fGear); el("path", { d, fill: "none", stroke: "#a8afb5", "stroke-width": 4, "stroke-linecap": "round" }, V.fGear); };
      leg("M-70,-66 L-74,-24 M-60,-66 L-72,-40"); leg("M240,-52 L236,-16");
      P2("M-46,-66 L-36,-38 L-31,-38 L-40,-66 Z M-96,-66 L-102,-42 L-97,-42 L-90,-66 Z", "#5b6168", 1.6, V.fGear);
      V.fWheels = [[-74, -22, 22], [236, -15, 15]].map(([cx, cy, r]) => { const w = el("g", { transform: `translate(${cx},${cy})` }, V.fGear); el("circle", { r, fill: "#222", stroke: INK, "stroke-width": 2.4 }, w); el("circle", { r: r * 0.5, fill: "#9aa1a7", stroke: INK, "stroke-width": 1.4 }, w); const sp = el("path", { d: `M${-r * 0.42},0 L${r * 0.42},0 M0,${-r * 0.42} L0,${r * 0.42}`, stroke: INK, "stroke-width": 1.4 }, w); return { sp, r }; });
      // the chain from the nose wheel to a ring in the ground (hangar queen)
      V.fChain = el("g", { opacity: o.chain ? 1 : 0 }, V.fGear);
      el("path", { d: "M238,-12 Q290,-2 336,-1", fill: "none", stroke: INK, "stroke-width": 5, "stroke-dasharray": "6 3" }, V.fChain);
      el("path", { d: "M238,-12 Q290,-2 336,-1", fill: "none", stroke: "#8e959b", "stroke-width": 2.6, "stroke-dasharray": "6 3" }, V.fChain);
      el("ellipse", { cx: 340, cy: -1, rx: 9, ry: 3.2, fill: "none", stroke: "#5b6166", "stroke-width": 2.4 }, V.fChain);
      // paint inside the fuselage (rev 2): two-tone grey — darker top, light belly —, a sky-lit spine, anti-glare panel, radome,
      // panel lines, a low-visibility roundel (no text)
      const cid = e22id("fj"), cp = el("clipPath", { id: cid }, el("defs", {}, B)); el("path", { d: FJ.body }, cp);
      const paint = el("g", { "clip-path": `url(#${cid})` }, B), belly = o.belly || (tr ? "#e6e6e2" : shadeHex(col, 1.3));
      el("path", { d: "M-480,-104 C-200,-100 100,-98 470,-112 L470,-40 L-480,-40 Z", fill: belly }, paint);
      el("path", { d: "M-480,-176 L470,-176 L470,-156 C200,-157 -100,-160 -480,-147 Z", fill: lite, opacity: 0.8 }, paint);
      el("path", { d: "M-480,-62 L470,-62 L470,-40 L-480,-40 Z", fill: shadeHex(belly, 0.84) }, paint);
      el("path", { d: "M366,-160 C374,-130 374,-104 368,-84 L470,-84 L470,-160 Z", fill: o.radome || LK.radome }, paint);
      el("path", { d: "M300,-152 C318,-151 336,-149 356,-146 L356,-140 C336,-143 318,-145 300,-146 Z", fill: "#3b4148" }, paint);
      if (qn) {
        el("path", { d: "M120,-170 L-20,-170 L-20,-118 L120,-116 Z M-150,-170 L-262,-170 L-262,-108 L-150,-110 Z M300,-160 L200,-160 L200,-120 L300,-122 Z", fill: "#7d8a5a" }, paint);
        el("path", { d: "M40,-118 L-10,-118 L-10,-94 L40,-94 Z M-300,-110 L-342,-106 L-342,-90 L-300,-92 Z M190,-112 L150,-112 L150,-92 L190,-92 Z", fill: "#1c1f22" }, paint);
        el("path", { d: "M28,-118 L28,-94 M14,-118 L14,-94 M-320,-108 L-320,-90 M170,-112 L170,-92", stroke: "#5b6166", "stroke-width": 2 }, paint);
      }
      el("path", { d: "M366,-150 C374,-128 374,-108 368,-92 M300,-152 L300,-96 M120,-162 L120,-70 M-20,-168 L-20,-70 M-150,-167 L-150,-72 M-280,-162 L-280,-80 M-380,-148 L-380,-90 M290,-128 C140,-134 -100,-136 -400,-126 M40,-152 L84,-152 L84,-138 L40,-138 Z M-90,-152 L-40,-152 M-236,-142 L-196,-142", fill: "none", stroke: shadeHex(col, 0.62), "stroke-width": 1.5 }, paint);
      { const vg = e22id("fv"), lgv = el("linearGradient", { id: vg, x1: 0, y1: 0, x2: 0, y2: 1 }, el("defs", {}, B));
        [[0, "#ffffff", 0.32], [0.38, "#ffffff", 0], [0.72, "#000000", 0], [1, "#000000", 0.22]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, lgv));
        el("path", { d: "M-480,-172 L470,-172 L470,-50 L-480,-50 Z", fill: `url(#${vg})` }, paint); }
      if (!tr && !qn) { el("circle", { cx: -84, cy: -122, r: 15, fill: shadeHex(col, 0.86), stroke: shadeHex(col, 0.6), "stroke-width": 1.6 }, paint); el("circle", { cx: -84, cy: -122, r: 6, fill: shadeHex(col, 1.18) }, paint); }
      P2(FJ.body, "none", 3);
      // chin intake (belly colour) and its dark mouth, strake edge, ventral fin, the near wing (lit top seen from above) with flap
      // lines, tailplane, fin, petal nozzle
      P2(FJ.intake, belly, 2); P2(FJ.mouth, "#16191c", 1.8);
      el("path", { d: "M200,-54 C236,-58 270,-62 300,-66", stroke: shadeHex(belly, 0.75), "stroke-width": 1.4, fill: "none" }, B);
      el("path", { d: FJ.strake, fill: shadeHex(col, 0.92), stroke: shadeHex(col, 0.6), "stroke-width": 1.2 }, B);
      P2(FJ.ventral, shadeHex(col, 0.9), 2);
      P2(FJ.wing, lite, 2.4);
      el("path", { d: "M-40,-82 L-150,-52 M-182,-48 L-246,-84 M-130,-88 L-210,-55", fill: "none", stroke: shadeHex(col, 0.74), "stroke-width": 1.4 }, B);
      el("path", { d: "M186,-95 L-112,-48", stroke: "#ffffff", "stroke-width": 2.2, opacity: 0.55, "stroke-linecap": "round" }, B);
      P2(FJ.stab, lite, 2.2);
      el("path", { d: "M-440,-97 L-462,-71", stroke: shadeHex(col, 0.7), "stroke-width": 1.3 }, B);
      const finCol = o.tail || LK.fin || col;
      P2(FJ.fin, finCol);
      el("path", { d: "M-212,-178 L-330,-306", stroke: shadeHex(finCol, 1.15), "stroke-width": 3, "stroke-linecap": "round" }, B);
      el("path", { d: "M-372,-312 L-387,-156 M-400,-240 L-360,-240", stroke: shadeHex(finCol, 0.68), "stroke-width": 1.6 }, B);
      if (qn) P2("M-320,-282 L-348,-318 L-404,-318 L-406,-282 Z", "#7d8a5a", 1.6);
      P2(FJ.nozzle, "#5b6168", 2.2);
      el("path", { d: "M-432,-136 L-432,-96 M-444,-134 L-444,-98 M-456,-132 L-456,-99", stroke: "#3a3f44", "stroke-width": 1.4 }, B);
      el("ellipse", { cx: -470, cy: -115, rx: 5, ry: 15, fill: "#262a2e", stroke: INK, "stroke-width": 1.4 }, B);
      // pitot tube, antennas, lights
      el("path", { d: "M458,-118 L506,-118", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round" }, B); el("path", { d: "M458,-118 L504,-118", stroke: "#a8afb5", "stroke-width": 1.4 }, B);
      P2("M60,-166 L72,-182 L80,-182 L74,-165 Z M0,-70 L-6,-58 L-1,-58 L5,-70 Z", "#3a3f44", 1.4);
      el("circle", { cx: -160, cy: -47, r: 4, fill: "#c8322a", stroke: INK, "stroke-width": 1.2 }, B);
      el("circle", { cx: -400, cy: -314, r: 3.6, fill: "#f4f4f0", stroke: INK, "stroke-width": 1.2 }, B);
      V.fBeac = { halo: el("circle", { cx: -100, cy: -166, r: 24, fill: "#ff3b2f", opacity: 0 }, B), lamp: el("circle", { cx: -100, cy: -164, r: 4.2, fill: "#8a1f1a", stroke: INK, "stroke-width": 1.2 }, B) };
      // missiles: under the wing pylon and on the wing rail (fighter: 2 by default; trainer / queen: none)
      const nm = o.missiles ?? (vr === "fighter" ? 2 : 0);
      V.fMis = FJ.missiles.slice(0, nm).map(([rx, cy, len], i) => {
        if (i === 0) P2("M-10,-62 L-66,-58 L-60,-40 L-16,-40 Z", shadeHex(col, 0.8), 1.8);
        const trail = el("g", { opacity: 0 }, B), tw = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 26, "stroke-linecap": "round", opacity: 0.35 }, trail), tc = el("path", { fill: "none", stroke: "#f4f2ec", "stroke-width": 11, "stroke-linecap": "round" }, trail);
        const mg = el("g", { transform: `translate(${rx},${cy})` }, B), flame = el("path", { fill: "#ffd36a", stroke: "#ff8a2a", "stroke-width": 2, opacity: 0 }, mg);
        missileShape(mg, len, 1.8);
        return { mg, flame, trail, tw, tc, rx, cy, len };
      });
      // canopy + cockpit (back layer: dark tub, seat headrests)
      const cv = tr ? "trainer" : "fighter", CAN = FJ.can[cv], [hx, hy] = FJ.hinge[cv];
      el("path", { d: tr ? "M330,-150 L70,-162" : "M300,-152 L128,-160", stroke: "#2b2f33", "stroke-width": 3.4, "stroke-linecap": "round" }, B);
      V.fCan = el("g", {}, B); V.fHinge = [hx, hy];
      el("path", { d: CAN, fill: "#9cc3d4", "fill-opacity": o.glass ?? 0.32, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, V.fCan);
      el("path", { d: tr ? "M316,-156 C304,-174 290,-186 274,-194 M200,-206 L196,-158" : "M290,-155 C280,-170 268,-182 254,-190", fill: "none", stroke: "#2b2f33", "stroke-width": 3.2, "stroke-linecap": "round" }, V.fCan);
      el("path", { d: tr ? "M290,-182 C260,-198 230,-200 210,-200" : "M262,-184 C240,-193 222,-195 206,-194", fill: "none", stroke: "#ffffff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.55 }, V.fCan);
      V.back = el("g", {}, null); V.backIn = el("g", {}, V.back);
      el("path", { d: CAN, fill: "#56616b" }, V.backIn);
      const seatsXY = tr ? [[262, -112], [158, -124]] : [[214, -114]];
      for (const [sx, sy] of seatsXY) el("path", { d: `M${sx - 24},${sy - 34} L${sx - 22},${sy - 84} Q${sx - 20},${sy - 90} ${sx - 12},${sy - 90} L${sx - 8},${sy - 34} Z`, fill: "#4a5058", stroke: "#0e1012", "stroke-width": 1.6 }, V.backIn);
      // afterburner: violet cone + orange core + shock diamonds + shimmer, ground dust; hit; fuel leak
      const gid = e22id("ab"), defs = el("defs", {}, B), lg = el("linearGradient", { id: gid, x1: 1, y1: 0, x2: 0, y2: 0 }, defs);
      [[0, "#6a5cff", 0.95], [0.55, "#8f7dff", 0.5], [1, "#c2b8ff", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, lg));
      const lg2 = el("linearGradient", { id: gid + "m", x1: 1, y1: 0, x2: 0, y2: 0 }, defs);
      [[0, "#f6e0ff", 0.95], [1, "#d9b8ff", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, lg2));
      V.ab = el("g", { opacity: 0 }, B);
      const rg = el("radialGradient", { id: gid + "h" }, defs); [[0, "#ffd9b0", 0.75], [0.5, "#ffb38a", 0.3], [1, "#ffb38a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rg));
      const dg = el("radialGradient", { id: gid + "d" }, defs); [[0, "#d8cba8", 0.8], [0.6, "#d8cba8", 0.35], [1, "#d8cba8", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, dg));
      V.abHalo = el("ellipse", { cx: -480, cy: -112, rx: 110, ry: 70, fill: `url(#${gid}h)` }, V.ab);
      V.abOut = el("path", { fill: `url(#${gid})` }, V.ab); V.abMid = el("path", { fill: `url(#${gid}m)` }, V.ab);
      V.abCore = el("path", { fill: "#ff9a3a", opacity: 0.92 }, V.ab); V.abHot = el("path", { fill: "#fff4d6" }, V.ab);
      V.abDia = Array.from({ length: 5 }, () => el("path", { fill: "#fffaf0", stroke: "#ffd9a8", "stroke-width": 1 }, V.ab));
      V.abShim = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 2.4, opacity: 0.16, "stroke-linecap": "round" }, V.ab));
      V.abDust = Array.from({ length: 12 }, () => el("ellipse", { fill: `url(#${gid}d)`, opacity: 0 }, V.g));
      // engine haze while `run` (faint wavy heat strokes behind the nozzle; the generic exhaust puffs are switched off)
      V.haze = Array.from({ length: 4 }, () => el("path", { fill: "none", stroke: "#e8ecef", "stroke-width": 5, "stroke-linecap": "round", opacity: 0 }, B));
      V.hitG = el("g", { opacity: 0 }, B);
      V.hitPuff = el("circle", { cx: -90, cy: -92, fill: "#5b5e60", opacity: 0.7 }, V.hitG);
      V.hitStar = el("path", { fill: "#fff6c8", stroke: "#ffb347", "stroke-width": 2 }, V.hitG);
      V.hitSp = Array.from({ length: 8 }, () => el("path", { fill: "none", stroke: "#ffd25a", "stroke-width": 2.4, "stroke-linecap": "round" }, V.hitG));
      V.leak = Array.from({ length: 12 }, () => el("ellipse", { fill: "#eef3f5", opacity: 0 }, B));
    },
    draw(V, o, t, k) {
      const s = k.s;
      V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0);
      V.backIn.setAttribute("transform", `translate(0,${k.vib.toFixed(2)})`);
      // gear: false | true | [[t, 0..1]] (1 = down)
      const gv = o.gear === false ? 0 : Array.isArray(o.gear) ? clamp(keyAt(o.gear, t, 1), 0, 1) : 1;
      V.fGear.setAttribute("transform", `translate(0,${f1((1 - gv) * 46)})`); V.fGear.setAttribute("opacity", gv > 0.06 ? 1 : 0); V.fShadow.setAttribute("opacity", (0.2 * gv).toFixed(3));
      V.fWheels.forEach((w) => w.sp.setAttribute("transform", `rotate(${f1(((k.x - o.x) / (w.r * s)) / D2R * k.f)})`));
      // canopy lifts about its rear hinge (0 shut … 1 open ≈ 38°)
      const cv = clamp(keyAt(o.canopy, t, 0), 0, 1); V.fCan.setAttribute("transform", cv > 0.001 ? `rotate(${f1(-38 * cv)},${V.fHinge[0]},${V.fHinge[1]})` : "");
      const run = inRanges(o.run, t), lit = run && (t * 1.1) % 1 < 0.13; V.fBeac.lamp.setAttribute("fill", lit ? "#ff5a4a" : "#8a1f1a"); V.fBeac.halo.setAttribute("opacity", lit ? 0.45 : 0);
      // missiles: fire: [[t, index]] — drops off the rail, motor lights at +0.22 s, accelerates away leaving a lingering trail
      V.fMis.forEach((M, i) => {
        const f = (o.fire || []).find((q) => (q[1] ?? 0) === i), tau = f ? t - f[0] : -1;
        if (tau < 0) { M.mg.setAttribute("transform", `translate(${M.rx},${M.cy})`); M.flame.setAttribute("opacity", 0); M.trail.setAttribute("opacity", 0); return; }
        const dy = 26 * smooth(clamp(tau / 0.3, 0, 1)), ig = tau - 0.22, dx = ig > 0 ? 0.5 * 7000 * ig * ig + 160 * ig : 0;
        M.mg.setAttribute("transform", `translate(${f1(M.rx + dx)},${f1(M.cy + dy)})`);
        const fl = ig > 0 ? 30 + 10 * Math.sin(t * 57) : 0;
        M.flame.setAttribute("d", `M-5,-5 L${f1(-5 - fl)},0 L-5,5 Z`); M.flame.setAttribute("opacity", ig > 0 && dx < 6000 ? 1 : 0);
        if (ig > 0) { const x0 = M.rx, y0 = M.cy + 26, d = `M${x0},${y0} L${f1(M.rx + dx - 6)},${f1(M.cy + dy)}`; M.tw.setAttribute("d", d); M.tc.setAttribute("d", d); M.trail.setAttribute("opacity", clamp(1 - (ig - 0.4) / 4, 0, 1).toFixed(3)); }
        else M.trail.setAttribute("opacity", 0);
      });
      // afterburner (ab: [[t0, t1]]): lights in 0.25 s, dies in 0.4 s; flickers; ground dust while the gear is down
      const ab = rangeAmt(o.ab, t, 0.25, 0.4);
      V.ab.setAttribute("opacity", ab > 0.01 ? 1 : 0);
      if (ab > 0.01) {
        const L = 900 * ab * (1 + 0.05 * Math.sin(t * 61) + 0.04 * Math.sin(t * 97 + 1)), x0 = -468, cy = -115;
        const cone = (len, h0, hm, bulge) => `M${x0},${cy - h0} C${f1(x0 - len * 0.3)},${f1(cy - hm * bulge)} ${f1(x0 - len * 0.75)},${f1(cy - hm * 0.6)} ${f1(x0 - len)},${cy} C${f1(x0 - len * 0.75)},${f1(cy + hm * 0.6)} ${f1(x0 - len * 0.3)},${f1(cy + hm * bulge)} ${x0},${cy + h0} Z`;
        V.abOut.setAttribute("d", cone(L, 16, 27, 1.15)); V.abMid.setAttribute("d", cone(L * 0.62, 14, 19, 1.05)); V.abCore.setAttribute("d", cone(L * 0.34, 12, 14, 1)); V.abHot.setAttribute("d", cone(L * 0.13, 10, 10, 1));
        V.abDia.forEach((p, i) => { const x = x0 - (0.1 + 0.1 * i) * L, dw = 0.028 * L, h = 8 - 1.2 * i; p.setAttribute("d", `M${f1(x - dw)},${cy} L${f1(x)},${f1(cy - h)} L${f1(x + dw)},${cy} L${f1(x)},${f1(cy + h)} Z`); p.setAttribute("opacity", ((0.9 - 0.16 * i) * (0.8 + 0.2 * Math.sin(t * 40 + i))).toFixed(3)); });
        V.abShim.forEach((p, i) => { const yy = cy + (i - 1) * 16, ph = t * 9 + i * 2; let d = `M${f1(x0 - L * 0.9)},${yy}`; for (let j = 1; j <= 6; j++) d += ` Q${f1(x0 - L * 0.9 - j * 50 + 25)},${f1(yy + 6 * Math.sin(ph + j))} ${f1(x0 - L * 0.9 - j * 50)},${yy}`; p.setAttribute("d", d); });
        V.abHalo.setAttribute("rx", f1(90 + 60 * ab));
      }
      V.abDust.forEach((c, i) => { const age = (t * 0.9 + i / 12) % 1, on2 = ab > 0.05 && gv > 0.5; c.setAttribute("cx", f1(-500 - age * 1200)); c.setAttribute("cy", f1(-14 - age * 50)); c.setAttribute("rx", f1(40 + age * 170)); c.setAttribute("ry", f1(14 + age * 50)); c.setAttribute("opacity", on2 ? (ab * Math.sin(age * Math.PI)).toFixed(3) : 0); });
      if (V.puffs.length) V.puffs.length = 0;
      const hz = run && ab < 0.5 ? 1 : 0;
      V.haze.forEach((p, i) => { const age = (t * 1.3 + i / 4) % 1, yy = -112 + (i - 1.5) * 7; let d = `M${f1(-466 - age * 160)},${f1(yy)}`; for (let j = 1; j <= 3; j++) d += ` q20,${f1(5 * Math.sin(t * 14 + i + j))} 40,0`; p.setAttribute("d", d); p.setAttribute("opacity", (hz * 0.32 * Math.sin(age * Math.PI)).toFixed(3)); });
      V.light.setAttribute("opacity", gv > 0.5 ? 1 : 0); V.glow.setAttribute("opacity", gv > 0.5 && inRanges(o.lights, t) ? 0.55 : 0);
      // hit: at — something slams the near (left) wing: flash, sparks, puff, a shudder
      let shud = 0;
      if (o.hit != null && t >= o.hit && t < o.hit + 1.4) {
        const u = t - o.hit; shud = 1.6 * Math.exp(-u * 4) * Math.sin(u * 38);
        V.hitG.setAttribute("opacity", 1);
        const r = 12 + 60 * clamp(u / 0.3, 0, 1); V.hitPuff.setAttribute("r", f1(10 + 50 * clamp(u / 1, 0, 1))); V.hitPuff.setAttribute("opacity", (0.7 * (1 - u / 1.4)).toFixed(3));
        let d = ""; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, rr = i % 2 ? r * 0.35 : r; d += (i ? " L" : "M") + f1(-90 + Math.cos(a) * rr) + "," + f1(-92 + Math.sin(a) * rr * 0.8); }
        V.hitStar.setAttribute("d", d + " Z"); V.hitStar.setAttribute("opacity", u < 0.18 ? 1 : 0);
        V.hitSp.forEach((p, i) => { const a = -2.6 + i * 0.45, r0 = 20 + 120 * u, r1 = r0 + 26; p.setAttribute("d", `M${f1(-90 + Math.cos(a) * r0)},${f1(-92 + Math.sin(a) * r0 + 200 * u * u)} L${f1(-90 + Math.cos(a) * r1)},${f1(-92 + Math.sin(a) * r1 + 200 * u * u)}`); p.setAttribute("opacity", u < 0.6 ? (1 - u / 0.6).toFixed(3) : 0); });
      } else V.hitG.setAttribute("opacity", 0);
      if (shud) V.body.setAttribute("transform", V.body.getAttribute("transform") + ` rotate(${shud.toFixed(2)},-74,0)`);
      // fuel leak: leak: [[t0, t1]] — a thin mist streaming back from the wing's trailing edge
      const lk = rangeAmt(o.leak, t, 0.3, 1);
      V.leak.forEach((e, i) => { const age = (t * 1.6 + i / 12) % 1; e.setAttribute("cx", f1(-250 - age * 760)); e.setAttribute("cy", f1(-90 + age * 14)); e.setAttribute("rx", f1(12 + age * 70)); e.setAttribute("ry", f1(3 + age * 7)); e.setAttribute("opacity", (0.42 * lk * (1 - age)).toFixed(3)); });
    },
  };

  // ---- airliner extras on VEH.jet (all off by default: the jet's old look is unchanged)
  //   faces: true | [[t0, t1]] — a grey dead face pressed in every cabin window (mouths working, bob, staggered)
  //   cockpit: true — a lit cockpit behind the glass (glass 0.3 unless `glass`, the side shade open unless `shade`): riders on seat
  //     "cockpit" (behind the windscreen) or "cockpit2" (sitting, in the side window: Ada in the right seat)
  //   engineFire: [[t0, t1]] — flames + a black smoke trail from the near (left) engine
  //   breakup: at | { at, roll?: deg (40) } — the far wing folds up over the fuselage and tears away, debris burst, a fire puff,
  //     the airframe starts to roll (combine with tilt / moves for the fall)
  // rev 2 livery (owner 2026-10-31): light-grey belly with a soft shadow, a navy cheatline under the windows with a thin red pin
  // line, a darker nose cone, sky-lit roof; then (over the extras, in make) wing flap lines, a lit leading edge, the fan face in
  // the inlet, the tail emblem (a plain white swoosh — no text) and nav lights
  VEH.jet.livery = function (V, o, col) {
    const B = V.body, cid = e22id("jl"), cp = el("clipPath", { id: cid }, el("defs", {}, B)); el("path", { d: this.body }, cp);
    const g = el("g", { "clip-path": `url(#${cid})` }, B), nv = o.tail || "#1d2a44";
    el("path", { d: "M-1000,-200 C-400,-196 400,-194 1000,-196 L1000,-100 L-1000,-100 Z", fill: "#d4d8db" }, g);
    el("path", { d: "M-1000,-150 L1000,-150 L1000,-100 L-1000,-100 Z", fill: "#bfc4c8" }, g);
    el("path", { d: "M-1000,-345 L1000,-345 L1000,-318 L-1000,-318 Z", fill: "#ffffff", opacity: 0.85 }, g);
    el("path", { d: "M-980,-236 L1000,-236 L1000,-218 L-980,-218 Z", fill: nv }, g);
    el("path", { d: "M-980,-213 L1000,-213 L1000,-209 L-980,-209 Z", fill: "#c8322a" }, g);
    el("path", { d: "M955,-340 C1000,-280 1000,-180 955,-120 L1010,-120 L1010,-340 Z", fill: "#c9ccd0" }, g);
    el("path", { d: "M-200,-201 C100,-199 500,-199 900,-202", fill: "none", stroke: "#a9aeb2", "stroke-width": 2 }, g);
  };
  VEH.jet.seats.cockpit2 = [880, -212];
  VEH.jet.seatPose = { cockpit2: "sit_chair" };
  VEH.jet.make = function (V, o) {
    const B = V.body, sgid = e22id("js"), sdefs = el("defs", {}, B);
    {
      const nv = o.tail || "#1d2a44";
      V.jNearDetail = [];
      V.jNearDetail.push(el("path", { d: "M300,-142 L-238,-28 M120,-158 L-120,-40 M-160,-118 L-300,-26 M-60,-126 L-200,-30", fill: "none", stroke: "#a3a8ac", "stroke-width": 2 }, B));
      V.jNearDetail.push(el("path", { d: "M372,-150 L-246,-24", stroke: "#ffffff", "stroke-width": 3, opacity: 0.7, "stroke-linecap": "round" }, B));
      V.jNearDetail.push(el("ellipse", { cx: 336, cy: -81, rx: 6, ry: 30, fill: "#4a5058" }, B));
      V.jNearDetail.push(el("path", { d: "M336,-108 L336,-54 M330,-100 L342,-62 M342,-100 L330,-62", stroke: "#7d848b", "stroke-width": 2 }, B));
      V.jNearDetail.push(el("path", { d: "M40,-122 C30,-100 30,-60 40,-40 M200,-123 L200,-39", fill: "none", stroke: "#b0b5b9", "stroke-width": 2 }, B));
      el("path", { d: "M-905,-330 C-860,-420 -800,-470 -730,-500 C-800,-450 -846,-400 -872,-330 Z", fill: "#ffffff", opacity: 0.92 }, B);
      el("path", { d: "M-640,-330 L-620,-318 L-1000,-318", fill: "none", stroke: shadeHex(nv, 1.25), "stroke-width": 0 }, B);
      V.jNearDetail.push(el("circle", { cx: -258, cy: -26, r: 6, fill: "#c8322a", stroke: INK, "stroke-width": 1.4 }, B));
      el("circle", { cx: -948, cy: -664, r: 5, fill: "#ffffff", stroke: INK, "stroke-width": 1.4 }, B);
    }
    const smokeG = el("radialGradient", { id: sgid }, sdefs); [[0, "#1d1d1f", 0.85], [0.55, "#2a2a2c", 0.55], [1, "#2a2a2c", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, smokeG));
    if (o.cockpit) {
      if (o.shade == null) o.shade = [[0, 0]];
      V.glass.setAttribute("fill-opacity", o.glass ?? 0.3);
      V.back = el("g", {}, null); V.backIn = el("g", {}, V.back);
      el("path", { d: this.glass, fill: "#aeb8bf" }, V.backIn);
      el("path", { d: "M850,-262 L980,-262 L980,-250 L850,-250 Z", fill: "#3a3f44" }, V.backIn);
    }
    if (o.faces) {
      const cid = e22id("jw"), cp = el("clipPath", { id: cid }, el("defs", {}, B)); el("path", { d: this.windowsDark }, cp);
      V.jFaces = el("g", { "clip-path": `url(#${cid})`, opacity: 0 }, B);
      const fills = zHeads(), r = rng(hash("jetfaces" + (o.id || "")));
      V.jF = [];
      for (let x = -560; x <= 740; x += 44) {
        if (x > 700 || (x > -540 && x < -500)) continue;
        const g = el("g", {}, V.jFaces), cx = x + 8;
        el("circle", { cx, cy: -262, r: 12.5, fill: fills[Math.floor(r() * fills.length)], stroke: INK, "stroke-width": 1.8 }, g);
        for (const dx of [-4.2, 4.2]) el("circle", { cx: cx + dx, cy: -266, r: 2.6, fill: "#f4f6f2", stroke: INK, "stroke-width": 0.9 }, g);
        const m = el("ellipse", { cx, cy: -256.5, rx: 2.6, ry: 1.5, fill: "#5a2b2b", stroke: INK, "stroke-width": 0.7 }, g);
        el("path", { d: `M${cx - 9},-250 L${cx - 5},-252 M${cx + 9},-250 L${cx + 5},-252`, stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g); // hands pressed on the glass
        V.jF.push({ g, m, ph: r() * 6.28 });
      }
      el("path", { d: this.windowsDark, fill: "#2e3a46", "fill-opacity": 0.22, stroke: INK, "stroke-width": 1.4 }, B);
    }
    if (o.engineFire) {
      V.jFire = el("g", { opacity: 0 }, B);
      V.jSmoke = Array.from({ length: 26 }, () => el("circle", { fill: `url(#${sgid})`, opacity: 0 }, V.jFire));
      V.jFl = [["#ff7a1a", 1.5], ["#ffb12a", 1.05], ["#fff1b0", 0.55]].map(([c, k]) => ({ e: el("path", { fill: c, stroke: k === 1.5 ? "#c8322a" : "none", "stroke-width": 3 }, V.jFire), k }));
    }
    if (o.breakup != null) {
      // rev 3 (owner 2026-10-31: "the hit and the fall are too crude"): the NEAR wing with its engine is lifted out of the static
      // body into its own group — it folds up about the root "like paper", tears away and tumbles back and down, burning;
      // a layered fireball (white core, yellow, orange, dark rim), a shock ring, sparks, burning debris with smoke tails, black
      // smoke billows left behind, flames at the torn wing root
      const NEAR = new Set((this.extra || []).slice(2, 8).map(([d]) => d));
      if (B.querySelectorAll) for (const p of B.querySelectorAll("path")) if (NEAR.has(p.getAttribute("d"))) p.setAttribute("opacity", 0);
      for (const e of V.jNearDetail || []) e.setAttribute("opacity", 0);
      V.jNear = el("g", {}, B);
      for (const [d, c] of (this.extra || []).slice(2, 8)) el("path", { d, fill: c === "tail" ? o.tail || "#1d2a44" : c, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" }, V.jNear);
      el("path", { d: "M300,-142 L-238,-28 M120,-158 L-120,-40 M-160,-118 L-300,-26 M-60,-126 L-200,-30", fill: "none", stroke: "#a3a8ac", "stroke-width": 2 }, V.jNear);
      el("path", { d: "M372,-150 L-246,-24", stroke: "#ffffff", "stroke-width": 3, opacity: 0.7, "stroke-linecap": "round" }, V.jNear);
      el("ellipse", { cx: 336, cy: -81, rx: 6, ry: 30, fill: "#4a5058" }, V.jNear);
      el("path", { d: "M336,-108 L336,-54 M330,-100 L342,-62 M342,-100 L330,-62", stroke: "#7d848b", "stroke-width": 2 }, V.jNear);
      el("path", { d: "M40,-122 C30,-100 30,-60 40,-40 M200,-123 L200,-39", fill: "none", stroke: "#b0b5b9", "stroke-width": 2 }, V.jNear);
      el("circle", { cx: -258, cy: -26, r: 6, fill: "#c8322a", stroke: INK, "stroke-width": 1.4 }, V.jNear);
      V.jNearFire = el("g", { opacity: 0 }, V.jNear); // the torn wing burns as it tumbles
      V.jNearFl = ["#ff7a1a", "#ffd36a"].map((c) => el("ellipse", { cx: 300, cy: -140, fill: c }, V.jNearFire));
      V.jBrk = el("g", { opacity: 0 }, B);
      const r = rng(hash("jetbrk" + (o.id || ""))), FB = [180, -90]; // the blast centre: the engine
      V.jFB = FB;
      V.jPuffs = Array.from({ length: 22 }, (_, i) => ({ e: el("circle", { fill: `url(#${sgid})`, opacity: 0 }, V.jBrk), a: r() * 6.283, v: 120 + r() * 260, d: r() * 0.4, s: 0.7 + r() * 0.8 }));
      const fbg = el("radialGradient", { id: sgid + "fb" }, sdefs), lbg = el("radialGradient", { id: sgid + "lb" }, sdefs);
      [[0, "#ffffff", 1], [0.22, "#fff1b0", 1], [0.48, "#ffb12a", 0.95], [0.75, "#ff6a1a", 0.8], [1, "#8a2a10", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, fbg));
      [[0, "#ffd36a", 0.95], [0.55, "#ff7a1a", 0.8], [1, "#c8401a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, lbg));
      V.jLobes = Array.from({ length: 14 }, (_, i) => ({ e: el("circle", { fill: `url(#${sgid}lb)`, opacity: 0 }, V.jBrk), a: (i / 14) * 6.283 + r() * 0.5, k: 0.45 + r() * 0.65, d: r() * 0.08 }));
      V.jBall = [{ e: el("circle", { cx: FB[0], cy: FB[1], fill: `url(#${sgid}fb)`, opacity: 0 }, V.jBrk), k: 1, i: 0 }];
      V.jRing = el("ellipse", { cx: FB[0], cy: FB[1], fill: "none", stroke: "#ffffff", "stroke-width": 6, opacity: 0 }, V.jBrk);
      V.jSpk = Array.from({ length: 18 }, () => ({ e: el("path", { fill: "none", stroke: "#ffe08a", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, V.jBrk), a: -Math.PI + r() * Math.PI * 1.6, v: 500 + r() * 700 }));
      V.jDeb = Array.from({ length: 18 }, (_, i) => {
        const burn = i % 3 === 0, g = el("g", { opacity: 0 }, V.jBrk);
        const tail = burn ? Array.from({ length: 6 }, () => el("circle", { fill: `url(#${sgid})`, opacity: 0 }, V.jBrk)) : [];
        el("path", { d: `M0,0 L${f1(16 + r() * 34)},${f1(-6 - r() * 12)} L${f1(26 + r() * 30)},${f1(12 + r() * 18)} L${f1(-6 - r() * 12)},${f1(16 + r() * 10)} Z`, fill: i % 4 === 1 ? "#3a3f44" : "#e9e9e4", stroke: INK, "stroke-width": 2 }, g);
        if (burn) el("circle", { cx: 10, cy: 6, r: 9, fill: "#ff8a2a", opacity: 0.9 }, g);
        return { g, tail, burn, vx: (r() - 0.65) * 900, vy: -150 - r() * 600, w: (r() - 0.5) * 900 };
      });
      V.jStump = Array.from({ length: 3 }, (_, i) => el("path", { fill: ["#ff7a1a", "#ffb12a", "#fff1b0"][i], stroke: i ? "none" : "#c8322a", "stroke-width": 3, opacity: 0 }, B));
      V.jStumpSmoke = Array.from({ length: 22 }, () => el("circle", { fill: `url(#${sgid})`, opacity: 0 }, B));
      for (const s of V.jStumpSmoke) B.insertBefore(s, B.firstChild);
    }
  };
  VEH.jet.draw = function (V, o, t, k) {
    // the cockpit's back layer follows the body (tilt, the breakup roll): set at the end of draw
    const backSync = () => { if (V.back) { V.back.setAttribute("transform", `${V.g.getAttribute("transform") || ""} ${V.body.getAttribute("transform") || ""}`); V.back.setAttribute("opacity", k.on ? 1 : 0); } };
    if (V.jFaces) {
      const on = o.faces === true || inRanges(o.faces, t); V.jFaces.setAttribute("opacity", on ? 1 : 0);
      if (on) V.jF.forEach((F) => { F.g.setAttribute("transform", `translate(0,${f1(2 * Math.sin(t * 2.6 + F.ph))})`); F.m.setAttribute("ry", f1(1 + 2.2 * Math.abs(Math.sin(t * 5.5 + F.ph)))); });
    }
    if (V.jFire) {
      const B1 = o.breakup == null ? null : typeof o.breakup === "object" ? o.breakup : { at: o.breakup };
      const a = rangeAmt(o.engineFire, t, 0.3, 0.8) * (B1 && V.jBrk ? 1 - clamp((t - B1.at - 0.6) / 0.25, 0, 1) : 1); V.jFire.setAttribute("opacity", a > 0.01 ? 1 : 0);
      if (a > 0.01) {
        V.jFl.forEach((F, i) => { const L = (240 + 60 * Math.sin(t * 23 + i) + 30 * Math.sin(t * 41)) * F.k * a, h = 34 * F.k; let d = `M8,${-80 - h}`; for (let j = 1; j <= 5; j++) { const x = 8 - (L * j) / 5, w = h * (1 - j / 5); d += ` Q${f1(x + 20)},${f1(-80 - w - 12 * Math.sin(t * 30 + j + i))} ${f1(x)},${f1(-80 - w * 0.4)}`; } d += ` Q${f1(8 - L * 0.5)},${f1(-80 + h * 0.8)} 8,${-80 + h} Z`; F.e.setAttribute("d", d); });
        V.jSmoke.forEach((c, i) => { const age = (t * 0.55 + i / 26) % 1, j = Math.sin(i * 2.3); c.setAttribute("cx", f1(-140 - age * 1700 + 30 * j)); c.setAttribute("cy", f1(-80 - age * 200 + 34 * j * age)); c.setAttribute("r", f1(50 + age * 170)); c.setAttribute("opacity", (a * Math.min(1, age * 8) * (1 - age)).toFixed(3)); });
      }
    }
    if (V.jBrk) {
      const B0 = typeof o.breakup === "object" ? o.breakup : { at: o.breakup }, u = t - B0.at, [fx, fy] = V.jFB;
      V.jBrk.setAttribute("opacity", u >= 0 ? 1 : 0);
      // the near wing: a jolt, folds up about its root (0.1–0.6 s), tears away at 0.75 s and tumbles back and down, burning
      if (u < 0) { V.jNear.setAttribute("transform", ""); V.jNear.setAttribute("opacity", 1); V.jNearFire.setAttribute("opacity", 0); }
      else {
        const fold = 34 * smooth(clamp((u - 0.08) / 0.5, 0, 1)) + 4 * Math.sin(clamp(u / 0.12, 0, 1) * Math.PI), off = Math.max(0, u - 0.75);
        V.jNear.setAttribute("transform", `translate(${f1(-off * 640)},${f1(off * 260 + off * off * 900)}) rotate(${f1(fold - off * 260)},300,-150)`);
        V.jNear.setAttribute("opacity", off > 2.2 ? 0 : 1);
        V.jNearFire.setAttribute("opacity", u > 0.05 ? 1 : 0);
        V.jNearFl.forEach((e, i) => { const fl = 1 + 0.3 * Math.sin(t * 29 + i * 2); e.setAttribute("rx", f1((i ? 30 : 52) * fl)); e.setAttribute("ry", f1((i ? 18 : 30) * fl)); });
      }
      if (u >= 0) {
        // fireball: white core → yellow → orange → a dark rim, swelling fast then cooling into smoke
        V.jBall.forEach((B2) => { const g = clamp(u / 0.22, 0, 1), R = 30 + 190 * Math.pow(g, 0.55); B2.e.setAttribute("cx", f1(fx - u * 140)); B2.e.setAttribute("r", f1(R)); B2.e.setAttribute("opacity", (1 - clamp((u - 0.1) / 0.6, 0, 1)).toFixed(3)); });
        V.jLobes.forEach((L) => { const a = u - L.d; if (a < 0) { L.e.setAttribute("opacity", 0); return; } const g = clamp(a / 0.4, 0, 1), d = 170 * Math.pow(g, 0.6) * L.k; L.e.setAttribute("cx", f1(fx + Math.cos(L.a) * d - u * 200)); L.e.setAttribute("cy", f1(fy + Math.sin(L.a) * d * 0.75 - a * 40)); L.e.setAttribute("r", f1(70 * L.k * (0.5 + g))); L.e.setAttribute("opacity", (0.95 * (1 - clamp((a - 0.2) / 0.7, 0, 1))).toFixed(3)); });
        const rg = clamp(u / 0.35, 0, 1); V.jRing.setAttribute("rx", f1(60 + 620 * rg)); V.jRing.setAttribute("ry", f1(40 + 380 * rg)); V.jRing.setAttribute("opacity", (0.8 * (1 - rg)).toFixed(3)); V.jRing.setAttribute("stroke-width", f1(8 * (1 - rg) + 1));
        V.jSpk.forEach((S) => { const p0 = S.v * u, p1 = S.v * Math.max(0, u - 0.06), gy = 900 * u * u; S.e.setAttribute("d", `M${f1(fx + Math.cos(S.a) * p1 - u * 200)},${f1(fy + Math.sin(S.a) * p1 + gy)} L${f1(fx + Math.cos(S.a) * p0 - u * 200)},${f1(fy + Math.sin(S.a) * p0 + gy)}`); S.e.setAttribute("opacity", u < 0.9 ? (1 - u / 0.9).toFixed(3) : 0); });
        // black smoke billows: thrown out by the blast, then left behind as the airliner flies on
        V.jPuffs.forEach((P) => { const a = u - P.d; if (a < 0) { P.e.setAttribute("opacity", 0); return; } const g = 1 - Math.exp(-a * 3); P.e.setAttribute("cx", f1(fx + Math.cos(P.a) * P.v * g - a * 650)); P.e.setAttribute("cy", f1(fy + Math.sin(P.a) * P.v * g * 0.6 - a * 30)); P.e.setAttribute("r", f1((50 + 140 * g) * P.s)); P.e.setAttribute("opacity", (Math.min(1, a * 5) * (1 - clamp((a - 1.2) / 3, 0, 1)) * 0.9).toFixed(3)); });
        V.jDeb.forEach((D) => { const x = fx + D.vx * u - u * 300, y = fy + D.vy * u + 700 * u * u, on2 = u < 2.6; D.g.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(D.w * u)})`); D.g.setAttribute("opacity", on2 ? 1 : 0);
          D.tail.forEach((c, j) => { const ta = u - j * 0.07; if (!on2 || ta < 0) { c.setAttribute("opacity", 0); return; } c.setAttribute("cx", f1(fx + D.vx * ta - ta * 300 - j * 10)); c.setAttribute("cy", f1(fy + D.vy * ta + 700 * ta * ta)); c.setAttribute("r", f1(10 + j * 6)); c.setAttribute("opacity", (0.6 * (1 - j / 6)).toFixed(3)); }); });
        // flames streaming from the torn wing root + a thick black smoke trail behind it
        const sa = clamp((u - 0.6) / 0.3, 0, 1);
        V.jStump.forEach((F, i) => { const k2 = [1.4, 1, 0.55][i], L = (260 + 50 * Math.sin(t * 21 + i) + 30 * Math.sin(t * 37)) * k2 * sa, h = 30 * k2; let d = `M300,${-150 - h}`; for (let j = 1; j <= 5; j++) { const x = 300 - (L * j) / 5, w = h * (1 - j / 5); d += ` Q${f1(x + 20)},${f1(-150 - w - 10 * Math.sin(t * 30 + j + i))} ${f1(x)},${f1(-150 - w * 0.4)}`; } d += ` Q${f1(300 - L * 0.5)},${f1(-150 + h * 0.8)} 300,${-150 + h} Z`; F.setAttribute("d", d); F.setAttribute("opacity", sa > 0.01 ? 1 : 0); });
        V.jStumpSmoke.forEach((c, i) => { const age = (t * 0.6 + i / 22) % 1, j = Math.sin(i * 2.1); c.setAttribute("cx", f1(160 - age * 2000 + 30 * j)); c.setAttribute("cy", f1(-150 - age * 160 + 40 * j * age)); c.setAttribute("r", f1(60 + age * 220)); c.setAttribute("opacity", (sa * Math.min(1, age * 8) * (1 - age) * 0.95).toFixed(3)); });
        // the airliner banks hard toward the lost wing and starts to roll over
        const roll = (B0.roll ?? 40) * smooth(clamp((u - 0.3) / 2.5, 0, 1)), c = Math.max(0.35, Math.cos(roll * D2R * 0.8));
        V.body.setAttribute("transform", V.body.getAttribute("transform") + ` rotate(${f1(roll * 0.18)},-83,-200) translate(0,-200) scale(1,${c.toFixed(3)}) translate(0,200)`);
      } else { V.jStump.forEach((F) => F.setAttribute("opacity", 0)); V.jStumpSmoke.forEach((c) => c.setAttribute("opacity", 0)); }
    }
    backSync();
  };

  // ---- OBJ airflow (H2-E022 rev 2, owner 2026-10-31 "the planes don't feel like they are flying"): the air rushing past an
  //   aircraft — soft cloud wisps and thin speed streaks sliding across the frame, and (puffs) big near cloud banks that sweep
  //   past in front. { type: "airflow", dir?: -1 (the air streams to the left = flying right), speed?: px/s (1500), angle?: deg
  //   (the stream's slope, + = going down; bank / climb), area?: [x0, y0, x1, y1] (default the frame), wisps?: 14, streaks?: 18,
  //   puffs?: 0, color?: "#ffffff", alpha?: 0.5, at?, until?, front?: true (over the planes; default behind them), seed? }
  OBJ.airflow = {
    make(g, o) {
      const gid = e22id("af"), defs = el("defs", {}, g), c = o.color || "#ffffff";
      const rg = el("radialGradient", { id: gid }, defs); [[0, c, 0.9], [0.55, c, 0.45], [1, c, 0]].forEach(([of, cc, a]) => el("stop", { offset: of, "stop-color": cc, "stop-opacity": a }, rg));
      const r = rng(hash("airflow" + (o.seed ?? "") + (o.dir ?? -1) + (o.front ? 1 : 0))), [x0, y0, x1, y1] = o.area || [0, 0, 1920, 1080];
      const E = { G: el("g", {}, g), items: [] };
      const add = (kind, n) => { for (let i = 0; i < n; i++) {
        const k = kind === "puff" ? 1.5 + r() * 0.5 : 0.55 + r() * 0.9, len = kind === "wisp" ? 160 + r() * 360 : kind === "streak" ? 80 + r() * 220 : 380 + r() * 420;
        const it = { kind, k, len, y: y0 + r() * (y1 - y0), ph: r(), a: kind === "streak" ? 0.25 + r() * 0.45 : kind === "wisp" ? 0.35 + r() * 0.55 : 0.75 + r() * 0.2 };
        if (kind === "streak") it.e = el("ellipse", { rx: f1(len / 2), ry: f1(1.3 + r() * 1.6), fill: `url(#${gid})` }, E.G);
        else if (kind === "wisp") it.e = el("ellipse", { rx: f1(len / 2), ry: f1(5 + r() * 16), fill: `url(#${gid})` }, E.G);
        else { it.e = el("g", {}, E.G); for (let j = 0; j < 5; j++) el("circle", { cx: f1((j - 2) * len * 0.18 + (r() - 0.5) * 40), cy: f1((r() - 0.5) * len * 0.22), r: f1(len * (0.22 + r() * 0.16)), fill: `url(#${gid})` }, it.e); }
        E.items.push(it); } };
      add("wisp", o.wisps ?? 14); add("streak", o.streaks ?? 18); add("puff", o.puffs ?? 0);
      E.box = [x0, y0, x1, y1];
      return E;
    },
    draw(E, o, t, on) {
      const live = on && t >= (o.at || 0) && t <= (o.until ?? 1e9);
      E.G.setAttribute("opacity", live ? (o.alpha ?? 0.8) : 0); if (!live) return;
      const [x0, y0, x1, y1] = E.box, W = x1 - x0, v = o.speed ?? 1500, dir = o.dir ?? -1, ang = (o.angle || 0) * D2R;
      E.G.setAttribute("transform", o.angle ? `rotate(${f1(o.angle)},${f1((x0 + x1) / 2)},${f1((y0 + y1) / 2)})` : "");
      for (const it of E.items) {
        const span = W + 2 * it.len, d = ((t - (o.at || 0)) * v * it.k + it.ph * span) % span, x = dir < 0 ? x1 + it.len - d : x0 - it.len + d;
        if (it.kind === "streak" || it.kind === "wisp") { it.e.setAttribute("cx", f1(x)); it.e.setAttribute("cy", f1(it.y)); }
        else it.e.setAttribute("transform", `translate(${f1(x)},${f1(it.y)})`);
        const edge = Math.min(1, (x - x0 + it.len) / (it.len * 1.2), (x1 + it.len - x) / (it.len * 1.2));
        it.e.setAttribute("opacity", (it.a * clamp(edge, 0, 1)).toFixed(3));
      }
      void ang;
    },
  };

  // ---- OBJ airliner_rear (H2-E022 rev 2): the airliner seen from straight behind, far ahead of the fighter's nose (the chase and
  //   the shot). { type: "airliner_rear", x, y, span (px wingspan, 520), roll?: [[t, deg]] (+ = right wing down), moves?: [{ at,
  //   dur, to: [x, y], span?, ease? }] (span grows as it comes closer), tail?, lights?: true (nav lights + beacon), fire?: [[t0,
  //   t1]] (its LEFT engine — screen left — burns and trails black smoke towards us), hit?: t (flash + burst on that engine),
  //   breakup?: t (the left wing folds up and tears away, the airliner rolls left), front? }
  OBJ.airliner_rear = {
    make(g, o) {
      const gid = e22id("ar"), defs = el("defs", {}, g);
      const sg = el("radialGradient", { id: gid + "s" }, defs); [[0, "#1d1d1f", 0.85], [0.55, "#2a2a2c", 0.5], [1, "#2a2a2c", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, sg));
      const fg = el("linearGradient", { id: gid + "f", x1: 0, y1: 0, x2: 0, y2: 1 }, defs); [[0, "#ffffff", 1], [0.6, "#e9ebe8", 1], [1, "#b9bec2", 1]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, fg));
      const E = { smoke: Array.from({ length: 22 }, () => el("circle", { fill: `url(#${gid}s)`, opacity: 0 }, g)), G: el("g", {}, g), nav: [] }, nv = o.tail || "#1d2a44";
      const P2 = (d, fill, w, par) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 0.012, "stroke-linejoin": "round" }, par || E.G);
      // units: wingspan = 2 (tips at x = ±1), fuselage radius 0.085; the whole group is scaled by span / 2
      E.wingR = el("g", {}, E.G); E.wingL = el("g", {}, E.G);
      for (const [W, sd] of [[E.wingR, 1], [E.wingL, -1]]) {
        P2(`M${0.06 * sd},0.0 L${1.0 * sd},-0.075 L${1.0 * sd},-0.06 L${0.07 * sd},0.045 Z`, "#dfe2e0", 0.012, W);
        P2(`M${0.97 * sd},-0.07 L${1.0 * sd},-0.17 L${1.012 * sd},-0.165 L${1.0 * sd},-0.062 Z`, nv, 0.008, W);
        P2(`M${0.31 * sd},0.02 L${0.35 * sd},0.02 L${0.35 * sd},0.07 L${0.31 * sd},0.07 Z`, "#c9ccc9", 0.008, W);
        el("circle", { cx: 0.33 * sd, cy: 0.1, r: 0.058, fill: "#d9dcdf", stroke: INK, "stroke-width": 0.012 }, W);
        el("circle", { cx: 0.33 * sd, cy: 0.1, r: 0.036, fill: "#7d848b", stroke: INK, "stroke-width": 0.008 }, W);
        el("circle", { cx: 0.33 * sd, cy: 0.1, r: 0.017, fill: "#2b2f33" }, W);
        E.nav.push(el("circle", { cx: 1.0 * sd, cy: -0.068, r: 0.014, fill: sd < 0 ? "#ff3b2f" : "#3bff7a" }, W));
      }
      P2("M-0.36,-0.05 L0.36,-0.05 L0.36,-0.035 L0,-0.02 L-0.36,-0.035 Z", "#dfe2e0", 0.01);
      P2("M-0.022,-0.07 L-0.01,-0.36 L0.01,-0.36 L0.022,-0.07 Z", nv, 0.01);
      el("circle", { cx: 0, cy: 0, r: 0.086, fill: `url(#${gid}f)`, stroke: INK, "stroke-width": 0.014 }, E.G);
      el("path", { d: "M-0.083,0.018 A0.086,0.086 0 0,0 0.083,0.018", fill: "none", stroke: nv, "stroke-width": 0.012 }, E.G);
      el("circle", { cx: 0, cy: 0.012, r: 0.016, fill: "#3a3f44" }, E.G);
      E.beacon = el("circle", { cx: 0, cy: -0.09, r: 0.014, fill: "#ff3b2f" }, E.G);
      E.fire = el("g", { opacity: 0 }, E.wingL); E.fl = ["#ff7a1a", "#ffd36a"].map((c) => el("ellipse", { cx: -0.33, cy: 0.1, fill: c, opacity: 0.95 }, E.fire));
      E.flash = el("circle", { cx: -0.33, cy: 0.1, r: 0.1, fill: "#fff6d6", opacity: 0 }, E.G); E.ball = el("circle", { cx: -0.33, cy: 0.1, fill: "#ffb12a", opacity: 0 }, E.G);
      E.deb = Array.from({ length: 10 }, (_, i) => el("path", { d: `M0,0 L${0.03 + (i % 3) * 0.015},-0.01 L${0.02 + (i % 2) * 0.02},0.03 Z`, fill: i % 3 ? "#e9e9e4" : "#3a3f44", stroke: INK, "stroke-width": 0.006, opacity: 0 }, E.G));
      return E;
    },
    draw(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) { E.smoke.forEach((c) => c.setAttribute("opacity", 0)); return; }
      let x = o.x, y = o.y, span = o.span || 520;
      for (const m of o.moves || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (m.span) span = lerp(span, m.span, u); if (u < 1) break; }
      const k = span / 2, brk = o.breakup != null ? t - o.breakup : -1;
      const roll = keyAt(o.roll, t, 0) + (brk > 0 ? -70 * smooth(clamp(brk / 2.2, 0, 1)) : 0) + 1.2 * Math.sin(t * 1.3);
      y += brk > 0 ? brk * brk * 60 * (k / 100) : 0;
      E.G.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(roll)}) scale(${k.toFixed(3)})`);
      E.beacon.setAttribute("opacity", o.lights === false || (t * 1.1) % 1 > 0.15 ? 0 : 1);
      E.nav.forEach((n) => n.setAttribute("opacity", o.lights === false ? 0 : 1));
      if (brk > 0) { const fold = smooth(clamp(brk / 0.6, 0, 1)), off = Math.max(0, brk - 0.7); E.wingL.setAttribute("transform", `translate(${(-off * 0.9).toFixed(3)},${(off * off * 1.4).toFixed(3)}) rotate(${f1(70 * fold + off * 200)},-0.07,0.02)`); E.wingL.setAttribute("opacity", off > 2 ? 0 : 1); }
      else E.wingL.setAttribute("transform", "");
      const fireA = rangeAmt(o.fire, t, 0.2, 0.6); E.fire.setAttribute("opacity", fireA > 0.01 ? 1 : 0);
      E.fl.forEach((F, i) => { const kk = i ? 0.6 : 1, fl = 1 + 0.25 * Math.sin(t * 31 + i); F.setAttribute("rx", (0.07 * kk * fl).toFixed(4)); F.setAttribute("ry", (0.06 * kk * fl).toFixed(4)); });
      // black smoke streaming back from the burning engine towards the camera (puffs grow and fall away to the lower left)
      const ex = x - 0.33 * k * Math.cos(roll * D2R), ey = y - 0.33 * k * Math.sin(roll * D2R) + 0.1 * k;
      E.smoke.forEach((c, i) => { const age = (t * 0.7 + i / 22) % 1, a = fireA * Math.min(1, age * 6) * (1 - age); c.setAttribute("cx", f1(ex - age * age * 900 * (k / 260))); c.setAttribute("cy", f1(ey + age * age * 700 * (k / 260))); c.setAttribute("r", f1((0.06 + age * age * 1.6) * k)); c.setAttribute("opacity", a.toFixed(3)); });
      const h = o.hit != null ? t - o.hit : -1;
      E.flash.setAttribute("opacity", h >= 0 && h < 0.25 ? (1 - h / 0.25).toFixed(3) : 0); E.flash.setAttribute("r", Math.max(0.01, 0.08 + h * 1.2).toFixed(4));
      E.ball.setAttribute("opacity", h >= 0 && h < 0.7 ? (0.9 * (1 - h / 0.7)).toFixed(3) : 0); E.ball.setAttribute("r", (0.05 + 0.3 * clamp(h / 0.3, 0, 1)).toFixed(4));
      E.deb.forEach((d, i) => { if (h < 0 || h > 2.5) { d.setAttribute("opacity", 0); return; } const a = i * 0.63, v = 0.4 + (i % 4) * 0.2; d.setAttribute("transform", `translate(${(-0.33 + Math.cos(a) * v * h).toFixed(4)},${(0.1 + Math.sin(a) * v * h + h * h * 0.5).toFixed(4)}) rotate(${f1(h * 400 * (i % 2 ? 1 : -1))})`); d.setAttribute("opacity", 1); });
    },
  };
  // ---- OBJ missile_pov (H2-E022 rev 2): a missile seen from behind as it leaves the fighter and races away to its target, in
  //   perspective (fast near the camera, shrinking as it closes on the target), its motor a white-hot star, a white smoke trail
  //   that stays where it passed. { type: "missile_pov", from: [x, y] (where it appears: just below the nose), to: [x, y] (the
  //   target on screen), at, dur? (1.3), curve?: px (sideways bow of the path, 60), size?: px near (34), far?: px (4), boom?: true }
  OBJ.missile_pov = {
    make(g, o) {
      const gid = e22id("mp"), defs = el("defs", {}, g), rg = el("radialGradient", { id: gid }, defs);
      [[0, "#ffffff", 0.95], [0.6, "#f2f1ec", 0.6], [1, "#f2f1ec", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rg));
      const hg = el("radialGradient", { id: gid + "h" }, defs); [[0, "#fffbe6", 1], [0.35, "#ffd36a", 0.8], [1, "#ff8a2a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, hg));
      const E = { trail: Array.from({ length: 60 }, () => el("circle", { fill: `url(#${gid})`, opacity: 0 }, g)), body: el("g", {}, g) };
      E.fins = el("path", { fill: "none", stroke: "#3a3f44", "stroke-linecap": "round" }, E.body); E.bodyC = el("circle", { fill: "#e9e9e4", stroke: INK }, E.body);
      E.halo = el("circle", { fill: `url(#${gid}h)` }, E.body); E.core = el("circle", { fill: "#ffffff" }, E.body); E.flash = el("circle", { fill: "#fff6d6", opacity: 0 }, g);
      return E;
    },
    draw(E, o, t, on) {
      const a = o.at || 0, dur = o.dur || 1.3, size = o.size || 34, Z = size / (o.far || 4), cv = o.curve ?? 60;
      const pos = (u) => { const zz = 1 + (Z - 1) * Math.pow(clamp(u, 0, 1), 1.6), w = (1 - 1 / zz) / (1 - 1 / Z), [x0, y0] = o.from, [x1, y1] = o.to, nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1, b = Math.sin(w * Math.PI) * cv; return { x: lerp(x0, x1, w) + (nx / nl) * b, y: lerp(y0, y1, w) + (ny / nl) * b, sz: size / zz }; };
      const u = (t - a) / dur, flying = on && u >= 0 && u < 1;
      E.body.setAttribute("opacity", flying ? 1 : 0);
      if (flying) {
        const p = pos(u), r = p.sz, fl = 1 + 0.2 * Math.sin(t * 60);
        E.bodyC.setAttribute("cx", f1(p.x)); E.bodyC.setAttribute("cy", f1(p.y)); E.bodyC.setAttribute("r", f1(r * 0.55)); E.bodyC.setAttribute("stroke-width", f1(Math.max(0.6, r * 0.1)));
        E.fins.setAttribute("d", `M${f1(p.x - r)},${f1(p.y)} L${f1(p.x + r)},${f1(p.y)} M${f1(p.x)},${f1(p.y - r)} L${f1(p.x)},${f1(p.y + r)}`); E.fins.setAttribute("stroke-width", f1(Math.max(0.8, r * 0.16)));
        E.halo.setAttribute("cx", f1(p.x)); E.halo.setAttribute("cy", f1(p.y)); E.halo.setAttribute("r", f1(r * 1.6 * fl));
        E.core.setAttribute("cx", f1(p.x)); E.core.setAttribute("cy", f1(p.y)); E.core.setAttribute("r", f1(r * 0.32 * fl));
      }
      // trail: puffs laid where it passed, each sized by its distance, then swelling and fading
      const N = E.trail.length;
      E.trail.forEach((c, i) => { const v = (i + 0.5) / N, age = t - (a + v * dur); if (!on || age < 0 || age > 5) { c.setAttribute("opacity", 0); return; } const p = pos(v); c.setAttribute("cx", f1(p.x + Math.sin(i * 1.7) * age * 6)); c.setAttribute("cy", f1(p.y + age * 4)); c.setAttribute("r", f1(p.sz * (0.7 + age * 0.5))); c.setAttribute("opacity", (0.8 * Math.min(1, age * 10) * (1 - age / 5)).toFixed(3)); });
      const b = t - (a + dur); E.flash.setAttribute("opacity", on && o.boom !== false && b >= 0 && b < 0.3 ? (1 - b / 0.3).toFixed(3) : 0); E.flash.setAttribute("cx", f1(o.to[0])); E.flash.setAttribute("cy", f1(o.to[1])); E.flash.setAttribute("r", f1(10 + 160 * Math.max(0, b)));
    },
  };
  // ---- OBJ contrail (H2-E022 rev 2): a white vapour trail streaming from an aircraft — puffs left where the vehicle's point
  //   `pt` (rig units, default its exhaust) has been, ageing and fading. { type: "contrail", follow: "<vehicle id>", pt?: [x, y],
  //   life?: s (3), width?: px (14), stretch?: px/s (260: the air carries the older puffs back, so the trail streams out long behind
  //   even when the camera tracks the jet), color?, alpha? (0.7) }
  OBJ.contrail = {
    make(g, o) { const gid = e22id("ct"), rg = el("radialGradient", { id: gid }, el("defs", {}, g)); [[0, o.color || "#ffffff", 0.9], [1, o.color || "#ffffff", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rg)); return { P: Array.from({ length: 48 }, () => el("ellipse", { fill: `url(#${gid})`, opacity: 0 }, g)) }; },
    draw(E, o, t, on) {
      const ob = CUR && CUR.objs.find((q) => q.o.id === o.follow); if (!on || !ob) { E.P.forEach((p) => p.setAttribute("opacity", 0)); return; }
      const v = ob.o, M = VEH[v.kind] || {}, pt = o.pt || M.exhaust || [0, 0], life = o.life ?? 3, N = E.P.length;
      E.P.forEach((p, i) => { const age = (i / N) * life, tt = t - age; if (tt < 0) { p.setAttribute("opacity", 0); return; } const [vx, vy] = tractorAt(v, tt), s2 = v.s || scaleAt(CUR.plate, vy, M13() ? vx : undefined), f = v.face || 1, x = vx + f * pt[0] * s2 - f * age * (o.stretch ?? 260), y = vy + pt[1] * s2, w = (o.width ?? 14) * (1 + age * 1.4) * Math.min(1, 0.25 + age * 2); p.setAttribute("cx", f1(x)); p.setAttribute("cy", f1(y + age * 6)); p.setAttribute("rx", f1(w * 1.6)); p.setAttribute("ry", f1(w * 0.5)); p.setAttribute("opacity", ((o.alpha ?? 0.7) * (1 - age / life)).toFixed(3)); });
    },
  };

  // ---- OBJ missile (stage space): { type: "missile", from: [x, y], to: [x, y], at, dur (1.2), s? (px per rig unit, 0.5), ease?
  //   ("in": accelerating), trail?: s (lingers, 4), boom?: false, front?: true } — a white missile (≈ 3.7 m = 205 units) with a bright
  //   motor flame, a puffy white smoke trail that lingers and fades, and on arrival a flash + cartoon burst (no gore)
  OBJ.missile = {
    make(g, o) {
      const gid = e22id("ms"), defs = el("defs", {}, g), rgW = el("radialGradient", { id: gid + "w" }, defs), rgS = el("radialGradient", { id: gid + "s" }, defs);
      [[0, "#ffffff", 0.95], [0.6, "#f4f4f0", 0.7], [1, "#f4f4f0", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rgW));
      [[0, "#4a4a4e", 0.9], [0.6, "#5a5a5e", 0.5], [1, "#5a5a5e", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rgS));
      const E = { trail: Array.from({ length: 110 }, () => el("circle", { fill: `url(#${gid}w)`, opacity: 0 }, g)), g: el("g", {}, g) };
      E.flame = el("path", { fill: "#ffd36a", stroke: "#ff8a2a", "stroke-width": 2 }, E.g); E.glow = el("circle", { cx: -10, cy: 0, r: 22, fill: "#fff1b0", opacity: 0.6 }, E.g);
      missileShape(E.g, 205, 2.2);
      E.flash = el("circle", { fill: "#fff6d6", opacity: 0 }, g); E.ball = el("circle", { fill: "#ffb12a", opacity: 0 }, g); E.smk = el("circle", { fill: `url(#${gid}s)`, opacity: 0 }, g);
      E.star = el("path", { fill: "none", stroke: "#fff1b0", "stroke-width": 6, "stroke-linecap": "round", opacity: 0 }, g);
      return E;
    },
    draw(E, o, t, on) {
      const a = o.at || 0, dur = o.dur || 1.2, u = clamp((t - a) / dur, 0, 1), s = o.s || 0.5, ez = EASE[o.ease || "in"] || EASE.in, life = o.trail ?? 4;
      const [x0, y0] = o.from, [x1, y1] = o.to, ang = Math.atan2(y1 - y0, x1 - x0), at = (v) => [lerp(x0, x1, v), lerp(y0, y1, v)];
      const flying = on && t >= a && u < 1, p = at(ez(u));
      E.g.setAttribute("opacity", flying ? 1 : 0);
      if (flying) { E.g.setAttribute("transform", `translate(${f1(p[0])},${f1(p[1])}) rotate(${f1(ang / D2R)}) scale(${s.toFixed(3)}) translate(-205,0)`); E.flame.setAttribute("d", `M-5,-6 L${f1(-40 - 14 * Math.sin(t * 60))},0 L-5,6 Z`); }
      // trail: puffs where the missile has been, each ageing from the moment it passed
      const N = E.trail.length, tl = Math.hypot(x1 - x0, y1 - y0);
      E.trail.forEach((c, i) => {
        const v = (i + 0.5) / N; let tp = null; // the time the missile passed fraction v of the path
        for (let lo = 0, hi = 1, k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (ez(m) < v) lo = m; else hi = m; tp = a + ((lo + hi) / 2) * dur; }
        const age = t - tp;
        if (!on || age < 0 || age > life) { c.setAttribute("opacity", 0); return; }
        const q = at(v), wob = Math.sin(i * 1.7) * Math.min(1, age) * 10 * s;
        c.setAttribute("cx", f1(q[0] - Math.sin(ang) * wob)); c.setAttribute("cy", f1(q[1] + Math.cos(ang) * wob - age * 6 * s));
        c.setAttribute("r", f1((16 + 40 * Math.sqrt(age / life) + 5 * (i % 3)) * s * (tl > 0 ? 1 : 0))); c.setAttribute("opacity", (0.9 * (1 - age / life)).toFixed(3));
      });
      // arrival: flash, fireball, star, smoke
      const b = Math.max(0, t - (a + dur)), boom = on && o.boom !== false && t >= a + dur && b < 2.4, k = s * 2;
      E.flash.setAttribute("opacity", boom && b < 0.2 ? (1 - b / 0.2).toFixed(3) : 0); E.flash.setAttribute("cx", f1(x1)); E.flash.setAttribute("cy", f1(y1)); E.flash.setAttribute("r", f1((60 + 160 * b) * k));
      E.ball.setAttribute("opacity", boom && b < 0.6 ? (0.9 * (1 - b / 0.6)).toFixed(3) : 0); E.ball.setAttribute("cx", f1(x1)); E.ball.setAttribute("cy", f1(y1)); E.ball.setAttribute("r", f1((30 + 120 * Math.min(1, b / 0.3)) * k));
      E.smk.setAttribute("opacity", boom ? (0.65 * Math.min(1, b / 0.3) * (1 - b / 2.4)).toFixed(3) : 0); E.smk.setAttribute("cx", f1(x1)); E.smk.setAttribute("cy", f1(y1 - 30 * b * k)); E.smk.setAttribute("r", f1((40 + 110 * Math.min(1, b / 1.2)) * k));
      if (boom && b < 0.35) { let d = ""; for (let i = 0; i < 10; i++) { const aa = i * 0.628 + 0.2, r0 = (40 + 260 * b) * k, r1 = r0 + 60 * k; d += `M${f1(x1 + Math.cos(aa) * r0)},${f1(y1 + Math.sin(aa) * r0)} L${f1(x1 + Math.cos(aa) * r1)},${f1(y1 + Math.sin(aa) * r1)} `; } E.star.setAttribute("d", d); E.star.setAttribute("stroke-width", f1(6 * k)); E.star.setAttribute("opacity", (1 - b / 0.35).toFixed(3)); }
      else E.star.setAttribute("opacity", 0);
    },
  };

  // ---- VEH crash_truck: the airport crash tender (ARFF, 6 × 6, ≈ 12 m = 680 × 216 units): yellow-green lower body, white upper,
  //   big windscreen cab (seats driver / passenger / middle, heads in the glass), roof water cannon, roll-shutter lockers, ladder on
  //   the roof, a red fire axe on the side (`axe: false` = the empty bracket), rear tap, `beacon` (amber + red roof lights flash),
  //   `siren: [[t0, t1]]` (sound rings from the light bar), `lights`, `run`, `moves`, `face`
  VEH.crash_truck = { L: 690, color: "#d9df3a", wheels: [[-236, 38], [-128, 38], [196, 38]], glassFill: "#9fc2d0", glassAlpha: 0.3,
    seats: { driver: [292, -84], passenger: [262, -84], middle: [192, -84] }, seatPose: { middle: "sit_chair" },
    body: "M-336,-56 L-336,-192 Q-336,-200 -326,-200 L150,-200 L150,-206 L292,-206 Q318,-204 326,-186 L340,-104 Q344,-86 342,-56 Z",
    glass: "M232,-196 L292,-196 Q312,-194 318,-178 L330,-112 L232,-112 Z M164,-196 L224,-196 L224,-112 L164,-112 Z",
    extra: [["M-346,-60 L352,-60 L352,-40 L-346,-40 Z", "#2b2f33"], ["M-282,-50 A46,46 0 0,1 -190,-50 Z M-174,-50 A46,46 0 0,1 -82,-50 Z M150,-50 A46,46 0 0,1 242,-50 Z", "#1c1e20"]],
    light: [338, -82], exhaust: [-330, -44],
    make(V, o) {
      const B = V.body, col = o.color || this.color, up = o.upper || "#f2f2ee", lw = 2;
      const P2 = (d, fill, w, parent) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? lw, "stroke-linejoin": "round", "stroke-linecap": "round" }, parent || B);
      const cid = e22id("ct"), cp = el("clipPath", { id: cid }, el("defs", {}, B)); el("path", { d: this.body + " " + this.glass, "clip-rule": "evenodd" }, cp);
      const paint = el("g", { "clip-path": `url(#${cid})` }, B);
      el("path", { d: "M-360,-220 L360,-220 L360,-132 L-360,-132 Z", fill: up }, paint);
      el("path", { d: "M-360,-134 L360,-134 L360,-128 L-360,-128 Z", fill: shadeHex(col, 0.82) }, paint);
      el("path", { d: "M-360,-76 L360,-76 L360,-56 L-360,-56 Z", fill: shadeHex(col, 0.84) }, paint);
      el("path", { d: "M-360,-220 L360,-220 L360,-198 L-360,-198 Z", fill: "#ffffff", opacity: 0.5 }, paint);
      P2(this.body + " " + this.glass, "none", 3).setAttribute("fill-rule", "evenodd");
      // roll-shutter lockers (lower body) and upper lockers over the rear wheels
      for (const [a, b, y0, y1] of [[-74, -6, -126, -66], [4, 72, -126, -66], [82, 144, -126, -66], [-326, -250, -126, -100], [-240, -176, -126, -100], [-326, -176, -196, -138], [-166, -84, -196, -138]]) {
        const up2 = y1 < -130, f = up2 ? shadeHex(up, 0.93) : shadeHex(col, 0.93);
        P2(`M${a},${y0} L${b},${y0} L${b},${y1} L${a},${y1} Z`, f, 1.6);
        let d = ""; for (let y = y0 + 7; y < y1 - 3; y += 7) d += `M${a + 3},${y} L${b - 3},${y} `;
        el("path", { d, stroke: shadeHex(f, 0.84), "stroke-width": 1, fill: "none" }, B);
        el("path", { d: `M${(a + b) / 2 - 8},${y1 - 4} L${(a + b) / 2 + 8},${y1 - 4}`, stroke: "#3a3f44", "stroke-width": 2.4, "stroke-linecap": "round" }, B);
      }
      // cab: door seams + handles, mirror, step, windscreen wiper
      el("path", { d: "M228,-204 L228,-60 M156,-200 L156,-60 M232,-108 L334,-108", fill: "none", stroke: shadeHex(col, 0.62), "stroke-width": 1.8 }, B);
      el("path", { d: "M240,-100 L254,-100 M168,-100 L182,-100", stroke: "#3a3f44", "stroke-width": 3, "stroke-linecap": "round" }, B);
      P2("M338,-176 L354,-182 L356,-160 L344,-158 Z", "#2b2f33", 1.6); el("path", { d: "M326,-176 L338,-176", stroke: INK, "stroke-width": 2.4 }, B);
      P2("M236,-60 L300,-60 L300,-52 L236,-52 Z", "#5b6168", 1.4);
      el("path", { d: "M300,-114 L318,-176", stroke: "#2b2f33", "stroke-width": 2, opacity: 0.8 }, B);
      // glass glints
      el("path", { d: "M244,-190 L262,-190 L240,-130 L236,-140 Z M172,-190 L186,-190 L168,-140 L166,-150 Z", fill: "#ffffff", opacity: 0.25 }, B);
      // the ladder on the roof (two rails, rungs) and its brackets
      P2("M-300,-200 L-296,-210 L-290,-210 L-290,-200 Z M60,-200 L64,-210 L70,-210 L70,-200 Z", "#5b6168", 1.2);
      let lad = "M-320,-214 L100,-214 M-320,-208 L100,-208"; for (let x = -312; x < 100; x += 18) lad += ` M${x},-214 L${x},-208`;
      el("path", { d: lad, stroke: INK, "stroke-width": 4, fill: "none" }, B); el("path", { d: lad, stroke: "#c9ced2", "stroke-width": 2, fill: "none" }, B);
      // roof water cannon: turret + barrel + nozzle
      P2("M250,-206 L304,-206 L298,-218 L256,-218 Z", "#5b6168", 1.8);
      el("path", { d: "M278,-222 L372,-242", stroke: INK, "stroke-width": 11, "stroke-linecap": "round" }, B); el("path", { d: "M278,-222 L372,-242", stroke: "#d8dbde", "stroke-width": 6.4, "stroke-linecap": "round" }, B);
      P2("M368,-248 L384,-251 L386,-234 L372,-232 Z", "#3a3f44", 1.6); el("circle", { cx: 278, cy: -222, r: 7, fill: "#8e959b", stroke: INK, "stroke-width": 1.8 }, B);
      // fire axe in its bracket (red head + handle), or the empty clips
      P2("M-252,-176 L-246,-176 L-246,-158 L-252,-158 Z M-196,-176 L-190,-176 L-190,-158 L-196,-158 Z", "#3a3f44", 1.2);
      if (o.axe !== false) {
        el("path", { d: "M-262,-167 L-170,-167", stroke: INK, "stroke-width": 6, "stroke-linecap": "round" }, B); el("path", { d: "M-262,-167 L-170,-167", stroke: "#c8322a", "stroke-width": 3.4, "stroke-linecap": "round" }, B);
        P2("M-176,-182 L-158,-182 Q-150,-176 -150,-167 Q-150,-158 -158,-152 L-176,-152 Z", "#c8322a", 1.8);
        el("path", { d: "M-152,-178 Q-146,-167 -152,-156", stroke: "#e9eef2", "stroke-width": 2.4, fill: "none" }, B);
        P2("M-176,-176 L-184,-170 L-184,-164 L-176,-158 Z", "#c8322a", 1.4);
      } else el("path", { d: "M-262,-167 L-150,-167", stroke: shadeHex(up, 0.8), "stroke-width": 3, "stroke-dasharray": "6 4" }, B);
      // rear tap (brass) and tail light
      P2("M-346,-94 L-360,-94 L-360,-82 L-346,-82 Z", "#c9a44a", 1.4); P2("M-364,-96 L-358,-96 L-358,-80 L-364,-80 Z", "#9a7a2a", 1.2);
      P2("M-338,-120 L-332,-120 L-332,-102 L-338,-102 Z", "#c8322a", 1);
      // roof lights: amber (cab front, rear) + red light bar
      V.ctL = [[180, -206, "#f2a23a", "#ffcf6a"], [300, -208, "#c8322a", "#ff5a4a"], [-322, -200, "#f2a23a", "#ffcf6a"]].map(([x, y, c, hc], i) => ({ halo: el("circle", { cx: x, cy: y - 6, r: 34, fill: hc, opacity: 0 }, B), lamp: P2(`M${x - 11},${y} L${x - 8},${y - 11} L${x + 8},${y - 11} L${x + 11},${y} Z`, c, 1.6), c, hc, i }));
      V.ctRings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, B));
      // the cab inside (back layer): pale walls, seat backs
      V.back = el("g", {}, null); V.backIn = el("g", {}, V.back);
      el("path", { d: "M160,-198 L310,-198 L326,-110 L160,-110 Z", fill: "#b6c0c6" }, V.backIn);
      for (const sx of [292, 262, 192]) el("path", { d: `M${sx - 28},${-84 - 30} L${sx - 26},${-84 - 78} L${sx - 12},${-84 - 78} L${sx - 12},${-84 - 30} Z`, fill: "#3a3f44" }, V.backIn);
    },
    draw(V, o, t, k) {
      V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0); V.backIn.setAttribute("transform", `translate(0,${k.vib.toFixed(2)})`);
      const bon = o.beacon === true || inRanges(o.beacon, t);
      V.ctL.forEach((L) => { const lit = bon && Math.sin(t * 11 + L.i * 2.1) > 0.3; L.lamp.setAttribute("fill", lit ? L.hc : L.c); L.halo.setAttribute("opacity", lit ? 0.4 : 0); });
      const sir = inRanges(o.siren, t);
      V.ctRings.forEach((e, i) => { const side = i % 2 ? 1 : -1, age = ((t * 1.4 + Math.floor(i / 2) / 3) % 1), r = 30 + 120 * age; e.setAttribute("d", `M${f1(300 + side * r * 0.5)},${f1(-214 - r * 0.8)} Q${f1(300 + side * r * 1.1)},${f1(-214)} ${f1(300 + side * r * 0.5)},${f1(-214 + r * 0.8)}`); e.setAttribute("opacity", sir ? (0.85 * (1 - age)).toFixed(3) : 0); });
    },
  };

  // ---- VEH bowser: an aircraft fuel bowser lorry (≈ 10 m = 560 × 176 units): cab (`color`, default blue) + a long silver-white
  //   cylindrical tank (`tank`), walkway rail and manholes on top, hose reel cabinet at the back, seat driver
  VEH.bowser = { L: 580, color: "#2f5fa0", wheels: [[-200, 27], [-136, 27], [206, 27]], glassFill: "#9fc2d0", glassAlpha: 0.35,
    seats: { driver: [214, -64] },
    body: "M150,-46 L150,-170 L236,-170 Q254,-168 260,-150 L272,-98 Q278,-88 276,-46 Z",
    glass: "M168,-160 L232,-160 Q246,-158 250,-146 L260,-104 L168,-104 Z",
    extra: [["M-300,-62 L152,-62 L152,-42 L-300,-42 Z", "#2b2f33"], ["M-232,-46 A32,32 0 0,1 -168,-46 Z M-168,-46 A32,32 0 0,1 -104,-46 Z M174,-46 A32,32 0 0,1 238,-46 Z", "#1c1e20"],
      ["M262,-60 L280,-60 L280,-44 L262,-44 Z", "#3a3f44"], ["M160,-100 L174,-100 L174,-96 L160,-96 Z", "#d9dcdf"]],
    light: [272, -70], exhaust: [146, -170],
    make(V, o) {
      const B = V.body, tc = o.tank || "#e3e6ea";
      const P2 = (d, fill, w, parent) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, parent || B);
      const TANK = "M-252,-62 C-282,-62 -286,-176 -252,-176 L126,-176 C148,-176 148,-62 126,-62 Z";
      const tg = el("g", {}, null); B.insertBefore(tg, B.firstChild);
      P2(TANK, tc, 3, tg);
      const cid = e22id("bw"), cp = el("clipPath", { id: cid }, el("defs", {}, tg)); el("path", { d: TANK }, cp);
      const paint = el("g", { "clip-path": `url(#${cid})` }, tg);
      el("path", { d: "M-300,-170 L160,-170 L160,-150 L-300,-150 Z", fill: "#ffffff", opacity: 0.7 }, paint);
      el("path", { d: "M-300,-92 L160,-92 L160,-60 L-300,-60 Z", fill: shadeHex(tc, 0.82) }, paint);
      el("path", { d: "M-150,-176 L-150,-62 M-30,-176 L-30,-62 M90,-176 L90,-62", stroke: shadeHex(tc, 0.75), "stroke-width": 2 }, paint);
      P2(TANK, "none", 3, tg);
      P2("M-200,-176 L-200,-184 L-170,-184 L-170,-176 Z M-60,-176 L-60,-184 L-30,-184 L-30,-176 Z M60,-176 L60,-184 L90,-184 L90,-176 Z", "#9aa1a7", 1.6, tg);
      el("path", { d: "M-240,-196 L120,-196 M-240,-196 L-240,-176 M-120,-196 L-120,-176 M0,-196 L0,-176 M120,-196 L120,-176", stroke: INK, "stroke-width": 3.6, fill: "none" }, tg);
      el("path", { d: "M-240,-196 L120,-196", stroke: "#e9c23a", "stroke-width": 1.6, fill: "none" }, tg);
      // hose reel cabinet with the black hose coiled on its drum, ladder up the back
      P2("M-304,-118 L-262,-118 L-262,-50 L-304,-50 Z", "#9aa1a7", 2.2, tg);
      el("circle", { cx: -283, cy: -84, r: 17, fill: "#1b1c1e", stroke: INK, "stroke-width": 2 }, tg);
      el("path", { d: "M-283,-101 a17,17 0 1,0 0.1,0 M-283,-95 a11,11 0 1,0 0.1,0 M-283,-89 a5,5 0 1,0 0.1,0", fill: "none", stroke: "#3a3d40", "stroke-width": 1.6 }, tg);
      el("path", { d: "M-283,-67 Q-290,-56 -300,-54", stroke: "#1b1c1e", "stroke-width": 4, fill: "none" }, tg);
      let lad = "M-270,-176 L-270,-118 M-258,-176 L-258,-118"; for (let y = -170; y < -118; y += 10) lad += ` M-270,${y} L-258,${y}`;
      el("path", { d: lad, stroke: "#5b6166", "stroke-width": 2.2, fill: "none" }, tg);
      // cab details
      el("path", { d: "M160,-160 L160,-50 M262,-106 L272,-98", stroke: shadeHex(o.color || this.color, 0.62), "stroke-width": 1.8, fill: "none" }, B);
      P2("M270,-150 L284,-154 L285,-136 L274,-134 Z", "#2b2f33", 1.4);
      el("path", { d: "M176,-154 L190,-154 L172,-112 L170,-120 Z", fill: "#ffffff", opacity: 0.25 }, B);
      V.back = el("g", {}, null); V.backIn = el("g", {}, V.back);
      el("path", { d: "M160,-162 L248,-162 L262,-104 L160,-104 Z", fill: "#b6c0c6" }, V.backIn);
    },
    draw(V, o, t, k) { V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0); V.backIn.setAttribute("transform", `translate(0,${k.vib.toFixed(2)})`); },
  };

  // ---- VEH tug: a small low electric aircraft tow tractor (≈ 3 m = 170 × 70 units + roll bar), yellow, open seat `driver`;
  //   `bar: true` = the tow bar back to its eye (M.hitch = [-268, -14] rig units: a fighter with `tow: "<tug id>"` rides on it)
  VEH.tug = { L: 180, color: "#f2c230", wheels: [[-48, 16], [50, 16]], glass: "", glassAlpha: 0, seats: { driver: [-40, -20] }, front: ["driver"],
    hitch: [-268, -14], body: "M-82,-14 L-82,-46 L-44,-48 L-38,-56 L30,-56 L62,-44 L86,-38 L86,-14 Z",
    extra: [["M-86,-26 L90,-26 L90,-14 L-86,-14 Z", "#2b2f33"], ["M-66,-14 A18,18 0 0,1 -30,-14 Z M32,-14 A18,18 0 0,1 68,-14 Z", "#1c1e20"]],
    light: [84, -36], exhaust: [-82, -30],
    make(V, o) {
      const B = V.body, P2 = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, B);
      el("path", { d: "M36,-50 L80,-40 M40,-44 L80,-34", stroke: shadeHex(o.color || this.color, 0.7), "stroke-width": 1.6 }, B); // bonnet vents
      const rb = "M-70,-46 L-66,-132 L-8,-132 L-4,-56"; el("path", { d: rb, stroke: INK, "stroke-width": 7, fill: "none", "stroke-linejoin": "round" }, B); el("path", { d: rb, stroke: "#3b3f44", "stroke-width": 3.6, fill: "none", "stroke-linejoin": "round" }, B);
      P2("M-62,-46 L-20,-46 L-20,-40 L-62,-40 Z", "#2b2f33", 1.4); P2("M-66,-46 L-62,-84 L-54,-84 L-56,-46 Z", "#2b2f33", 1.4);
      el("path", { d: "M14,-56 L2,-88", stroke: INK, "stroke-width": 3.4 }, B); el("ellipse", { cx: 0, cy: -90, rx: 10, ry: 3.2, fill: "none", stroke: INK, "stroke-width": 2.6 }, B);
      P2("M-80,-62 L-74,-62 L-74,-50 L-80,-50 Z", "#f2a23a", 1);
      V.bar = el("g", { opacity: o.bar ? 1 : 0 }, B);
      el("path", { d: "M-86,-24 L-262,-14", stroke: INK, "stroke-width": 7, "stroke-linecap": "round" }, V.bar); el("path", { d: "M-86,-24 L-262,-14", stroke: "#e9c23a", "stroke-width": 3.6, "stroke-linecap": "round" }, V.bar);
      el("circle", { cx: -268, cy: -14, r: 6, fill: "none", stroke: INK, "stroke-width": 3 }, V.bar);
      el("path", { d: "M-150,-20 L-150,-6 M-158,-6 L-142,-6", stroke: INK, "stroke-width": 2.6 }, V.bar); // the bar's little wheel stand
    },
  };

  // ---- OBJ cablecar: { type: "cablecar", id, cable: [[x0, y0], [x1, y1]] (stage px: the track rope across the frame, drawn
  //   dark; a thin haul rope under it), u?: 0..1 (where along the cable) | moves: [{ at, dur, u, ease? }], s? (px per rig unit,
  //   default 1), color? (#c8322a), lit?: true (warm light inside + a glow), door?: [[t, 0..1]] (the side door slides open),
  //   sway?: deg (2.5; the cabin swings on its hanger, more when it starts / stops), z? }
  //   Rig units: cabin 192 wide × 150 tall (≈ 2.7 m), floor 286 below the cable grip. Riders: `ride: "<id>"`, seat "in" / "in2"
  //   (standing inside, behind the glass; the interior is a back layer) or "door" (standing in the open doorway, drawn in front).
  const CC = { floor: 286, seats: { in: [-52, 286], in2: [52, 286], door: [0, 286] } };
  function ccState(o, t) {
    let u = o.u ?? 0.5, vel = 0;
    for (const m of o.moves || []) { if (t < m.at) break; const d = m.dur || 4, k = EASE[m.ease || "inOut"](seg(t, m.at, m.at + d)), k2 = EASE[m.ease || "inOut"](seg(t + 0.05, m.at, m.at + d)); const u0 = u; u = lerp(u0, m.u, k); vel = (lerp(u0, m.u, k2) - u) / 0.05; if (k < 1) break; }
    const [[x0, y0], [x1, y1]] = o.cable, p = [lerp(x0, x1, u), lerp(y0, y1, u)], slope = Math.atan2(y1 - y0, x1 - x0) / D2R;
    const sw = (o.sway ?? 2.5) * Math.sin(t * 2.03) - clamp(vel * 40, -6, 6);
    return { p, slope, sw, s: o.s || 1 };
  }
  OBJ.cablecar = {
    make(g, o, id) {
      const S = o._stage, E = { g }, col = o.color || "#c8322a", lw = 2.4;
      E.cable = el("g", {}, S.back || g);
      const [[x0, y0], [x1, y1]] = o.cable, d = `M${x0},${y0} L${x1},${y1}`;
      el("path", { d, stroke: "#1b1c1e", "stroke-width": Math.max(2, 4 * (o.s || 1)), fill: "none" }, E.cable);
      E.haul = el("path", { d: `M${x0},${y0 + 14 * (o.s || 1)} L${x1},${y1 + 14 * (o.s || 1)}`, stroke: "#2b2d30", "stroke-width": Math.max(1, 1.8 * (o.s || 1)), fill: "none" }, E.cable);
      const P2 = (d2, fill, w, parent) => el("path", { d: d2, fill, stroke: INK, "stroke-width": w ?? lw, "stroke-linejoin": "round", "stroke-linecap": "round" }, parent);
      E.root = el("g", {}, g); E.car = el("g", {}, E.root); E.hang = el("g", {}, E.root);
      // carriage on the cable: frame + 4 sheaves
      P2("M-50,-4 L50,-4 L44,12 L-44,12 Z", "#4a4f55", 2, E.car);
      for (const x of [-36, -12, 12, 36]) { el("circle", { cx: x, cy: -4, r: 6.4, fill: "#2b2f33", stroke: INK, "stroke-width": 1.8 }, E.car); el("circle", { cx: x, cy: -4, r: 2, fill: "#9aa1a7" }, E.car); }
      // hanger arm + cabin
      const arm = "M-6,10 L-6,92 L-34,118 M6,10 L6,92 L34,118";
      el("path", { d: arm, stroke: INK, "stroke-width": 9, fill: "none", "stroke-linejoin": "round" }, E.hang); el("path", { d: arm, stroke: "#5b6168", "stroke-width": 5, fill: "none", "stroke-linejoin": "round" }, E.hang);
      P2("M-92,128 Q-92,118 -82,118 L82,118 Q92,118 92,128 L98,140 L-98,140 Z", shadeHex(col, 0.75), lw, E.hang);
      const WIN = "M-86,152 L-32,152 L-32,226 L-86,226 Z M32,152 L86,152 L86,226 L32,226 Z M-26,144 L26,144 L26,286 L-26,286 Z";
      E.body = P2("M-96,140 L96,140 L96,280 Q96,292 84,292 L-84,292 Q-96,292 -96,280 Z " + WIN, col, lw, E.hang); E.body.setAttribute("fill-rule", "evenodd");
      el("path", { d: "M-96,236 L96,236", stroke: shadeHex(col, 0.7), "stroke-width": 2 }, E.hang);
      P2("M-90,280 L90,280 L88,294 Q86,298 80,298 L-80,298 Q-86,298 -88,294 Z", "#2b2f33", 1.6, E.hang); // rubber bumper skirt
      P2("M-40,118 L-36,106 L36,106 L40,118 Z", shadeHex(col, 0.6), 1.6, E.hang); // roof vent / hanger housing
      el("path", { d: "M-31,150 L-31,282 M31,150 L31,282 M-96,248 L96,248", stroke: shadeHex(col, 0.62), "stroke-width": 1.4 }, E.hang);
      el("path", { d: "M-84,240 L-40,240 M40,240 L84,240", stroke: "#e9eef2", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.6 }, E.hang); // grab rails
      el("path", { d: "M-96,146 L96,146", stroke: shadeHex(col, 1.2), "stroke-width": 3 }, E.hang);
      E.glass = el("path", { d: "M-86,152 L-32,152 L-32,226 L-86,226 Z M32,152 L86,152 L86,226 L32,226 Z", fill: "#bcdbe6", "fill-opacity": 0.25, stroke: INK, "stroke-width": 2 }, E.hang);
      el("path", { d: "M-80,158 L-66,158 L-84,200 Z M38,158 L52,158 L34,200 Z", fill: "#ffffff", opacity: 0.3 }, E.hang);
      // sliding door (slides right over the outside of the right window)
      E.door = el("g", {}, E.hang);
      P2("M-26,144 L26,144 L26,286 L-26,286 Z M-20,152 L20,152 L20,226 L-20,226 Z", col, lw, E.door).setAttribute("fill-rule", "evenodd");
      el("path", { d: "M-20,152 L20,152 L20,226 L-20,226 Z", fill: "#bcdbe6", "fill-opacity": 0.3, stroke: INK, "stroke-width": 1.8 }, E.door);
      el("path", { d: "M-18,250 L-18,266", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, E.door);
      el("path", { d: "M-30,141 L96,141", stroke: "#3a3f44", "stroke-width": 2.4 }, E.hang); // door rail
      const ggid = e22id("ccg"), rg = el("radialGradient", { id: ggid }, el("defs", {}, E.root)); [[0, "#ffd88a", 0.7], [0.6, "#ffd88a", 0.25], [1, "#ffd88a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rg));
      E.glow = el("ellipse", { cx: 0, cy: 215, rx: 170, ry: 140, fill: `url(#${ggid})`, opacity: 0 }, E.root);
      E.root.insertBefore(E.glow, E.root.firstChild);
      // interior (back layer, behind riders): lit warm or dim; far windows; floor
      E.back = el("g", {}, null); E.backIn = el("g", {}, E.back);
      E.inner = el("path", { d: "M-94,142 L94,142 L94,288 L-94,288 Z", fill: o.lit ? "#f3dca8" : "#7a8790" }, E.backIn);
      el("path", { d: "M-80,158 L80,158 L80,214 L-80,214 Z", fill: o.lit ? "#ffe9bd" : "#a9c1cc", opacity: 0.7 }, E.backIn);
      el("path", { d: "M-94,276 L94,276 L94,288 L-94,288 Z", fill: "#3a3f44" }, E.backIn);
      return E;
    },
    draw(E, o, t, on) {
      const st = ccState(o, t), [x, y] = st.p, s = st.s;
      E.root.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${s.toFixed(3)})`);
      E.car.setAttribute("transform", `rotate(${f1(st.slope)})`); E.hang.setAttribute("transform", `rotate(${f1(st.sw)})`);
      E.back.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${s.toFixed(3)}) rotate(${f1(st.sw)})`);
      const dv = clamp(keyAt(o.door, t, 0), 0, 1); E.door.setAttribute("transform", `translate(${f1(58 * smooth(dv))},0)`);
      E.glow.setAttribute("opacity", o.lit ? 0.8 : 0);
      [E.root, E.back, E.cable].forEach((e) => e.setAttribute("opacity", on ? 1 : 0));
      o._z = o.z ?? y + CC.floor * s;
    },
    seat(o, sk, t) {
      const st = ccState(o, t), q = CC.seats[sk] || CC.seats.in, r = st.sw * D2R, s = st.s;
      const px = q[0] * Math.cos(r) - q[1] * Math.sin(r), py = q[0] * Math.sin(r) + q[1] * Math.cos(r), z = o.z ?? st.p[1] + CC.floor * s;
      return { x: st.p[0] + px * s, y: st.p[1] + py * s, s, rot: st.sw, face: 1, z: sk === "door" ? z + 1 : z - 1, pose: "stand" };
    },
  };
  // sliding hangar doors = the plate's painted leaves (plates_meta doors kind "slide"), sorted with the actors
  OBJ.slidedoor = { make: (g, o, id) => makePlateDoor(g, o, id), draw: (E, o, t, on) => drawPlateDoor(E, o, t, on) };

  // ---- crowd blast (the afterburner mass kill): C.blast = { at, from: [x, y] (the nozzle), dir: -1 | 1 (the way they are thrown),
  //   wall: x (where they pile up), dur? (2: the blast front's sweep across the crowd, nearest first), n | frac?, flight? (0.7 s),
  //   lift? (units, 60: arc height), style? "side"|"back" } — members lift off their feet, tumble along an arc, slam into the wall
  //   line (a dust puff), slide down it and lie still, eyes closed. Cartoon, no gore.
  function crowdBlast(C, members, plate) {
    if (C._blast && C._blast.length === members.length) return C._blast;
    const W = C.blast, at = W.at || 0, dur = W.dur ?? 2, from = W.from || [960, 700], dir = W.dir || -1, out = new Array(members.length).fill(null);
    const pos = members.map((m, i) => { const p = crowdState(C, m, at); return { i, x: p.x, y: p.y, d: Math.hypot(p.x - from[0], (p.y - from[1]) * 1.6) }; }).sort((a, b) => a.d - b.d);
    const n = Math.min(pos.length, W.n ?? Math.round(pos.length * (W.frac ?? 1))), dMax = Math.max(1, ...pos.slice(0, n).map((p) => p.d));
    pos.slice(0, n).forEach((p, r) => {
      const m = members[p.i], h = (m.ph * 977.31) % 1, ms = scaleAt(plate, p.y, p.x, C.ground) * (C.scale || 1);
      const fl = (W.flight ?? 0.7) * (0.8 + 0.4 * h), xEnd = W.wall != null ? W.wall - dir * (6 + (r % 4) * 16 + h * 14) * ms : p.x + dir * 400 * ms;
      out[p.i] = { t: at + (p.d / dMax) * dur * 0.6 + h * 0.08, x0: p.x, y0: p.y, xEnd, fl, hW: (25 + 45 * h) * ms, lift: (W.lift ?? 60) * ms * (0.7 + 0.6 * h), spin: dir * (360 + 360 * Math.round(h * 2)), ms, style: W.style || (h < 0.5 ? "side" : "back"), face: dir };
    });
    return (C._blast = out);
  }
  function drawBlasted(C, m, Bm, tz, plate, zombie) {
    const tau = tz - Bm.t, F = m.F;
    let x, y, rot = 0, J, closed = false;
    const lieP = Bm.style === "back" ? POSE.lie_back() : POSE.lie_side();
    if (tau < Bm.fl) { // flight: off the feet, tumbling along an arc, up to the wall height
      const u = tau / Bm.fl, e = 1 - Math.pow(1 - u, 1.6);
      x = lerp(Bm.x0, Bm.xEnd, e); y = Bm.y0 - Bm.hW * u - Bm.lift * Math.sin(Math.PI * u * 0.9);
      rot = Bm.spin * e; J = joints({ ...POSE.fall_back(), rot: rot * Bm.face, pivot: [0, -50] });
    } else if (tau < Bm.fl + 0.35) { // slam + slide down the wall
      const u = (tau - Bm.fl) / 0.35; x = Bm.xEnd; y = Bm.y0 - Bm.hW * (1 - u * u);
      J = joints({ ...POSE.sit_floor(), lean: 10 });
    } else { // slumped → falls over → lies still
      const u = smooth(clamp((tau - Bm.fl - 0.35) / 0.4, 0, 1)); x = Bm.xEnd; y = Bm.y0;
      J = blendJ(joints({ ...POSE.sit_floor(), lean: 10 }), joints(lieP), u); closed = true;
    }
    m.cy = Bm.y0;
    draw(F, { x, y, s: Bm.ms, face: Bm.face, joints: J, expr: zombie ? "zombie" : "worried", exprOver: closed || tau > Bm.fl ? { eyes: "closed", mouth: "none", noBlink: true } : null, t: tz, noShadow: tau < Bm.fl });
    bodyPuff(F, J, tau - Bm.fl, true);
    if (!F._dust) F._dust = el("ellipse", { cx: 0, cy: 0, fill: "#cdbf9e" }, F.g);
    const du = tau - Bm.fl - 0.3; F._dust.setAttribute("opacity", du > 0 && du < 0.7 ? (0.55 * (1 - du / 0.7)).toFixed(3) : 0);
    if (du > 0) { F._dust.setAttribute("rx", f1(10 + 26 * du)); F._dust.setAttribute("ry", f1(3 + 6 * du)); F._dust.setAttribute("cy", f1(-2 - 6 * du)); }
  }

  // ================================================================ H2-E020 (intern, Corran Television Centre, 2026-10-31)
  // OBJ seat_bank (the Day-27 mass kill: the telescopic seating bank folding into its wall), robot_cam ("camera three"),
  // barrier (crowd-control barrier line), fence (mesh fence line: lean / fall / a swinging gate), shelf (supermarket shelf unit:
  // tips over / heaved up), VEH ob_truck (outside-broadcast truck + generator), lorry `backDoors` (+ `torn`), bike `style:
  // "pedal"` / `color` / `bell` / `lie`. Guide: H2_SHOT_GUIDE "Engine pass (H2-E020)".
  {
    const F1 = (v) => (Math.round(v * 10) / 10).toString();
    const PT = (p) => F1(p[0]) + "," + F1(p[1]);
    const L2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const poly = (pts) => "M" + pts.map(PT).join(" L") + " Z";
    const noise = (t, k) => Math.sin(t * 31 + k * 1.7) * 0.6 + Math.sin(t * 57 + k * 3.1) * 0.4;
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyLin(k, t, d0)); // number or [[t, v]] (linear)
    // the first time a linear key track reaches v (null if never)
    const keyCross = (k, v) => { if (!Array.isArray(k) || !k.length) return null; if (k[0][1] >= v) return k[0][0]; for (let i = 0; i < k.length - 1; i++) { const [t0, a] = k[i], [t1, b] = k[i + 1]; if (b >= v && a < v) return t0 + ((t1 - t0) * (v - a)) / (b - a || 1); } return null; };
    // dust puffs: n soft circles that swell, rise and fade over `life` s from a burst time
    const makePuffs = (g, n, col) => Array.from({ length: n }, (_, i) => el("circle", { r: 1, fill: col || (i % 2 ? "#b9b2a4" : "#d6d0c2"), opacity: 0 }, g));
    const drawPuffs = (P, pts, tau, size, up, life) => P.forEach((c, i) => {
      const p = pts[i % pts.length], lf = life || 1.4, u = tau / lf;
      if (tau == null || tau < 0 || u > 1 || !p) { c.setAttribute("opacity", 0); return; }
      const sp = ((i * 37) % 11) / 11 - 0.5;
      c.setAttribute("cx", F1(p[0] + sp * size * 1.6 * u)); c.setAttribute("cy", F1(p[1] - (up ?? 1) * size * (0.4 + 1.2 * u)));
      c.setAttribute("r", F1(size * (0.25 + 0.55 * Math.sqrt(u)) * (0.7 + ((i * 13) % 7) / 14))); c.setAttribute("opacity", (0.5 * (1 - u) * Math.min(1, u * 8)).toFixed(3));
    });

    // ---- seat_bank: the retractable telescopic seating bank. Fitted to a painted bank by its two edges (stage px):
    //   { type: "seat_bank", view: "up" (from the floor / stage looking up at the seat fronts) | "down" (from the box above the top
    //   row looking down the bank: seat backs) | "side" (a section), quad: [tl, tr, br, bl] — tl→tr = the TOP row's back edge at
    //   the back wall, bl→br = the floor line at the front of the bottom row (in "down" the top edge is the near, lower one on
    //   screen) | back: [[x,y],[x,y]], floor: [[x,y],[x,y]]; side: a: [x, y] (floor at the bottom row's front), b: [x, y] (top
    //   row's back edge at the wall), rows (12), seats (per row, 24), aisles ([0.3, 0.7] u positions, no seats, lit step),
    //   tilt (how much of each row's strip is riser: up 0.72, down −0.3), fold: 0..1 | [[t, v]] (0 = open; the rows retract from
    //   the BOTTOM up, each one folding its seats, pushing its dead back and sliding under the row above; 1 = a flat steel face),
    //   lit (true: audience lights; false = the dark bank), seat? / steel? colours, shudder (px, 2.5: the grinding judder while
    //   it moves), puffs (true: a dust puff per row), crowd: { n, kind: "zombie", mix?, seed?, rows?: [k0, k1], fig? (person
    //   height in row strips: up 2.8, down 1.7, side 4), face? (side: ±1), reach? (true) } }. Drawn behind the actors.
    const SB_COL = {
      lit: { seat: "#2e4f86", seatHi: "#5d80bd", deck: "#8b95a0", fascia: "#5f6873", nose: "#d9b23a", voidc: "#15181d", lamp: "#ffd98a", brace: "#3e454e" },
      dark: { seat: "#1b2537", seatHi: "#2c3b57", deck: "#3c434c", fascia: "#2a2f37", nose: "#6e5d22", voidc: "#060708", lamp: "#ffb84a", brace: "#1d2127" },
    };
    const SB_SEATS = { red: ["#8e2a2e", "#b5474a", "#4c171a", "#6b2629"], blue: ["#2e4f86", "#5d80bd", "#1b2537", "#2c3b57"] }; // [lit back, lit cushion, dark back, dark cushion]
    function sbGeo(o) {
      const N = Math.max(2, Math.round(o.rows || 12)), view = o.view || "up";
      if (view === "side") {
        const a = o.a || [400, 900], b = o.b || [1400, 300], dx = (b[0] - a[0]) / N, dy = (b[1] - a[1]) / N;
        return { N, view, side: true, M: (u, d, h) => [a[0] + d * dx, a[1] + h * dy], strip: () => Math.abs(dy), dx, dy, a, b };
      }
      const back = o.quad ? [o.quad[0], o.quad[1]] : o.back, floor = o.quad ? [o.quad[3], o.quad[2]] : o.floor;
      const rho = o.tilt ?? (view === "down" ? -0.3 : 0.72);
      const Q = (u, v) => { const f0 = L2(floor[0], floor[1], u), b0 = L2(back[0], back[1], u); return L2(f0, b0, v); };
      const V = (d, h) => ((1 - rho) * d + rho * h) / N;
      return { N, view, rho, Q, V, M: (u, d, h) => Q(u, V(d, h)), strip: (u, v) => Math.hypot(...[0, 1].map((i) => Q(u, v + 0.5 / N)[i] - Q(u, v - 0.5 / N)[i])), back, floor };
    }
    function makeSeatBank(g, o, id) {
      const G = sbGeo(o), N = G.N, C = SB_COL[o.lit === false ? "dark" : "lit"], steel = o.steel || C.deck;
      // H2-E020 v05: a named seat colour (`seat: "red"` = the red seats of the E020 plates: backs + cushions, lit / dark), or a hex
      // `seat` (backs; cushions keep the default unless `seatHi`) — the default stays blue for every shot already built
      const SN = SB_SEATS[o.seat], seatC = SN ? SN[o.lit === false ? 2 : 0] : o.seat || C.seat, seatHi = SN ? SN[o.lit === false ? 3 : 1] : o.seatHi || C.seatHi;
      const E = { G, root: el("g", {}, g), rows: [] }, cid = String(id || "sb").replace(/[^a-zA-Z0-9_-]/g, "");
      const defs = el("defs", {}, E.root);
      E.voidP = el("path", { fill: o.under || C.voidc, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, E.root);
      E.rowsG = el("g", {}, E.root);
      for (let k = 0; k < N; k++) {
        const cpR = el("clipPath", { id: `${cid}r${k}` }, defs), cpP = el("clipPath", { id: `${cid}p${k}` }, defs);
        const R = { k, g: el("g", { "clip-path": `url(#${cid}r${k})` }, E.rowsG), clipR: el("path", {}, cpR), clipP: el("path", {}, cpP) };
        R.block = el("path", { fill: C.voidc, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, R.g); // side: the row's carriage under its deck
        R.brace = el("path", { fill: "none", stroke: C.brace, "stroke-width": 2, "stroke-linecap": "round" }, R.g);
        R.tread = el("path", { fill: steel, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, R.g);
        R.fascia = el("path", { fill: C.fascia, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, R.g);
        R.ribs = el("path", { fill: "none", stroke: shadeHex(C.fascia, 0.72), "stroke-width": 1 }, R.g);
        R.nose = el("path", { fill: "none", stroke: C.nose, "stroke-width": 2, "stroke-linecap": "round" }, R.g);
        R.backs1 = el("path", { fill: seatC, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, R.g);
        R.cush = el("path", { fill: seatHi, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, R.g);
        R.backs2 = el("path", { fill: seatC, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, R.g);
        R.lampG = el("g", {}, R.g);
        R.lamps = (o.aisles || [0.3, 0.7]).map(() => ({ halo: el("circle", { fill: C.lamp, opacity: o.lit === false ? 0.35 : 0.25 }, R.lampG), dot: el("circle", { fill: C.lamp, stroke: INK, "stroke-width": 0.8 }, R.lampG) }));
        R.ppl = el("g", { "clip-path": `url(#${cid}p${k})` }, R.g);
        R.mem = [];
        E.rows.push(R);
      }
      // the dead packed on the tiers (rig figures from the world kit), split over the rows, spread along them
      const Cr = o.crowd;
      if (Cr && Cr.n) {
        const world = data().world, cast = data().cast, r = rng(hash("seatbank:" + (Cr.seed ?? 0)));
        const mix = world.crowd_mix?.[Cr.mix || "street"] || Object.keys(world.variants || {});
        const [k0, k1] = Cr.rows || [0, N - 1], nr = Math.max(1, k1 - k0 + 1);
        for (let i = 0; i < Cr.n; i++) {
          const k = k0 + (i % nr), R = E.rows[k], slot = Math.floor(i / nr), per = Math.ceil(Cr.n / nr);
          const u = clamp((slot + 0.25 + r() * 0.5) / per, 0.03, 0.97);
          const v = Cr.who ? Cr.who[i % Cr.who.length] : mix[Math.floor(r() * mix.length)];
          const spec = Cr.kind === "human" ? generic(cast, (Cr.seed ?? 0) * 100 + i) : resolve(cast, v, world, (Cr.seed ?? 0) * 100 + i);
          R.mem.push({ F: figure(R.ppl, spec, { tag: `:sb${cid}:${i}` }), u, ph: r() * 6.283, lean: (r() - 0.5) * 2, side: r() < 0.5 ? -1 : 1, dd: 0.25 + r() * 0.2 });
        }
        E.rows.forEach((R) => R.mem.sort((a, b) => a.u - b.u));
      }
      E.puffG = el("g", {}, E.root);
      E.puffs = E.rows.map(() => makePuffs(E.puffG, 7));
      return E;
    }
    function drawSeatBank(E, o, t, on) {
      E.root.setAttribute("opacity", on ? 1 : 0);
      if (!on) return;
      const G = E.G, N = G.N, M = G.M, side = G.side, down = G.view === "down";
      const F = clamp(kv(o.fold, t, 0), 0, 1), Fp = clamp(kv(o.fold, t - 0.05, 0), 0, 1), moving = Math.abs(F - Fp) > 1e-5;
      const Gx = (N - 1) * F, j = Math.min(N - 1, Math.floor(Gx + 1e-9)), f = Gx - j;
      const Gp = j + smooth(clamp((f - 0.3) / 0.7, 0, 1)), cIdx = f >= 0.3 ? j + 1 : j; // rows below cIdx are retracting / retracted
      const amp = moving ? o.shudder ?? 2.5 : 0;
      E.root.setAttribute("transform", amp ? `translate(${F1(noise(t, 1) * amp)},${F1(noise(t, 2) * amp * 0.5)})` : "");
      const aisles = o.aisles || [0.3, 0.7], aw = 0.045, nSeat = o.seats || 24;
      const inAisle = (u) => aisles.some((a) => Math.abs(u - a) < aw * 0.6);
      const big = 6000;
      // the void behind / under the bank (exposed as the rows retract)
      if (side) E.voidP.setAttribute("d", "");
      else E.voidP.setAttribute("d", poly([M(0, 0, 0), M(1, 0, 0), G.Q(1, 1), G.Q(0, 1)]));
      // draw order: retracting rows first (they go under the others), then the static rows far → near
      const order = [];
      for (let k = 0; k < Math.min(cIdx, N); k++) order.push(k);
      const stat = []; for (let k = cIdx; k < N; k++) stat.push(k);
      if (down || side) stat.sort((a, b) => a - b); else stat.sort((a, b) => b - a); // up: the top row is the farthest; side: each row covers the bodies tipped onto it
      order.push(...stat);
      order.forEach((k) => E.rowsG.appendChild(E.rows[k].g));
      const clipV = (cIdx + (G.rho ?? 0)) / N;
      E.rows.forEach((R) => {
        const k = R.k, retr = k < cIdx, p = k < cIdx || (k === j && f < 0.3 && k <= j) ? (k <= j ? (k < j || f >= 0.3 ? Gp : k) : k) : k;
        const sf = k === N - 1 ? clamp((F - 0.97) / 0.03, 0, 1) : clamp((Gx - k) / 0.3, 0, 1); // seats fold + the dead pushed back
        // row clip: a retracting row is cut where the lowest static row's deck front is (it slides under it)
        if (side) {
          const xr = M(0, cIdx + 0.07, 0)[0], dir = G.dx >= 0 ? 1 : -1;
          R.clipR.setAttribute("d", retr ? poly([[xr - dir * big, -big], [xr, -big], [xr, big], [xr - dir * big, big]]) : `M${-big},${-big} L${big},${-big} L${big},${big} L${-big},${big} Z`);
        } else if (retr) {
          const a = G.Q(-2, clipV), b = G.Q(3, clipV), fa = G.Q(-2, -3), fb = G.Q(3, -3);
          R.clipR.setAttribute("d", poly([fa, fb, b, a]));
        } else R.clipR.setAttribute("d", `M${-big},${-big} L${big},${-big} L${big},${big} L${-big},${big} Z`);
        // geometry (row at depth p; heights k..k+1)
        const h1 = k + 1, U0 = side ? 0 : 0, U1 = side ? 0 : 1;
        if (side) {
          R.block.setAttribute("d", poly([M(0, p, 0), M(0, p + 1, 0), M(0, p + 1, h1), M(0, p, h1)]));
          R.tread.setAttribute("d", poly([M(0, p, h1 - 0.14), M(0, p + 1.0, h1 - 0.14), M(0, p + 1.0, h1), M(0, p, h1)]));
          R.fascia.setAttribute("d", poly([M(0, p, k), M(0, p + 0.07, k), M(0, p + 0.07, h1), M(0, p, h1)]));
          R.brace.setAttribute("d", `M${PT(M(0, p + 0.12, 0.1))} L${PT(M(0, p + 0.9, h1 - 0.2))} M${PT(M(0, p + 0.9, 0.1))} L${PT(M(0, p + 0.12, h1 - 0.2))}`);
          R.ribs.setAttribute("d", ""); R.nose.setAttribute("d", `M${PT(M(0, p, h1))} L${PT(M(0, p + 0.25, h1))}`);
          // seat profile: cushion + back (folds forward flat)
          const ph = (sf * Math.PI) / 2, pv = [p + 0.72, h1 + 0.42], top = [pv[0] - 0.55 * Math.sin(ph), pv[1] + 0.55 * Math.cos(ph)];
          const th = 0.08;
          R.backs2.setAttribute("d", poly([M(0, pv[0], pv[1]), M(0, top[0], top[1]), M(0, top[0] + th, top[1] + th * Math.sin(ph) * 0), M(0, pv[0] + th, pv[1])]));
          R.cush.setAttribute("d", poly([M(0, p + 0.3, h1 + 0.36), M(0, p + 0.78, h1 + 0.36), M(0, p + 0.78, h1 + 0.46), M(0, p + 0.3, h1 + 0.46)]) + ` M${PT(M(0, p + 0.62, h1))} L${PT(M(0, p + 0.62, h1 + 0.36))}`);
          R.backs1.setAttribute("d", "");
          R.lamps.forEach((L) => { L.halo.setAttribute("r", 0); L.dot.setAttribute("r", 0); });
        } else {
          const strip = G.strip(0.5, (k + 0.5) / N);
          R.block.setAttribute("d", "");
          R.tread.setAttribute("d", poly([M(U0, p, h1), M(U1, p, h1), M(U1, p + 1, h1), M(U0, p + 1, h1)]));
          R.fascia.setAttribute("d", down ? "" : poly([M(U0, p, k), M(U1, p, k), M(U1, p, h1), M(U0, p, h1)]));
          let rb = ""; if (!down) for (const hh of [k + 0.33, k + 0.66]) rb += `M${PT(M(0, p, hh))} L${PT(M(1, p, hh))} `;
          R.ribs.setAttribute("d", rb); R.brace.setAttribute("d", "");
          let nz = `M${PT(M(0, p, h1))} L${PT(M(1, p, h1))}`;
          aisles.forEach((a) => { nz += ` M${PT(M(a - aw / 2, p, h1))} L${PT(M(a + aw / 2, p, h1))}`; });
          R.nose.setAttribute("d", nz);
          // seats: cushion front + back; the back folds forward flat (sf)
          const ph = (sf * Math.PI) / 2, pv = [p + 0.72, h1 + 0.42], top = [pv[0] - 0.55 * Math.sin(ph), pv[1] + 0.55 * Math.cos(ph)];
          let bk = "", cu = "";
          for (let i = 0; i < nSeat; i++) {
            const uc = 0.02 + (0.96 * (i + 0.5)) / nSeat; if (inAisle(uc)) continue;
            const hw = (0.96 / nSeat) * 0.42, u0 = uc - hw, u1 = uc + hw;
            bk += poly([M(u0, pv[0], pv[1] - 0.02), M(u1, pv[0], pv[1] - 0.02), M(u1, top[0], top[1]), M(u0, top[0], top[1])]) + " ";
            cu += poly([M(u0, p + 0.32, h1 + 0.2), M(u1, p + 0.32, h1 + 0.2), M(u1, p + 0.32, h1 + 0.42), M(u0, p + 0.32, h1 + 0.42)]) + " ";
          }
          // up: the backs stand behind the cushions; down (from behind): the backs are nearer, over the cushions
          R.backs1.setAttribute("d", down ? "" : bk); R.cush.setAttribute("d", cu); R.backs2.setAttribute("d", down ? bk : "");
          R.lamps.forEach((L, i) => {
            const c = M(aisles[i], p, k + 0.5), r0 = Math.max(1.5, strip * 0.07);
            L.dot.setAttribute("cx", F1(c[0])); L.dot.setAttribute("cy", F1(c[1])); L.dot.setAttribute("r", down ? 0 : F1(r0));
            L.halo.setAttribute("cx", F1(c[0])); L.halo.setAttribute("cy", F1(c[1])); L.halo.setAttribute("r", down ? 0 : F1(r0 * 4));
          });
        }
        // the dead on this row: reach (arms working), pushed back into the gap as the row folds, then gone
        const strip = side ? G.strip() : G.strip(0.5, (k + 0.5) / N), fig = o.crowd?.fig ?? (side ? 4 : down ? 1.7 : 2.8), figH = fig * strip;
        // drop clip: up = above this row's fascia top; down = beyond the next row's front edge (the gap); side = none (they topple)
        if (side) R.clipP.setAttribute("d", `M${-big},${-big} L${big},${-big} L${big},${big} L${-big},${big} Z`);
        else { const vv = down ? (k + 1 + G.rho) / N : (k + G.rho) / N, s1 = down ? -3 : 3; R.clipP.setAttribute("d", poly([G.Q(-2, vv), G.Q(3, vv), G.Q(3, s1), G.Q(-2, s1)])); }
        const gone = side ? retr && clamp((Gp - k) / 1, 0, 1) >= 1 : sf >= 1;
        R.ppl.setAttribute("opacity", gone ? 0 : side && retr ? (1 - clamp(Gp - k, 0, 1)).toFixed(3) : 1);
        if (gone) return;
        R.mem.forEach((m, i) => {
          const ft = M(side ? 0 : m.u, p + m.dd, h1), s = figH / 100, e = smooth(sf), tz = t + m.ph;
          const base = POSE[side ? "z_reach_up" : "z_front_up"](), w = Math.sin(tz * 2.3) * 9, w2 = Math.sin(tz * 2.9 + 1) * 9;
          const pose = { ...base, arms: [{ ...base.arms[0], a: base.arms[0].a + w }, { ...base.arms[1], a: base.arms[1].a + w2 }], lean: (base.lean || 0) + m.lean };
          let x = ft[0], y = ft[1], rot = 0;
          if (side) { rot = (G.dx >= 0 ? 1 : -1) * 80 * e; } // knocked over backward, toward the wall (into the gap under the next row)
          else { y += e * (figH * 1.15 + strip * 0.6); rot = m.side * 16 * e; x += m.side * figH * 0.1 * e; }
          const face = side ? o.crowd?.face ?? (G.dx >= 0 ? 1 : -1) : 1;
          draw(m.F, { x, y, s, face, pose, expr: "zombie", t: tz, noShadow: true });
          if (rot) m.F.g.setAttribute("transform", m.F.g.getAttribute("transform").replace(/^translate\(([^)]*)\)/, (q) => `${q} rotate(${F1(rot)})`));
        });
      });
      // a dust puff along each row as it folds
      E.rows.forEach((R, k) => {
        const tk = o.puffs === false ? null : k === N - 1 ? keyCross(o.fold, 0.97) : keyCross(o.fold, k / (N - 1));
        const pts = side ? [M(0, k + 0.4, k + 1), M(0, k + 0.7, k + 1.2)] : [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 0.95].map((u) => M(u, k + 0.4, k + 1));
        drawPuffs(E.puffs[k], pts, tk == null ? null : t - tk - 0.1, (side ? G.strip() : G.strip(0.5, (k + 0.5) / N)) * 0.5, 1, 1.5);
      });
    }
    OBJ.seat_bank = { make: (g, o, id) => makeSeatBank(g, o, id), draw: (E, o, t, on) => drawSeatBank(E, o, t, on) };

    // ---- robot_cam: "camera three" — a robotic studio camera on a heavy pedestal. { type: "robot_cam", x, y (the pedestal's foot
    //   on the floor), s? (default the plate's figure scale), face? (1 = lens to the right), pan?: deg | [[t, deg]] (0 = lens along
    //   `face` in profile, 90 = straight at the camera, 180 = the other way), tilt?: deg | [[t, deg]] (+ = lens down), zoom?: 0..1 |
    //   [[t, v]] (the lens barrel extends), tally?: 0|1 | [[t, v]] (red light on top + glow), hum?: [[t0, t1]] (servo vibration),
    //   rings?: true (sound arcs while humming), sink?: [[t, 0..1]] (power dies: the head droops, the lens drops), color? (#3a3f46),
    //   cable?: true (a lead trailing on the floor), z? } — ≈ 1.6 m to the lens, sorted with the actors.
    function makeRobotCam(g, o) {
      const E = { G: el("g", {}, g) }, col = o.color || "#3a3f46", lt = shadeHex(col, 1.4), dk = shadeHex(col, 0.7);
      const P = (d, fill, w, par) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }, par || E.G);
      el("ellipse", { cx: 0, cy: 0.5, rx: 34, ry: 3.2, fill: "#000", opacity: 0.22 }, E.G);
      if (o.cable !== false) el("path", { d: "M-20,-3 C-40,0 -52,-1 -70,1 C-84,2 -96,0 -110,1", fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round" }, E.G);
      // pedestal: skirt with three casters, two-stage column, steering ring
      P("M-30,-6 L30,-6 L24,-18 L-24,-18 Z", dk);
      for (const cx of [-24, 0, 24]) { el("circle", { cx, cy: -3, r: 3.2, fill: "#1d1f22", stroke: INK, "stroke-width": 1.4 }, E.G); }
      P("M-8,-18 L8,-18 L7,-48 L-7,-48 Z", col);
      P("M-5.4,-48 L5.4,-48 L5,-68 L-5,-68 Z", lt, 1.8);
      P("M-20,-44 C-20,-48 20,-48 20,-44 C20,-40 -20,-40 -20,-44 Z", "none", 2.4);
      E.head = el("g", {}, E.G);
      P("M-9,-68 L9,-68 L7,-72 L-7,-72 Z", dk, 1.6, E.head); // pan / tilt base
      E.yoke = P("", col, 1.8, E.head);
      E.tilt = el("g", {}, E.head);
      E.body = P("", col, 2, E.tilt);
      E.bodyHi = el("path", { fill: "none", stroke: lt, "stroke-width": 1.2, "stroke-linecap": "round", opacity: 0.8 }, E.tilt);
      E.lens = P("", "#26292e", 2, E.tilt);
      E.hood = P("", "#1d1f23", 2, E.tilt);
      E.glass = el("ellipse", { fill: "#2e4a6e", stroke: INK, "stroke-width": 1.6 }, E.tilt);
      E.glint = el("path", { fill: "none", stroke: "#cfe3f5", "stroke-width": 1.3, "stroke-linecap": "round" }, E.tilt);
      E.vf = P("", "#1d1f23", 1.4, E.tilt); // the small viewfinder box on top
      E.tallyGlow = el("circle", { r: 7.5, fill: "#ff3b2f", opacity: 0 }, E.tilt);
      E.tally = el("rect", { width: 6, height: 3.6, rx: 1, fill: "#5a1a16", stroke: INK, "stroke-width": 1 }, E.tilt);
      E.rings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.G));
      return E;
    }
    function drawRobotCam(E, o, t, on, S) {
      const s = o.s || scaleAt(S.plate, o.y), f = o.face || 1, sink = clamp(kv(o.sink, t, 0), 0, 1), es = smooth(sink);
      const pan = kv(o.pan, t, 0) * D2R, tilt = kv(o.tilt, t, 0) + 38 * es, zoom = clamp(kv(o.zoom, t, 0), 0, 1), cp = Math.cos(pan), sp = Math.abs(Math.sin(pan));
      const hum = inRanges(o.hum, t) && sink < 0.5, vib = hum ? Math.sin(t * 95) * 0.45 : 0;
      o._z = o.z ?? o.y;
      E.G.setAttribute("transform", `translate(${F1(o.x)},${F1(o.y)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
      E.G.setAttribute("opacity", on ? 1 : 0);
      E.head.setAttribute("transform", `translate(${F1(vib)},${F1(9 * es + vib * 0.4)})`);
      // body box (narrows a little end-on), lens along the pan direction (cos), the front glass opening up as it turns to us
      const bw = 13 + 9 * Math.abs(cp), lensL = (26 + 16 * zoom) * cp, front = bw * Math.sign(cp || 1);
      E.yoke.setAttribute("d", "M-11,-72 L-11,-86 M11,-72 L11,-86".replace(/-86/g, "-84"));
      E.yoke.setAttribute("d", "M-12,-71 L-12,-84 L-9,-84 L-9,-74 L9,-74 L9,-84 L12,-84 L12,-71 Z");
      E.tilt.setAttribute("transform", `rotate(${F1(tilt)},0,-80)`);
      E.body.setAttribute("d", `M${F1(-bw)},-90 L${F1(bw)},-90 L${F1(bw)},-71 L${F1(-bw)},-71 Z`);
      E.bodyHi.setAttribute("d", `M${F1(-bw + 2.5)},-87 L${F1(bw - 2.5)},-87`);
      const x0 = cp >= 0 ? bw : -bw, x1 = x0 + lensL, r0 = 7.2, r1 = 9.6;
      if (Math.abs(lensL) > 1.5) {
        const hx = x1 - Math.sign(lensL) * 6;
        E.lens.setAttribute("d", `M${F1(x0)},${F1(-80 - r0)} L${F1(hx)},${F1(-80 - r0)} L${F1(hx)},${F1(-80 + r0)} L${F1(x0)},${F1(-80 + r0)} Z`);
        E.hood.setAttribute("d", `M${F1(hx)},${F1(-80 - r0)} L${F1(x1)},${F1(-80 - r1)} L${F1(x1)},${F1(-80 + r1)} L${F1(hx)},${F1(-80 + r0)} Z`);
      } else { E.lens.setAttribute("d", ""); E.hood.setAttribute("d", ""); }
      const gx = Math.abs(lensL) > 1.5 ? x1 : 0, grx = Math.max(1.4, r1 * 0.95 * sp);
      E.glass.setAttribute("cx", F1(gx)); E.glass.setAttribute("cy", -80); E.glass.setAttribute("rx", F1(grx)); E.glass.setAttribute("ry", F1(r1 * 0.95));
      E.glass.setAttribute("opacity", sp > 0.25 || Math.abs(lensL) <= 1.5 ? 1 : 0);
      E.glint.setAttribute("d", sp > 0.25 ? `M${F1(gx - grx * 0.45)},-84 Q${F1(gx - grx * 0.2)},-87 ${F1(gx + grx * 0.15)},-86.4` : "");
      E.vf.setAttribute("d", `M${F1(-bw * 0.4)},-90 L${F1(bw * 0.3)},-90 L${F1(bw * 0.3)},-95 L${F1(-bw * 0.4)},-95 Z`);
      const ty = kv(o.tally, t, 0) > 0.5 && sink < 0.3;
      E.tally.setAttribute("x", F1(bw * 0.5 - 3)); E.tally.setAttribute("y", -94.6); E.tally.setAttribute("fill", ty ? "#ff3b2f" : "#5a1a16");
      E.tallyGlow.setAttribute("cx", F1(bw * 0.5)); E.tallyGlow.setAttribute("cy", -93); E.tallyGlow.setAttribute("opacity", ty ? (0.3 + 0.08 * Math.sin(t * 9)).toFixed(3) : 0);
      // sound arcs while humming
      const per = 0.7;
      E.rings.forEach((p, i) => {
        const k = Math.floor(i / 2), sd = i % 2 ? 1 : -1, age = ((t + (k * per) / 3) % per) / per, r = 22 + 30 * age;
        const show = on && hum && o.rings;
        p.setAttribute("opacity", show ? (0.8 * (1 - age)).toFixed(3) : 0);
        if (!show) return;
        const a0 = -34 * D2R, a1 = 34 * D2R;
        p.setAttribute("d", `M${F1(sd * r * Math.cos(a0))},${F1(-80 + r * Math.sin(a0))} A${F1(r)},${F1(r)} 0 0 ${sd > 0 ? 1 : 0} ${F1(sd * r * Math.cos(a1))},${F1(-80 + r * Math.sin(a1))}`);
      });
    }
    OBJ.robot_cam = { make: (g, o) => makeRobotCam(g, o), draw: (E, o, t, on, S) => drawRobotCam(E, o, t, on, S) };

    // shared by barrier / fence: a panel standing on a base line p0→p1 with height hpx, tipped θ (deg) about the base:
    // + = toward the camera (the top comes down the screen), − = away; flat (90) = lying on the ground
    const topOff = (hpx, th) => [0, -hpx * Math.cos(th * D2R) + 0.45 * hpx * Math.sin(th * D2R)];
    const panelPt = (p0, p1, T, x, y) => [p0[0] + (p1[0] - p0[0]) * x + T[0] * y, p0[1] + (p1[1] - p0[1]) * x + T[1] * y];
    // a line between two stage points, possibly moving: from/to + moves [{ at, dur, from?, to: [[x,y],[x,y]], ease? }]
    function lineAt(o, t) {
      let a = o.from, b = o.to;
      for (const mv of o.moves || o.move || []) {
        const u = (EASE[mv.ease || "inOut"] || smooth)(seg(t, mv.at || 0, (mv.at || 0) + (mv.dur || 1)));
        const fa = mv.from ? mv.from[0] : a, fb = mv.from ? mv.from[1] : b;
        if (t >= (mv.at || 0)) { a = L2(fa, mv.to[0], u); b = L2(fb, mv.to[1], u); }
      }
      return [a, b];
    }

    // ---- barrier: steel crowd-control barriers (≈ 2.3 m × 1.1 m sections, galvanised grey, flat feet) in a line.
    //   { type: "barrier", from: [x, y], to: [x, y] (the feet line), n? (sections; default from the length), s? (px per rig unit;
    //   default the plate's scale at each section), color?, lean?: deg | [[t, deg]] (+ toward the camera), push?: [[t, 0..1]]
    //   (a crowd pressing from the far side: the sections judder and lean toward the camera), moves?: [{ at, dur, from?, to:
    //   [[x0, y0], [x1, y1]], ease? }] (dragged into a new line — a funnel = two barriers angled in), gaps?: [i…] (sections
    //   missing), z? } — sorted with the actors at its nearest foot.
    function makeBarrier(g, o) {
      const E = { G: el("g", {}, g) }, c = o.color || "#b9c0c6";
      E.feet = el("path", { fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, E.G);
      E.ink = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      E.col = el("path", { fill: "none", stroke: c, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      E.pk = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G);
      E.pkc = el("path", { fill: "none", stroke: shadeHex(c, 0.92), "stroke-linecap": "round" }, E.G);
      E.hi = el("path", { fill: "none", stroke: "#f2f4f6", "stroke-linecap": "round", opacity: 0.6 }, E.G);
      return E;
    }
    function drawBarrier(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0);
      const [a, b] = lineAt(o, t), Lx = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sMid = o.s || scaleAt(S.plate, (a[1] + b[1]) / 2);
      const n = o.n || Math.max(1, Math.round(Lx / (132 * sMid))), gaps = new Set(o.gaps || []);
      const lean = kv(o.lean, t, 0), push = clamp(kv(o.push, t, 0), 0, 1);
      let fr = "", pk = "", ft = "", hi = "", wMax = 0, pMax = 0;
      for (let i = 0; i < n; i++) {
        if (gaps.has(i)) continue;
        const u0 = i / n, u1 = (i + 0.97) / n, p0 = L2(a, b, u0), p1 = L2(a, b, u1), s = o.s || scaleAt(S.plate, (p0[1] + p1[1]) / 2);
        const jit = push ? Math.sin(t * 23 + i * 1.9) * 2.4 * push + Math.sin(t * 41 + i) * 1.2 * push : 0;
        const th = lean + push * 13 + jit * 1.2, T = topOff(63 * s, th), dx = push ? Math.sin(t * 17 + i * 2.3) * 1.6 * push * s : 0;
        const q0 = [p0[0] + dx, p0[1]], q1 = [p1[0] + dx, p1[1]], Q = (x, y) => panelPt(q0, q1, T, x, y);
        const yb = 10 / 63, yt = 1; // bottom rail 10 units over the feet
        fr += `M${PT(Q(0.02, 0))} L${PT(Q(0.02, yt))} L${PT(Q(0.98, yt))} L${PT(Q(0.98, 0))} M${PT(Q(0.02, yb))} L${PT(Q(0.98, yb))} `;
        for (let k = 1; k < 13; k++) { const x = 0.02 + (0.96 * k) / 13; pk += `M${PT(Q(x, yb))} L${PT(Q(x, yt))} `; }
        hi += `M${PT(Q(0.05, yt - 0.03))} L${PT(Q(0.95, yt - 0.03))} `;
        for (const x of [0.02, 0.98]) { const f0 = Q(x, 0); ft += `M${F1(f0[0] - 11 * s)},${F1(f0[1] + 1.5 * s)} L${F1(f0[0] + 11 * s)},${F1(f0[1] - 1.5 * s)} `; }
        wMax = Math.max(wMax, s); pMax = Math.max(pMax, p0[1], p1[1]);
      }
      const w = wMax || sMid;
      E.ink.setAttribute("d", fr); E.ink.setAttribute("stroke-width", F1(4.2 * w));
      E.col.setAttribute("d", fr); E.col.setAttribute("stroke-width", F1(2.2 * w));
      E.pk.setAttribute("d", pk); E.pk.setAttribute("stroke-width", F1(2.4 * w));
      E.pkc.setAttribute("d", pk); E.pkc.setAttribute("stroke-width", F1(1.1 * w));
      E.hi.setAttribute("d", hi); E.hi.setAttribute("stroke-width", F1(0.7 * w));
      E.feet.setAttribute("d", ft); E.feet.setAttribute("stroke-width", F1(3.2 * w));
      o._z = o.z ?? pMax;
    }
    OBJ.barrier = { make: (g, o) => makeBarrier(g, o), draw: (E, o, t, on, S) => drawBarrier(E, o, t, on, S) };

    // ---- fence: a tall mesh fence line (galvanised posts + chain-link mesh, ≈ 2 m). { type: "fence", from: [x, y], to: [x, y]
    //   (the foot line), h? (rig units, 115), post? (rig units between posts, 140), s?, color?, mesh? (colour), lean?: 0..1 |
    //   [[t, v]] (leaning over, up to 55°), dir? (1 = toward the camera, −1 = away), fall?: [[t0, 0], [t1, 1]] (goes down flat
    //   from where it leans, accelerating, a bounce and a dust burst along the base and where the top lands), moves?, gate?:
    //   { at: [u0, u1] (fraction of the line), open?: [[t, 0..1]] (swung ~85°), hinge?: "left"|"right", toward?: true (swings
    //   toward the camera), color? } (the gate stays standing while the rest falls), z? } — sorted with the actors.
    function makeFence(g, o) {
      const E = { G: el("g", {}, g) }, c = o.color || "#a9b1b7";
      E.mesh = el("path", { fill: "none", stroke: o.mesh || "#6f787f", "stroke-width": 1, opacity: 0.75 }, E.G);
      E.gmesh = el("path", { fill: "none", stroke: o.mesh || "#6f787f", "stroke-width": 1, opacity: 0.75 }, E.G);
      E.ink = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      E.col = el("path", { fill: "none", stroke: c, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      E.gink = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      E.gcol = el("path", { fill: "none", stroke: (o.gate && o.gate.color) || c, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      E.puffG = el("g", {}, E.G); E.puffs = makePuffs(E.puffG, 16, null);
      return E;
    }
    // chain-link diagonals of a W × Hh (units) panel mapped through Q(x01, y01)
    const meshD = (Q, W, Hh, cell) => {
      let d = "";
      for (let c0 = -Hh; c0 < W; c0 += cell) for (const sg of [1, -1]) {
        // x = c0 + y (sg 1) | x = c0 + Hh - y (sg -1), clipped to 0..W
        const ya = Math.max(0, sg > 0 ? -c0 : c0 + Hh - W), yb = Math.min(Hh, sg > 0 ? W - c0 : c0 + Hh);
        if (yb <= ya) continue;
        const X = (y) => (sg > 0 ? c0 + y : c0 + Hh - y);
        d += `M${PT(Q(X(ya) / W, ya / Hh))} L${PT(Q(X(yb) / W, yb / Hh))} `;
      }
      return d;
    };
    function drawFence(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0);
      const [a, b] = lineAt(o, t), sMid = o.s || scaleAt(S.plate, (a[1] + b[1]) / 2), H0 = o.h || 115, dir = o.dir ?? 1;
      const Lx = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(Lx / ((o.post || 140) * sMid)));
      const lean = clamp(kv(o.lean, t, 0), 0, 1) * 55, fv = clamp(kv(o.fall, t, 0), 0, 1), fE = keyEnd(o.fall);
      let th = lean + (90 - lean) * fv * fv;
      if (fE != null && t > fE) th = 90 - 4 * Math.exp(-(t - fE) * 6) * Math.abs(Math.sin((t - fE) * 18));
      th *= dir;
      const gt = o.gate, g0 = gt ? gt.at[0] : 2, g1 = gt ? gt.at[1] : 2;
      let fr = "", ms = "", gfr = "", gms = "", pMax = 0, w = sMid;
      for (let i = 0; i < n; i++) {
        let u0 = i / n, u1 = (i + 1) / n;
        // skip the gate's span (drawn below), keep the parts either side
        const segs = u1 <= g0 || u0 >= g1 ? [[u0, u1]] : [[u0, Math.min(u1, g0)], [Math.max(u0, g1), u1]].filter(([x, y]) => y - x > 1e-3);
        for (const [v0, v1] of segs) {
          const p0 = L2(a, b, v0), p1 = L2(a, b, v1), s = o.s || scaleAt(S.plate, (p0[1] + p1[1]) / 2), T = o.fallX ? [o.fallX * H0 * s * Math.sin(Math.abs(th) * D2R), -H0 * s * Math.cos(th * D2R)] : topOff(H0 * s, th), Q = (x, y) => panelPt(p0, p1, T, x, y); // H2-E025 v03.1: fallX = falls sideways (flattened by a tank in side view)
          const Wu = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / s;
          ms += meshD(Q, Wu, H0, 9);
          fr += `M${PT(Q(0, 1))} L${PT(Q(1, 1))} `;
          if (Math.abs(v0 - i / n) < 1e-6 || Math.abs(v0 - g1) < 1e-6) fr += `M${PT(Q(0, -0.02))} L${PT(Q(0, 1.04))} `;
          if (i === n - 1 && Math.abs(v1 - 1) < 1e-6) fr += `M${PT(Q(1, -0.02))} L${PT(Q(1, 1.04))} `;
          if (Math.abs(v1 - g0) < 1e-6) fr += `M${PT(Q(1, -0.02))} L${PT(Q(1, 1.04))} `;
          pMax = Math.max(pMax, p0[1], p1[1]); w = s;
        }
      }
      if (gt) {
        // the gate leaf swings about its hinge post (the free end moves toward / away from the camera), stays upright
        const hl = gt.hinge === "right", A0 = L2(a, b, hl ? g1 : g0), B0 = L2(a, b, hl ? g0 : g1), s = o.s || scaleAt(S.plate, (A0[1] + B0[1]) / 2);
        const op = clamp(kv(gt.open, t, 0), 0, 1) * 85 * D2R, dl = [B0[0] - A0[0], B0[1] - A0[1]], len = Math.hypot(dl[0], dl[1]);
        const fr2 = [A0[0] + dl[0] * Math.cos(op), A0[1] + dl[1] * Math.cos(op) + (gt.toward === false ? -0.45 : 0.85) * len * Math.sin(op)];
        const T = topOff(H0 * 0.96 * s, 0), Q = (x, y) => panelPt(A0, fr2, T, x, y), Wu = Math.max(4, Math.hypot(fr2[0] - A0[0], fr2[1] - A0[1]) / s);
        gms = meshD(Q, Wu, H0 * 0.96, 9);
        gfr = `M${PT(Q(0, 0.02))} L${PT(Q(1, 0.02))} L${PT(Q(1, 1))} L${PT(Q(0, 1))} Z M${PT(Q(0, 0.5))} L${PT(Q(1, 0.5))}`;
        pMax = Math.max(pMax, fr2[1], A0[1]);
      }
      E.mesh.setAttribute("d", ms); E.mesh.setAttribute("stroke-width", F1(Math.max(0.6, 0.55 * w)));
      E.gmesh.setAttribute("d", gms); E.gmesh.setAttribute("stroke-width", F1(Math.max(0.6, 0.55 * w)));
      E.ink.setAttribute("d", fr); E.ink.setAttribute("stroke-width", F1(4.6 * w)); E.col.setAttribute("d", fr); E.col.setAttribute("stroke-width", F1(2.6 * w));
      E.gink.setAttribute("d", gfr); E.gink.setAttribute("stroke-width", F1(3.8 * w)); E.gcol.setAttribute("d", gfr); E.gcol.setAttribute("stroke-width", F1(2 * w));
      // the crash: dust along the base line and where the top lands
      const T1 = o.fallX ? [o.fallX * H0 * sMid, 0] : topOff(H0 * sMid, 90 * dir), pts = [];
      for (let k = 0; k < 8; k++) { const p = L2(a, b, (k + 0.5) / 8); pts.push(p, [p[0] + T1[0], p[1] + T1[1]]); }
      drawPuffs(E.puffs, pts, fE == null ? null : t - fE, 16 * sMid, 1, 1.6);
      o._z = o.z ?? pMax;
    }
    OBJ.fence = { make: (g, o) => makeFence(g, o), draw: (E, o, t, on, S) => drawFence(E, o, t, on, S) };

    // ---- shelf: a supermarket shelf unit (gondola, ≈ 1.8 m tall, 1.25 m wide, 0.5 m deep). { type: "shelf", x, y (the foot on the
    //   floor: side view = the end it pivots on), s?, face? (1 = the shelves' fronts to the right in side view), dir? (±1, the way
    //   it falls on screen; default backward, away from the fronts), view?: "side" |
    //   "front", tilt?: 0..1 | [[t, v]] (side: tips over about the foot, 1 = lying flat on its back/front toward `face`; front:
    //   falls toward the camera, foreshortened), tins?: true (stocked; some tins drop off as it tips), color? (#d9dde0), z? }.
    //   Day 53: someone pinned under it = an actor lying (lie_back) with the shelf at tilt ≈ 0.92 over the legs; heaving it up =
    //   tilt keys going back down while the actor pushes (pose push / bar_strain under it).
    function makeShelf(g, o) {
      const E = { G: el("g", {}, g), r: rng(hash("shelf:" + (o.seed || 0))) }, c = o.color || "#d9dde0", dk = shadeHex(c, 0.7);
      E.U = el("g", {}, E.G);
      const P = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2.2, "stroke-linejoin": "round" }, E.U);
      const side = (o.view || "side") === "side", W = side ? 30 : 72, Hh = 104;
      P(`M0,0 L${W},0 L${W},${-Hh} L0,${-Hh} Z`, side ? dk : "#8e959b");
      const shelves = [-8, -30, -52, -74, -96];
      const tinCols = ["#c8322a", "#f2a65a", "#2f6fd0", "#e0b13a", "#3f8f4a", "#e8e2d2"];
      shelves.forEach((y, i) => {
        if (side) P(`M0,${y} L${W + 4},${y - 3} L${W + 4},${y + 0.5} L0,${y + 2.5} Z`, c, 1.4);
        else P(`M-2,${y} L${W + 2},${y} L${W + 2},${y + 3} L-2,${y + 3} Z`, c, 1.4);
        if (o.tins === false || i === 0) return;
        const nT = side ? 3 : 9;
        for (let k = 0; k < nT; k++) {
          const tw = side ? 6 : 6.4, x = side ? 3 + k * 9 : 3 + k * 7.6, col = tinCols[(i * 3 + k) % tinCols.length];
          el("rect", { x, y: y - 9, width: tw, height: 9, rx: 0.8, fill: "#c4c9cd", stroke: INK, "stroke-width": 1 }, E.U);
          el("rect", { x, y: y - 6.6, width: tw, height: 4.4, fill: col, stroke: INK, "stroke-width": 0.5 }, E.U);
        }
      });
      if (side) P(`M${W - 2},0 L${W + 8},0 L${W + 8},-3 L${W - 2},-3 Z`, "#6f767c", 1.4); // the base foot
      // a few loose tins that fall off as it tips
      E.loose = Array.from({ length: o.tins === false ? 0 : 5 }, (_, i) => {
        const gg = el("g", { opacity: 0 }, E.G);
        el("rect", { x: -3, y: -4.5, width: 6, height: 9, rx: 0.8, fill: "#c4c9cd", stroke: INK, "stroke-width": 1 }, gg);
        el("rect", { x: -3, y: -2.2, width: 6, height: 4.4, fill: tinCols[i % tinCols.length], stroke: INK, "stroke-width": 0.5 }, gg);
        return { gg, y0: shelves[1 + (i % 4)] - 4.5, x0: side ? 6 + (i % 3) * 8 : 8 + i * 13, dx: 20 + E.r() * 40, spin: (E.r() - 0.5) * 900, d: 0.15 + E.r() * 0.35 };
      });
      E.side = side; E.W = W; E.Hh = Hh;
      return E;
    }
    function drawShelf(E, o, t, on, S) {
      const s = o.s || scaleAt(S.plate, o.y), f = o.face || 1, v = clamp(kv(o.tilt, t, 0), 0, 1), e = v;
      o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0);
      E.G.setAttribute("transform", `translate(${F1(o.x)},${F1(o.y)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
      const dl = (o.dir ?? -f) * f; // the way it falls on screen (default: backward, away from the shelf fronts)
      if (E.side) E.U.setAttribute("transform", dl < 0 ? `rotate(${F1(-90 * e)},0,0)` : `rotate(${F1(90 * e)},${E.W},0)`);
      else { const k = Math.cos(e * Math.PI / 2), sh = 0.45 * Math.sin(e * Math.PI / 2); E.U.setAttribute("transform", `matrix(1,0,0,${(k - sh).toFixed(3)},0,0)`); }
      // loose tins: leave their shelf once it passes 25 %, fall to the floor and roll away
      const t0 = keyCross(o.tilt, 0.25);
      E.loose.forEach((L, i) => {
        const tau = t0 == null ? -1 : t - t0 - L.d * 0.5;
        if (tau < 0) { L.gg.setAttribute("opacity", 0); return; }
        const u = clamp(tau / 0.55, 0, 1), x = (E.side ? (dl < 0 ? -1 : 1) : 1) * L.dx * Math.min(1, tau * 1.6) + L.x0 * (1 - u), y = lerp(L.y0 * (1 - 0.6 * e), -4.5, u * u);
        L.gg.setAttribute("opacity", 1); L.gg.setAttribute("transform", `translate(${F1(x)},${F1(y)}) rotate(${F1(L.spin * Math.min(1, tau))})`);
      });
    }
    OBJ.shelf = { make: (g, o) => makeShelf(g, o), draw: (E, o, t, on, S) => drawShelf(E, o, t, on, S) };

    // ---- VEH ob_truck: the outside-broadcast truck (≈ 11.5 m, 3.9 m tall: 650 × 222 rig units), plain white/grey box body, no
    //   text or logos, a satellite dish folded flat on the roof, roof rails, a side door with steps, rear doors (`backDoors: [[t,
    //   0..1]]`: the near leaf swings out, the dark inside with racks shows), and a generator box bolted on the rear chassis under
    //   the doors: `gen: [[t0, t1]]` (running: it vibrates, exhaust puffs from its stack, `genRings: true` = sound arcs), `lever:
    //   [[t, 0..1]]` (the start lever on its side: 0 = down/off, 1 = thrown up), the cable socket at rig [−352, −58] (stage x =
    //   x − face·s·352, y − s·58: hang a `rope { style: "hose", w: 3 }` from there). Seats driver / passenger. Every vehicle field
    //   works (run, lights, hazard, moves…).
    VEH.ob_truck = { L: 690, color: "#eceeed", cab: "#dfe3e6", wheels: [[-236, 28], [-170, 28], [212, 28]], seats: { driver: [236, -96], passenger: [206, -96] },
      box: "M-330,-40 L-330,-212 Q-330,-222 -320,-222 L156,-222 Q166,-222 166,-212 L166,-40 Z",
      chassis: "M-336,-40 L190,-40 L190,-28 L-336,-28 Z",
      body: "M172,-34 L172,-182 L252,-182 Q270,-178 278,-152 L288,-106 Q300,-98 300,-82 L300,-34 Z",
      glass: "M184,-172 L248,-172 L264,-120 L184,-120 Z",
      detail: "M-330,-118 L166,-118",
      extra: [["M-330,-58 L166,-58 L166,-40 L-330,-40 Z", "shade"], ["M-266,-28 A62,20 0 0,1 -140,-28 Z M180,-28 A32,18 0 0,1 244,-28 Z", "#1c1e20"], // flat wheel wells (a 30-radius arc over a 118 span blew up into a tall black dome)
        ["M-10,-200 L36,-200 L36,-62 L-10,-62 Z", "#e2e5e6"], ["M28,-136 L33,-136 L33,-124 L28,-124 Z", "#8c9196"], ["M-12,-62 L38,-62 L38,-52 L-12,-52 Z M-8,-52 L34,-52 L34,-44 L-8,-44 Z", "#9aa1a7"],
        ["M-300,-226 L130,-226 L130,-230 L-300,-230 Z", "#9aa1a7"], ["M290,-60 L304,-60 L304,-34 L290,-34 Z", "#34373a"], ["M262,-148 L282,-152 L284,-136 L264,-133 Z", "#2e3134"],
        ["M-120,-200 L-60,-200 L-60,-150 L-120,-150 Z M-220,-200 L-160,-200 L-160,-150 L-220,-150 Z", "#d4d9dc"]],
      light: [294, -76], exhaust: [168, -36],
      make(V, o) {
        // satellite dish folded flat on the roof (dish face down on its mount, the feed arm folded along it)
        el("path", { d: "M-40,-230 L-34,-240 L-6,-240 L0,-230 Z", fill: "#9aa1a7", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, V.body);
        el("path", { d: "M-96,-240 Q-20,-272 56,-240 Z", fill: "#e8ebec", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, V.body);
        el("path", { d: "M-80,-243 Q-20,-262 40,-243", fill: "none", stroke: "#b9c0c6", "stroke-width": 2 }, V.body);
        el("path", { d: "M-20,-252 L52,-244 L60,-248", fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, V.body);
        // rear doors (closed seam lines) + the opening
        V.obIn = el("path", { d: "M-330,-212 L-330,-124 L-322,-124 L-322,-212 Z", fill: "#1d2126", opacity: 0 }, V.body);
        el("path", { d: "M-324,-214 L-324,-122", stroke: shadeHex(o.color || this.color, 0.72), "stroke-width": 2 }, V.body);
        V.obLeaf = el("path", { fill: o.color || this.color, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round", opacity: 0 }, V.body);
        V.obRack = el("path", { d: "", fill: "none", stroke: "#5b6166", "stroke-width": 2, opacity: 0 }, V.body);
        // generator: a steel box on the rear chassis below the doors, louvres, exhaust stack, the start lever on its side
        V.genG = el("g", {}, V.body);
        el("path", { d: "M-392,-30 L-334,-30 L-334,-116 L-392,-116 Z", fill: "#7d868e", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, V.genG);
        let lv = ""; for (let y = -104; y <= -50; y += 9) lv += `M-386,${y} L-352,${y} `;
        el("path", { d: lv, stroke: "#4a5158", "stroke-width": 2.2 }, V.genG);
        el("path", { d: "M-344,-110 L-338,-110 L-338,-96 L-344,-96 Z", fill: "#d9b23a", stroke: INK, "stroke-width": 1.4 }, V.genG); // the socket panel lid
        el("path", { d: "M-380,-116 L-380,-142", stroke: INK, "stroke-width": 7, "stroke-linecap": "round" }, V.genG);
        el("path", { d: "M-380,-116 L-380,-142", stroke: "#5b6166", "stroke-width": 3.6, "stroke-linecap": "round" }, V.genG);
        el("circle", { cx: -352, cy: -58, r: 4, fill: "#2b2f33", stroke: INK, "stroke-width": 1.4 }, V.genG); // the cable socket
        V.lever = el("path", { fill: "none", stroke: INK, "stroke-width": 4.6, "stroke-linecap": "round" }, V.genG);
        V.leverC = el("path", { fill: "none", stroke: "#c8322a", "stroke-width": 2.4, "stroke-linecap": "round" }, V.genG);
        el("circle", { cx: -364, cy: -70, r: 3.4, fill: "#3b3f44", stroke: INK, "stroke-width": 1.2 }, V.genG);
        V.genPuffs = Array.from({ length: 5 }, () => el("circle", { r: 4, fill: "#6a6a6e", opacity: 0 }, V.body));
        V.genRings = Array.from({ length: 6 }, () => el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, V.body));
      },
      draw(V, o, t) {
        const v = clamp(keyAt(o.backDoors, t, 0), 0, 1), op = v > 0.02, w = 64 * v;
        V.obIn.setAttribute("opacity", op ? 1 : 0); V.obLeaf.setAttribute("opacity", op ? 1 : 0); V.obRack.setAttribute("opacity", op ? 1 : 0);
        if (op) {
          V.obLeaf.setAttribute("d", `M-330,-213 L${F1(-330 - w)},${F1(-209 + 6 * v)} L${F1(-330 - w)},${F1(-127 + 3 * v)} L-330,-123 Z`);
          V.obRack.setAttribute("d", "M-328,-196 L-324,-196 M-328,-176 L-324,-176 M-328,-156 L-324,-156 M-328,-136 L-324,-136");
        }
        const run = inRanges(o.gen, t), vib = run ? Math.sin(t * 70) * 1.1 : 0;
        V.genG.setAttribute("transform", `translate(${F1(vib * 0.5)},${F1(vib)})`);
        const lvA = (-60 + 100 * smooth(clamp(keyAt(o.lever, t, 0), 0, 1))) * D2R, lp = [-364 + 22 * Math.sin(lvA), -70 - 22 * Math.cos(lvA)];
        const ld = `M-364,-70 L${F1(lp[0])},${F1(lp[1])}`; V.lever.setAttribute("d", ld); V.leverC.setAttribute("d", ld);
        V.genPuffs.forEach((p, k) => { const age = (t * 1.6 + k / 5) % 1; p.setAttribute("cx", F1(-380 - age * 26)); p.setAttribute("cy", F1(-146 - age * 60)); p.setAttribute("r", F1(5 + age * 16)); p.setAttribute("opacity", run ? (0.55 * (1 - age)).toFixed(3) : 0); });
        V.genRings.forEach((p, i) => {
          const k = Math.floor(i / 2), sd = i % 2 ? 1 : -1, per = 0.6, age = ((t + (k * per) / 3) % per) / per, r = 30 + 50 * age, show = run && o.genRings;
          p.setAttribute("opacity", show ? (0.85 * (1 - age)).toFixed(3) : 0);
          if (show) p.setAttribute("d", `M${F1(-362 + sd * r * Math.cos(-0.6))},${F1(-74 + r * Math.sin(-0.6))} A${F1(r)},${F1(r)} 0 0 ${sd > 0 ? 1 : 0} ${F1(-362 + sd * r * Math.cos(0.6))},${F1(-74 + r * Math.sin(0.6))}`);
        });
      } };

    // ---- lorry back doors (H2-E020 Day 33, the food lorry): `backDoors: [[t, 0..1]]` on any `lorry` — the near rear leaf swings out
    //   (1 = wide open), the dark box inside with stacked brown boxes of tins; `torn: true` = the leaf hangs off one hinge, skewed;
    //   `cargo: false` = an empty box. Boxes flying out: free `prop` objects `box_tins` with `go: { to, at, dur, arc, spin }`.
    if (VEH.lorry && !VEH.lorry.make && !VEH.lorry.draw) {
      VEH.lorry.make = function (V, o) {
        if (!o.backDoors && !o.torn) return;
        V.lIn = el("g", { opacity: 0 }, V.body);
        el("path", { d: "M-300,-226 L-286,-226 L-286,-40 L-300,-40 Z", fill: "#16191c" }, V.lIn);
        if (o.cargo !== false) for (let k = 0; k < 6; k++) el("path", { d: `M-299,${-60 - k * 26} L-287,${-60 - k * 26} L-287,${-84 - k * 26} L-299,${-84 - k * 26} Z`, fill: "#b07a45", stroke: INK, "stroke-width": 1.4 }, V.lIn);
        V.lLeaf = el("path", { fill: o.color || this.color, stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round", opacity: 0 }, V.body);
        V.lBar = el("path", { fill: "none", stroke: "#8c9196", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, V.body);
      };
      VEH.lorry.draw = function (V, o, t) {
        if (!V.lIn) return;
        const v = o.torn ? Math.max(0.85, clamp(keyAt(o.backDoors, t, 1), 0, 1)) : clamp(keyAt(o.backDoors, t, 0), 0, 1), op = v > 0.02, w = 92 * v;
        V.lIn.setAttribute("opacity", op ? 1 : 0); V.lLeaf.setAttribute("opacity", op ? 1 : 0); V.lBar.setAttribute("opacity", op ? 1 : 0);
        if (!op) return;
        const d = o.torn ? `M-300,-150 L${F1(-300 - w)},-98 L${F1(-300 - w * 0.86)},-6 L-300,-40 Z` : `M-300,-226 L${F1(-300 - w)},${F1(-220 + 8 * v)} L${F1(-300 - w)},${F1(-44 + 4 * v)} L-300,-40 Z`;
        V.lLeaf.setAttribute("d", d);
        V.lBar.setAttribute("d", o.torn ? `M${F1(-300 - w * 0.5)},-112 L${F1(-300 - w * 0.45)},-30` : `M${F1(-300 - w * 0.5)},${F1(-210 + 6 * v)} L${F1(-300 - w * 0.5)},${F1(-56 + 3 * v)}`);
      };
    }
  }

  let H2_E024S = null;
  // ================================================================ H2-E024 (hunter, Wyke Castle, 2026-11-01): ARCHERY on the stage
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E024 archery)". Pieces here:
  //   OBJ arrow       { from: "<actor>" | [x, y], to: [x, y] | { actor, pt }, t, flight?, arc? (0 flat … 1 a clout arc dropping
  //                   almost straight down), style?: hero|ansel|fish, stick?: "body"(auto for an actor)|"wood"|"ground"|"water"|"none",
  //                   hit?: {…} | false, kill?: true, line?: true (fish: the line from the reel), loose?: false, depth?, s? }
  //                   — silent: no flash, no smoke; the arrow flies nose-first along its arc with a faint streak and STAYS where it
  //                   lands (in a body it rides the body as it falls and lies; a head hit kills, a body hit does not stop the dead)
  //   step shoot      { t (the release), shoot: { to, arc?, flight?, aim?, hold? (0.5), nock?: false, stance?: "kneel", style?,
  //                   stick?, hit?, recover? } } — nock from the quiver → set → draw → hold → loose, and the arrow object
  //   step bow_snap   { t, bow_snap: true } — the string breaks at full draw (crack flash, the halves flick loose)
  //   actor arrows    [{ part: "head"|"chest"|"shoulder"|"neck"|…, angle (deg: 0 = out forward, −90 = up), world?: true, style?,
  //                   len? }] — arrows already stuck in a body (shot earlier)
  //   actor quiver    n (+ steps { t, quiver: n }) — arrows shown in the quiver; a shoot step that nocks takes one
  //   crowd arrows    { n | frac, style?, part?: "head"|"chest"|"mix", angle? (−70), world? (true), seed? } — the dead lying with
  //                   white arrows in them; crowd kill waves take arrow: { from: [x, y], style?, flight? (0.3), arc? (0.12) }
  //   step perch      { t, perch: { actor, hand? (0) } | null } — a bird standing on a falconer's glove (until a later go)
  //   OBJ tree_seat   a tree seat strapped to a trunk + the harness tether to its actor; `slip` = Jago's seat strap slips
  //   gait stalk      a deep crouch walk behind a field wall
  {
    const ARCH = H.ARCH;
    GAIT.stalk = { stride: 110, cyc: "stalk" }; SPEED.stalk = 45;
    const nrm2 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const propObj = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    const isBow = (p) => !!(p && ARCH.BOWS[p.type]);
    const HEADISH = new Set(["head", "face", "neck"]);
    const segAng = (J, part) => (HEADISH.has(part) ? J.head.ang : Math.atan2(J.up[1], J.up[0]) / D2R);
    const segBase = (part) => (HEADISH.has(part) ? 0 : -90);
    // an actor at shot time T, pure (its own hit-stop clock): state, joints, px per unit, a figure-unit → stage-px mapper
    function actorAt(A, T) {
      const ta = aClock(A, T), st = actorState(A, ta, CUR ? CUR.plate : null), J = actorJoints(A, st, ta, 1), hs = (st.sNow || 1) * (A.spec.height || 1), f = st.face || 1;
      return { st, J, hs, f, P: (q) => [st.x + f * q[0] * hs, st.y + q[1] * hs] };
    }
    function propAt(A, T) { let p = A.prop || null; for (const s of A.do || []) { if (s.t > T) break; if (s.prop !== undefined) p = s.prop; } return propObj(p); }
    // ---- the flight path: launch P0 (the bow's grip at the release), landing P1 (a point / a body part at arrival), a parabola
    // with height H (arc) — x moves evenly, the arrow turns nose-first along the curve
    function arrowPath(o, S) {
      if (o._path) return o._path;
      const T0 = o.t ?? o.at ?? 0, F = o.flight ?? 0.3, T1 = T0 + F;
      let P0, k0 = null, sty = o.style, v3 = null;
      const A = typeof o.from === "string" ? S.actors[o.from] : null;
      if (A) {
        const Z = actorAt(A, T0), pr = propObj(Z.st.prop) || propAt(A, T0);
        let q = Z.J.hand[0];
        if (isBow(pr)) { const G = ARCH.bowGeo(Z.J, pr); q = add2(G.G, mul2(G.d, 4)); sty = sty || pr.arrow || ARCH.BOWS[pr.type].arrow; v3 = G.view3 || null; }
        else if (o.style === "bolt" && pr && H.GUN[pr.type]) { const m = H.gunMuzzle(Z.J, pr); if (m) q = m.p; } // archery 2026-11-23: a bolt leaves the crossbow's muzzle
        P0 = Z.P(q); k0 = Z.hs;
      } else P0 = Array.isArray(o.from) ? o.from : [o.x ?? 0, o.y ?? 0];
      const B = o.to && !Array.isArray(o.to) && o.to.actor ? S.actors[o.to.actor] : null;
      let P1, tJ = null, tf = 1, part = null, k1 = null;
      if (B && B.spec.kind === "animal") { part = o.to.pt || "chest"; const st = actorState(B, T1 - 0.004, S.plate), sp = H.animalKit(B.spec.species).sp, hs = (st.sNow || 1) * (B.spec.height || 1), f = st.face || 1; P1 = [st.x + f * sp.bl * (part === "head" ? 0.62 : 0.3) * hs, st.y - (sp.legU + sp.legL + sp.bh * (part === "head" ? 1.4 : 0.4)) * hs]; k1 = hs * 2.6; }
      else if (B) { part = o.to.pt || "head"; const Z = actorAt(B, T1 - 0.004); P1 = Z.P(bodyPt(Z.J, part)); tJ = Z.J; tf = Z.f; k1 = Z.hs; }
      else P1 = Array.isArray(o.to) ? o.to : v3 === "toward" ? [P0[0] + 26, P0[1] + 34] : [P0[0] + 900, P0[1]]; // archery 2026-11-23: at the lens by default
      const dx = P1[0] - P0[0], dy = P1[1] - P0[1], Hh = (o.arc || 0) * Math.max(Math.abs(dx) * 0.95, 160);
      const k = o.s || k0 || k1 || scaleAt(S.plate, P1[1]);
      // archery 2026-11-23: an arrow along the DEPTH (from a bow seen from behind / in front, or `depth3` / `s1` on the object): its size runs
      // from the bow's to the target's (shot away into the picture) or grows toward the lens (`s1`, default 3.2 x at the camera), its
      // length foreshortened (`fore`, 0.4)
      const d3 = o.s1 != null || o.depth3 || v3;
      const kEnd = !d3 ? null : o.s1 ?? (v3 === "toward" ? k * 3.2 : k1 || scaleAt(S.plate, P1[1]));
      const fore = o.fore ?? (d3 ? 0.4 : 1);
      Object.defineProperty(o, "_path", { value: { T0, T1, F, P0, P1, dx, dy, H: Hh, k, kEnd, fore, v3: v3 || o.depth3 || null, sty: sty || "hero", B, part, tJ, tf, A }, writable: true, configurable: true, enumerable: false }); // never serialised (validate stringifies the stage)
      return o._path;
    }
    const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], mul2 = (a, s) => [a[0] * s, a[1] * s];
    const pathAt = (Q, u) => [Q.P0[0] + Q.dx * u, Q.P0[1] + Q.dy * u - 4 * Q.H * u * (1 - u)];
    const tanAt = (Q, u) => nrm2([Q.dx, Q.dy - 4 * Q.H * (1 - 2 * u)]);
    // one arrow drawing in its own group: local frame tip at 0, shaft along −x (units), placed by translate / rotate / scale
    function arrowGroup(g, sty) { const G = el("g", { opacity: 0 }, g); const E = ARCH.arrowEls(G, sty); ARCH.setArrow(E, [-(ARCH.ARROW[sty] || ARCH.ARROW.hero).L, 0], [1, 0], 1, true); return { G, E, sty }; }
    function placeArrow(AG, p, v, k, show, fore) { if (!show) { AG.G.setAttribute("opacity", 0); return; } AG.G.setAttribute("opacity", 1); AG.G.setAttribute("transform", `translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) rotate(${(Math.atan2(v[1], v[0]) / D2R).toFixed(2)}) scale(${fore != null && fore !== 1 ? `${(k * fore).toFixed(3)},${k.toFixed(3)}` : k.toFixed(3)})`); }
    // the reel of a fishing bow an actor holds, in stage px (the line's start)
    function reelPx(A) {
      const q = A && A.F && A.F.prop && A.F.prop.g && A.F.prop.g.__geo && A.F.prop.g.__geo.reel;
      if (!q || !A.cur || A.cur.hidden) return null;
      const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1);
      return [A.cur.x + (A.cur.face || 1) * q[0] * hs, A.cur.y + q[1] * hs];
    }
    // archery 2026-11-23: a FIRE arrow (`fire: true` on the object / the shoot): a flame on the point from `lit` s before the release (on the
    // nocked arrow at full draw), streaming back in flight, burning on where it sticks (wood / ground: `burnFor` s, 6) - in a body the body
    // burns (actor burn, motion 17 mantle when the cast is at 17)
    // an arrow coming straight at the camera: the point head-on (a steel diamond), the shaft a dot behind it, the vanes a cross round it
    function noseOn38(E, p, k, show, sty) {
      const N = E.nose || (E.nose = { g: el("g", { opacity: 0 }, E.g) });
      if (!N.vane) { N.vane = el("path", { fill: "none", stroke: (ARCH.ARROW[sty] || ARCH.ARROW.hero).fletch || "#f2f2ee", "stroke-width": 1.3, "stroke-linecap": "round" }, N.g); N.shaft = el("circle", { r: 1.1, fill: (ARCH.ARROW[sty] || ARCH.ARROW.hero).shaft, stroke: INK, "stroke-width": 0.4 }, N.g); N.head = el("path", { d: "M0,-2.4 L1.8,0 L0,2.4 L-1.8,0 Z", fill: (ARCH.ARROW[sty] || ARCH.ARROW.hero).headC, stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, N.g); N.vane.setAttribute("d", "M-3.2,-3.2 L3.2,3.2 M-3.2,3.2 L3.2,-3.2"); }
      if (!show) { N.g.setAttribute("opacity", 0); return; }
      N.g.setAttribute("opacity", 1); N.g.setAttribute("transform", `translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) scale(${k.toFixed(3)})`);
    }
    function fireArrow38(E, o, Q, t, tipP, stick, S) {
      const F = E.fire || (E.fire = { glow: el("circle", { fill: "#ffb347", opacity: 0 }, E.g), out: el("path", { fill: "#ff7a1e", stroke: "#b8420e", "stroke-width": 0.4, opacity: 0 }, E.g), core: el("path", { fill: "#ffe27a", opacity: 0 }, E.g) });
      const hide = () => { F.glow.setAttribute("opacity", 0); F.out.setAttribute("opacity", 0); F.core.setAttribute("opacity", 0); };
      let p = null, dir = [0, -1], kk = Q.k;
      const tau = t - Q.T0;
      if (tau < 0) { // lit on the bow before the release: on the nocked point (bow) / the muzzle (crossbow)
        if (tau < -(o.lit ?? 1.2) || !Q.A || !Q.A.cur || Q.A.cur.hidden) return hide();
        const A = Q.A, hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), f = A.cur.face || 1, pg = A.F && A.F.prop && A.F.prop.g;
        let q = pg && pg.__geo && pg.__geo.tip; if (!q && A.J && A.F.prop) { const m = H.gunMuzzle(A.J, A.F.prop); q = m && m.p; }
        if (!q) return hide();
        p = [A.cur.x + f * q[0] * hs, A.cur.y + q[1] * hs]; kk = hs;
      } else if (tau < Q.F || stick === "none") { if (!tipP) return hide(); p = tipP; const v = tanAt(Q, Math.min(tau / Q.F, 1.6)); dir = [-v[0], -v[1] - 0.6]; }
      else if (stick === "body" || stick === "water" || t > Q.T1 + (o.burnFor ?? 6)) return hide();
      else { p = Q.P1; kk = Q.kEnd != null ? Q.kEnd : Q.k; }
      flame38(F, p, dir, kk, t);
    }
    function flame38(F, p, dir, kk, t) {
      const fl = 1 + 0.18 * Math.sin(t * 31 + 1.3) + 0.1 * Math.sin(t * 53), L = 6.5 * kk * fl, W = 2.2 * kk, l0 = Math.hypot(dir[0], dir[1]) || 1, d = [dir[0] / l0, dir[1] / l0], n = [-d[1], d[0]];
      const at = (a, b) => `${(p[0] + d[0] * a + n[0] * b).toFixed(1)},${(p[1] + d[1] * a + n[1] * b).toFixed(1)}`;
      F.out.setAttribute("d", `M${at(-W * 0.4, 0)} C${at(0, W)} ${at(L * 0.5, W * 0.9)} ${at(L, 0)} C${at(L * 0.5, -W * 0.9)} ${at(0, -W)} ${at(-W * 0.4, 0)} Z`); F.out.setAttribute("opacity", 0.95);
      F.core.setAttribute("d", `M${at(-W * 0.2, 0)} C${at(0, W * 0.5)} ${at(L * 0.3, W * 0.45)} ${at(L * 0.6, 0)} C${at(L * 0.3, -W * 0.45)} ${at(0, -W * 0.5)} ${at(-W * 0.2, 0)} Z`); F.core.setAttribute("opacity", 1);
      F.glow.setAttribute("cx", p[0].toFixed(1)); F.glow.setAttribute("cy", p[1].toFixed(1)); F.glow.setAttribute("r", (7 * kk * fl).toFixed(1)); F.glow.setAttribute("opacity", 0.22);
    }
    OBJ.xbow_ground = {
      make: (g, o) => { const G = el("g", { opacity: 0 }, g); const P0 = el("g", {}, G); H.PROPS.crossbow(P0, { ...(o.prop || {}), type: "crossbow", empty: true, nostring: true }); const str = el("path", { fill: "none", stroke: "#d9d4c4", "stroke-width": 1, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); return { G, P0, str }; },
      draw: (E, o, t, on, S) => {
        const A = S.actors[o.actor], show = on && t >= o.t0 && t < o.t1 && A && A.cur && A.J && !A.cur.hidden;
        E.G.setAttribute("opacity", show ? 1 : 0); E.str.setAttribute("opacity", show ? 1 : 0); if (!show) return;
        const f = A.cur.face || 1, hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), ox = A.cur.x + f * 16 * hs, oy = A.cur.y - 26 * hs;
        o._z = A.cur.y + 1;
        E.G.setAttribute("transform", `translate(${ox.toFixed(1)},${oy.toFixed(1)}) scale(${(f * hs).toFixed(3)},${hs.toFixed(3)}) rotate(90)`);
        const fr = (q) => [ox + f * -q[1] * hs, oy + q[0] * hs]; // the crossbow frame (rotated 90°: x down) → stage px
        const T1 = fr([17.6, -16.4]), T2 = fr([17.6, 8.6]);
        let M;
        if (t >= o.latch) M = fr([5.6, -4.2]);
        else { const h0 = A.J.hand[0], h1 = A.J.hand[1]; M = [A.cur.x + f * (h0[0] + h1[0]) / 2 * hs, A.cur.y + (h0[1] + h1[1]) / 2 * hs]; }
        E.str.setAttribute("d", `M${T1[0].toFixed(1)},${T1[1].toFixed(1)} L${M[0].toFixed(1)},${M[1].toFixed(1)} L${T2[0].toFixed(1)},${T2[1].toFixed(1)}`); E.str.setAttribute("stroke-width", (0.55 * hs).toFixed(2));
      },
    };
    OBJ.arrow = {
      make: (g, o) => {
        const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
        const sty = o.style || "hero";
        return { g, streak: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g), line: el("path", { fill: "none", stroke: "#f4f2ea", opacity: 0 }, g), lineInk: null,
          AG: {}, sty, splash: Array.from({ length: 7 }, () => el("path", { fill: "none", stroke: "#f4fbff", "stroke-linecap": "round", opacity: 0 }, g)), ring: el("ellipse", { fill: "none", stroke: "#f4fbff", opacity: 0 }, g) };
      },
      draw: (E, o, t, on, S) => {
        const Q = arrowPath(o, S), sty = Q.sty, A = ARCH.ARROW[sty] || ARCH.ARROW.hero, k = Q.k;
        for (const kk in E.AG) if (kk !== sty) placeArrow(E.AG[kk], [0, 0], [1, 0], 1, false);
        const AG = E.AG[sty] || (E.AG[sty] = arrowGroup(E.g, sty));
        const tau = t - Q.T0, off = () => { placeArrow(AG, [0, 0], [1, 0], 1, false); E.streak.setAttribute("opacity", 0); E.line.setAttribute("opacity", 0); E.splash.forEach((p) => p.setAttribute("opacity", 0)); E.ring.setAttribute("opacity", 0); };
        if (E.nose) noseOn38(E, [0, 0], 1, false);
        if (!on || tau < 0) return off();
        let tipP = null;
        const stick = o.stick || (Q.B ? "body" : "wood");
        if (tau < Q.F || stick === "none") {
          const u = tau / Q.F, p = pathAt(Q, u), v = tanAt(Q, Math.min(u, 1.6));
          if (stick === "none" && u > 3) return off();
          const kd = Q.kEnd != null ? Q.k + (Q.kEnd - Q.k) * Math.min(u, 1.6) : k; // archery 2026-11-23: along the depth
          if (Q.v3 === "toward") { placeArrow(AG, p, v, kd, false); noseOn38(E, p, kd, true, Q.sty); } // coming AT the lens: seen nose-on
          else placeArrow(AG, p, v, kd, true, Q.fore);
          tipP = p;
          const u0 = Math.max(0, u - 0.22), q0 = pathAt(Q, u0), tail = [p[0] - v[0] * A.L * k, p[1] - v[1] * A.L * k];
          E.streak.setAttribute("d", `M${q0[0].toFixed(1)},${q0[1].toFixed(1)} Q${pathAt(Q, (u0 + u) / 2).map((x) => x.toFixed(1)).join(",")} ${tail[0].toFixed(1)},${tail[1].toFixed(1)}`);
          E.streak.setAttribute("stroke-width", (0.7 * k).toFixed(2)); E.streak.setAttribute("opacity", u < 1 ? 0.32 : 0);
          E.splash.forEach((pp) => pp.setAttribute("opacity", 0)); E.ring.setAttribute("opacity", 0);
        } else {
          E.streak.setAttribute("opacity", 0);
          const s2 = t - Q.T1, v = tanAt(Q, 1);
          if (stick === "body") { placeArrow(AG, [0, 0], [1, 0], 1, false); tipP = Q.P1; } // drawn on the body (stuck arrows)
          else if (stick === "water") {
            placeArrow(AG, [0, 0], [1, 0], 1, false); tipP = Q.P1;
            const u = s2 / 0.55, P1 = Q.P1;
            if (u < 1) { E.splash.forEach((pp, i) => { const ang = -Math.PI / 2 + (i - 3) * 0.24, h = (14 + (i % 3) * 6) * k / 2.4 * Math.sin(Math.min(1, u * 1.5) * Math.PI); pp.setAttribute("d", `M${(P1[0] + Math.cos(ang) * 2).toFixed(1)},${P1[1].toFixed(1)} L${(P1[0] + Math.cos(ang) * h * 0.8).toFixed(1)},${(P1[1] + Math.sin(ang) * h).toFixed(1)}`); pp.setAttribute("stroke-width", (0.9 * k).toFixed(2)); pp.setAttribute("opacity", (1 - u).toFixed(3)); }); E.ring.setAttribute("cx", P1[0].toFixed(1)); E.ring.setAttribute("cy", P1[1].toFixed(1)); E.ring.setAttribute("rx", ((3 + 16 * u) * k / 2.4).toFixed(1)); E.ring.setAttribute("ry", ((1 + 5 * u) * k / 2.4).toFixed(1)); E.ring.setAttribute("stroke-width", (0.6 * k).toFixed(2)); E.ring.setAttribute("opacity", (0.8 * (1 - u)).toFixed(3)); }
            else { E.splash.forEach((pp) => pp.setAttribute("opacity", 0)); E.ring.setAttribute("opacity", 0); }
          } else { // stuck in wood / the ground / a tree: buried a little, a short quiver
            const wob = s2 < 0.5 ? 6 * Math.exp(-9 * s2) * Math.sin(s2 * 58) : 0, a = (Math.atan2(v[1], v[0]) / D2R + wob) * D2R, vv = [Math.cos(a), Math.sin(a)], dep = (o.depth ?? (stick === "ground" ? 7 : 4)) * k;
            const p = [Q.P1[0] + v[0] * dep - (vv[0] - v[0]) * 0, Q.P1[1] + v[1] * dep];
            placeArrow(AG, p, vv, Q.kEnd != null ? Q.kEnd : k, true, Q.fore); tipP = Q.P1;
          }
        }
        if (o.fire) fireArrow38(E, o, Q, t, tipP, stick, S); // archery 2026-11-23: a lit arrow
        // the bowfishing line: from the reel of the bow that shot it to the arrow (sagging a little, humming once it is stuck)
        const lineOn = o.line ?? (sty === "fish" && !!Q.A);
        const R = lineOn && Q.A ? reelPx(Q.A) : null;
        if (R && tipP) {
          const s2 = t - Q.T1, hum = s2 > 0 && s2 < 1.2 ? Math.sin(s2 * 70) * 3 * Math.exp(-3 * s2) : 0, L2 = Math.hypot(tipP[0] - R[0], tipP[1] - R[1]);
          const mid = [(R[0] + tipP[0]) / 2, (R[1] + tipP[1]) / 2 + (o.sag ?? (tau < Q.F ? 0.02 : 0.05)) * L2 + hum];
          E.line.setAttribute("d", `M${R[0].toFixed(1)},${R[1].toFixed(1)} Q${mid[0].toFixed(1)},${mid[1].toFixed(1)} ${tipP[0].toFixed(1)},${tipP[1].toFixed(1)}`);
          E.line.setAttribute("stroke-width", Math.max(1.1, 0.45 * k).toFixed(2)); E.line.setAttribute("opacity", 0.95);
        } else E.line.setAttribute("opacity", 0);
      },
    };
    // ---- arrows stuck in a body: an extra body item on the figure, drawn every frame from its joints (moves as it falls / lies)
    function mkStuck(g, sty) { const A = ARCH.ARROW[sty] || ARCH.ARROW.hero; return { sty, ink: A.outline ? el("path", { fill: "none", stroke: INK, "stroke-width": A.w + 0.75, "stroke-linecap": "round" }, g) : null, sh: el("path", { fill: "none", stroke: A.shaft, "stroke-width": A.w, "stroke-linecap": "round" }, g), fl: el("path", { fill: A.fletch || "none", stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round" }, g), nk: el("path", { fill: "none", stroke: sty === "ansel" ? "#efe8d4" : INK, "stroke-width": 0.6, "stroke-linecap": "round" }, g) }; }
    function setStuck(E, J, part, ang, len) {
      if (ang == null) { [E.ink, E.sh, E.fl, E.nk].forEach((e) => e && e.setAttribute("d", "")); return; }
      const A = ARCH.ARROW[E.sty] || ARCH.ARROW.hero, d = [Math.cos(ang * D2R), Math.sin(ang * D2R)], base0 = HEADISH.has(part) ? J.head.c : bodyPt(J, part);
      const base = add2(base0, mul2(d, HEADISH.has(part) ? 9.4 : 1.3)), N = add2(base, mul2(d, len || A.L * 0.7)), D = ARCH.arrowD(N, [-d[0], -d[1]], E.sty, 1);
      const sd = `M${base[0].toFixed(2)},${base[1].toFixed(2)} L${N[0].toFixed(2)},${N[1].toFixed(2)}`;
      if (E.ink) E.ink.setAttribute("d", sd); E.sh.setAttribute("d", sd); E.fl.setAttribute("d", D.fl); E.nk.setAttribute("d", D.nock);
    }
    const STUCK = {
      make: (F, a, g) => ({ g, els: [] }),
      draw: (oo, J, a, st) => {
        const t = st && st.t != null ? st.t : 0;
        a.list.forEach((e, i) => {
          const E = oo.els[i] || (oo.els[i] = mkStuck(oo.g, e.style || "hero"));
          if (t < (e.from ?? -1e9) || (e.until != null && t >= e.until)) return setStuck(E, J, e.part, null); // archery 2026-11-23: `until` = pulled out
          let ang;
          if (e.obj) {
            const Q = arrowPath(e.obj, e.obj._stage);
            if (e.rel == null) { const v = tanAt(Q, 1), out = [-v[0] * (Q.tf || 1), -v[1]]; e.rel = Math.atan2(out[1], out[0]) / D2R - segAng(Q.tJ, e.part); }
            ang = segAng(J, e.part) + e.rel;
          } else if (e.out) { if (e.rel == null) e.rel = Math.atan2(e.out[1], e.out[0]) / D2R - e.seg0; ang = segAng(J, e.part) + e.rel; }
          else ang = e.world ? e.angle : e.angle + segAng(J, e.part) - segBase(e.part);
          const tau = t - (e.from ?? -1e9);
          if ((e.obj || e.out) && tau < 0.5) ang += 7 * Math.exp(-9 * tau) * Math.sin(tau * 55);
          setStuck(E, J, e.part, ang, e.len);
        });
      },
    };
    function stuckOn(F) {
      let x = F.acc.find((q) => q.def === STUCK);
      if (!x) { const gg = el("g", {}, F.g); const a = { type: "stuck_arrows", list: [] }; x = { a, def: STUCK, o: STUCK.make(F, a, gg), g: gg }; F.acc.push(x); }
      return x.a.list;
    }
    // ---- crowd kill waves with arrows: the arrows flying in (one pooled object per crowd)
    OBJ.arrow_volley = {
      make: (g) => ({ g, pool: [] }),
      draw: (E, o, t, on, S) => {
        const c = S.crowds[o.crowd]; if (!c) return;
        let used = 0;
        if (on) for (const R of o._runs || []) {
          const tau = t - (R.T1 - R.F); if (tau < 0 || tau >= R.F) continue;
          const AG = E.pool[used] && E.pool[used].sty === R.sty ? E.pool[used] : (E.pool[used] = arrowGroup(E.g, R.sty));
          const u = tau / R.F, p = pathAt(R, u), v = tanAt(R, u), kk = R.kEnd != null ? R.k + (R.kEnd - R.k) * u : R.k; placeArrow(AG, p, v, kk, true, R.fore);
          if (R.fire) { const F2 = (E.fl ||= [])[used] || (E.fl[used] = { glow: el("circle", { fill: "#ffb347", opacity: 0 }, E.g), out: el("path", { fill: "#ff7a1e", stroke: "#b8420e", "stroke-width": 0.4, opacity: 0 }, E.g), core: el("path", { fill: "#ffe27a", opacity: 0 }, E.g) }); flame38(F2, p, [-v[0], -v[1] - 0.6], kk, t + used * 0.37); }
          used++;
        }
        for (let i = used; i < E.pool.length; i++) placeArrow(E.pool[i], [0, 0], [1, 0], 1, false);
        if (E.fl) for (let i = 0; i < E.fl.length; i++) if (!E.fl[i]) continue; else if (i >= used || !(o._runs || []).some((R) => R.fire)) { E.fl[i].glow.setAttribute("opacity", 0); E.fl[i].out.setAttribute("opacity", 0); E.fl[i].core.setAttribute("opacity", 0); }
      },
    };
    // ---- a tree seat strapped to a pine 8 m up, and the harness tether. { x (trunk centre), y (seat top), s?, side? (1: the seat
    // sticks out to the right), trunk? (px, 22 × s), slip?: t (the seat strap slips: it tips down and hangs, rattling), tether?:
    // { actor, top? (px above the seat, 34 × s), slack? (px) }, color? }
    OBJ.tree_seat = {
      make: (g, o) => ({ strap: el("path", { fill: "none", stroke: "#262826", "stroke-linecap": "round" }, g), seat: el("path", { fill: o.color || "#2e3230", stroke: INK, "stroke-linejoin": "round" }, g), strut: el("path", { fill: "none", stroke: "#55595e", "stroke-linecap": "round" }, g), teth: el("path", { fill: "none", stroke: "#d9a23a", "stroke-linecap": "round" }, g), clip: el("circle", { fill: "#9aa1a6", stroke: INK }, g) }),
      draw: (E, o, t, on, S) => {
        const show = on ? 1 : 0;
        for (const k in E) E[k].setAttribute("opacity", show);
        if (!on) return;
        const s = o.s || scaleAt(S.plate, o.y), side = o.side || 1, tw = o.trunk || 22 * s, x0 = o.x + side * tw / 2, y = o.y;
        let ang = 0, drop = 0;
        if (o.slip != null && t >= o.slip) { const u = t - o.slip; ang = 72 * (u < 0.25 ? smooth(u / 0.25) : 1) + (u > 0.25 && u < 1.4 ? 9 * Math.exp(-4 * (u - 0.25)) * Math.sin((u - 0.25) * 26) : 0); drop = 6 * s * Math.min(1, u / 0.25); }
        const r = ang * D2R * side, R = (dx, dy) => [x0 + dx * Math.cos(r) - dy * Math.sin(r), y + drop + dx * Math.sin(r) + dy * Math.cos(r)];
        const w = 19 * s, th = 2.4 * s, f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
        E.seat.setAttribute("d", `M${f(R(0, 0))} L${f(R(side * w, 0))} L${f(R(side * w, th))} L${f(R(0, th))} Z`); E.seat.setAttribute("stroke-width", (0.5 * s).toFixed(2));
        E.strut.setAttribute("d", `M${f(R(side * w * 0.85, th))} L${f(R(0, 12 * s))}`); E.strut.setAttribute("stroke-width", (1.1 * s).toFixed(2));
        const top = (o.tether && o.tether.top) || 34 * s, sy = y - top;
        E.strap.setAttribute("d", `M${(o.x - tw / 2).toFixed(1)},${(y + 1.4 * s).toFixed(1)} Q${o.x.toFixed(1)},${(y + 3.8 * s).toFixed(1)} ${(o.x + tw / 2).toFixed(1)},${(y + 1.4 * s).toFixed(1)} M${(o.x - tw / 2).toFixed(1)},${(sy).toFixed(1)} Q${o.x.toFixed(1)},${(sy + 2.4 * s).toFixed(1)} ${(o.x + tw / 2).toFixed(1)},${sy.toFixed(1)}`); E.strap.setAttribute("stroke-width", (1.3 * s).toFixed(2));
        const A = o.tether && S.actors[o.tether.actor];
        if (A && A.J && A.cur && !A.cur.hidden) {
          const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), q = bodyPt(A.J, "back"), p = [A.cur.x + A.cur.face * q[0] * hs, A.cur.y + q[1] * hs], a0 = [o.x + side * tw * 0.3, sy + 1.2 * s];
          const L2 = Math.hypot(p[0] - a0[0], p[1] - a0[1]), sl = o.tether.slack ?? Math.max(0, 40 * s - L2 * 0.5);
          E.teth.setAttribute("d", `M${f(a0)} Q${f([(a0[0] + p[0]) / 2, (a0[1] + p[1]) / 2 + sl])} ${f(p)}`); E.teth.setAttribute("stroke-width", (0.9 * s).toFixed(2));
          E.clip.setAttribute("cx", p[0].toFixed(1)); E.clip.setAttribute("cy", p[1].toFixed(1)); E.clip.setAttribute("r", (0.9 * s).toFixed(2)); E.clip.setAttribute("stroke-width", (0.3 * s).toFixed(2));
        } else { E.teth.setAttribute("d", ""); E.clip.setAttribute("opacity", 0); }
      },
    };
    // ---- the mount pass (mountShot, before the strikes): shoot steps, arrows → hits on their targets, stuck arrows, the string
    // snap, quiver counts, crowd arrows, bird perches
    const DRAW2LOOSE = { bow_draw: "bow_loose", bow_hold: "bow_loose", bow_draw_down: "bow_loose_down", bow_draw_up: "bow_loose_up", bow_draw_kneel: "bow_loose_kneel", longbow_draw: "longbow_loose" };
    function lastPoseStep(A, T) { let p = null; for (const s of A.do || []) { if (s.t > T) break; if (s.pose) p = s; } return p; }
    function addObj24(S, o) { const g = el("g", {}, S.front); o._stage = S; const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}a${S.objs.length}`), sortable: false }; S.objs.push(ob); return ob; }
    function flightOf(o, S) { const save = o.flight; o.flight = 0.3; o._path = null; const Q = arrowPath(o, S), dist = Math.hypot(Q.dx, Q.dy); o._path = null; o.flight = save; return clamp(dist / (o.style === "bolt" ? 2600 : 1700) + (o.arc || 0) * 0.9, o.style === "bolt" ? 0.06 : 0.1, 2.6); } // archery 2026-11-23: a bolt flies faster
    // ================= archery pass 2026-11-23 (guide/archery.md "Archery pass 2026-11-23")
    const movingAt38 = (A, T) => (A.do || []).some((q) => q.go && typeof q.t === "number" && q.t <= T && T < q.t + (q.go.dur ?? 1.5));
    // the CROSSBOW shot: `shoot` with a crossbow (gun family, kind bolt) in hand = a silent gunfire for the aim (the engine turns the
    // shooter and aims `aim` / `aim_ground` at a body on the floor; hit: false) + a `bolt` arrow from the muzzle that flies, sticks and
    // hits like an arrow; the string goes forward (prop `empty`), a small kick, back to `ready`. Span it again with step `span`.
    function xbowShoot38(S, A, K, T, pr, extra) {
      const hold = K.hold ?? (K.quick ? 0.15 : 0.35), to = K.to, tgt = to && !Array.isArray(to) && to.actor ? to.actor : Array.isArray(to) ? to : null;
      if (tgt != null && K.aimed !== false) (S._xg38 ||= []).push({ type: "gunfire", actor: A.key, shots: [T], target: tgt, pt: (to && to.pt) || "head", hit: false, boltFly: false, smoke: false, brass: false, lead: hold + 0.12, _xbow38: true });
      const o = { type: "arrow", from: A.key, t: T, to, arc: K.arc ?? 0, flight: K.flight, style: "bolt", stick: K.stick, hit: K.hit, kill: K.kill, depth: K.depth, down: K.down, loose: false, front: K.front, _xbow: true };
      for (const k of ["fire", "lit", "burnFor", "s1", "fore", "depth3"]) if (K[k] != null) o[k] = K[k];
      S._arrows24.push(o);
      const base = { ...pr }; delete base.span; delete base.latched;
      extra.push({ t: T, prop: { ...base, empty: true }, jolt: { lean: -2, ht: -1.5, dur: 0.14 } });
      if (K.recover !== false) extra.push({ t: T + (K.after ?? 0.7), pose: K.recover || "ready", blend: 0.4 });
    }
    // step `span: true | { dur? (2.4), rate? (crank turns / s, 1.8), quiver?: false, recover? }` — the crossbow spanned again: nose down,
    // a foot in the stirrup, the crank turned at the butt (the string comes back in steps), latched, a bolt laid on the rail (one out of
    // the quiver), up to `ready`. Step `pull_arrow: { target, part?, quiver?: false, recover? }` — bent over a body, the arrow yanked out
    // (it leaves the body) and put back in the quiver (+1). Step `pick_arrow: { arrow?: "<arrow object id>", quiver?: false, recover? }` —
    // crouched, an arrow / bolt stuck in the ground or wood near the archer picked up (the nearest, or that object).
    function retrieve38(S, A, extra) {
      for (const s of A.do || []) {
        if (s.span && s.span !== true && s.span.by === "hand") { // spanned BY HAND: set down nose first, a foot in the stirrup, the string pulled up to the latch with both hands
          const D = s.span, T = s.t, dur = Math.max(2.0, D.dur ?? 2.6), pr = propAt(A, T) || { type: "crossbow" };
          const base = { ...pr }; delete base.empty; delete base.span; delete base.latched; delete base.nostring;
          const tDown = T + 0.7, tUp0 = T + 0.95, tLatch = T + dur - 1.0, tLift = tLatch + 0.15; // a slow bend down (not a fall)
          extra.push({ t: T, pose: "xbow_hand_low", blend: 0.85 }, { t: tDown, prop: null }, { t: tUp0, pose: "xbow_hand_up", blend: Math.max(0.3, tLatch - tUp0) });
          extra.push({ t: tLift, prop: { ...base, latched: true } }, { t: tLift, pose: "xbow_load", blend: 0.35 });
          if (D.quiver !== false) extra.push({ t: tLift + 0.1, _nockDec: true });
          extra.push({ t: T + dur - 0.4, prop: { ...base } });
          if (D.recover !== false) extra.push({ t: T + dur, pose: D.recover || "ready", blend: 0.35 });
          (S._xg38g ||= []).push({ type: "xbow_ground", actor: A.key, t0: tDown, t1: tLift, latch: tLatch, prop: { ...base }, _xb38: true });
          continue;
        }
        if (s.span) {
          const D = s.span === true ? {} : s.span, T = s.t, dur = Math.max(1.4, D.dur ?? 2.4), pr = propAt(A, T) || { type: "crossbow" };
          const base = { ...pr }; delete base.empty; delete base.span; delete base.latched;
          const c0 = T + 0.35, c1 = T + dur - 0.95;
          extra.push({ t: T, pose: "xbow_span", blend: 0.35 }, { t: T, prop: { ...base, empty: true } }, { t: c0, cycle: { name: "xbow_crank", rate: D.rate ?? 1.8 } });
          extra.push({ t: c0 + (c1 - c0) * 0.34, prop: { ...base, span: 0.34 } }, { t: c0 + (c1 - c0) * 0.67, prop: { ...base, span: 0.67 } });
          extra.push({ t: c1, prop: { ...base, latched: true } }, { t: c1, cycle: null, pose: "xbow_load", blend: 0.35 });
          if (D.quiver !== false) extra.push({ t: c1 + 0.05, _nockDec: true });
          extra.push({ t: T + dur - 0.4, prop: { ...base } });
          if (D.recover !== false) extra.push({ t: T + dur, pose: D.recover || "ready", blend: 0.35 });
        }
        for (const key of ["pull_arrow", "pick_arrow"]) {
          if (!s[key]) continue;
          const P = s[key] === true ? {} : s[key], T = s.t, pick = key === "pick_arrow";
          // the archer walks up first when it stands away from the body (`at: [x, y]` = where to stand; `approach: false` = it is there)
          if (!pick && P.approach !== false && P.target && S.actors[P.target]) {
            const B = S.actors[P.target], [bx, by] = posBefore(B, T), [ax0] = posBefore(A, T - 1.2), hs = (A.s || scaleAt(S.plate, by)) * (A.spec.height || 1);
            const f = Math.sign(bx - ax0) || faceBefore(A, T - 1.2) || 1, to = Array.isArray(P.at) ? P.at : [bx - f * 34 * hs, by], d = Math.abs(to[0] - ax0);
            if (d > 14 * hs) { const dur = clamp(d / (62 * hs), 0.5, 3), g = { t: Math.max(0, T - 0.5 - dur), go: { to, dur, gait: "walk", face: f } }; extra.push(g); if (!Array.isArray(P.at)) (S._late38 ||= []).push({ A, B, T, g, f, part: P.part }); }
          }
          // pick: the archer walks up to the arrow first (the nearest arrow / bolt stuck in the ground or wood before t, or `arrow`)
          let arrowObj = null;
          if (pick) {
            const [ax0, ay0] = posBefore(A, T - 1.6), cands = [...(S._arrows24 || []), ...S.objs.map((ob) => ob.o)].filter((o) => o && o.type === "arrow" && Array.isArray(o.to) && (o.t ?? o.at ?? 0) < T - 0.2 && o.stick !== "none" && o.stick !== "water" && o.stick !== "body" && (!P.arrow || o.id === P.arrow));
            let bd = Infinity; for (const o of cands) { const dd = Math.hypot(o.to[0] - ax0, o.to[1] - ay0); if (dd < bd) { bd = dd; arrowObj = o; } }
            if (arrowObj && P.approach !== false) {
              const hs = (A.s || scaleAt(S.plate, arrowObj.to[1])) * (A.spec.height || 1), f = Math.sign(arrowObj.to[0] - ax0) || faceBefore(A, T - 1.6) || 1;
              const to = Array.isArray(P.at) ? P.at : [arrowObj.to[0] - f * 27 * hs, arrowObj.stick === "ground" ? arrowObj.to[1] : ay0], d = Math.abs(to[0] - ax0);
              if (d > 14 * hs) { const dur = clamp(d / (62 * hs), 0.5, 3); extra.push({ t: Math.max(0, T - 1.05 - dur), go: { to, dur, gait: "walk", face: f } }); }
            }
          }
          extra.push({ t: T - (pick ? 1.0 : 0.4), pose: pick ? "bow_pick" : "bow_reach_low", blend: pick ? 0.9 : 0.3 }, { t: T, pose: "bow_pull_up", blend: 0.14 }, { t: T + 0.5, pose: "bow_nock", blend: 0.25 }); // a slow crouch (not a fall)
          if (P.quiver !== false) extra.push({ t: T + 0.8, _nockInc: true });
          if (P.recover !== false) extra.push({ t: T + 1.1, pose: P.recover || "bow_rest", blend: 0.35 });
          (S._ret38 ||= []).push({ A, T, pick, target: P.target, part: P.part, arrow: P.arrow, arrowObj });
        }
      }
    }
    function resolveRetrieve38(S) {
      for (const R of S._ret38 || []) {
        if (!R.pick) {
          const B = R.target && S.actors[R.target]; if (!B || !B.F) continue;
          const L = stuckOn(B.F).filter((e) => (e.from ?? -1e9) < R.T && e.until == null && (!R.part || e.part === R.part));
          if (L.length) L[L.length - 1].until = R.T;
          continue;
        }
        let best = R.arrowObj ? S.objs.find((ob) => ob.o === R.arrowObj) || null : null;
        if (best) { best.o.until = R.T; continue; }
        if (R.arrow) best = S.objs.find((ob) => ob.o.type === "arrow" && ob.o.id === R.arrow) || null;
        else {
          const Z = actorAt(R.A, R.T), me = [Z.st.x + Z.f * 24 * Z.hs, Z.st.y];
          let bd = 140 * Z.hs;
          for (const ob of S.objs) {
            const o = ob.o; if (o.type !== "arrow" || o.until != null) continue;
            const st = o.stick || (o.to && !Array.isArray(o.to) && o.to.actor ? "body" : "wood"); if (st === "body" || st === "none" || st === "water") continue;
            const Q = arrowPath(o, S); o._path = null; if (Q.T1 > R.T) continue;
            const d = Math.hypot(Q.P1[0] - me[0], Q.P1[1] - me[1]); if (d < bd) { bd = d; best = ob; }
          }
        }
        if (best) best.o.until = R.T;
      }
      S._ret38 = null;
    }
    function addArchery(S) {
      const prevCur = CUR; CUR = S;
      try {
        // 1) shoot steps → the bow beats + an arrow object
        for (const A of S.list) {
          const extra = [];
          S._arrows24 = S._arrows24 || [];
          for (const s of A.do || []) {
            if (!s.shoot) continue;
            const pr0 = propAt(A, s.t);
            if (pr0 && H.GUN[pr0.type] && H.GUN[pr0.type].kind === "bolt") { xbowShoot38(S, A, s.shoot, s.t, pr0, extra); continue; } // archery 2026-11-23: the crossbow
            // archery 2026-11-23: `quick` (instinctive: no hold, a fast nock), `move` (on the move: the bow arms ride the walk / run — auto at
            // motion 38 when a go is running), `view: "away" | "toward"` (the bow from behind / in front), `fire` (a lit arrow)
            const K = s.shoot, T = s.t, quick = !!K.quick, qk = quick ? 0.62 : 1, hold = K.hold ?? (quick ? 0.12 : 0.5), nock = K.nock !== false, pr = pr0, longb = pr && pr.type === "longbow", kneel = K.stance === "kneel";
            const view3 = K.view === "away" || K.view === "toward" ? K.view : null;
            const move = K.move === true || (K.move !== false && !!S.m38 && !view3 && !kneel && movingAt38(A, T));
            const o = { type: "arrow", from: A.key, t: T, to: K.to, arc: K.arc ?? 0, flight: K.flight, style: K.style, stick: K.stick, hit: K.hit, kill: K.kill, line: K.line, depth: K.depth, down: K.down, loose: false, front: K.front };
            for (const k of ["fire", "lit", "burnFor", "s1", "fore", "depth3"]) if (K[k] != null) o[k] = K[k];
            if (view3 === "toward" && !K.stick && !(K.to && K.to.actor)) o.stick = "none"; // at the lens: it flies on out of the picture
            let aim = K.aim;
            if (view3) aim = 0;
            if (aim == null) {
              const Z = actorAt(A, T), sp = [Z.st.x + Z.f * 6 * Z.hs, Z.st.y - 80 * Z.hs], F = o.flight ?? 0.35;
              let P1 = Array.isArray(K.to) ? K.to : null;
              if (!P1 && K.to && S.actors[K.to.actor]) { const Zb = actorAt(S.actors[K.to.actor], T + F); P1 = Zb.P(bodyPt(Zb.J, K.to.pt || "head")); }
              if (P1) { const dx = (P1[0] - sp[0]) * Z.f, dy = P1[1] - sp[1], Hh = (o.arc || 0) * Math.max(Math.abs(dx) * 0.95, 160); aim = clamp(Math.atan2(dy - 4 * Hh, Math.abs(dx)) / D2R, -75, 75); } else aim = 0;
            }
            const drawP = view3 ? `bow_draw_${view3}` : kneel ? "bow_draw_kneel" : longb ? "longbow_draw" : "bow_draw", looseP = view3 ? `bow_loose_${view3}` : DRAW2LOOSE[drawP], setP = view3 ? `bow_set_${view3}` : kneel ? "bow_set_kneel" : "bow_set", nockP = view3 ? `bow_nock_${view3}` : "bow_nock";
            const before = poseBefore(A, T - hold - (nock ? 1 : 0.5) * qk);
            // on the move the bow poses go on the ARM layers (the legs keep walking / running); else plain pose steps
            const put = (t, pose, arg, blend, more) => extra.push(move ? { t, arm0: { pose, aim: arg, blend }, arm1: { pose, aim: arg, blend }, ...(more || {}) } : { t, pose, ...(arg != null ? { arg } : {}), blend, ...(more || {}) });
            if (nock) put(T - hold - 0.95 * qk, nockP, undefined, 0.3 * qk, { _nockDec: true });
            put(T - hold - (nock ? 0.5 : 0.45) * qk, setP, aim, 0.25 * qk);
            put(T - hold - 0.22 * qk, drawP, aim, 0.22 * qk);
            put(T, looseP, aim, 0.05);
            if (K.recover !== false) {
              if (move) extra.push({ t: T + (K.after ?? 0.5), arm0: null, arm1: null, armBlend: 0.35 });
              else extra.push({ t: T + (K.after ?? 0.6), pose: K.recover || (view3 ? (view3 === "away" ? "stand_back" : "stand_front") : typeof before === "string" && before.startsWith("bow_") ? "bow_rest" : before), blend: 0.45 });
            }
            o._aim = aim; S._arrows24.push(o);
          }
          retrieve38(S, A, extra); // archery 2026-11-23: span (crossbow), pull_arrow, pick_arrow
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
        for (const o of S._xg38 || []) addObj24(S, o); // archery 2026-11-23: the crossbow's aim (a silent gunfire, no hit: the bolt hits)
        S._xg38 = null;
        for (const o of S._xg38g || []) { const ob = addObj24(S, o); ob.sortable = true; } // the crossbow on the ground while spanned by hand
        S._xg38g = null;
        for (const o of S._arrows24 || []) addObj24(S, o);
        S._arrows24 = null;
        // 2) every arrow object: its flight, the shooter's release, the target's hit and the arrow stuck in the body
        for (const ob of S.objs) {
          const o = ob.o; if (o.type !== "arrow") continue;
          if (o.flight == null) o.flight = flightOf(o, S);
          o._path = null;
          const A = typeof o.from === "string" ? S.actors[o.from] : null, T0 = o.t ?? o.at ?? 0;
          if (A && o.loose !== false) { const ps = lastPoseStep(A, T0), lp = ps && typeof ps.pose === "string" && DRAW2LOOSE[ps.pose]; if (lp && !(A.do || []).some((s) => s.pose && Math.abs(s.t - T0) < 0.06)) { A.do.push({ t: T0, pose: lp, arg: ps.arg, blend: 0.05 }); A.do.sort((a, b) => a.t - b.t); } }
          const B = o.to && !Array.isArray(o.to) && o.to.actor ? S.actors[o.to.actor] : null;
          if (B) {
            const part = o.to.pt || "head", head = HEADISH.has(part) || o.kill, T1 = T0 + o.flight;
            if (o.hit !== false && B.spec.kind !== "animal") {
              const dir = Math.sign(((Array.isArray(o.from) ? -1e9 : 0) || 0) + 0) || 0; // set below from the path
              (B.do ||= []).push({ t: T1, hit: { kind: "bullet", pt: part, weight: head ? "kill" : "light", down: head ? (o.down ?? "back") : false, ...(head ? {} : { stop: false }), fx: false, _arrow: o, ...(S.m38 || o._xbow ? lyingHit(B, T1, head) : {}), ...(o.hit || {}) } }); // archery 2026-11-23 (motion 38 / bolts): a body on the floor / crawling dies where it lies
              B.do.sort((a, b) => a.t - b.t);
            }
            if (B.spec.kind !== "animal" && o.stick !== "none") stuckOn(B.F).push({ obj: o, part, from: T1, style: o.style || null, len: o.len });
            if (o.fire && B.spec.kind !== "animal" && o.hit !== false && !B.burn) B.burn = { at: T1 + 0.05, ...(typeof o.fire === "object" ? o.fire : {}) }; // archery 2026-11-23: a fire arrow sets the body alight
          }
        }
        // a hit's direction = the arrow's (so the body falls away from the shot)
        for (const A of S.list) for (const s of A.do || []) if (s.hit && s.hit._arrow) { const Q = arrowPath(s.hit._arrow, S); if (s.hit.dir == null) s.hit.dir = Math.sign(tanAt(Q, 1)[0]) || 1; const st = stuckOn(A.F).find((e) => e.obj === s.hit._arrow); if (st && !st.style) st.style = Q.sty; delete s.hit._arrow; }
        resolveRetrieve38(S); // archery 2026-11-23: pulled arrows leave the body, picked ones leave the ground
        for (const ob of S.objs) if (ob.o.type === "arrow") ob.o._path = null; // recomputed at draw time with the strike holds in place
        // 3) the string snap, quiver counts, arrows already in bodies, bird perches
        for (const A of S.list) {
          const extra = [];
          for (const s of A.do || []) if (s.bow_snap) { const pr = propAt(A, s.t); if (pr) extra.push({ t: s.t, prop: { ...pr, broken_string: true, snapAt: s.t } }); extra.push({ t: s.t, jolt: { lean: -7, ht: -5, dur: 0.35 } }); }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
          if (typeof A.quiver === "number" || (A.do || []).some((s) => s.quiver != null)) {
            let n = typeof A.quiver === "number" ? A.quiver : null; const keys = [];
            if (n != null) keys.push([-1e9, n]);
            for (const s of A.do || []) { if (s.quiver != null) { n = s.quiver; keys.push([s.t, n]); } else if (s._nockDec && n != null) { n = Math.max(0, n - 1); keys.push([s.t + 0.15, n]); } else if (s._nockInc && n != null) { n = n + 1; keys.push([s.t, n]); } } // archery 2026-11-23: _nockInc = an arrow put back
            A.F._quiverKeys = keys;
          }
          if (Array.isArray(A.arrows) && A.spec.kind !== "animal") for (const a of A.arrows) stuckOn(A.F).push({ part: a.part || "chest", angle: a.angle ?? -20, world: !!a.world, style: a.style || "hero", len: a.len });
          const ps = (A.do || []).filter((s) => s.perch !== undefined);
          if (ps.length) {
            A._perch = ps.map((s) => [s.t, s.perch]);
            // a go after a perch takes off from the glove (a hidden 1-frame hop to the hand there)
            const hops = [];
            for (const s of A.do) if (s.go) { const P = A._perch.filter(([tt]) => tt <= s.t).pop(); if (P && P[1]) { const H = S.actors[P[1].actor]; if (H) { const Z = actorAt(H, s.t), q = Z.P(Z.J.hand[P[1].hand ?? 0]); hops.push({ t: s.t - 0.002, go: { to: [q[0], q[1] - 1.2 * Z.hs], dur: 0.001 } }); A._perch.push([s.t - 0.001, null]); } } }
            A._perch.sort((a, b) => a[0] - b[0]);
            if (hops.length) A.do = [...A.do, ...hops].sort((a, b) => a.t - b.t);
          }
        }
        // 4) crowds: arrows already in the dead; kill waves with arrows (stuck from the kill + the volley flying in)
        S.crowds.forEach((c, ci) => {
          const C = c.C;
          if (C.arrows) {
            const R = rng(hash("arr" + (C.arrows.seed ?? ci) + (S.seed ?? S.shot.id))), n = C.arrows.n ?? Math.round(c.m.length * (C.arrows.frac ?? 1));
            const idx = c.m.map((m, i) => [i, R()]).sort((a, b) => a[1] - b[1]).slice(0, n).map((x) => x[0]);
            for (const i of idx) { const part = C.arrows.part === "mix" ? (R() < 0.6 ? "head" : "chest") : C.arrows.part || "head", cnt = C.arrows.each || 1; for (let j = 0; j < cnt; j++) stuckOn(c.m[i].F).push({ part, angle: (C.arrows.angle ?? -70) + (R() - 0.5) * (C.arrows.spread ?? 30), world: C.arrows.world !== false, style: C.arrows.style || "ansel", len: C.arrows.len }); }
          }
          const waves = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : [];
          for (const W of waves) if (W.arrow && W.arrow.fire && W.burn == null) W.burn = typeof W.arrow.fire === "object" ? W.arrow.fire : true; // archery 2026-11-23: a fire volley sets them alight
          if (waves.some((W) => W.arrow)) {
            const K = crowdKills(C, c.m), runs = [];
            c.m.forEach((m, i) => {
              const k = K[i]; if (!k) return;
              const W = waves.find((w) => w.arrow && k.t >= (w.at || 0) - 0.001 && k.t <= (w.at || 0) + (w.dur ?? 3) + (w.jitter ?? 0.12) + 0.001); if (!W) return;
              const cs0 = crowdState(C, m, k.t), ms = scaleAt(S.plate, cs0.y, cs0.x, C.ground) * (C.scale || 1), f0 = cs0.mv && cs0.mv.u < 1 ? (cs0.mv.tx > cs0.mv.sx ? 1 : -1) : cs0.phased && cs0.P.face !== undefined ? phaseFace(cs0.P, cs0.x, m.face) : cs0.dir || m.face;
              const J0 = joints(C.kind === "zombie" ? POSE.z_stand() : POSE.stand()), part = W.arrow.part || "head", q = bodyPt(J0, part), P1 = [cs0.x + f0 * q[0] * ms, cs0.y + q[1] * ms];
              const from = W.arrow.from || [P1[0] - 600, P1[1] - 200], F = W.arrow.flight ?? 0.3, R0 = { P0: from, dx: P1[0] - from[0], dy: P1[1] - from[1], H: (W.arrow.arc ?? 0.12) * Math.max(Math.abs(P1[0] - from[0]) * 0.95, 160), T1: k.t, F, k: W.arrow.s || ms, sty: W.arrow.style || "hero" };
              if (W.arrow.fire) R0.fire = true; if (W.arrow.s0 != null || W.arrow.depth3) { R0.k = W.arrow.s0 ?? R0.k * 2.4; R0.kEnd = ms; R0.fore = W.arrow.fore ?? 0.4; } // archery 2026-11-23: lit / along the depth (from near the lens)
              runs.push(R0);
              const v = tanAt(R0, 1), out = [-v[0] * f0, -v[1]];
              stuckOn(m.F).push({ out, seg0: segAng(J0, part), part, from: k.t, style: R0.sty });
            });
            const ob = addObj24(S, { type: "arrow_volley", crowd: ci }); ob.o._runs = runs;
          }
        });
      } finally { CUR = prevCur; }
    }
    // a bird on the glove: its feet on the holder's hand, its size from the holder (or its own s)
    function perchNow(A, cur, t) {
      let P = null; for (const [tt, v] of A._perch) { if (tt > t) break; P = v; }
      if (!P) return;
      const H = CUR && CUR.actors[P.actor]; if (!H) return;
      const Z = actorAt(H, t), q = Z.P(Z.J.hand[P.hand ?? 0]);
      cur.x = q[0]; cur.y = q[1] - 1.2 * Z.hs; cur.face = P.face ?? Z.f; cur.rideS = A.s || Z.hs; cur.moving = null;
    }
    // archery 2026-11-23: after addStrikes (the kill falls are steps now) — a pull's approach walk ends where the draw hand reaches the
    // arrow's real point on the lying body (bow_reach_low: the hand 26 units ahead, 16 up)
    function lateArchery(S) {
      for (const R of S._late38 || []) {
        const prev = CUR; CUR = S;
        try {
          const Zb = actorAt(R.B, R.T), e = stuckOn(R.B.F).filter((x) => x.until === R.T).pop(), part = (e && e.part) || R.part || "head";
          const q = Zb.P(part === "head" || part === "face" ? Zb.J.head.c : bodyPt(Zb.J, part)), hs = (R.A.s || scaleAt(S.plate, Zb.st.y)) * (R.A.spec.height || 1);
          // stand OFF the body, past the stuck end (never on it): the side of the point away from the hips, facing back at it
          const [ax0] = posBefore(R.A, R.g.t), hip = Zb.P(Zb.J.hip), out = Math.sign(q[0] - hip[0]);
          const f = Math.abs(q[0] - hip[0]) > 6 * hs ? -out : Math.sign(q[0] - ax0) || R.f;
          R.g.go.to = [q[0] - f * 26 * hs, Zb.st.y]; R.g.go.face = f;
          R.g.go.dur = clamp(Math.abs(R.g.go.to[0] - ax0) / (62 * hs), 0.5, 3); R.g.t = Math.max(0, R.T - 0.5 - R.g.go.dur);
          R.A.do.sort((a, b) => a.t - b.t);
        } finally { CUR = prev; }
      }
      S._late38 = null;
    }
    H2_E024S = { addArchery, perchNow, arrowPath, lateArchery };
  }

  // ================================================================ H2-E018 (teacher, Halverton Park Academy, 2026-11-02)
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E018 teacher)". OBJ glass_burst (toughened glass bursting into crumbs), tackle (a
  // block and tackle hanging from a girder), lightning (a bolt + flash).
  {
    const EG = rng; // seeded randoms
    // ---- glass_burst: { pane: [[x,y] tl, tr, br, bl] | box: [x0, y0, x1, y1], at (the knock), from?: [x, y] (the struck edge
    //   point; default the pane's bottom-left corner), craze?: 0.22 (s the white crazing runs across the pane before it goes),
    //   n?: 70 (crumbs), fall?: px (560), ground?: y (crumbs stop and lie there), color?, seed? } — the painted pane stays until the
    //   burst: pair it with a `plate_fade { plate: <bare twin>, region: <the pane>, at: at + craze, dur: 0.05 }`. Drawn in front.
    function makeGlassBurst(g, o) {
      const r = EG(hash("gb" + (o.seed ?? 0) + (o.at ?? 0))), Q = o.pane || (o.box && [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]]) || [[0, 0], [100, 0], [100, 100], [0, 100]];
      const at = (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
      const F = o.from || Q[3], W = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), Hh = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), D = Math.hypot(W, Hh);
      const tint = el("path", { d: `M${Q.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L")} Z`, fill: "#f4fbff", opacity: 0 }, g);
      const web = [];
      for (let i = 0; i < 26; i++) {
        let px = F[0], py = F[1], d0 = 0;
        const ang = r() * Math.PI * 2, P = [[px, py]], L = D * (0.5 + r() * 0.7);
        while (d0 < L) { const st = 14 + r() * 26, a = ang + (r() - 0.5) * 0.8; px += Math.cos(a) * st; py += Math.sin(a) * st; d0 += st; P.push([px, py]); }
        web.push({ e: el("path", { d: "M" + P.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L"), fill: "none", stroke: "#ffffff", "stroke-width": 1.1 + r(), "stroke-linecap": "round", opacity: 0 }, g), d: Math.hypot(P[1][0] - F[0], P[1][1] - F[1]) / D });
      }
      const flash = el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, g);
      const c = o.color || "#cfeaf2", n = o.n || 70;
      const crumbs = Array.from({ length: n }, () => {
        const p = at(r(), r()), sz = 2.4 + r() * 4.6, e = el("path", { d: `M${-sz},${-sz * 0.6} L${sz * 0.7},${-sz} L${sz},${sz * 0.5} L${-sz * 0.4},${sz}Z`, fill: r() < 0.3 ? "#ffffff" : c, stroke: "#7fa9b6", "stroke-width": 0.5, opacity: 0 }, g);
        return { e, p, vx: (r() - 0.5) * 260 + (p[0] - F[0]) * 0.4, vy: -60 - r() * 160, spin: (r() - 0.5) * 900, del: r() * 0.08 };
      });
      return { tint, web, flash, crumbs, Q };
    }
    function drawGlassBurst(E, o, t, on) {
      const a = o.at ?? 0, cz = o.craze ?? 0.22, b = a + cz, F = o.from || E.Q[3], fall = o.fall || 560, G = 2600;
      const u = on ? clamp((t - a) / Math.max(0.01, cz), 0, 1) : 0, gone = on && t >= b;
      E.tint.setAttribute("opacity", on && t >= a && !gone ? (0.18 * u).toFixed(3) : 0);
      E.web.forEach((w) => E.web && w.e.setAttribute("opacity", on && t >= a && !gone && u >= w.d * 0.6 ? 0.9 : 0));
      const ft = t - b;
      E.flash.setAttribute("opacity", gone && ft < 0.12 ? (0.8 * (1 - ft / 0.12)).toFixed(3) : 0);
      E.flash.setAttribute("cx", F[0]); E.flash.setAttribute("cy", F[1]); E.flash.setAttribute("r", (20 + Math.max(0, ft) * 400).toFixed(1));
      E.crumbs.forEach((k) => {
        const tau = ft - k.del;
        if (!gone || tau < 0) { k.e.setAttribute("opacity", 0); return; }
        let x = k.p[0] + k.vx * tau, y = k.p[1] + k.vy * tau + 0.5 * G * tau * tau;
        const yMax = o.ground ?? k.p[1] + fall;
        if (y > yMax) { y = yMax; x = k.p[0] + k.vx * Math.sqrt(2 * Math.max(0, yMax - k.p[1]) / G); }
        const fade = o.ground != null ? 1 : clamp(1 - (tau - 0.5) / 0.5, 0, 1);
        k.e.setAttribute("opacity", fade.toFixed(3));
        k.e.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(k.spin * Math.min(tau, 1)).toFixed(0)})`);
      });
    }
    OBJ.glass_burst = { make: (g, o) => makeGlassBurst(g, o), draw: (E, o, t, on) => drawGlassBurst(E, o, t, on) };

    // ---- tackle: a block and tackle (two pulley blocks of `sheaves` wheels, four falls between) —
    //   { top: [x, y] (the hook on the girder), low: y | [[t, y]] (the lower block's hook) | { actor, gap? } (it rides above that
    //   actor's head: the loop she sits in hangs from it), sheaves?: 2, s?: 1 (block ≈ 46 px tall at 1), fall?: [x, y] | { actor,
    //   hand } (the hauling end runs from the top block to there), color? (rope #e8742a orange), squeal?: [[t0, t1]] (the blocks
    //   jiggle while the line runs) } — steel housings, dark wheels, an orange safety line. Drawn behind the actors unless front.
    function makeTackle(g, o) {
      const blk = () => { const G = el("g", {}, g); el("path", { d: "M-15,-23 Q-15,-29 -9,-29 L9,-29 Q15,-29 15,-23 L15,19 Q15,25 9,25 L-9,25 Q-15,25 -15,19 Z", fill: "#8d969c", stroke: INK, "stroke-width": 2 }, G); const n = o.sheaves || 2; for (let i = 0; i < n; i++) { const x = -6 + (12 * i) / Math.max(1, n - 1) * (n > 1 ? 1 : 0); el("circle", { cx: n > 1 ? x : 0, cy: -2, r: 8, fill: "#2c3135", stroke: INK, "stroke-width": 1.4 }, G); el("circle", { cx: n > 1 ? x : 0, cy: -2, r: 2.2, fill: "#c9cfd3" }, G); } return G; };
      const rope = o.color || "#e8742a";
      const falls = Array.from({ length: (o.sheaves || 2) * 2 }, () => el("path", { fill: "none", stroke: rope, "stroke-width": 3, "stroke-linecap": "round" }, g));
      const fallLine = el("path", { fill: "none", stroke: rope, "stroke-width": 3.4, "stroke-linecap": "round" }, g);
      const hookTop = el("path", { fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, g);
      const hookLow = el("path", { fill: "none", stroke: "#4f565b", "stroke-width": 3.2, "stroke-linecap": "round" }, g);
      return { T: blk(), B: blk(), falls, fallLine, hookTop, hookLow };
    }
    function drawTackle(E, o, t, on, S) {
      const all = [E.T, E.B, ...E.falls, E.fallLine, E.hookTop, E.hookLow];
      if (!on) { all.forEach((e) => e.setAttribute("opacity", 0)); return; }
      all.forEach((e) => e.setAttribute("opacity", 1));
      const s = o.s || 1, [tx, ty] = o.top, sq = (o.squeal || []).some(([a, b]) => t >= a && t <= b) ? Math.sin(t * 61) * 1.2 : 0;
      let ly;
      if (typeof o.low === "number") ly = o.low;
      else if (Array.isArray(o.low)) { ly = o.low[0][1]; for (let i = 0; i < o.low.length; i++) { const [t0, y0] = o.low[i], nx = o.low[i + 1]; if (t >= t0) ly = nx ? lerp(y0, nx[1], smooth(seg(t, t0, nx[0]))) : y0; } }
      else if (o.low && o.low.actor && S.actors[o.low.actor] && S.actors[o.low.actor].cur) { const A = S.actors[o.low.actor], hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1); ly = A.cur.y - (o.low.gap ?? 150) * hs; }
      else ly = ty + 200;
      const lx = tx + sq, topC = ty + 40 * s, lowC = ly - 28 * s;
      E.hookTop.setAttribute("d", `M${tx},${ty} L${tx},${(ty + 12 * s).toFixed(1)}`);
      E.T.setAttribute("transform", `translate(${tx},${(ty + 40 * s).toFixed(1)}) scale(${s})`);
      E.B.setAttribute("transform", `translate(${lx.toFixed(1)},${lowC.toFixed(1)}) scale(${s})`);
      E.hookLow.setAttribute("d", `M${lx.toFixed(1)},${(lowC + 25 * s).toFixed(1)} L${lx.toFixed(1)},${(lowC + 34 * s).toFixed(1)} Q${(lx + 7 * s).toFixed(1)},${(lowC + 42 * s).toFixed(1)} ${(lx + 6 * s).toFixed(1)},${(lowC + 31 * s).toFixed(1)}`);
      const n = E.falls.length;
      E.falls.forEach((e, i) => { const dx = (-12 + (24 * i) / Math.max(1, n - 1)) * s; e.setAttribute("d", `M${(tx + dx).toFixed(1)},${(topC + 6 * s).toFixed(1)} L${(lx + dx).toFixed(1)},${(lowC - 6 * s).toFixed(1)}`); });
      let fp = null;
      if (Array.isArray(o.fall)) fp = o.fall; else if (o.fall && o.fall.actor && S.actors[o.fall.actor] && S.actors[o.fall.actor].handPx) fp = S.actors[o.fall.actor].handPx[o.fall.hand ?? 1];
      if (fp) { const sx = tx + 15 * s, sy = topC - 2 * s, mid = [(sx + fp[0]) / 2, (sy + fp[1]) / 2 + Math.hypot(fp[0] - sx, fp[1] - sy) * 0.06]; E.fallLine.setAttribute("d", `M${sx.toFixed(1)},${sy.toFixed(1)} Q${mid[0].toFixed(1)},${mid[1].toFixed(1)} ${fp[0].toFixed(1)},${fp[1].toFixed(1)}`); }
      else E.fallLine.setAttribute("opacity", 0);
    }
    OBJ.tackle = { make: (g, o) => makeTackle(g, o), draw: (E, o, t, on, S) => drawTackle(E, o, t, on, S) };

    // ---- lightning: { from: [x, y] (in the cloud), to: [x, y] (the strike: a lamp post top), at, dur?: 0.32, branches?: 3,
    //   flash?: true (the whole frame blinks white twice), seed? } — a jagged white-violet bolt with a glow, two flickers, a spark
    //   burst where it lands. Drawn in front. Thunder is a sound (`sfx`), timed by the story (the count).
    function makeLightning(g, o) {
      const r = EG(hash("ltn" + (o.seed ?? 0))), A = o.from, B = o.to;
      const path = (a, b, k) => { const P = [a], n = 9; for (let i = 1; i < n; i++) { const u = i / n; P.push([lerp(a[0], b[0], u) + (r() - 0.5) * k, lerp(a[1], b[1], u) + (r() - 0.5) * k * 0.3]); } P.push(b); return P; };
      const main = path(A, B, Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.18), bolts = [main];
      for (let i = 0; i < (o.branches ?? 3); i++) { const s0 = main[2 + Math.floor(r() * 5)], e = [s0[0] + (r() - 0.5) * 300, s0[1] + 80 + r() * 160]; bolts.push(path(s0, e, 60)); }
      const dd = (P) => "M" + P.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L");
      const glow = bolts.map((P, i) => el("path", { d: dd(P), fill: "none", stroke: "#b9a8ff", "stroke-width": i ? 7 : 14, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g));
      const core = bolts.map((P, i) => el("path", { d: dd(P), fill: "none", stroke: "#ffffff", "stroke-width": i ? 2 : 4.5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g));
      const spark = el("circle", { cx: B[0], cy: B[1], r: 30, fill: "#fff6d8", opacity: 0 }, g);
      const scr = el("rect", { x: -4000, y: -3000, width: 10000, height: 7000, fill: "#eef0ff", opacity: 0 }, g);
      return { glow, core, spark, scr };
    }
    function drawLightning(E, o, t, on) {
      const a = o.at ?? 0, d = o.dur ?? 0.32, u = t - a;
      const lit = on && u >= 0 && u <= d && !(u > d * 0.35 && u < d * 0.55);
      E.glow.forEach((e) => e.setAttribute("opacity", lit ? 0.55 : 0)); E.core.forEach((e) => e.setAttribute("opacity", lit ? 1 : 0));
      E.spark.setAttribute("opacity", on && u >= 0 && u < d + 0.2 ? (0.9 * (1 - u / (d + 0.2))).toFixed(3) : 0);
      E.spark.setAttribute("r", (30 + Math.max(0, u) * 160).toFixed(1));
      E.scr.setAttribute("opacity", o.flash === false || !on ? 0 : lit ? (u < d * 0.35 ? 0.55 : 0.35) : 0);
    }
    // ---- motion 30 (H2-E018 fix pass E3, 2026-11-22; set-pieces.md "Lightning strike (motion 30)"): a REAL strike — a jagged, forking
    //   bolt (midpoint-displaced, 2 levels of forks, continued up past `from` into the sky), the frame whited out for 3 frames, a dark
    //   gap and one re-strike, a tiny 2-frame burst at the strike point, sparks thrown out under gravity, a white-hot split running down
    //   from the strike point that cools to orange in ~0.8 s. No lingering disc. Extra keys: `w?` (1: bolt width), `split?` (true |
    //   false | { len? (90 px), dir? (deg from straight down, 0) }), `sparks?` (26), `sky?` (true: continue the bolt up into the cloud).
    function makeLightning30(g, o, id) {
      const r = EG(hash("ltn30" + (o.seed ?? 0))), A = o.from, B = o.to, u = String(id || "ltn").replace(/[^a-zA-Z0-9_-]/g, "") + "l30", W = o.w ?? 1;
      const jag = (a, b, disp, depth) => { let P = [a, b]; for (let k = 0; k < depth; k++) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L, d = (r() - 0.5) * disp * Math.pow(0.56, k); Q.push([(p[0] + q[0]) / 2 + nx * d, (p[1] + q[1]) / 2 + ny * d], q); } P = Q; } return P; };
      const len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, main = jag(A, B, len * 0.34, 6);
      if (o.sky !== false) { const top = jag([A[0] + (A[0] - B[0]) * 0.25 + (r() - 0.5) * 120, A[1] - Math.max(900, len)], A, Math.max(900, len) * 0.3, 5); main.unshift(...top.slice(0, -1)); }
      const nA = main.findIndex((p) => p === A), i0 = Math.max(2, nA), bolts = [{ P: main, w: 1, lv: 0 }];
      const fork = (P, lv, n) => { for (let k = 0; k < n; k++) { const j = Math.floor(lerp(i0 * (lv ? 0 : 1) + 1, P.length * 0.8, r())), s0 = P[Math.min(P.length - 2, j)], s1 = P[Math.min(P.length - 1, j + 3)], ang = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) + (r() < 0.5 ? -1 : 1) * (0.35 + 0.6 * r()), bl = len * (lv ? 0.12 + 0.12 * r() : 0.22 + 0.26 * r()), e = [s0[0] + Math.cos(ang) * bl, s0[1] + Math.abs(Math.sin(ang)) * bl], Q = jag(s0, e, bl * 0.4, 4); bolts.push({ P: Q, w: lv ? 0.32 : 0.55, lv: lv + 1 }); if (!lv) fork(Q, 1, r() < 0.6 ? 1 : 0); } };
      fork(main, 0, o.branches ?? 4);
      const dd = (P) => "M" + P.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L");
      const defs = el("defs", {}, g), bf = el("filter", { id: u + "b", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs); el("feGaussianBlur", { stdDeviation: 9 }, bf);
      const gr = el("radialGradient", { id: u + "r" }, defs); [[0, "#ffffff", 1], [0.35, "#fff4d2", 0.9], [1, "#ffd27a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
      const scr = el("rect", { x: -4000, y: -3000, width: 10000, height: 7000, fill: "#f4f6ff", opacity: 0 }, g);
      const halo = el("g", { filter: `url(#${u}b)`, opacity: 0 }, g), G = el("g", { opacity: 0 }, g);
      const L = bolts.map((b) => ({ b, h: el("path", { d: dd(b.P), fill: "none", stroke: "#a993ff", "stroke-width": 26 * W * b.w, "stroke-linecap": "round", "stroke-linejoin": "round" }, halo),
        m: el("path", { d: dd(b.P), fill: "none", stroke: "#d8ceff", "stroke-width": 8 * W * b.w, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.85 }, G),
        c: el("path", { d: dd(b.P), fill: "none", stroke: "#ffffff", "stroke-width": Math.max(1.2, 3.6 * W * b.w), "stroke-linecap": "round", "stroke-linejoin": "round" }, G) }));
      const burst = el("circle", { cx: B[0], cy: B[1], r: 0, fill: `url(#${u}r)`, opacity: 0 }, g);
      const SP = o.split === false ? null : typeof o.split === "object" ? o.split : {}; let split = null;
      if (SP) { const sl = SP.len ?? 90, sa = (SP.dir ?? 0) * D2R, e = [B[0] + Math.sin(sa) * sl, B[1] + Math.cos(sa) * sl], P = jag(B, e, sl * 0.25, 3);
        split = { gl: el("path", { d: dd(P), fill: "none", stroke: "#ff9a3a", "stroke-width": 10, "stroke-linecap": "round", filter: `url(#${u}b)`, opacity: 0 }, g), c: el("path", { d: dd(P), fill: "none", stroke: "#fff8e0", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, g) }; }
      const sparks = Array.from({ length: o.sparks ?? 26 }, () => { const a = -Math.PI * (0.05 + 0.9 * r()), v = 280 + 620 * r(); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.9, life: 0.3 + 0.5 * r(), w: 1.4 + 1.6 * r(), e: el("path", { fill: "none", stroke: "#fff1c0", "stroke-linecap": "round", opacity: 0 }, g) }; });
      return { m30: true, scr, halo, G, L, burst, split, sparks };
    }
    // the flash / flicker run on VIDEO time (a slow-motion window — stage.time — must not stretch the 3-frame white-out); sparks and the
    // split's cooling stay on the stage clock (they slow down with the shot)
    const vidT30 = (S, t) => { const T = S && S.shot && S.shot.stage && S.shot.stage.time; if (!T) return t; try { let lo = -5, hi = 200; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (H2R.warp(T, m) < t) lo = m; else hi = m; } return (lo + hi) / 2; } catch (e) { return t; } };
    function drawLightning30(E, o, t, on) {
      const a = o.at ?? 0, d = o.dur ?? 0.4, us = t - a, S = o._stage, u = us < 0 ? us : vidT30(S, t) - vidT30(S, a), FR = 1 / 30, k = d / 0.4, B = o.to;
      if (!on || us < 0 || us > d + 1.2) { E.scr.setAttribute("opacity", 0); E.halo.setAttribute("opacity", 0); E.G.setAttribute("opacity", 0); E.burst.setAttribute("opacity", 0); if (E.split) { E.split.gl.setAttribute("opacity", 0); E.split.c.setAttribute("opacity", 0); } E.sparks.forEach((s) => s.e.setAttribute("opacity", 0)); return; }
      // main stroke 0 … 0.14 (3 white-out frames), dark gap, one re-strike (main channel, few forks), fade
      let bolt = 0, forks = 0, flash = 0;
      if (u < 3 * FR) { bolt = 1; forks = 1; flash = [0.9, 0.72, 0.42][Math.min(2, Math.floor(u / FR))]; }
      else if (u < 0.14 * k) { bolt = 0.75; forks = 0.55; flash = 0.08; }
      else if (u < 0.19 * k) { bolt = 0; forks = 0; }
      else if (u < 0.19 * k + 2 * FR) { bolt = 1; forks = 0.35; flash = 0.3; }
      else if (u < d) { const f = 1 - (u - 0.19 * k - 2 * FR) / Math.max(FR, d - 0.19 * k - 2 * FR); bolt = 0.8 * f; forks = 0.2 * f; }
      if (o.flash === false) flash = 0;
      E.scr.setAttribute("opacity", flash.toFixed(3));
      E.G.setAttribute("opacity", bolt > 0 || forks > 0 ? 1 : 0); E.halo.setAttribute("opacity", (0.7 * Math.max(bolt, forks)).toFixed(3));
      E.L.forEach((P) => { const v = P.b.lv === 0 ? bolt : forks * (P.b.lv === 1 ? 1 : 0.8); P.c.setAttribute("opacity", v.toFixed(3)); P.m.setAttribute("opacity", (0.85 * v).toFixed(3)); P.h.setAttribute("opacity", v.toFixed(3)); });
      // the burst at the strike point: 2 frames, small, then gone
      const bu = u < 2 * FR ? 1 - u / (2 * FR) * 0.4 : u < 0.19 * k + 2 * FR && u >= 0.19 * k ? 0.6 : 0;
      E.burst.setAttribute("opacity", bu.toFixed(3)); E.burst.setAttribute("r", (bu ? 34 + 30 * (u / (2 * FR)) : 0).toFixed(1));
      if (E.split) { const c = clamp(us / 0.8, 0, 1), on2 = us >= 0 && c < 1, col = c < 0.25 ? "#fff8e0" : c < 0.6 ? "#ffc070" : "#ff7a2a"; E.split.c.setAttribute("stroke", col); E.split.c.setAttribute("opacity", on2 ? (1 - c * c).toFixed(3) : 0); E.split.gl.setAttribute("opacity", on2 ? (0.7 * (1 - c)).toFixed(3) : 0); }
      E.sparks.forEach((s) => { const tt = us; if (tt > s.life) { s.e.setAttribute("opacity", 0); return; } const p = (q) => [B[0] + s.vx * q, B[1] + s.vy * q + 700 * q * q], p1 = p(tt), p0 = p(Math.max(0, tt - 0.035)), f = 1 - tt / s.life;
        s.e.setAttribute("d", `M${p0[0].toFixed(1)},${p0[1].toFixed(1)} L${p1[0].toFixed(1)},${p1[1].toFixed(1)}`); s.e.setAttribute("stroke-width", (s.w * (0.5 + 0.5 * f)).toFixed(2)); s.e.setAttribute("stroke", f > 0.6 ? "#fff6d8" : f > 0.3 ? "#ffc24a" : "#ff7a2a"); s.e.setAttribute("opacity", Math.min(1, f * 1.6).toFixed(3)); });
    }
    OBJ.lightning = { make: (g, o, id) => (M30E(o._stage) ? makeLightning30(g, o, id) : makeLightning(g, o)), draw: (E, o, t, on) => (E.m30 ? drawLightning30(E, o, t, on) : drawLightning(E, o, t, on)) };
  }

  // ==== H2-E025 P05 CARD BEGIN (2026-11-03, owner review: "the licence card was a flat rectangle")
  // OBJ licence_card — a train driver's licence card held up close to the camera: { type: "licence_card", x, y (card centre,
  // stage px), w? (card width px, 380), rot? (deg, -6), at?, until?, who? ("isla": the photo = that cast figure, head and
  // shoulders, front view, as on the cast), expr? ("neutral"), band? ("#26334a" rail-company navy), stripe? ("#d9a521"),
  // flip?: [[t, 0..1]] (0 = the card's back toward us, 1 = its face; turns about its vertical axis), rise? (s, 0.4: slides
  // up into the frame from `at`), hold?: "right" | "left" | false (a stick hand pinching the lower corner, arm off the bottom),
  // front? (default true) }. No readable text: grey lines stand for the printed fields.
  OBJ.licence_card = {
    make: (g, o, id) => {
      const w = o.w || 380, h = w * 0.63, uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "lc";
      const R = el("g", { opacity: 0 }, g), HAND = el("g", {}, R), C = el("g", {}, R), FACE = el("g", {}, C), BACK = el("g", {}, C);
      const rr = h * 0.08, card = { x: -w / 2, y: -h / 2, width: w, height: h, rx: rr };
      const cp = el("clipPath", { id: uid }, el("defs", {}, R)); el("rect", card, cp);
      // face
      el("rect", { ...card, fill: "#f6f4ee" }, FACE);
      const FC = el("g", { "clip-path": `url(#${uid})` }, FACE);
      el("rect", { x: -w / 2, y: -h / 2, width: w, height: h * 0.2, fill: o.band || "#26334a" }, FC);
      el("rect", { x: -w / 2, y: -h / 2 + h * 0.2, width: w, height: h * 0.035, fill: o.stripe || "#d9a521" }, FC);
      el("rect", { x: -w / 2, y: h / 2 - h * 0.06, width: w, height: h * 0.06, fill: o.band || "#26334a" }, FC);
      // the rail company's mark: a ring with two rails through it (no letters)
      const lx = -w / 2 + h * 0.13, ly = -h / 2 + h * 0.1, lr = h * 0.065;
      el("circle", { cx: lx, cy: ly, r: lr, fill: "none", stroke: "#f6f4ee", "stroke-width": h * 0.016 }, FC);
      el("path", { d: `M${lx - lr * 1.5},${ly - lr * 0.3} L${lx + lr * 1.5},${ly - lr * 0.3} M${lx - lr * 1.5},${ly + lr * 0.3} L${lx + lr * 1.5},${ly + lr * 0.3}`, stroke: "#f6f4ee", "stroke-width": h * 0.014 }, FC);
      for (let i = 0; i < 3; i++) el("rect", { x: -w / 2 + h * 0.32 + i * w * 0.12, y: -h / 2 + h * 0.08, width: w * 0.09, height: h * 0.04, rx: h * 0.02, fill: "#8d9bb3" }, FC);
      // the photo box with the cast figure's head and shoulders
      const bx = -w / 2 + w * 0.06, by = -h / 2 + h * 0.3, bw = w * 0.27, bh = h * 0.6, pcid = uid + "p";
      const pcp = el("clipPath", { id: pcid }, el("defs", {}, R)); el("rect", { x: bx, y: by, width: bw, height: bh, rx: h * 0.02 }, pcp);
      el("rect", { x: bx, y: by, width: bw, height: bh, rx: h * 0.02, fill: "#cddbe6" }, FC);
      const PG = el("g", { "clip-path": `url(#${pcid})` }, FC);
      let F = null;
      try {
        const spec = resolve(data().cast, o.who || "isla", data().world, 0);
        F = figure(PG, spec, { tag: ":" + uid });
        const s = (bh * 0.52) / 24, hcy = by + bh * 0.42;
        F._lc = { x: bx + bw / 2, y: hcy + 86 * s * (spec.height || 1), s };
      } catch (e) { F = null; }
      el("rect", { x: bx, y: by, width: bw, height: bh, rx: h * 0.02, fill: "none", stroke: "#7d8a94", "stroke-width": h * 0.012 }, FC);
      // printed fields (neutral grey lines), the chip, a hologram dot
      const fx = bx + bw + w * 0.06;
      [[0.36, 0.42], [0.47, 0.32], [0.58, 0.38], [0.69, 0.26], [0.8, 0.3]].forEach(([yy, ww], i) => el("rect", { x: fx, y: -h / 2 + h * yy, width: w * ww, height: h * (i ? 0.035 : 0.05), rx: h * 0.018, fill: i ? "#a9b0b6" : "#5d6870" }, FC));
      el("rect", { x: w / 2 - w * 0.17, y: -h / 2 + h * 0.62, width: w * 0.11, height: h * 0.14, rx: h * 0.025, fill: "#d8b65a", stroke: "#8e7430", "stroke-width": h * 0.01 }, FC);
      el("circle", { cx: w / 2 - w * 0.1, cy: -h / 2 + h * 0.38, r: h * 0.05, fill: "#c9d8e8", stroke: "#9fb4c8", "stroke-width": h * 0.01, opacity: 0.85 }, FC);
      el("rect", { ...card, fill: "none", stroke: "#141414", "stroke-width": Math.max(2.5, h * 0.022) }, FACE);
      // back: plain, a dark magnetic stripe, a signature panel, fine lines
      el("rect", { ...card, fill: "#e9e6de" }, BACK);
      const BC = el("g", { "clip-path": `url(#${uid})` }, BACK);
      el("rect", { x: -w / 2, y: -h / 2 + h * 0.12, width: w, height: h * 0.17, fill: "#1f2226" }, BC);
      el("rect", { x: -w / 2 + w * 0.07, y: -h / 2 + h * 0.4, width: w * 0.55, height: h * 0.14, fill: "#f7f5ef", stroke: "#b9b3a6", "stroke-width": h * 0.008 }, BC);
      for (let i = 0; i < 3; i++) el("rect", { x: -w / 2 + w * 0.07, y: -h / 2 + h * (0.64 + i * 0.09), width: w * (0.7 - i * 0.15), height: h * 0.025, rx: h * 0.012, fill: "#bdb7aa" }, BC);
      el("rect", { ...card, fill: "none", stroke: "#141414", "stroke-width": Math.max(2.5, h * 0.022) }, BACK);
      // the hand: a bold ink arm from below the frame, the fist on the lower corner, the thumb over the card's face
      if (o.hold !== false) {
        const sd = o.hold === "left" ? -1 : 1, hx = sd * (w / 2 - w * 0.06), hy = h / 2 - h * 0.04, k = w / 380;
        el("path", { d: `M${hx + sd * 160 * k},${hy + 560 * k} C${hx + sd * 150 * k},${hy + 260 * k} ${hx + sd * 60 * k},${hy + 120 * k} ${hx},${hy + 14 * k}`, stroke: "#141414", "stroke-width": 26 * k, fill: "none", "stroke-linecap": "round" }, HAND);
        el("circle", { cx: hx, cy: hy + 14 * k, r: 30 * k, fill: "#141414" }, HAND);
        { const th = el("path", { d: `M${hx - sd * 6 * k},${hy - 4 * k} L${hx - sd * 40 * k},${hy - 30 * k}`, stroke: "#141414", "stroke-width": 19 * k, "stroke-linecap": "round" }, R); R.__thumb = th; }
      }
      return { R, C, FACE, BACK, F, w, h };
    },
    draw: (E, o, t, on) => {
      const a = o.at || 0, vis = on && t >= a && (o.until == null || t < o.until);
      E.R.setAttribute("opacity", vis ? 1 : 0);
      if (!vis) return;
      const u = EASE.out(seg(t, a, a + (o.rise ?? 0.4))), fl = o.flip ? kNumE25(o.flip, t, 1) : 1;
      const sx = Math.max(0.04, Math.abs(Math.cos(Math.PI * (1 - fl))));
      E.FACE.setAttribute("opacity", fl >= 0.5 ? 1 : 0); E.BACK.setAttribute("opacity", fl >= 0.5 ? 0 : 1);
      if (E.R.__thumb) E.R.__thumb.setAttribute("opacity", fl >= 0.5 ? 1 : 0);
      E.C.setAttribute("transform", `scale(${sx.toFixed(3)},1)`);
      const wob = Math.sin(t * 1.7) * 0.6;
      E.R.setAttribute("transform", `translate(${o.x.toFixed(1)},${(o.y + (1 - u) * 700).toFixed(1)}) rotate(${((o.rot ?? -6) + wob).toFixed(2)})`);
      if (E.F && E.F._lc && fl >= 0.5) { const q = E.F._lc; draw(E.F, { x: q.x, y: q.y, s: q.s, face: 1, pose: POSE.stand_front(), expr: o.expr || "neutral", t: 0.37 }); }
    },
  };
  function kNumE25(k, t, d0) { if (!k || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smooth(seg(t, k[i][0], k[i + 1][0]))); return k[k.length - 1][1]; }
  // ==== H2-E025 P05 CARD END
  // ==== H2-E025 RAIL BEGIN
  // ================================================================ H2-E025 (2026-11-02, tank commander) — rail + set pieces
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E025 rail + set pieces)". Side-view train kinds through the TRAIN[kind].e16 hooks:
  //   evac (diesel loco + carriages: sliding cab window, cab door, faces pressed to the door glass, doors that bulge then BURST,
  //   per-car tilt / jerk, tail coupling point), containers (container flat wagons, side door pairs open on pallets of tins),
  //   wreck (derailed loco + vans: per-car poses that slide aside, cab door / window, battery alarm lamp, coupling lifted).
  // Objects: bridge_span (demolition: charges, lift, fold into the river, stumps; crowds/actors ride it), explosion,
  //   swing_bridge (truss span rotating about a quay pivot with foreshortening, stepped groans, clang, locking bolt),
  //   bridge_cabin (control cabin: glass window, door, crank), morse_lamp (real Morse timing; far or in a hand), log_screen
  //   (legible train log rows, red row, screens dying), hand_chain (pulley + hauled chain loop), door_jack, fuel_hose,
  //   firing_box (+ sandbags). Points for ropes / cables: rope `{ obj: "<id>", pt: "<name>" | [dx, dy] }` (OBJ.__point).
  {
    let E25N = 0; const e25id = (p) => `e25${p}${++E25N}`;
    const Qm = (G) => (d, fill, w, extra, par) => el("path", { d, fill, stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 3, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par || G);
    const kNum = (v, t, d0) => (v == null ? d0 : v === true ? 1 : v === false ? 0 : typeof v === "number" ? v : keyAt(v, t, d0));
    const kLin = (k, t, d0) => { if (!k || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], seg(t, k[i][0], k[i + 1][0])); return k[k.length - 1][1]; };
    const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const rotPt = (p, rot, c, d) => { const r = rot * D2R, cs = Math.cos(r), sn = Math.sin(r), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + cs * x - sn * y + d[0], c[1] + sn * x + cs * y + d[1]]; };
    // move an object's group into the actors' depth sort (z = o.z ?? its _z) on its first draw — make() runs before the sort flag
    function e25Adopt(E, o, S) { if (E._ad || !S) return; E._ad = true; if (o.layer === "back") return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
    function e25Front(g, o) { const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g); }
    const e25Grad = (defs, id, kind, stops, attrs) => { const g = el(kind, { id, ...attrs }, defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, g); return `url(#${id})`; };

    // ---------------------------------------------------------------- rail: consist, cars, poses
    const R25 = { loco: 1000, coach: 1150, container: 760, van: 760, gap: 26, door: TR_DOOR };
    function e25Consist(o) {
      if (Array.isArray(o.consist)) return o.consist.slice(0, 24);
      const n = Math.round(o.cars ?? (o.kind === "evac" ? 6 : o.kind === "wreck" ? 3 : 8));
      if (o.kind === "evac") return ["loco", ...Array(clamp(n, 0, 12)).fill("coach")];
      if (o.kind === "wreck") return ["loco", ...Array(clamp(n, 0, 6)).fill(o.wagon || "van")];
      return [...(o.loco ? ["loco"] : []), ...Array(clamp(n, 1, 24)).fill("container")];
    }
    const e25Cars = (spec, n) => (spec === "all" ? [...Array(n).keys()] : (Array.isArray(spec) ? spec : [spec ?? 1]).map((c) => (c < 0 ? n + c : c - 1))).filter((k) => k >= 0 && k < n);
    // default wreck poses (tunnel, Day 33): loco nose off the rail, the three wagons twisted every way
    const WRECK_POSE = [{ dx: 0, dy: 10, rot: 3, pv: "rear" }, { dx: 40, dy: 10, rot: 9, pv: "mid" }, { dx: 90, dy: 4, rot: -7, pv: "mid" }, { dx: 130, dy: 12, rot: 5, pv: "front" }];
    function e25Pivot(c, pv) { if (Array.isArray(pv)) return pv; return pv === "front" ? [c.xa - 80, 0] : pv === "rear" ? [c.xb + 80, 0] : [(c.xa + c.xb) / 2, 0]; }
    // the car's pose now: { rot, c (pivot, local), d: [dx, dy] }
    function e25Pose(T, o, k, t) {
      const c = T.cars[k], base = c.base || { dx: 0, dy: 0, rot: 0 };
      let dx = base.dx || 0, dy = base.dy || 0, rot = base.rot || 0, pv = base.pv || "mid";
      for (const P of o.poses || []) {
        if (!e25Cars(P.car, T.cars.length).includes(k)) continue;
        const K = P.keys || []; if (!K.length) continue;
        let v = K[0][1];
        if (t >= K[K.length - 1][0]) v = K[K.length - 1][1];
        else for (let i = 0; i < K.length - 1; i++) if (t >= K[i][0] && t < K[i + 1][0]) { const a = K[i][1], b = K[i + 1][1], u = EASE[P.ease || "inOut"](seg(t, K[i][0], K[i + 1][0])); v = { dx: lerp(a.dx || 0, b.dx || 0, u), dy: lerp(a.dy || 0, b.dy || 0, u), rot: lerp(a.rot || 0, b.rot || 0, u) }; break; }
        if (P.set) { dx = v.dx || 0; dy = v.dy || 0; rot = v.rot || 0; } else { dx += v.dx || 0; dy += v.dy || 0; rot += v.rot || 0; } // added to the base pose (the wreck's) unless `set: true`
        if (P.pivot) pv = P.pivot;
      }
      for (const P of o.tilt || []) if (e25Cars(P.car, T.cars.length).includes(k)) { rot += kNum(P.keys, t, 0); if (P.pivot) pv = P.pivot; }
      for (const J of o.jerk || []) if (e25Cars(J.car ?? -1, T.cars.length).includes(k)) {
        const tau = t - (J.at ?? 0), amp = J.amp ?? 6; if (tau < 0) continue;
        const e = Math.exp(-3.2 * tau); rot += amp * e * Math.sin(17 * tau) * Math.min(1, tau / 0.04); dx += amp * 3 * e * Math.min(1, tau / 0.06); dy -= amp * 1.4 * e * Math.abs(Math.sin(11 * tau));
        if (J.pivot) pv = J.pivot;
      }
      return { rot, c: e25Pivot(c, pv), d: [dx, dy] };
    }
    const e25Loc = (T, o, k, p, t) => { const q = e25Pose(T, o, k, t); return rotPt(p, q.rot, q.c, q.d); };
    function e25Stage(T, o, k, p, t, S) { const [x, y, s] = trainAt(o, t, S), f = o.face || 1, q = e25Loc(T, o, k, p, t); return { x: x + f * q[0] * s, y: y + q[1] * s, s, f, rot: f * e25Pose(T, o, k, t).rot }; }

    // ---- shared parts
    function e25Buffers(Q, x, dir, col) { // buffer beam end + one buffer (side view) + coupling hook; dir 1 = the front end at x
      Q(`M${f1(x)},-82 L${f1(x)},-52 L${f1(x - dir * 10)},-52 L${f1(x - dir * 10)},-82 Z`, col || "#2a2e32", 2);
      Q(`M${f1(x)},-73 L${f1(x + dir * 9)},-73 L${f1(x + dir * 9)},-61 L${f1(x)},-61 Z`, "#3b3f44", 1.6);
      Q(`M${f1(x + dir * 9)},-79 Q${f1(x + dir * 15)},-67 ${f1(x + dir * 9)},-55 L${f1(x + dir * 13)},-55 Q${f1(x + dir * 18)},-67 ${f1(x + dir * 13)},-79 Z`, "#5b6166", 1.8);
      Q(`M${f1(x)},-64 L${f1(x + dir * 7)},-64 L${f1(x + dir * 7)},-58`, "none", 0, { stroke: INK, "stroke-width": 3.4 });
    }
    function e25Bogie(Q, bc, axles, r, W, tag) { // bogie frame + wheels (spokes turn: pushed to W)
      const fw = axles.length === 3 ? 135 : 100;
      Q(`M${f1(bc - fw)},-44 L${f1(bc + fw)},-44 L${f1(bc + fw - 6)},-24 L${f1(bc + 22)},-24 L${f1(bc + 12)},-33 L${f1(bc - 12)},-33 L${f1(bc - 22)},-24 L${f1(bc - fw + 6)},-24 Z`, "#34393e", 2.4);
      for (const a of axles) {
        const wx = bc + a; Q(circ(wx, -r, r), "#1c1e20", 2.4);
        const wg = el("g", {}, Q.G); let sp = ""; for (let i = 0; i < 6; i++) { const an = i * 60 * D2R; sp += `M${f1(4 * Math.cos(an))},${f1(4 * Math.sin(an))} L${f1((r - 3) * Math.cos(an))},${f1((r - 3) * Math.sin(an))} `; }
        Q(circ(0, 0, r - 2.5), "#33383d", 1, null, wg); Q(sp, "none", 0, { stroke: "#5d646a", "stroke-width": 2.8 }, wg); Q(circ(0, 0, 4.5), "#9aa1a7", 1.2, null, wg);
        W.push({ g: wg, x: wx, y: -r, r, tag });
        Q(rrect(wx - 8, -33, wx + 8, -22, 2.5), "#4a5055", 1.6);
      }
    }
    // a grey face pressed to glass (local coords, r ≈ head radius): flattened cheek, blank eyes, open mouth, two palms
    function e25Face(Q, G, cx, cy, r, fill, rr) {
      const g = el("g", {}, G), tilt = (rr() - 0.5) * 16;
      Q(`M${f1(cx - r * 1.3)},${f1(cy + r * 1.9)} Q${f1(cx)},${f1(cy + r * 1.05)} ${f1(cx + r * 1.3)},${f1(cy + r * 1.9)} L${f1(cx + r * 1.5)},${f1(cy + r * 3)} L${f1(cx - r * 1.5)},${f1(cy + r * 3)} Z`, "#2b302c", 1.4, null, g);
      el("ellipse", { cx: f1(cx), cy: f1(cy), rx: f1(r * 1.08), ry: f1(r), fill, stroke: INK, "stroke-width": 1.8, transform: `rotate(${f1(tilt)},${f1(cx)},${f1(cy)})` }, g);
      el("ellipse", { cx: f1(cx + r * 0.1), cy: f1(cy + r * 0.25), rx: f1(r * 0.62), ry: f1(r * 0.42), fill: shadeHex(fill, 1.14), opacity: 0.85 }, g); // squashed on the glass
      Q(circ(cx - r * 0.36, cy - r * 0.18, r * 0.2) + circ(cx + r * 0.36, cy - r * 0.18, r * 0.2), "#f4f6f2", 0.8, null, g);
      el("ellipse", { cx: f1(cx + r * 0.05), cy: f1(cy + r * 0.48), rx: f1(r * 0.2), ry: f1(r * 0.28), fill: "#4a1717" }, g);
      for (const sx of [-1, 1]) { // palms flat on the glass, fingers up
        const px = cx + sx * r * (0.78 + rr() * 0.12), py = cy - r * (1.0 + rr() * 0.35), pr = r * 0.36;
        let fd = ""; for (let i = 0; i < 4; i++) { const fx = px - pr * 0.7 + i * pr * 0.47; fd += `M${f1(fx)},${f1(py - pr * 0.4)} L${f1(fx + sx * 0.6)},${f1(py - pr * 1.5)} `; }
        Q(fd, "none", 0, { stroke: INK, "stroke-width": r * 0.3 + 1.6 }, g); Q(fd, "none", 0, { stroke: shadeHex(fill, 1.08), "stroke-width": r * 0.3 }, g);
        el("ellipse", { cx: f1(px), cy: f1(py), rx: f1(pr), ry: f1(pr * 0.9), fill: shadeHex(fill, 1.08), stroke: INK, "stroke-width": 1.4 }, g);
      }
      return g;
    }

    // ---- locomotive (L 1000 ≈ 18 m): cabs both ends, side cab window that slides back, cab door, grilles, roof fans, beacon
    function e25Loco(T, o, c, Q, Qb, C) {
      const xa = c.xa, xb = c.xb, L = c.L, col = c.color, uid = C.uid + "l" + c.k, defs = C.defs;
      const ePts = (x, dir) => TR_END.flat.map(([dx, y]) => [x + dir * dx, y]);
      Q(`M${f1(xb + 30)},-58 L${f1(xa - 30)},-58 L${f1(xa - 30)},-38 L${f1(xb + 30)},-38 Z`, "#24282c", 2.4);
      Q(rrect(xb + L * 0.36, -40, xa - L * 0.36, -12, 12), "#2e3338", 2.2);
      Q(`M${f1(xa - L * 0.3)},-40 L${f1(xa - L * 0.36 + 8)},-40 L${f1(xa - L * 0.36 + 8)},-20 L${f1(xa - L * 0.3)},-20 Z`, "#3a3f44", 1.8);
      for (const bc of [xa - 215, xb + 215]) e25Bogie(Q, bc, [-92, 0, 92], 21, T.e25W, c.k);
      const bodyD = polyD([...ePts(xa, 1), ...ePts(xb, -1).reverse()]);
      const win = (x0, x1) => `M${f1(x0)},-190 L${f1(x1)},-190 L${f1(x1)},-134 L${f1(x0)},-134 Z `;
      const wF = [xa - 128, xa - 48], wR = [xb + 48, xb + 128];
      // the cab interiors (back layer: behind a rider in the cab)
      Qb(`M${f1(xa - 222)},-200 L${f1(xa - 30)},-200 L${f1(xa - 30)},-60 L${f1(xa - 222)},-60 Z`, "#1a2128", 0);
      Qb(`M${f1(xa - 112)},-182 L${f1(xa - 70)},-182 L${f1(xa - 70)},-150 L${f1(xa - 112)},-150 Z`, "#2c3640", 0);
      Qb(`M${f1(xb + 30)},-200 L${f1(xb + 222)},-200 L${f1(xb + 222)},-60 L${f1(xb + 30)},-60 Z`, "#1a2128", 0);
      // the cab door openings (dark; the leaf covers them when shut)
      Q(`M${f1(xa - 212)},-194 L${f1(xa - 150)},-194 L${f1(xa - 150)},-58 L${f1(xa - 212)},-58 Z`, "#10151a", 0);
      const body = Q(bodyD + win(wF[0], wF[1]) + win(wR[0], wR[1]) + `M${f1(xa - 212)},-194 L${f1(xa - 150)},-194 L${f1(xa - 150)},-58 L${f1(xa - 212)},-58 Z`, col, 3.2); body.setAttribute("fill-rule", "evenodd");
      el("clipPath", { id: uid + "b" }, defs).appendChild(el("path", { d: bodyD }, null));
      const deco = el("g", { "clip-path": `url(#${uid}b)` }, Q.G);
      Q(`M${f1(xb - 10)},-78 L${f1(xa + 10)},-78 L${f1(xa + 10)},-30 L${f1(xb - 10)},-30 Z`, shadeHex(col, 0.72), 0, null, deco);
      Q(`M${f1(xb - 10)},-116 L${f1(xa + 10)},-116 L${f1(xa + 10)},-109 L${f1(xb - 10)},-109 Z`, o.stripe || "#e2d8b4", 0, null, deco);
      Q(`M${f1(xa - 30)},-150 L${f1(xa + 10)},-150 L${f1(xa + 10)},-30 L${f1(xa - 30)},-30 Z M${f1(xb + 30)},-150 L${f1(xb - 10)},-150 L${f1(xb - 10)},-30 L${f1(xb + 30)},-30 Z`, o.panel || "#f2c418", 0, null, deco);
      Q(`M${f1(xb - 10)},-214 L${f1(xa + 10)},-214 L${f1(xa + 10)},-200 L${f1(xb - 10)},-200 Z`, o.roof || "#41474c", 0, null, deco);
      Q(bodyD, "none", 3.2);
      // windscreens on the curved noses (both ends)
      for (const [x, dir] of [[xa, 1], [xb, -1]]) Q(`M${f1(x - dir * 2)},-150 Q${f1(x - dir * 4)},-186 ${f1(x - dir * 34)},-200 L${f1(x - dir * 44)},-197 Q${f1(x - dir * 15)},-184 ${f1(x - dir * 13)},-150 Z`, "#1c252d", 2);
      // grilles between the cabs
      const g0 = xb + 300, g1 = xa - 300, nP = 3, pw = (g1 - g0 - 40) / nP;
      let gr = "", sl = "";
      for (let i = 0; i < nP; i++) { const a = g0 + i * (pw + 20), b = a + pw; gr += `M${f1(a)},-188 L${f1(b)},-188 L${f1(b)},-126 L${f1(a)},-126 Z `; for (let y = -182; y < -128; y += 7) sl += `M${f1(a + 5)},${y} L${f1(b - 5)},${y} `; }
      Q(gr, shadeHex(col, 0.8), 2); Q(sl, "none", 0, { stroke: shadeHex(col, 0.5), "stroke-width": 2.2 });
      // roof: fans, exhaust, horns
      for (const fx of [xa - L * 0.42, xa - L * 0.58]) { Q(`M${f1(fx - 46)},-214 Q${f1(fx)},-232 ${f1(fx + 46)},-214 Z`, "#3a3f44", 2); Q(`M${f1(fx - 30)},-218 L${f1(fx + 30)},-218 M${f1(fx - 22)},-223 L${f1(fx + 22)},-223`, "none", 0, { stroke: "#23272b", "stroke-width": 1.6 }); }
      const ex = xa - L * 0.7; Q(`M${f1(ex - 12)},-212 L${f1(ex - 10)},-230 L${f1(ex + 10)},-230 L${f1(ex + 12)},-212 Z`, "#2b2f33", 2);
      for (let k = 0; k < 3; k++) T.puffs.push({ e: el("circle", { r: 8, fill: "#4a4c50", opacity: 0 }, Q.G), x: ex, k });
      Q(`M${f1(xa - 60)},-213 L${f1(xa - 66)},-224 L${f1(xa - 50)},-224 L${f1(xa - 54)},-213 Z`, "#5b6166", 1.6);
      // cab doors: rear one fixed; the front one a leaf hinged at its rear edge (cabDoor)
      const door = (x0, x1, par) => { Q(`M${f1(x0)},-194 L${f1(x1)},-194 L${f1(x1)},-58 L${f1(x0)},-58 Z`, col, 2.4, null, par); Q(rrect(x0 + 10, -184, x1 - 10, -150, 4), "#1c252d", 1.6, null, par); Q(`M${f1(x1 - 9)},-118 L${f1(x1 - 9)},-100`, "none", 0, { stroke: "#c9cdd1", "stroke-width": 3 }, par); };
      door(xb + 150, xb + 212, Q.G);
      c.doorG = el("g", {}, Q.G); door(xa - 212, xa - 150, c.doorG); c.doorHinge = xa - 212;
      // steps + grab handles at every cab door
      let st = "", gh = "";
      for (const [d0, d1] of [[xa - 212, xa - 150], [xb + 150, xb + 212]]) { st += `M${f1(d0 + 4)},-40 L${f1(d1 - 4)},-40 M${f1(d0 + 6)},-18 L${f1(d1 - 6)},-18 M${f1(d0 + 4)},-56 L${f1(d0 + 6)},-14 M${f1(d1 - 4)},-56 L${f1(d1 - 6)},-14 `; gh += `M${f1(d0 - 7)},-180 L${f1(d0 - 7)},-70 M${f1(d1 + 7)},-180 L${f1(d1 + 7)},-70 `; }
      Q(st, "none", 0, { stroke: INK, "stroke-width": 4.4 }); Q(st, "none", 0, { stroke: "#6b7278", "stroke-width": 2.2 });
      Q(gh, "none", 0, { stroke: INK, "stroke-width": 4.6 }); Q(gh, "none", 0, { stroke: "#c9cdd1", "stroke-width": 2.4 });
      // cab side windows: the front one a sliding pane clipped to its frame (cabWin), the rear one fixed glass
      el("clipPath", { id: uid + "w" }, defs).appendChild(el("path", { d: win(wF[0], wF[1]) }, null));
      const paneG = el("g", { "clip-path": `url(#${uid}w)` }, Q.G);
      c.pane = el("g", {}, paneG);
      Q(win(wF[0], wF[1]), "#2a3540", 0, { "fill-opacity": o.glass ?? 0.42 }, c.pane);
      Q(`M${f1(wF[0] + 10)},-140 L${f1(wF[0] + 34)},-186 L${f1(wF[0] + 46)},-186 L${f1(wF[0] + 22)},-140 Z`, "#ffffff", 0, { "fill-opacity": 0.14 }, c.pane);
      Q(`M${f1(wF[1] - 3)},-190 L${f1(wF[1] - 3)},-134`, "none", 0, { stroke: "#15191c", "stroke-width": 5 }, c.pane);
      Q(`M${f1(wF[1] - 12)},-166 L${f1(wF[1] - 12)},-156`, "none", 0, { stroke: "#c9cdd1", "stroke-width": 3 }, c.pane);
      Q(win(wR[0], wR[1]), "#2a3540", 2, { "fill-opacity": o.glass ?? 0.42 });
      Q(win(wF[0], wF[1]) + win(wR[0], wR[1]), "none", 0, { stroke: "#15191c", "stroke-width": 4 }); Q(win(wF[0], wF[1]) + win(wR[0], wR[1]), "none", 2.2);
      c.win = wF;
      // lamps: headlight + marker at the front, tail lamps at the back end
      T.lamps.push({ ring: Q(circ(xa - 4, -98, 9), "#3b3f44", 2), e: Q(circ(xa - 4, -98, 6), "#cfd3d6", 1.4) });
      Q(circ(xb + 4, -98, 6), "#3b3f44", 1.6); c.tail = { x: xb + 4, y: -98 };
      e25Buffers(Q, xa, 1); e25Buffers(Q, xb, -1);
      // battery alarm beacon on the cab roof (wreck): dome + halo in the back layer
      if (o.alarm) {
        const ax = xa - 118; Q(`M${f1(ax - 12)},-212 L${f1(ax + 12)},-212 L${f1(ax + 10)},-218 L${f1(ax - 10)},-218 Z`, "#2b2f33", 1.6);
        c.alarmLamp = Q(`M${f1(ax - 9)},-218 Q${f1(ax - 9)},-232 ${f1(ax)},-233 Q${f1(ax + 9)},-232 ${f1(ax + 9)},-218 Z`, "#6a1a14", 1.8);
        const gid = uid + "a"; c.alarmHalo = el("circle", { cx: ax, cy: -224, r: o.alarmR || 340, fill: e25Grad(defs, gid, "radialGradient", [[0, "#ff4a32", 0.85], [0.18, "#ff3a2a", 0.4], [0.55, "#d8221a", 0.12], [1, "#d8221a", 0]]), opacity: 0 }, c.bg);
        c.alarmBloom = el("circle", { cx: ax, cy: -226, r: 16, fill: "#ff8a70", opacity: 0 }, Q.G);
        c.alarmAt = [ax, -224];
      }
    }
    // ---- passenger carriage (L 1150): window band, two bi-parting doors per side, faces at the door glass, bulge / burst
    function e25Coach(T, o, c, Q, Qb, C, first) {
      const xa = c.xa, xb = c.xb, col = c.color, band = o.band || "#26334a", dcol = o.doorColor || "#d9a521", uid = C.uid + "c" + c.k, defs = C.defs;
      const ePts = (x, dir) => TR_END.plain.map(([dx, y]) => [x + dir * dx, y]);
      if (!first) { let gr = ""; for (let x = xa + 2; x < xa + R25.gap; x += 5) gr += `M${f1(x)},-182 L${f1(x)},-62 `; Q(`M${f1(xa - 3)},-186 L${f1(xa + R25.gap + 3)},-186 L${f1(xa + R25.gap + 3)},-58 L${f1(xa - 3)},-58 Z`, "#1d2024", 2.2); Q(gr, "none", 0, { stroke: "#3a3f44", "stroke-width": 1.6 }); }
      Q(`M${f1(xb + 30)},-56 L${f1(xa - 30)},-56 L${f1(xa - 30)},-38 L${f1(xb + 30)},-38 Z`, "#262a2e", 2.2);
      const u0 = xb + 340, u1 = xa - 340; Q(`M${f1(u0)},-38 L${f1(u1)},-38 L${f1(u1)},-16 L${f1(u0)},-16 Z M${f1(u0 + 60)},-38 L${f1(u0 + 60)},-16 M${f1(u1 - 80)},-38 L${f1(u1 - 80)},-16`, "#3a3f44", 2);
      for (const bc of [xa - 215, xb + 215]) e25Bogie(Q, bc, [-70, 70], 21, T.e25W, c.k);
      const bodyD = polyD([...ePts(xa, 1), ...ePts(xb, -1).reverse()]);
      Q(bodyD, col, 3.2);
      el("clipPath", { id: uid + "b" }, defs).appendChild(el("path", { d: bodyD }, null));
      const deco = el("g", { "clip-path": `url(#${uid}b)` }, Q.G);
      Q(`M${f1(xb)},-168 L${f1(xa)},-168 L${f1(xa)},-98 L${f1(xb)},-98 Z`, band, 0, null, deco);
      Q(`M${f1(xb)},-78 L${f1(xa)},-78 L${f1(xa)},-30 L${f1(xb)},-30 Z`, shadeHex(col, 0.82), 0, null, deco);
      Q(`M${f1(xb)},-212 L${f1(xa)},-212 L${f1(xa)},-198 L${f1(xb)},-198 Z`, o.roof || "#8e959b", 0, null, deco);
      Q(bodyD, "none", 3.2);
      // windows between the door zones
      const dA = xa - 118, dB = xb + 118, wa = xb + 178, wb = xa - 178, w = 104, g = 16, m = Math.floor((wb - wa + g) / (w + g)), s0 = wa + (wb - wa - (m * w + (m - 1) * g)) / 2;
      let winD = ""; for (let i = 0; i < m; i++) winD += rrect(s0 + i * (w + g), -158, s0 + i * (w + g) + w, -104, 7);
      Q(winD, "#0d1317", 0);
      if (c.dead && o.packed !== false) {
        el("clipPath", { id: uid + "wc" }, defs).appendChild(el("path", { d: winD }, null));
        const DG = el("g", { "clip-path": `url(#${uid}wc)` }, Q.G), r = rng(hash("e25w" + (o.id || "") + c.k)), acc = { back: ["", "", "", ""], front: ["", "", "", ""], coat: "", line: "", eyes: "", mouth: "" };
        for (let i = 0; i < m; i++) trDeadRows(s0 + i * (w + g), s0 + i * (w + g) + w, -158, -104, r, o.deadFace ?? 0, acc);
        const fills = zHeads();
        acc.back.forEach((d, i) => d && Q(d, shadeHex(fills[i % fills.length], 0.62), 1.6, null, DG));
        if (acc.coat) Q(acc.coat, "#262b28", 1.8, null, DG); if (acc.line) Q(acc.line, "none", 2.6, null, DG);
        acc.front.forEach((d, i) => d && Q(d, fills[i % fills.length], 2, null, DG));
        Q(acc.eyes, "#f4f6f2", 0, null, DG); Q(acc.mouth, "#5a1a1a", 0, null, DG);
      }
      c.sheen = Q(winD, "#1a2530", 0, { "fill-opacity": c.dead ? 0.3 : 0.55 });
      let gl2 = ""; for (let i = 0; i < m; i++) { const a = s0 + i * (w + g); gl2 += `M${f1(a + w * 0.18)},-108 L${f1(a + w * 0.42)},-154 L${f1(a + w * 0.52)},-154 L${f1(a + w * 0.28)},-108 Z `; }
      Q(gl2, "#ffffff", 0, { "fill-opacity": 0.08 });
      Q(winD, "none", 0, { stroke: "#15191c", "stroke-width": 4 }); Q(winD, "none", 2.2);
      // doors (each its own group: inside, the dead, faces, fingers, two leaves)
      c.doors = [];
      const fills = zHeads(), rr = rng(hash("e25d" + (o.id || "") + c.k)), fe = o.deadFace ?? 1;
      c.dustF = e25Grad(defs, uid + "du", "radialGradient", [[0, "#b8ae9c", 0.8], [0.6, "#b8ae9c", 0.45], [1, "#b8ae9c", 0]]);
      [dA, dB].forEach((cx, j) => {
        const Dg = el("g", {}, Q.G), D = { cx, j, g: Dg, rr: rr() * 10 }, dcp = uid + "d" + j;
        el("clipPath", { id: dcp }, defs).appendChild(el("path", { d: `M${f1(cx - TR_DOOR)},${TR_DTOP} L${f1(cx + TR_DOOR)},${TR_DTOP} L${f1(cx + TR_DOOR)},${TR_FLOOR + 4} L${f1(cx - TR_DOOR)},${TR_FLOOR + 4} Z` }, null));
        Q(`M${f1(cx - TR_DOOR - 4)},${TR_FLOOR + 4} L${f1(cx + TR_DOOR + 4)},${TR_FLOOR + 4} L${f1(cx + TR_DOOR)},${TR_FLOOR + 11} L${f1(cx - TR_DOOR)},${TR_FLOOR + 11} Z`, "#2b2f33", 1.8, null, Dg);
        Q(`M${f1(cx - TR_DOOR)},${TR_DTOP} L${f1(cx + TR_DOOR)},${TR_DTOP} L${f1(cx + TR_DOOR)},${TR_FLOOR + 4} L${f1(cx - TR_DOOR)},${TR_FLOOR + 4} Z`, "#0c1013", 0, null, Dg);
        const Din = el("g", { "clip-path": `url(#${dcp})` }, Dg);
        if (c.dead) { D.mass = el("g", {}, Din); trDeadDoor(D.mass, cx, fe, rr, fills); }
        if (c.dead && c.faces > 0) { D.faces = el("g", {}, Din); for (let i = 0; i < Math.min(2, c.faces); i++) { const sg = i === 0 ? -1 : 1; e25Face(Q, D.faces, cx + sg * 18.5 + (rr() - 0.5) * 2, -126 + (rr() - 0.5) * 6, 10.5, fills[Math.floor(rr() * fills.length)], rr); } }
        if (c.dead) { D.fing = el("g", { opacity: 0 }, Din); let fd = ""; for (let i = 0; i < 5; i++) { const y = -132 + i * 10; fd += `M${f1(cx - 5)},${f1(y)} L${f1(cx + 5)},${f1(y + 2)} `; } Q(fd, "none", 0, { stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round" }, D.fing); Q(fd, "none", 0, { stroke: fills[0], "stroke-width": 4, "stroke-linecap": "round" }, D.fing); }
        D.leaves = [-1, 1].map((sg) => { const lg = el("g", {}, Dg); return { sg, g: lg, p: Q("M0,0", dcol, 2.4, null, lg), gl: Q("M0,0", "#1a2530", 0, { "fill-opacity": 0.32 }, lg), rb: Q("M0,0", "none", 2, null, lg), hd: Q("M0,0", "none", 0, { stroke: "#3b3f44", "stroke-width": 3, "stroke-linecap": "round" }, lg) }; });
        D.dust = Array.from({ length: 5 }, () => el("circle", { r: 1, fill: c.dustF, opacity: 0 }, Q.G));
        c.doors.push(D);
      });
      c.tail = { x: xb + 4, y: -70 };
      e25Buffers(Q, xa, 1); e25Buffers(Q, xb, -1);
    }
    // a door's leaves this frame: open (slide 0..1), b (bulge 0..1), burst progress
    function e25DoorDraw(c, D, o, t, T) {
      const cx = D.cx, top = TR_DTOP, bot = TR_FLOOR + 4, h = bot - top;
      const open = clamp(D.open ? keyAt(D.open, t, 0) : 0, 0, 1);
      const b = c.dead ? clamp(kNum(o.bulge, t, 0), 0, 1) : 0;
      const tb = c.burstAt != null ? c.burstAt + (D.j * 0.037 + (D.rr % 1) * 0.05) : null, bu = tb != null && t >= tb ? t - tb : -1;
      const jit = b > 0.01 && bu < 0 ? b * 1.3 * Math.sin(t * 37 + D.rr) : 0, jy = b > 0.01 && bu < 0 ? b * 0.6 * Math.sin(t * 29 + D.rr * 2) : 0;
      D.leaves.forEach((Lf) => {
        const sg = Lf.sg, x0 = sg < 0 ? cx - TR_DOOR : cx, x1 = sg < 0 ? cx : cx + TR_DOOR, inner = sg < 0 ? x1 : x0, outer = sg < 0 ? x0 : x1;
        const bow = 9 * b, ins = (y) => inner + sg * (0.6 + bow * Math.pow(Math.sin(Math.PI * (y - top) / h), 1.5));
        let d = `M${f1(outer)},${top} L${f1(ins(top))},${top} `; for (let i = 1; i <= 8; i++) { const y = top + (h * i) / 8; d += `L${f1(ins(y))},${f1(y)} `; } d += `L${f1(outer)},${bot} Z`;
        const wx0 = x0 + 6, wx1 = x1 - 6, wd = rrect(wx0, -156, wx1, -98, 4);
        Lf.p.setAttribute("d", d + " " + wd); Lf.p.setAttribute("fill-rule", "evenodd");
        Lf.gl.setAttribute("d", wd); Lf.rb.setAttribute("d", wd);
        Lf.hd.setAttribute("d", `M${f1(inner - sg * 5)},-112 L${f1(inner - sg * 5)},-94`);
        let tr = `translate(${f1(sg * (TR_DOOR + 2) * open + jit * sg)},${f1(jy)})`;
        if (bu >= 0) { // burst: the leaf pops out of its runners, tumbles and lands flat on the ballast in front
          const T1 = 0.62, u = Math.min(bu, T1), land = bu >= T1, k = smooth(clamp(bu / T1, 0, 1));
          const px = (x0 + x1) / 2, dxs = sg * (14 + 46 * k), dyl = -150 * u + 600 * u * u, yy = land ? 52 : Math.min(52, dyl);
          const rot = sg * 86 * k, sc = 1 + 0.14 * k;
          tr = `translate(${f1(dxs)},${f1(yy)}) translate(${f1(px)},${bot}) rotate(${f1(rot)}) scale(${sc.toFixed(3)}) translate(${f1(-px)},${-bot})`;
          if (land) tr += ` translate(0,${f1(Math.max(0, 0.6 - (bu - T1)) * 2 * Math.sin((bu - T1) * 40))})`;
        }
        Lf.g.setAttribute("transform", tr);
      });
      if (D.faces) { const k = 1 + 0.12 * b, cy = -128; D.faces.setAttribute("transform", `translate(${f1(cx)},${cy}) scale(${k.toFixed(3)}) translate(${f1(-cx + jit * 0.5)},${-cy})`); D.faces.setAttribute("opacity", bu >= 0.15 || open > 0.4 ? 0 : 1); }
      if (D.fing) D.fing.setAttribute("opacity", b > 0.45 && bu < 0 && open < 0.2 ? 1 : 0);
      if (D.mass) D.mass.setAttribute("opacity", 1);
      D.dust.forEach((p, i) => {
        if (bu < 0 || bu > 1.8) { p.setAttribute("opacity", 0); return; }
        const a = bu - i * 0.04; if (a < 0) { p.setAttribute("opacity", 0); return; }
        const g2 = 1 - Math.exp(-a * 3);
        p.setAttribute("cx", f1(cx + (i - 2) * 26 * g2)); p.setAttribute("cy", f1(-30 - 30 * g2 - (i % 3) * 14)); p.setAttribute("r", f1(10 + 26 * g2)); p.setAttribute("opacity", (0.8 * Math.min(1, a / 0.08) * Math.pow(1 - a / 1.8, 1.5)).toFixed(3));
      });
    }
    // ---- container flat wagon (pitch 760): fish-belly frame, one 40 ft container with a side door pair, cargo inside
    const CPAL = ["#a6432e", "#2f5d8a", "#3c7a4f", "#8a8f94", "#c46a2a", "#2f7a78", "#7a3b4f", "#b7953a"];
    function e25Container(T, o, c, Q, Qb, C) {
      const xa = c.xa, xb = c.xb, uid = C.uid + "k" + c.k, defs = C.defs, rr = rng(hash("e25k" + (o.id || "") + c.k + (o.seed || 0)));
      const col = (o.colors && o.colors[c.k]) || CPAL[Math.floor(rr() * CPAL.length)];
      const xm = (xa + xb) / 2;
      Q(`M${f1(xb + 6)},-74 L${f1(xa - 6)},-74 L${f1(xa - 6)},-52 L${f1(xa - 150)},-50 Q${f1(xm)},-30 ${f1(xb + 150)},-50 L${f1(xb + 6)},-52 Z`, "#3a3f44", 2.4);
      let lat = ""; for (let x = xb + 170; x < xa - 170; x += 40) lat += `M${f1(x)},-70 L${f1(x + 20)},-44 `; Q(lat, "none", 0, { stroke: "#2a2e32", "stroke-width": 2.4 });
      for (const bc of [xa - 120, xb + 120]) e25Bogie(Q, bc, [-58, 58], 19, T.e25W, c.k);
      e25Buffers(Q, xa, 1); e25Buffers(Q, xb, -1);
      const k0 = xb + 40, k1 = xa - 40, top = -218, bot = -76;
      const dw = 72, d0 = xm - dw, d1 = xm + dw, dt = top + 9, db = bot - 4;
      // the opening (dark inside + cargo), drawn first: the leaves cover it when shut
      el("clipPath", { id: uid + "o" }, defs).appendChild(el("path", { d: `M${f1(d0)},${dt} L${f1(d1)},${dt} L${f1(d1)},${db} L${f1(d0)},${db} Z` }, null));
      const IG = el("g", { "clip-path": `url(#${uid}o)` }, Q.G);
      Q(`M${f1(d0 - 4)},${dt - 4} L${f1(d1 + 4)},${dt - 4} L${f1(d1 + 4)},${db + 4} L${f1(d0 - 4)},${db + 4} Z`, "#14181b", 0, null, IG);
      const cargo = typeof o.cargo === "string" ? o.cargo : (o.cargo && (o.cargo[c.k + 1] || o.cargo["*"])) || "tins";
      if (cargo === "tins") { // pallets of tins stacked to the roof (wrapped stacks: rows of tins with coloured label bands, no text)
        const lab = ["#c8322a", "#e8b21e", "#2f6fb0", "#3c7a4f"];
        for (let row = 0; row < 2; row++) for (let pc = 0; pc < 3; pc++) {
          const px0 = d0 - 30 + pc * 78 + (row ? 6 : 0), px1 = px0 + 72, pb = db - row * 64, lb = lab[Math.floor(rr() * lab.length)];
          Q(`M${f1(px0)},${f1(pb)} L${f1(px1)},${f1(pb)} L${f1(px1)},${f1(pb - 8)} L${f1(px0)},${f1(pb - 8)} Z`, "#8a6236", 1.4, null, IG);
          Q(`M${f1(px0 + 4)},${f1(pb)} L${f1(px0 + 4)},${f1(pb - 8)} M${f1((px0 + px1) / 2)},${f1(pb)} L${f1((px0 + px1) / 2)},${f1(pb - 8)} M${f1(px1 - 4)},${f1(pb)} L${f1(px1 - 4)},${f1(pb - 8)}`, "none", 0, { stroke: "#4a3420", "stroke-width": 3 }, IG);
          let tins = "", bands = "";
          for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 6; tx++) { const x = px0 + 3 + tx * 11.2, y = pb - 9 - (ty + 1) * 13.4; tins += rrect(x, y, x + 10, y + 12.6, 2); bands += `M${f1(x)},${f1(y + 4)} L${f1(x + 10)},${f1(y + 4)} L${f1(x + 10)},${f1(y + 9)} L${f1(x)},${f1(y + 9)} Z `; }
          Q(tins, "#b9c0c6", 1.1, null, IG); Q(bands, lb, 0, null, IG);
          Q(`M${f1(px0 + 2)},${f1(pb - 63)} L${f1(px1 - 2)},${f1(pb - 63)} L${f1(px1 - 2)},${f1(pb - 9)} L${f1(px0 + 2)},${f1(pb - 9)} Z`, "#e8eef2", 1.4, { "fill-opacity": 0.16 }, IG); // shrink wrap
        }
        Q(`M${f1(d0)},${dt} L${f1(d1)},${dt} L${f1(d1)},${db - 128} L${f1(d0)},${db - 128} Z`, "#0e1114", 0, { opacity: 0.6 }, IG);
      } else if (cargo === "boxes") {
        let bx = ""; for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) { const x = d0 - 10 + i * 44 + (row % 2) * 18, y = db - (row + 1) * 40; bx += rrect(x, y, x + 42, y + 38, 2); }
        Q(bx, "#b98d5a", 1.4, null, IG);
      }
      Q(`M${f1(d0)},${dt} L${f1(d1)},${dt} L${f1(d1)},${db} L${f1(d0)},${db} Z`, "#000", 0, { opacity: 0.18 }, IG);
      // the box: corrugated sides, rails, corner castings (the door zone is a hole)
      const box = `M${f1(k0)},${top} L${f1(k1)},${top} L${f1(k1)},${bot} L${f1(k0)},${bot} Z `, hole = `M${f1(d0)},${dt} L${f1(d1)},${dt} L${f1(d1)},${db} L${f1(d0)},${db} Z`;
      const bp = Q(box + hole, col, 2.8); bp.setAttribute("fill-rule", "evenodd");
      let rib = "", ribL = ""; for (let x = k0 + 12; x < k1 - 6; x += 16) { if (x > d0 - 6 && x < d1 + 6) continue; rib += `M${f1(x)},${top + 9} L${f1(x)},${bot - 7} `; ribL += `M${f1(x + 5)},${top + 9} L${f1(x + 5)},${bot - 7} `; }
      Q(rib, "none", 0, { stroke: shadeHex(col, 0.7), "stroke-width": 2.2 }); Q(ribL, "none", 0, { stroke: shadeHex(col, 1.22), "stroke-width": 1.6 });
      Q(`M${f1(k0)},${top} L${f1(k1)},${top} L${f1(k1)},${top + 8} L${f1(k0)},${top + 8} Z M${f1(k0)},${bot - 7} L${f1(k1)},${bot - 7} L${f1(k1)},${bot} L${f1(k0)},${bot} Z`, shadeHex(col, 0.78), 1.6);
      Q(`M${f1(k0)},${top} L${f1(k0 + 14)},${top} L${f1(k0 + 14)},${top + 11} L${f1(k0)},${top + 11} Z M${f1(k1 - 14)},${top} L${f1(k1)},${top} L${f1(k1)},${top + 11} L${f1(k1 - 14)},${top + 11} Z M${f1(k0)},${bot - 11} L${f1(k0 + 14)},${bot - 11} L${f1(k0 + 14)},${bot} L${f1(k0)},${bot} Z M${f1(k1 - 14)},${bot - 11} L${f1(k1)},${bot - 11} L${f1(k1)},${bot} L${f1(k1 - 14)},${bot} Z`, "#2b2f33", 1.4);
      Q(`M${f1(d0 - 5)},${dt - 3} L${f1(d1 + 5)},${dt - 3} L${f1(d1 + 5)},${db + 3} L${f1(d0 - 5)},${db + 3} Z`, "none", 0, { stroke: shadeHex(col, 0.6), "stroke-width": 4 });
      Q(box, "none", 2.8);
      // two leaves hinged at the outer edges, swinging out toward the camera (0 shut … 1 ≈ 150°: folded back, inner face showing)
      c.cdoor = { d0, d1, dt, db, xm, leaves: [-1, 1].map((sg) => { const g = el("g", {}, Q.G); return { sg, g, p: Q("M0,0", col, 2.4, null, g), rods: Q("M0,0", "none", 0, { stroke: INK, "stroke-width": 4.2 }, g), rods2: Q("M0,0", "none", 0, { stroke: "#9aa1a7", "stroke-width": 2.2 }, g), rib: Q("M0,0", "none", 0, { stroke: shadeHex(col, 0.7), "stroke-width": 2 }, g) }; }), col };
      c.floorY = bot - 4;
    }
    function e25CDoorDraw(c, o, t, n) {
      const D = c.cdoor; if (!D) return;
      let v = 0; for (const E of o.open || []) if (e25Cars(E.car, n).includes(c.k)) v = clamp(kNum(E.keys ?? E.open, t, 0), 0, 1);
      const ph = v * 150 * D2R, cs = Math.cos(ph), sn = Math.sin(ph), W = D.xm - D.d0;
      D.leaves.forEach((Lf) => {
        const hx = Lf.sg < 0 ? D.d0 : D.d1, dir = Lf.sg < 0 ? 1 : -1, fx = hx + dir * W * cs, grow = 9 * sn, back = cs < 0;
        const pts = [[hx, D.dt], [fx, D.dt - grow], [fx, D.db + grow], [hx, D.db]];
        Lf.p.setAttribute("d", polyD(pts)); Lf.p.setAttribute("fill", back ? shadeHex(D.col, 0.62) : D.col);
        const at = (u, y) => { const yy = lerp(D.dt, D.db, y); return [hx + dir * W * cs * u, yy + (y < 0.5 ? -1 : 1) * grow * u * Math.abs(y - 0.5) * 2]; };
        let rd = "", rb = ""; for (const u of [0.28, 0.7]) { const a = at(u, 0.04), b = at(u, 0.96); rd += `M${P2(a)} L${P2(b)} `; const hdl = at(u, 0.55), h2 = at(u + 0.16, 0.6); rd += `M${P2(hdl)} L${P2(h2)} `; }
        for (const u of [0.12, 0.45, 0.85]) { const a = at(u, 0.03), b = at(u, 0.97); rb += `M${P2(a)} L${P2(b)} `; }
        Lf.rods.setAttribute("d", back ? "" : rd); Lf.rods2.setAttribute("d", back ? "" : rd); Lf.rib.setAttribute("d", Math.abs(cs) > 0.25 ? rb : "");
      });
    }
    // ---- covered goods van (wreck): planked box, Z-bracing, a sliding door
    function e25Van(T, o, c, Q, Qb, C) {
      const xa = c.xa, xb = c.xb, rr = rng(hash("e25v" + (o.id || "") + c.k)), col = (o.colors && o.colors[c.k]) || ["#7a4a35", "#6e5a48", "#5d4c3f", "#8a5a3a"][Math.floor(rr() * 4)];
      Q(`M${f1(xb + 6)},-74 L${f1(xa - 6)},-74 L${f1(xa - 6)},-50 L${f1(xb + 6)},-50 Z`, "#33383d", 2.4);
      for (const bc of [xa - 130, xb + 130]) e25Bogie(Q, bc, [-58, 58], 19, T.e25W, c.k);
      e25Buffers(Q, xa, 1); e25Buffers(Q, xb, -1);
      const k0 = xb + 22, k1 = xa - 22, top = -222, bot = -74, xm = (xa + xb) / 2;
      const body = `M${f1(k0)},${bot} L${f1(k0)},${top + 10} Q${f1(xm)},${top - 16} ${f1(k1)},${top + 10} L${f1(k1)},${bot} Z`;
      Q(body, col, 2.8);
      let pl = ""; for (let x = k0 + 22; x < k1 - 4; x += 22) pl += `M${f1(x)},${f1(top + 12 - 18 * (1 - Math.pow((x - xm) / ((k1 - k0) / 2), 2)))} L${f1(x)},${bot - 2} `;
      Q(pl, "none", 0, { stroke: shadeHex(col, 0.72), "stroke-width": 1.8 });
      const zb = `M${f1(k0 + 8)},${bot - 6} L${f1(xm - 90)},${top + 14} M${f1(xm - 90)},${bot - 6} L${f1(xm - 90)},${top + 12} M${f1(xm + 90)},${bot - 6} L${f1(xm + 90)},${top + 12} M${f1(xm + 90)},${bot - 6} L${f1(k1 - 8)},${top + 14}`;
      Q(zb, "none", 0, { stroke: INK, "stroke-width": 7 }); Q(zb, "none", 0, { stroke: "#4a4f54", "stroke-width": 4.4 });
      Q(`M${f1(xm - 72)},${top + 14} L${f1(xm + 72)},${top + 14} L${f1(xm + 72)},${bot - 4} L${f1(xm - 72)},${bot - 4} Z`, shadeHex(col, 0.9), 2.4);
      Q(`M${f1(xm - 86)},${top + 10} L${f1(xm + 120)},${top + 10}`, "none", 0, { stroke: INK, "stroke-width": 4.4 });
      Q(`M${f1(xm + 58)},-150 L${f1(xm + 58)},-132`, "none", 0, { stroke: "#c9cdd1", "stroke-width": 3 });
      Q(`M${f1(k0)},${top + 10} Q${f1(xm)},${top - 16} ${f1(k1)},${top + 10} L${f1(k1)},${top + 4} Q${f1(xm)},${top - 22} ${f1(k0)},${top + 4} Z`, "#4a4f54", 2);
    }
    // ---- the e16 hooks: make (side view only), seats, points
    function e25Make(T, o, C) {
      const B = T.body, kinds = e25Consist(o), n = kinds.length;
      T.e25W = []; T.cars = [];
      if (T.front || o.track) console.warn("[train] kind", o.kind, "is side view only");
      T.e25bg = el("g", {}, T.back);
      let xa = 0;
      const deadSet = new Set(e25Cars(o.deadCars ?? (o.kind === "evac" ? [-4, -3, -2, -1] : []), n));
      const burstSet = new Set(e25Cars(o.burstCars ?? [...deadSet].map((k) => k + 1), n));
      const faces = o.faces === true ? 2 : o.faces ?? 2;
      kinds.forEach((kind, k) => {
        const L = R25[kind] || R25.container, xb = xa - L, g = el("g", {}, B), bg = el("g", {}, T.e25bg);
        const c = { k, kind, xa, xb, L, g, bg, nf: "plain", nr: "plain", doors: [], wins: [] };
        c.color = kind === "loco" ? o.locoColor || (o.kind === "wreck" ? "#b8452a" : "#2b3b52") : o.color || (kind === "coach" ? "#d9ddd8" : "#7a4a35");
        c.dead = deadSet.has(k); c.faces = Array.isArray(o.faces) ? o.faces[k] || 0 : faces; c.burstAt = o.burst != null && burstSet.has(k) ? o.burst : null;
        if (o.kind === "wreck" && o.wrecked !== false) c.base = WRECK_POSE[Math.min(k, WRECK_POSE.length - 1)];
        el("rect", { x: f1(xb), y: -3, width: f1(L), height: 7, fill: "#000", opacity: 0.25 }, g);
        const Q = Qm(g), Qb = Qm(bg); Q.G = g;
        if (kind === "loco") e25Loco(T, o, c, Q, Qb, C);
        else if (kind === "coach") e25Coach(T, o, c, Q, Qb, C, k === 0 || kinds[k - 1] !== "coach");
        else if (kind === "van") e25Van(T, o, c, Q, Qb, C);
        else e25Container(T, o, c, Q, Qb, C);
        T.cars.push(c); xa = xb - R25.gap;
      });
      T.len = -T.cars[n - 1].xb;
      // coach doors: slide keys (`doors` as the H2-E011 trains: [{ car, door?: 0|1, open: [[t, 0..1]] }])
      for (const Dd of o.doors || []) for (const k of e25Cars(Dd.car, n)) { const c = T.cars[k]; (c.doors || []).forEach((D) => { if (Dd.door == null || Dd.door === "both" || Dd.door === D.j) D.open = Dd.open; }); }
      // the tail: hook + a loose three-link coupling hanging (`coupling` point); the tail lamp
      { const c = T.cars[n - 1], x = c.xb - 7, Q = Qm(c.g); c.hook = [x - 4, -60];
        Q(`M${f1(x)},-64 Q${f1(x - 9)},-62 ${f1(x - 8)},-54`, "none", 0, { stroke: INK, "stroke-width": 4 });
        let lk = ""; for (let i = 0; i < 3; i++) lk += `M${f1(x - 8)},${f1(-54 + i * 9)} l0,8 `; Q(lk, "none", 0, { stroke: INK, "stroke-width": 5.4 }); Q(lk, "none", 0, { stroke: "#7a8187", "stroke-width": 2.6 });
        if (c.tail) { Q(circ(c.tail.x, c.tail.y, 6), "#3b3f44", 1.6); T.tails.push({ e: Q(circ(c.tail.x, c.tail.y, 4), "#7a1f1a", 1.2), halo: el("circle", { cx: c.tail.x, cy: c.tail.y, r: 30, fill: "#ff3b2f", opacity: 0 }, c.g), x: c.tail.x, y: c.tail.y }); } }
      // wreck: the coupling between the loco and wagon 1 (`coupled` keys: 1 = on, 0 = lifted off, hanging from the wagon's hook)
      if (o.kind === "wreck" && n > 1) { T.e25link = Qm(B)("M0,0", "none", 0, { stroke: INK, "stroke-width": 6.4 }); T.e25link2 = Qm(B)("M0,0", "none", 0, { stroke: "#7a8187", "stroke-width": 3.2 }); }
      T.e16tick = (t, on, S) => {
        const tr = e16Travel(T, o, t, S);
        T.cars.forEach((c) => { const q = e25Pose(T, o, c.k, t), m = e16Mat(q.rot, q.c[0], q.c[1], q.d[0], q.d[1]); c.g.setAttribute("transform", m); c.bg.setAttribute("transform", m); c.q = q; });
        T.e25W.forEach((w) => w.g.setAttribute("transform", e16Mat(tr / w.r / D2R, 0, 0, w.x, w.y)));
        T.cars.forEach((c) => {
          if (c.pane) { const v = clamp(kNum(o.cabWin, t, 0), 0, 1); c.pane.setAttribute("transform", `translate(${f1(-(c.win[1] - c.win[0] + 6) * v)},0)`); }
          if (c.doorG) { const v = clamp(kNum(o.cabDoor, t, 0), 0, 1), hx = c.doorHinge; c.doorG.setAttribute("transform", `matrix(${(1 - 0.84 * v).toFixed(4)} 0 0 1 ${f1(hx * 0.84 * v)} 0)`); }
          if (c.alarmLamp) { const onA = inRanges(trRanges(o.alarm), t), fl = onA && (t * (o.alarmRate || 2.2)) % 1 < 0.5; c.alarmLamp.setAttribute("fill", fl ? "#ff4a32" : "#6a1a14"); c.alarmHalo.setAttribute("opacity", fl ? 0.95 : onA ? 0.12 : 0); c.alarmBloom.setAttribute("opacity", fl ? 0.55 : 0); }
          (c.doors || []).forEach((D) => e25DoorDraw(c, D, o, t, T));
          e25CDoorDraw(c, o, t, T.cars.length);
        });
        if (T.e25link) {
          const c0 = T.cars[0], c1 = T.cars[1], a = rotPt([c0.xb - 6, -64], c0.q.rot, c0.q.c, c0.q.d), b = rotPt([c1.xa + 6, -64], c1.q.rot, c1.q.c, c1.q.d), cp = kNum(o.coupled, t, 1);
          let d; if (cp > 0.5) d = `M${P2(a)} Q${f1((a[0] + b[0]) / 2)},${f1((a[1] + b[1]) / 2 + 8)} ${P2(b)}`; else { const sw = Math.sin(t * 3.1) * 4; d = `M${P2(b)} L${f1(b[0] + 3 + sw)},${f1(b[1] + 26)}`; }
          T.e25link.setAttribute("d", d); T.e25link2.setAttribute("d", d);
        }
      };
      return T;
    }
    // local point of a named spot on the train → { k (car), p }
    function e25Spot(T, o, name, t) {
      const nm = String(name || ""), cars = T.cars, loco = cars.find((c) => c.kind === "loco"), last = cars[cars.length - 1];
      const m = /^(door|car):?(-?\d+)?$/.exec(nm);
      if (nm === "coupling" || nm === "tail") return { k: last.k, p: [last.xb - 12, -40] };
      if (nm === "nose" || nm === "front") return { k: 0, p: [cars[0].xa + 14, -66] };
      if (nm === "cab" || nm === "window" || nm === "cab_window") return loco ? { k: loco.k, p: [loco.xa - 88, -78] } : null;
      if (nm === "cab_door") return loco ? { k: loco.k, p: [loco.xa - 181, -58] } : null;
      if (nm === "alarm") return loco && loco.alarmAt ? { k: loco.k, p: loco.alarmAt } : null;
      if (nm === "roof") return { k: 0, p: [cars[0].xa - 300, -214] };
      if (m) {
        let c = m[2] != null ? cars[+m[2] < 0 ? cars.length + +m[2] : +m[2] - 1] : null;
        if (!c) c = cars.find((q) => q.cdoor && (o.open || []).some((E) => e25Cars(E.car, cars.length).includes(q.k) && kNum(E.keys ?? E.open, t, 0) > 0.3)) || cars.find((q) => q.cdoor) || cars.find((q) => (q.doors || []).length);
        if (!c) return null;
        if (c.cdoor) return { k: c.k, p: [c.cdoor.xm, c.floorY] };
        if (c.doors && c.doors.length) { const D = c.doors.find((q) => q.open && keyAt(q.open, t, 0) > 0.3) || c.doors[0]; return { k: c.k, p: [D.cx, TR_FLOOR] }; }
        return { k: c.k, p: [(c.xa + c.xb) / 2, -76] };
      }
      return null;
    }
    function e25Seat(T, o, seat, t, S) {
      const sp = e25Spot(T, o, seat || "cab", t) || { k: 0, p: [-100, -78] }, q = e25Stage(T, o, sp.k, sp.p, t, S), z = o.z ?? trainAt(o, t, S)[1];
      const inFront = seat === "window" || seat === "cab_door" || /^door/.test(String(seat));
      return { x: q.x, y: q.y, s: q.s, face: q.f, z: inFront ? z + 1 : z - 1, pose: "stand", rot: q.rot };
    }
    function e25PointTrain(T, o, name, t, S) { if (Array.isArray(name)) { const q = e25Stage(T, o, 0, name, t, S); return [q.x, q.y]; } const sp = e25Spot(T, o, name, t); if (!sp) return null; const q = e25Stage(T, o, sp.k, sp.p, t, S); return [q.x, q.y]; }
    const E25K = { e25: true, cars: 6, allLoco: true, locoL: 1000, Lc: 1000, nose: "plain", doorsAt: [], front: { heads: [[0, -98]], big: 0, markers: [] }, headSide: [-4, -98], e16: { make: (T, o, C) => e25Make(T, o, C), seat: e25Seat, point: e25PointTrain } };
    Object.assign(TRAIN, { evac: { ...E25K, color: "#d9ddd8", roof: "#8e959b", exhaust: true }, containers: { ...E25K, color: "#a6432e" }, wreck: { ...E25K, color: "#b8452a", exhaust: false } });

    // ---------------------------------------------------------------- points on objects (rope / cable / hose ends)
    // rope `from` / `to`: { obj: "<id>", pt: "<name>" | [dx, dy] } — trains: nose, coupling, cab, cab_door, door:N, alarm, roof;
    // swing_bridge: nose, tail, bolt, pivot, deck:u; bridge_span: mid, a, b; bridge_cabin: door, window, crank; vehicles (the tank):
    // VEH[kind].points[name] or OBJ.vehicle.point if the kind defines them, else [dx, dy] rig units from its origin (face-aware)
    function e25Point(S, id, name, t) {
      const ob = S && S.objs && S.objs.find((x) => x.o.id === id); if (!ob) return null;
      const o = ob.o, F = OBJ[o.type];
      if (o.type === "train") { const K = TRAIN[o.kind]; if (K && K.e16 && K.e16.point) return K.e16.point(ob.E, o, name, t, S); const [x, y, s] = trainAt(o, t, S), f = o.face || 1; return Array.isArray(name) ? [x + f * name[0] * s, y + name[1] * s] : [x, y - 66 * s]; }
      if (F && F.point && !(o.type === "vehicle" && Array.isArray(name))) { const q = F.point(ob.E, o, name, t, S); if (q) return q; }
      if (o.type === "vehicle" || o.type === "tractor") {
        const M = (typeof VEH !== "undefined" && VEH[o.kind]) || {}, loc = Array.isArray(name) ? name : M.points && M.points[name];
        if (M.point) { const q = M.point(ob.E, o, name, t, S); if (q) return q; }
        const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1;
        return loc ? [x + f * loc[0] * s, y + loc[1] * s] : [x, y];
      }
      return null;
    }
    Object.defineProperty(OBJ, "__point", { value: e25Point, enumerable: false });
    // the tank agent's tow_cable (and any later cable object) takes the same object ends: from / to { obj, pt } → resolved per frame
    for (const ty of ["tow_cable"]) if (OBJ[ty] && !OBJ[ty].__e25) {
      const d0 = OBJ[ty].draw, fix = (v, S, t) => (v && !Array.isArray(v) && v.obj ? e25Point(S, v.obj, v.pt ?? v.at, t) || v : v);
      OBJ[ty].draw = (E, o, t, on, S) => { if (!((o.to && o.to.obj) || (o.from && o.from.obj))) return d0(E, o, t, on, S); const o2 = { ...o, to: fix(o.to, S, t), from: fix(o.from, S, t) }; const r = d0(E, o2, t, on, S); if (o2._z != null) o._z = o2._z; return r; };
      OBJ[ty].__e25 = true;
    }

    // ---------------------------------------------------------------- explosion (stage space, front)
    // { type: "explosion", x, y (the burst centre), at, size? (fireball radius px, 160), debris? (12), ring? (true), smoke? (s, 6),
    //   color?, seed? } — white flash, layered fireball lobes (white → yellow → orange → dark red rim, ink edge), a shock ring on
    //   the ground, dark debris on ballistic arcs, a rising smoke column that lingers. Cartoon, no gore. Sound = sfx.
    function makeExplosion(g, o) {
      e25Front(g, o);
      const r = rng(hash("e25x" + (o.seed ?? 0) + (o.x | 0))), E = { G: el("g", { opacity: 0 }, g) }, id = e25id("x"), defs = el("defs", {}, E.G);
      const smF = e25Grad(defs, id + "s", "radialGradient", [[0, "#5d5855", 0.85], [0.55, "#66615d", 0.55], [1, "#66615d", 0]]);
      E.smoke = Array.from({ length: 9 }, (_, i) => ({ c: el("circle", { fill: smF, opacity: 0 }, E.G), dx: (r() - 0.5) * 1.1, k: i / 9, w: 0.7 + r() * 0.6 }));
      E.ring = el("ellipse", { fill: "none", stroke: "#fff6e0", "stroke-width": 6, opacity: 0 }, E.G);
      E.flash = el("circle", { fill: "#fffbe8", opacity: 0 }, E.G);
      const lob = (n, col, k) => Array.from({ length: n }, () => ({ c: el("circle", { fill: col, stroke: k === 0 ? "#7a1a0e" : "none", "stroke-width": 3, opacity: 0 }, E.G), a: r() * 6.283, d: 0.25 + r() * 0.55, s: 0.45 + r() * 0.35, k }));
      E.lobes = [...lob(9, "#b8361a", 0), ...lob(8, "#ff8a2a", 1), ...lob(6, "#ffd34a", 2), ...lob(4, "#fff6d0", 3)];
      E.deb = Array.from({ length: o.debris ?? 12 }, () => { const w = 6 + r() * 12; return { p: Qm(E.G)(`M${-w},${-w * 0.5} L${w * 0.8},${-w * 0.7} L${w},${w * 0.4} L${-w * 0.6},${w * 0.6} Z`, r() < 0.5 ? "#3a3532" : "#5b5550", 2.4, { opacity: 0 }), vx: (r() - 0.5) * 900, vy: -300 - r() * 700, spin: (r() - 0.5) * 900 }; });
      E.sparks = Qm(E.G)("M0,0", "none", 0, { stroke: "#ffd34a", "stroke-width": 4, opacity: 0 });
      return E;
    }
    function drawExplosion(E, o, t, on) {
      const a = t - (o.at ?? 0), R = o.size ?? 160, x = o.x, y = o.y, life = o.smoke ?? 6;
      if (!on || a < 0 || a > life + 0.5) { E.G.setAttribute("opacity", 0); return; }
      E.G.setAttribute("opacity", 1);
      E.flash.setAttribute("cx", x); E.flash.setAttribute("cy", y); E.flash.setAttribute("r", f1(R * (0.6 + 2.6 * a))); E.flash.setAttribute("opacity", a < 0.18 ? (1 - a / 0.18).toFixed(3) : 0);
      E.ring.setAttribute("cx", x); E.ring.setAttribute("cy", f1(y + R * 0.5)); E.ring.setAttribute("rx", f1(R * (0.4 + 6 * a))); E.ring.setAttribute("ry", f1(R * (0.1 + 1.3 * a))); E.ring.setAttribute("opacity", o.ring === false || a > 0.5 ? 0 : (1 - a / 0.5).toFixed(3));
      const grow = 1 - Math.exp(-a * 9), cool = clamp((a - 0.35) / 0.9, 0, 1);
      E.lobes.forEach((L) => {
        const rad = R * L.d * grow * (1 + 0.25 * a), cx = x + Math.cos(L.a) * rad, cy = y + Math.sin(L.a) * rad * 0.8 - R * 0.5 * a * (L.k < 2 ? 1 : 0.7), rr = R * L.s * grow * (1 - 0.18 * L.k) * (1 + 0.3 * a);
        const vis = a < 1.2 ? clamp(1 - cool * (1.4 + L.k * 0.6), 0, 1) : 0;
        L.c.setAttribute("cx", f1(cx)); L.c.setAttribute("cy", f1(cy)); L.c.setAttribute("r", f1(Math.max(0.1, rr))); L.c.setAttribute("opacity", vis.toFixed(3));
        if (L.k === 0) L.c.setAttribute("fill", cool > 0.4 ? "#5a3a30" : "#b8361a");
      });
      E.smoke.forEach((P) => { const b = a - 0.25 - P.k * 0.35; if (b < 0) { P.c.setAttribute("opacity", 0); return; } const u = b / life; P.c.setAttribute("cx", f1(x + P.dx * R * (1.1 + b * 0.6) + b * 18)); P.c.setAttribute("cy", f1(y - R * 0.3 - b * R * 0.75 * P.w)); P.c.setAttribute("r", f1(R * (0.35 + 0.6 * Math.sqrt(b)) * P.w)); P.c.setAttribute("opacity", (0.7 * Math.min(1, b / 0.3) * (1 - u)).toFixed(3)); });
      E.deb.forEach((D) => { const b = Math.min(a, 2.2), px = x + D.vx * b * (R / 160), py = y + (D.vy * b + 1100 * b * b) * (R / 160); D.p.setAttribute("transform", `translate(${f1(px)},${f1(py)}) rotate(${f1(D.spin * b)}) scale(${(R / 160).toFixed(3)})`); D.p.setAttribute("opacity", a < 2.2 ? 1 : 0); });
      if (a < 0.45) { let d = ""; for (let i = 0; i < 14; i++) { const an = i * 0.449 + 0.3, r0 = R * (0.5 + 3 * a), r1 = r0 + R * 0.35; d += `M${f1(x + Math.cos(an) * r0)},${f1(y + Math.sin(an) * r0 * 0.8)} L${f1(x + Math.cos(an) * r1)},${f1(y + Math.sin(an) * r1 * 0.8)} `; } E.sparks.setAttribute("d", d); E.sparks.setAttribute("opacity", (1 - a / 0.45).toFixed(3)); } else E.sparks.setAttribute("opacity", 0);
    }
    OBJ.explosion = { make: (g, o) => makeExplosion(g, o), draw: (E, o, t, on) => drawExplosion(E, o, t, on) };

    // ---------------------------------------------------------------- bridge_span: the span that is blown (Day 0 mass kill)
    // { type: "bridge_span", id, from: [x, y], to: [x, y] (deck top at the two piers, stage px), depth? (girder depth px, 5 % of the
    //   length), water: y (river surface under the span), blast?: t (fire), charges? (6), brk? (0.5: where it snaps), lift? (px the
    //   middle rises, 9 % of the length), fold? (s, 1.7), drop? (deg each half ends at, 64), state?: "whole" | "stumps" (after: the
    //   two broken stumps in the water — match a stumps twin plate), parapet? (px, 2.4 % of the length), color?, piers?: true (draw
    //   two piers down to the water for plates without them), seed? }
    //   Riders: a crowd with `on: "<span id>"` rides its half and falls into the river with it (members tumble off, splash, vanish
    //   under the surface); an actor with `ride: "<span id>"` + `seat: <stage x>` stands on the deck there (rotates with it).
    function spanGeo(o) {
      const A = o.from, B = o.to, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
      const brk = o.brk ?? 0.5, M = [lerp(A[0], B[0], brk), lerp(A[1], B[1], brk)], dep = o.depth ?? L * 0.05;
      return { A, B, L, u: [ux, uy], n: [-uy, ux], brk, M, dep, water: o.water ?? (o.land != null ? o.land + 4000 : Math.max(A[1], B[1]) + dep * 5) }; // H2-E032 C: `land` = no water cut
    }
    // each half's rigid motion now: rotation (deg) about its pier end (A for the left half, B for the right)
    function spanState(o, t) {
      const G = spanGeo(o), tb = o.blast;
      const landA = (h, P) => (o.land != null ? Math.asin(clamp((o.land - P[1]) / Math.max(1, h), -1, 1)) / D2R : null); // H2-E032 C: the angle at which the free end rests on `land`
      if (o.state === "stumps") return { G, aL: landA(G.L * G.brk, G.A) ?? o.drop ?? 64, aR: landA(G.L * (1 - G.brk), G.B) ?? o.drop ?? 64, lift: 0, tau: 99, sink: o.land != null ? 0 : 1 };
      if (tb == null || t < tb) return { G, aL: 0, aR: 0, lift: 0, tau: -1, sink: 0 };
      const tau = t - tb, up = 0.42, fd = o.fold ?? 1.5, hl = G.L * G.brk, hr = G.L * (1 - G.brk), lift = o.lift ?? G.L * 0.09;
      const upA = (h) => Math.atan2(lift, h) / D2R, dn = o.drop ?? 64;
      let kL, kR;
      if (tau < up) { const u = Math.sin((tau / up) * Math.PI * 0.5); kL = -upA(hl) * u; kR = -upA(hr) * u; }
      else { const u = clamp((tau - up) / fd, 0, 1), e = 1 - Math.pow(1 - u, 2.2), wob = u >= 1 ? 1.5 * Math.exp(-(tau - up - fd) * 4) * Math.sin((tau - up - fd) * 14) : 0; kL = lerp(-upA(hl), landA(hl, G.A) ?? dn, e) + wob; kR = lerp(-upA(hr), landA(hr, G.B) ?? dn * 0.94, clamp(e * 1.04, 0, 1)) - wob; }
      return { G, aL: kL, aR: kR, lift, tau, sink: o.land != null ? 0 : clamp((tau - up - fd) / 1.5, 0, 1) };
    }
    // a stage point on the deck (x) → where it is now (+ the half's rotation)
    function spanMove(o, st, p) {
      const G = st.G, left = (p[0] - G.A[0]) * G.u[0] + (p[1] - G.A[1]) * G.u[1] < G.L * G.brk, piv = left ? G.A : G.B, a = (left ? st.aL : -st.aR) * (o.from[0] < o.to[0] ? 1 : -1);
      const q = rotPt(p, a, piv, [0, st.sink * G.dep * 2]);
      return { p: q, rot: a, left };
    }
    // H2-E032 C: `truss: true | { h (px, 3 × parapet), color }` — the lattice sides of a steel footbridge (top chord, verticals, diagonals)
    function spanTruss(Q, at, len, par, o) {
      const T = o.truss === true ? {} : o.truss, hh = T.h ?? par * 3, step = hh * 1.1; let d = `M${P2(at(0, -hh))} L${P2(at(len, -hh))} `;
      for (let s0 = 0, i = 0; s0 < len - 1; s0 += step, i++) { const s1 = Math.min(len, s0 + step); d += `M${P2(at(s0, 0))} L${P2(at(s0, -hh))} ` + (i % 2 ? `M${P2(at(s0, 0))} L${P2(at(s1, -hh))} ` : `M${P2(at(s0, -hh))} L${P2(at(s1, 0))} `); }
      d += `M${P2(at(len, 0))} L${P2(at(len, -hh))} `;
      Q(d, "none", 0, { stroke: INK, "stroke-width": Math.max(2.6, par * 0.18) + 2.4, "stroke-linecap": "round" }); Q(d, "none", 0, { stroke: T.color || "#5d6b70", "stroke-width": Math.max(1.6, par * 0.18), "stroke-linecap": "round" });
    }
    function makeSpan(g, o, id) {
      const E = { G: el("g", {}, g) }, G = spanGeo(o), uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "sp", defs = el("defs", {}, E.G);
      const r = rng(hash("e25s" + (o.seed ?? 0) + (o.id || "")));
      el("clipPath", { id: uid + "w" }, defs).appendChild(el("rect", { x: -4000, y: -4000, width: 10000, height: 4000 + G.water }, null));
      const duF = e25Grad(defs, uid + "du", "radialGradient", [[0, "#a49c90", 0.85], [0.55, "#a49c90", 0.5], [1, "#a49c90", 0]]);
      E.dust = Array.from({ length: 14 }, () => el("circle", { r: 1, fill: duF, opacity: 0 }, E.G));
      if (o.piers) { const Q = Qm(E.G); for (const P of [G.A, G.B]) Q(`M${f1(P[0] - G.dep * 0.9)},${f1(P[1] + G.dep)} L${f1(P[0] + G.dep * 0.9)},${f1(P[1] + G.dep)} L${f1(P[0] + G.dep * 1.2)},${f1(G.water + 6)} L${f1(P[0] - G.dep * 1.2)},${f1(G.water + 6)} Z`, "#8d8a84", 3); }
      E.W = el("g", { "clip-path": `url(#${uid}w)` }, E.G);
      const col = o.color || "#6b7176", par = o.parapet ?? G.L * 0.024, dep = G.dep;
      // each half drawn in its own frame (local: from its pier along the deck), so the break is a jagged edge on both
      // (2026-11-03) + one WHOLE span (no break, no crack) shown until the blast; the two halves only from the blast on
      const half = (left, whole) => {
        const hg = el("g", {}, E.W), Q = Qm(hg), P0 = left ? G.A : G.B, len = whole ? G.L : G.L * (left ? G.brk : 1 - G.brk), dir = left ? 1 : -1, U = [G.u[0] * dir, G.u[1] * dir];
        const at = (s, h) => [P0[0] + U[0] * s, P0[1] + U[1] * s + h];
        let jag = []; const nJ = 6; if (whole) jag = [at(len, 0), at(len, dep)]; else for (let i = 0; i <= nJ; i++) { const h = dep * (i / nJ); jag.push(at(len + (i % 2 ? -1 : 1) * dep * 0.3 * r(), h)); }
        Q(polyD([at(0, 0), ...jag, at(0, dep)]), col, 2.8);
        if (whole) {
          let st = ""; for (let s = dep * 1.2; s < len - dep * 0.4; s += dep * 1.1) st += `M${P2(at(s, 2))} L${P2(at(s, dep - 2))} `;
          Q(st, "none", 0, { stroke: shadeHex(col, 0.7), "stroke-width": 2.2 });
          Q(`M${P2(at(0, dep * 0.8))} L${P2(at(len, dep * 0.8))}`, "none", 0, { stroke: shadeHex(col, 0.55), "stroke-width": Math.max(2, dep * 0.14) });
          Q(`M${P2(at(0, 0))} L${P2(at(len, 0))}`, "none", 0, { stroke: "#2b2e31", "stroke-width": Math.max(2, dep * 0.16) });
          let po = ""; for (let s = par * 0.6; s < len - par * 0.4; s += par * 1.6) po += `M${P2(at(s, 0))} L${P2(at(s, -par))} `;
          const rail = po + `M${P2(at(0, -par))} L${P2(at(len, -par))} M${P2(at(0, -par * 0.5))} L${P2(at(len, -par * 0.5))}`;
          Q(rail, "none", 0, { stroke: INK, "stroke-width": Math.max(2.4, par * 0.16) + 2 }); Q(rail, "none", 0, { stroke: "#a9b0b5", "stroke-width": Math.max(1.4, par * 0.16) });
          if (o.truss) spanTruss(Q, at, len, par, o); // H2-E032 C
          return hg;
        }
        // girder web: stiffeners + a lower flange
        let st = ""; for (let s = dep * 1.2; s < len - dep * 0.4; s += dep * 1.1) st += `M${P2(at(s, 2))} L${P2(at(s, dep - 2))} `;
        Q(st, "none", 0, { stroke: shadeHex(col, 0.7), "stroke-width": 2.2 });
        Q(`M${P2(at(0, dep * 0.8))} L${P2(at(len - dep * 0.2, dep * 0.8))}`, "none", 0, { stroke: shadeHex(col, 0.55), "stroke-width": Math.max(2, dep * 0.14) });
        // deck road surface edge + parapet rail with posts
        Q(`M${P2(at(0, 0))} L${P2(at(len - dep * 0.1, 0))}`, "none", 0, { stroke: "#2b2e31", "stroke-width": Math.max(2, dep * 0.16) });
        let po = ""; for (let s = par * 0.6; s < len - par * 0.4; s += par * 1.6) po += `M${P2(at(s, 0))} L${P2(at(s, -par))} `;
        Q(po + `M${P2(at(0, -par))} L${P2(at(len - par * 0.3, -par))} M${P2(at(0, -par * 0.5))} L${P2(at(len - par * 0.3, -par * 0.5))}`, "none", 0, { stroke: INK, "stroke-width": Math.max(2.4, par * 0.16) + 2 });
        Q(po + `M${P2(at(0, -par))} L${P2(at(len - par * 0.3, -par))} M${P2(at(0, -par * 0.5))} L${P2(at(len - par * 0.3, -par * 0.5))}`, "none", 0, { stroke: "#a9b0b5", "stroke-width": Math.max(1.4, par * 0.16) });
        // the crack line + raw ends at the break
        Q(`M${jag.map(P2).join(" L")}`, "none", 0, { stroke: "#2b2b2b", "stroke-width": 3 });
        if (o.truss) spanTruss(Q, at, len - par * 0.3, par, o); // H2-E032 C
        return hg;
      };
      E.hL = half(true); E.hR = half(false); E.whole = half(true, true);
      E.crack =Qm(E.G)("M0,0", "none", 0, { stroke: "#fff3c0", "stroke-width": 5, opacity: 0 });
      E.charges = Array.from({ length: o.charges ?? 6 }, (_, i) => ({ u: (i + 0.5) / (o.charges ?? 6), d: r() * 0.08, c: el("circle", { r: 1, fill: "#fff6d0", opacity: 0 }, E.G), s: Qm(E.G)("M0,0", "none", 0, { stroke: "#ffd34a", "stroke-width": 4, opacity: 0 }) }));
      E.deb = Array.from({ length: 16 }, () => { const w = 4 + r() * 10; return { p: Qm(E.G)(`M${-w},${-w * 0.4} L${w},${-w * 0.6} L${w * 0.7},${w * 0.5} L${-w * 0.8},${w * 0.4} Z`, r() < 0.5 ? col : "#3b3f44", 2, { opacity: 0 }), u: 0.3 + r() * 0.4, vx: (r() - 0.5) * 520, vy: -260 - r() * 420, sp: (r() - 0.5) * 700 }; });
      E.spl = Array.from({ length: 6 }, (_, i) => ({ g: el("g", { opacity: 0 }, E.G), i, hs: [0.55, 0.85, 1, 0.8, 0.5].map((v) => v * (0.8 + 0.4 * r())) }));
      E.spl.forEach((S2) => { const Q = Qm(S2.g); S2.foam = el("ellipse", { fill: "#dfeef2", stroke: INK, "stroke-width": 2, rx: 1, ry: 1, opacity: 0.9 }, S2.g); S2.col = Q("M0,0", "#eef7fa", 2.6, { "fill-opacity": 0.93 }); S2.core = Q("M0,0", "#ffffff", 0, { "fill-opacity": 0.7 }); S2.drops = Array.from({ length: 9 }, () => el("circle", { r: 3, fill: "#eef7fa", stroke: INK, "stroke-width": 1.4 }, S2.g)); });
      E.clipG = E.W; E.uid = uid;
      return E;
    }
    function drawSpan(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const st = spanState(o, t), G = st.G, sgn = o.from[0] < o.to[0] ? 1 : -1;
      E.hL.setAttribute("transform", `translate(0,${f1(st.sink * G.dep * 2)}) rotate(${f1(st.aL * sgn)},${f1(G.A[0])},${f1(G.A[1])})`);
      E.hR.setAttribute("transform", `translate(0,${f1(st.sink * G.dep * 2)}) rotate(${f1(-st.aR * sgn)},${f1(G.B[0])},${f1(G.B[1])})`);
      { const intact = st.tau < 0; E.whole.setAttribute("opacity", intact ? 1 : 0); E.hL.setAttribute("opacity", intact ? 0 : 1); E.hR.setAttribute("opacity", intact ? 0 : 1); } // no break line before the blast
      const tau = st.tau, at =(u) => [lerp(G.A[0], G.B[0], u), lerp(G.A[1], G.B[1], u) + G.dep * 0.9];
      E.charges.forEach((C) => { const a = tau - C.d, p = at(C.u); if (o.state === "stumps" || a < 0 || a > 0.35) { C.c.setAttribute("opacity", 0); C.s.setAttribute("opacity", 0); return; } const k = 1 - a / 0.35; C.c.setAttribute("cx", f1(p[0])); C.c.setAttribute("cy", f1(p[1])); C.c.setAttribute("r", f1(G.dep * (0.35 + 1.4 * a))); C.c.setAttribute("opacity", k.toFixed(3)); let d = ""; for (let i = 0; i < 8; i++) { const an = i * 0.785 + 0.3, r0 = G.dep * (0.8 + 4 * a), r1 = r0 + G.dep * 1.2; d += `M${f1(p[0] + Math.cos(an) * r0)},${f1(p[1] + Math.sin(an) * r0)} L${f1(p[0] + Math.cos(an) * r1)},${f1(p[1] + Math.sin(an) * r1)} `; } C.s.setAttribute("d", d); C.s.setAttribute("opacity", k.toFixed(3)); });
      if (tau >= 0 && tau < 0.5 && o.state !== "stumps") { const M = G.M; let d = `M${f1(M[0])},${f1(M[1] - G.dep * 0.6)} `; for (let i = 1; i <= 5; i++) d += `L${f1(M[0] + (i % 2 ? 1 : -1) * G.dep * 0.3)},${f1(M[1] - G.dep * 0.6 + i * G.dep * 0.45)} `; E.crack.setAttribute("d", d); E.crack.setAttribute("opacity", (1 - tau / 0.5).toFixed(3)); } else E.crack.setAttribute("opacity", 0);
      E.deb.forEach((D) => { const a = tau, p = at(D.u); if (o.state === "stumps" || a < 0 || a > 2.6) { D.p.setAttribute("opacity", 0); return; } const k = G.L / 1200, x = p[0] + D.vx * a * k, y = p[1] + (D.vy * a + 700 * a * a) * k; D.p.setAttribute("opacity", y > G.water ? 0 : 1); D.p.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(D.sp * a)}) scale(${Math.max(0.6, k).toFixed(3)})`); });
      // dust / smoke along the span from the charges
      E.dust.forEach((p, i) => { const a = tau - 0.05 - i * 0.03; if (o.state === "stumps" || a < 0 || a > 6) { p.setAttribute("opacity", 0); return; } const q = at((i + 0.5) / E.dust.length), g2 = 1 - Math.exp(-a * 1.2); p.setAttribute("cx", f1(q[0] + a * 14)); p.setAttribute("cy", f1(q[1] - G.dep * 0.5 - g2 * G.L * 0.08)); p.setAttribute("r", f1(G.dep * (1 + 2.2 * g2) * (0.8 + 0.4 * ((i * 0.618) % 1)))); p.setAttribute("opacity", (0.75 * Math.min(1, a / 0.15) * (1 - a / 6)).toFixed(3)); });
      // splashes where the free ends and the deck go into the water
      // splash schedule is analytic (seek-safe): find the first t the tip reaches the water by stepping the state
      if (!E.sched) { E.sched = {}; if (o.blast != null && o.state !== "stumps") for (const key of ["L", "R"]) for (let tt = o.blast; tt < o.blast + 4; tt += 1 / 60) { const s2 = spanState(o, tt), u = key === "L" ? G.brk * 0.98 : Math.min(1, G.brk * 1.02 + 0.0001), q = spanMove(o, s2, [lerp(G.A[0], G.B[0], u), lerp(G.A[1], G.B[1], u)]).p; if (q[1] >= G.water) { E.sched[key] = { t: tt, x: q[0] }; break; } } }
      const sp = []; for (const key of ["L", "R"]) { const H = E.sched[key]; if (!H) continue; const piv = key === "L" ? G.A : G.B; for (let i = 0; i < 3; i++) sp.push({ t: H.t + i * 0.32, x: lerp(H.x, piv[0], i * 0.24), big: 1 - i * 0.3 }); }
      E.spl.forEach((S2, i) => { const P = sp[i]; if (!P) { S2.g.setAttribute("opacity", 0); return; } const a = t - P.t; if (a < 0 || a > 2.2) { S2.g.setAttribute("opacity", 0); return; } const H = G.L * 0.16 * P.big, w = G.L * 0.05 * P.big, hh = H * Math.sin(Math.min(1, a / 0.9) * Math.PI) * (a < 0.9 ? 1 : 0), y = G.water;
        S2.g.setAttribute("opacity", a > 1.6 ? (1 - (a - 1.6) / 0.6).toFixed(3) : 1);
        const crown = (k) => { if (hh <= 1) return "M0,0"; const ww = w * k, sp2 = [-1, -0.55, -0.1, 0.4, 0.85].map((u, j) => [P.x + u * ww * 1.1, y - hh * k * S2.hs[j]]); let d = `M${f1(P.x - ww * 1.25)},${f1(y)} `; sp2.forEach(([sx, sy]) => { d += `L${f1(sx - ww * 0.2)},${f1(y - hh * k * 0.3)} Q${f1(sx - ww * 0.06)},${f1(sy - hh * k * 0.04)} ${f1(sx)},${f1(sy)} Q${f1(sx + ww * 0.08)},${f1(sy + hh * k * 0.02)} ${f1(sx + ww * 0.2)},${f1(y - hh * k * 0.32)} `; }); return d + `L${f1(P.x + ww * 1.25)},${f1(y)} Z`; };
        S2.col.setAttribute("d", crown(1)); S2.core.setAttribute("d", crown(0.55));
        S2.foam.setAttribute("cx", f1(P.x)); S2.foam.setAttribute("cy", f1(y)); S2.foam.setAttribute("rx", f1(w * (1.3 + a * 1.2))); S2.foam.setAttribute("ry", f1(w * 0.14 * (1 + a)));
        S2.drops.forEach((d, k) => { const vx = (k - 4) * w * 0.7, vy = -H * 2.2 * (0.6 + 0.4 * ((k * 0.37) % 1)), x = P.x + vx * a, yy = y + vy * a + H * 2.4 * a * a; d.setAttribute("cx", f1(x)); d.setAttribute("cy", f1(Math.min(yy, y))); d.setAttribute("r", f1(Math.max(1.5, w * 0.12))); d.setAttribute("opacity", yy < y ? 1 : 0); }); });
      if (o.land != null && o.blast != null && o.state !== "stumps") { // H2-E032 C: a dust burst where each free end hits the surface below
        if (!E.ld) { E.ld = Array.from({ length: 10 }, () => el("circle", { r: 1, fill: "#a49c90", opacity: 0 }, E.G)); }
        const tl = o.blast + 0.42 + (o.fold ?? 1.5) * 0.92, a2 = t - tl;
        E.ld.forEach((c, i) => { if (a2 < 0 || a2 > 3) { c.setAttribute("opacity", 0); return; } const side = i % 2, st2 = spanState(o, t), q = spanMove(o, st2, side ? [lerp(G.A[0], G.B[0], Math.min(1, G.brk * 1.02 + 0.0001)), lerp(G.A[1], G.B[1], G.brk)] : [lerp(G.A[0], G.B[0], G.brk * 0.98), lerp(G.A[1], G.B[1], G.brk)]).p, k2 = 1 - Math.exp(-a2 * 2.4);
          c.setAttribute("cx", f1(q[0] + (i - 4.5) * G.dep * 0.6 * k2)); c.setAttribute("cy", f1(o.land - G.dep * (0.4 + 1.6 * k2) * (0.6 + 0.4 * ((i * 0.37) % 1)))); c.setAttribute("r", f1(G.dep * (0.8 + 2.2 * k2))); c.setAttribute("opacity", (0.65 * (1 - a2 / 3)).toFixed(3)); });
      }
      // riders: crowds with `on: <id>` ride their half; past ~25° they tumble off and fall; under the water line they vanish
      for (const c of S.crowds || []) {
        if (c.C.on !== o.id) continue;
        c.m.forEach((m, i) => {
          const tr = m.F.g.getAttribute("transform") || "", mm = /translate\(([-\d.]+),([-\d.]+)\)/.exec(tr); if (!mm) return;
          const feet = [+mm[1], +mm[2]], mv = spanMove(o, st, feet), hz = (i * 0.618) % 1, off = Math.max(0, Math.abs(mv.rot) - 18 - hz * 10);
          const tumble = off > 0 ? (hz < 0.5 ? -1 : 1) * Math.min(100, off * 3) : 0, fall = off > 0 ? Math.pow(off / 10, 2) * 18 : 0;
          const nx = mv.p[0] + (mv.left ? 1 : -1) * off * 2.2 * sgn; let ny = mv.p[1] + fall, rr = mv.rot + tumble;
          if (o.land != null && ny > o.land) { ny = o.land; rr = (hz < 0.5 ? -1 : 1) * 86; } // H2-E032 C: landed on the surface below (lying, still)
          m.F.g.setAttribute("transform", tr.replace(/translate\([^)]+\)/, `translate(${f1(nx)},${f1(ny)}) rotate(${f1(rr)})`));
          m.F.g.setAttribute("opacity", ny > G.water + 10 ? 0 : ny > G.water - 30 ? ((G.water + 10 - ny) / 40).toFixed(3) : 1);
        });
      }
    }
    OBJ.bridge_span = {
      make: (g, o, id) => makeSpan(g, o, id), draw: (E, o, t, on, S) => drawSpan(E, o, t, on, S),
      seat(o, seat, t, S) { const G = spanGeo(o), x = +seat || G.M[0], u = clamp((x - G.A[0]) / (G.B[0] - G.A[0]), 0, 1), p = [lerp(G.A[0], G.B[0], u), lerp(G.A[1], G.B[1], u)], st = spanState(o, t), mv = spanMove(o, st, p); return { x: mv.p[0], y: mv.p[1], s: scaleAt(S.plate, p[1]), face: 1, z: p[1] + 1, rot: mv.rot }; },
      point(E, o, name, t) { const G = spanGeo(o), st = spanState(o, t), p = name === "a" ? G.A : name === "b" ? G.B : G.M; return spanMove(o, st, p).p; },
    };

    // ---------------------------------------------------------------- swing_bridge: the dock swing bridge (Day 47 signature)
    // { type: "swing_bridge", id, pivot: [x, y] (deck level over the pivot drum, stage px), open: [dx, dy] (the nose, from the pivot,
    //   when open: lying along the quay), shut: [dx, dy] (the nose when shut: across the dock entrance), tail? (0.28 of the length
    //   behind the pivot, with the counterweight), width? (0.17 of the length), h? (truss height at the pivot, px: 4.5 m from the
    //   plate scale), swing: [[t, 0..1]] (0 open … 1 shut; linear between keys), steps? (n jerky "metre at a time" moves per full
    //   swing, 0 = smooth), clang?: t (seat strike: shake + dust; default = the first time swing reaches 1), bolt: [[t, 0..1]] (the
    //   locking bolt at the tail slams into the quay socket), color?, layer?: "actors" + z (default: under the figures) }
    //   Drawn from an affine ground frame (open ⟂ shut, equal length on the ground): the nose runs on the ellipse through both, so the
    //   span foreshortens as it turns. Points: nose (hook the tow cables here), tail, bolt, pivot, "deck:0.6" (a deck point).
    function swGeo(o, S) {
      const P = o.pivot, A = o.open, B = o.shut, s0 = S ? scaleAt(S.plate, P[1]) : 1;
      return { P, A, B, tail: o.tail ?? 0.28, wd: o.width ?? 0.17, h: o.h ?? 250 * s0, s0, plate: S && S.plate };
    }
    function swAngle(o, t) {
      const K = o.swing || [[0, 0]], raw = clamp(kLin(K, t, 0), 0, 1), n = o.steps ?? 0;
      if (!n) return raw;
      const f = raw * n, i = Math.floor(f), fr = f - i, mv = smooth(clamp((fr - 0.55) / 0.45, 0, 1));
      return Math.min(1, (i + mv) / n);
    }
    function swFrame(o, G, v, S) {
      const th = v * Math.PI / 2, ax = [Math.cos(th) * G.A[0] + Math.sin(th) * G.B[0], Math.cos(th) * G.A[1] + Math.sin(th) * G.B[1]];
      const pr = [-Math.sin(th) * G.A[0] + Math.cos(th) * G.B[0], -Math.sin(th) * G.A[1] + Math.cos(th) * G.B[1]];
      // ground point (u along the axis: −tail … 1, w across: −0.5 … 0.5), lifted by h px (scaled with the depth at that point)
      const pt = (u, w, h) => { const x = G.P[0] + ax[0] * u + pr[0] * w * G.wd, y = G.P[1] + ax[1] * u + pr[1] * w * G.wd, k = S ? clamp(scaleAt(S.plate, y) / G.s0, 0.4, 2.5) : 1; return [x, y - (h || 0) * k]; };
      return { ax, pr, pt };
    }
    function makeSwing(g, o, id) {
      const E = { G: el("g", {}, g) }, Q = Qm(E.G);
      E.drum = Q("M0,0", "#4a5055", 2.6);
      E.cw = Q("M0,0", "#8d8a84", 2.6);
      E.farT = Q("M0,0", "none", 0, { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }); E.farC = Q("M0,0", "none", 0, { stroke: shadeHex(o.color || "#5d6b70", 0.72), "stroke-linejoin": "round", "stroke-linecap": "round" });
      E.deck = Q("M0,0", "#3d4246", 2.6); E.deckSide = Q("M0,0", shadeHex(o.color || "#5d6b70", 0.8), 2.4); E.deckLine = Q("M0,0", "none", 0, { stroke: "#5b5f62", "stroke-width": 2 });
      E.nearT = Q("M0,0", "none", 0, { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }); E.nearC = Q("M0,0", "none", 0, { stroke: o.color || "#5d6b70", "stroke-linejoin": "round", "stroke-linecap": "round" });
      E.sock = Q("M0,0", "#3b3f44", 2.4); E.bolt = Q("M0,0", "#c9cdd1", 2.4); E.knob = Q("M0,0", "#c8322a", 2);
      E.shoe = Q("M0,0", "#2b2f33", 2);
      const duF = e25Grad(el("defs", {}, E.G), e25id("sd"), "radialGradient", [[0, "#aaa398", 0.85], [0.55, "#aaa398", 0.5], [1, "#aaa398", 0]]);
      E.dust = Array.from({ length: 8 }, () => el("circle", { r: 1, fill: duF, opacity: 0 }, E.G));
      E.spark = Q("M0,0", "none", 0, { stroke: "#ffe08a", "stroke-width": 3, opacity: 0 });
      return E;
    }
    function swClang(o) { if (o.clang != null) return o.clang; const K = o.swing || []; for (let i = 0; i < K.length; i++) if (K[i][1] >= 1) return K[i][0]; return null; }
    function drawSwing(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      if (o.layer === "actors") { e25Adopt(E, o, S); o._z = o.z ?? o.pivot[1]; }
      const G = swGeo(o, S), v = swAngle(o, t), F = swFrame(o, G, v, S), tc = swClang(o), tau = tc != null ? t - tc : -1;
      const bounce = tau >= 0 && tau < 1.2 ? 5 * Math.exp(-5 * tau) * Math.sin(tau * 34) * G.s0 : 0, groan = (o.steps && v < 1 && v > 0) ? Math.sin(t * 50) * 0.8 : 0;
      const pt = (u, w, h) => { const p = F.pt(u, w, h); return [p[0] + groan * 0.3, p[1] + bounce * Math.max(0, u)]; };
      const tl = -G.tail, H = G.h, dep = H * 0.12;
      const hTop = (u) => (u >= 0 ? H * (0.42 + 0.58 * (1 - Math.pow(u, 1.25))) : H * (0.42 + 0.58 * (1 - Math.pow(-u / G.tail, 1.25))));
      // which side is nearer the camera: the one lower on screen
      const wn = pt(0.5, 0.5, 0)[1] > pt(0.5, -0.5, 0)[1] ? 0.5 : -0.5, wf = -wn;
      E.drum.setAttribute("d", (() => { const c = pt(0, 0, -dep * 1.6), rx = Math.hypot(F.ax[0], F.ax[1]) * G.wd * 0.8, ry = rx * 0.32; return `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0 Z`; })());
      const truss = (w) => {
        const N = 12, NT = 3; let d = "";
        const us = []; for (let i = 0; i <= NT; i++) us.push(tl + (i / NT) * G.tail); for (let i = 1; i <= N; i++) us.push(i / N);
        d += "M" + us.map((u) => P2(pt(u, w, 0))).join(" L") + " ";
        d += "M" + us.map((u) => P2(pt(u, w, hTop(u)))).join(" L") + " ";
        us.forEach((u, i) => { d += `M${P2(pt(u, w, 0))} L${P2(pt(u, w, hTop(u)))} `; if (i) { const u0 = us[i - 1]; d += i % 2 ? `M${P2(pt(u0, w, 0))} L${P2(pt(u, w, hTop(u)))} ` : `M${P2(pt(u0, w, hTop(u0)))} L${P2(pt(u, w, 0))} `; } });
        return d;
      };
      const sw = Math.max(2, G.s0 * 7);
      E.farT.setAttribute("d", truss(wf)); E.farC.setAttribute("d", E.farT.getAttribute("d")); E.farT.setAttribute("stroke-width", f1(sw * 0.8 + 2.4)); E.farC.setAttribute("stroke-width", f1(sw * 0.8));
      E.nearT.setAttribute("d", truss(wn)); E.nearC.setAttribute("d", E.nearT.getAttribute("d")); E.nearT.setAttribute("stroke-width", f1(sw + 3)); E.nearC.setAttribute("stroke-width", f1(sw));
      E.deck.setAttribute("d", polyD([pt(tl, -0.5, 0), pt(1, -0.5, 0), pt(1, 0.5, 0), pt(tl, 0.5, 0)]));
      E.deckSide.setAttribute("d", polyD([pt(tl, wn, 0), pt(1, wn, 0), pt(1, wn, -dep), pt(tl, wn, -dep)]));
      let ln = ""; for (const w of [-0.18, 0.18]) ln += `M${P2(pt(tl, w, 0))} L${P2(pt(1, w, 0))} `; E.deckLine.setAttribute("d", ln);
      E.cw.setAttribute("d", polyD([pt(tl, wn * 0.9, -dep), pt(tl * 0.55, wn * 0.9, -dep), pt(tl * 0.55, wn * 0.9, H * 0.3), pt(tl, wn * 0.9, H * 0.3)]));
      // the seat shoe the nose lands on (fixed, at the shut nose) + the quay socket for the bolt (fixed, at the shut tail)
      const F1 = swFrame(o, G, 1, S), sh = F1.pt(1, 0, -dep * 1.2), so = F1.pt(tl - 0.03, 0, H * 0.05);
      E.shoe.setAttribute("d", `M${f1(sh[0] - 28 * G.s0)},${f1(sh[1])} L${f1(sh[0] + 28 * G.s0)},${f1(sh[1])} L${f1(sh[0] + 34 * G.s0)},${f1(sh[1] + 22 * G.s0)} L${f1(sh[0] - 34 * G.s0)},${f1(sh[1] + 22 * G.s0)} Z`);
      const sk = 22 * G.s0; E.sock.setAttribute("d", `M${f1(so[0] - sk)},${f1(so[1] - sk * 0.8)} L${f1(so[0] + sk)},${f1(so[1] - sk * 0.8)} L${f1(so[0] + sk)},${f1(so[1] + sk * 0.8)} L${f1(so[0] - sk)},${f1(so[1] + sk * 0.8)} Z`);
      // the bolt: a bright bar along the axis at the tail end, sliding out into the socket
      const bv = clamp(kNum(o.bolt, t, 0), 0, 1), b0 = pt(tl + 0.04, 0, H * 0.05), b1 = pt(tl + 0.04 - 0.07 * bv - 0.02, 0, H * 0.05), bw = 9 * G.s0;
      const bn = [-(b1[1] - b0[1]), b1[0] - b0[0]], bl = Math.hypot(bn[0], bn[1]) || 1, nx = (bn[0] / bl) * bw, ny = (bn[1] / bl) * bw;
      E.bolt.setAttribute("d", polyD([[b0[0] + nx, b0[1] + ny], [b1[0] + nx, b1[1] + ny], [b1[0] - nx, b1[1] - ny], [b0[0] - nx, b0[1] - ny]]));
      E.knob.setAttribute("d", circ(lerp(b0[0], b1[0], 0.3), lerp(b0[1], b1[1], 0.3) - bw * 1.6, bw * 0.9) + `M${f1(lerp(b0[0], b1[0], 0.3))},${f1(lerp(b0[1], b1[1], 0.3))} l0,${f1(-bw)} `);
      // dust at the clang, sparks when the bolt goes home
      E.dust.forEach((p, i) => { if (tau < 0 || tau > 2) { p.setAttribute("opacity", 0); return; } const g2 = 1 - Math.exp(-tau * 3), c = pt(1, (i - 3.5) / 7, -dep), r = (10 + 40 * g2) * G.s0 * 2; p.setAttribute("cx", f1(c[0] + (i - 3.5) * 8 * g2 * G.s0)); p.setAttribute("cy", f1(c[1] - 30 * g2 * G.s0)); p.setAttribute("r", f1(r)); p.setAttribute("opacity", (0.7 * (1 - tau / 2)).toFixed(3)); });
      const bt = (() => { const K = o.bolt || []; for (const [tk, vk] of Array.isArray(K) ? K : []) if (vk >= 1) return tk; return null; })(), ba = bt != null ? t - bt : -1;
      if (ba >= 0 && ba < 0.3) { let d = ""; for (let i = 0; i < 7; i++) { const an = i * 0.9, r0 = 10 * G.s0 * (1 + ba * 6), r1 = r0 + 16 * G.s0; d += `M${f1(so[0] + Math.cos(an) * r0)},${f1(so[1] + Math.sin(an) * r0)} L${f1(so[0] + Math.cos(an) * r1)},${f1(so[1] + Math.sin(an) * r1)} `; } E.spark.setAttribute("d", d); E.spark.setAttribute("opacity", (1 - ba / 0.3).toFixed(3)); } else E.spark.setAttribute("opacity", 0);
      // paint order: drum, far truss, counterweight, deck, near side, near truss, bolt
      const order = [E.drum, E.shoe, E.sock, E.farT, E.farC, E.cw, E.deck, E.deckLine, E.deckSide, E.nearT, E.nearC, E.bolt, E.knob, E.spark, ...E.dust];
      if (!E._ord) { E._ord = true; order.forEach((n) => E.G.appendChild(n)); }
    }
    OBJ.swing_bridge = {
      make: (g, o, id) => makeSwing(g, o, id), draw: (E, o, t, on, S) => drawSwing(E, o, t, on, S),
      point(E, o, name, t, S) { const G = swGeo(o, S), F = swFrame(o, G, swAngle(o, t), S), nm = String(name || "nose"); if (nm === "tail") return F.pt(-G.tail, 0, 0); if (nm === "pivot") return F.pt(0, 0, 0); if (nm === "bolt") return swFrame(o, G, 1, S).pt(-G.tail - 0.03, 0, G.h * 0.05); const m = /^deck:([\d.]+)/.exec(nm); if (m) return F.pt(+m[1], 0, 0); return F.pt(1, 0, G.h * 0.08); },
      seat(o, seat, t, S) { const G = swGeo(o, S), F = swFrame(o, G, swAngle(o, t), S), u = +String(seat).replace(/^deck:/, "") || 0.5, p = F.pt(u, 0, 0); return { x: p[0], y: p[1], s: scaleAt(S.plate, p[1]), face: 1, z: (o.z ?? o.pivot[1]) + 1 }; },
    };

    // ---------------------------------------------------------------- bridge_cabin: the swing bridge's control cabin
    // { type: "bridge_cabin", id, x, y (foot of the front wall's middle), s?, face? (1 = the side wall on the right), door: [[t, 0..1]]
    //   (the door swings out toward the camera; 1 = hanging open), light?: [[t0, t1]] (a lamp inside), crank?: true (a big handwheel
    //   on a pedestal beside it), crankTurn?: [[t0, t1]], color? (walls, "#7d8a86"), roof?, z? } — sorted with the actors. Riders:
    //   `ride: "<cabin id>"`, seat "inside" (behind the window glass, seen through it) | "door" (in the doorway, in front).
    function makeCabin(g, o) {
      const E = { G: el("g", {}, g), back: el("g", {}, null) }, Q = Qm(E.G), Qb = Qm(E.back), col = o.color || "#7d8a86", roof = o.roof || "#3b4045";
      E.backIn = el("g", {}, E.back); const Qi = Qm(E.backIn);
      // interior (behind a rider): back wall, a lever desk
      E.inside = Qi("M-70,-150 L74,-150 L74,0 L-70,0 Z", o.light ? "#3a3428" : "#1d2328", 0);
      Qi("M-62,-62 L-6,-62 L-6,0 L-62,0 Z", "#2b3035", 1.6); Qi("M-50,-62 L-46,-86 M-34,-62 L-30,-90 M-18,-62 L-14,-84", "none", 0, { stroke: "#c8322a", "stroke-width": 4 });
      // side wall (receding to the right) + roof slab
      Q("M74,-150 L112,-172 L112,-24 L74,0 Z", shadeHex(col, 0.78), 2.8);
      Q("M-82,-152 L82,-152 L120,-176 L-44,-176 Z", roof, 2.8); Q("M-84,-158 L84,-158 L84,-150 L-84,-150 Z", shadeHex(roof, 0.8), 2.4);
      // front wall with the window hole + the door opening
      E.doorHole = Q("M10,-128 L60,-128 L60,0 L10,0 Z", "#11161a", 0);
      const front = Q("M-74,-150 L74,-150 L74,0 L-74,0 Z M-64,-138 L-6,-138 L-6,-82 L-64,-82 Z M10,-128 L60,-128 L60,0 L10,0 Z", col, 2.8); front.setAttribute("fill-rule", "evenodd");
      Q("M-64,-138 L-6,-138 L-6,-82 L-64,-82 Z", "#2a3540", 2.4, { "fill-opacity": 0.32 }); Q("M-58,-88 L-40,-134 L-30,-134 L-48,-88 Z", "#ffffff", 0, { "fill-opacity": 0.16 });
      Q("M-64,-110 L-6,-110", "none", 0, { stroke: INK, "stroke-width": 3 });
      E.doorG = el("g", {}, E.G); const Qd = Qm(E.doorG); Qd("M10,-128 L60,-128 L60,0 L10,0 Z", shadeHex(col, 0.92), 2.6); Qd(rrect(20, -116, 50, -84, 3), "#2a3540", 1.8, { "fill-opacity": 0.6 }); Qd("M52,-66 L52,-56", "none", 0, { stroke: "#c9cdd1", "stroke-width": 3.4 });
      if (o.crank) { E.crankG = el("g", {}, E.G); const Qc = Qm(E.G); Qc("M132,0 L150,0 L146,-70 L136,-70 Z", "#3b3f44", 2.4); const Qw = Qm(E.crankG); Qw(circ(0, 0, 26), "none", 0, { stroke: INK, "stroke-width": 7.4 }); Qw(circ(0, 0, 26), "none", 0, { stroke: "#c8322a", "stroke-width": 4 }); Qw("M-24,0 L24,0 M0,-24 L0,24", "none", 0, { stroke: INK, "stroke-width": 4 }); Qw(circ(0, 0, 5), "#c9cdd1", 1.6); Qw("M18,-18 L30,-30", "none", 0, { stroke: INK, "stroke-width": 6 }); }
      E.lamp = el("circle", { cx: -35, cy: -140, r: 60, fill: "#ffd98a", opacity: 0 }, E.back);
      return E;
    }
    function cabinPose(o, S) { const s = o.s || scaleAt(S.plate, o.y); return { s, f: o.face || 1 }; }
    function drawCabin(E, o, t, on, S) {
      e25Adopt(E, o, S); o._z = o.z ?? o.y;
      const { s, f } = cabinPose(o, S), tr = `translate(${f1(o.x)},${f1(o.y)}) scale(${(f * s).toFixed(4)},${s.toFixed(4)})`;
      E.G.setAttribute("transform", tr); E.back.setAttribute("transform", tr);
      E.G.setAttribute("opacity", on ? 1 : 0); E.back.setAttribute("opacity", on ? 1 : 0);
      const dv = clamp(kNum(o.door, t, 0), 0, 1), sq = Math.cos(dv * 1.9), w = 50 * sq, grow = 8 * Math.sin(dv * 1.9);
      E.doorG.setAttribute("transform", `matrix(${sq.toFixed(4)} ${(-grow / 50 * 0).toFixed(4)} 0 ${(1 + grow / 128).toFixed(4)} ${f1(60 - 60 * sq)} ${f1(-grow * 0.5)})`); void w;
      const lit = inRanges(trRanges(o.light), t); E.lamp.setAttribute("opacity", lit ? 0.35 : 0);
      if (E.crankG) { const tn = (o.crankTurn || []).reduce((a, [a0, a1]) => a + Math.max(0, Math.min(t, a1) - a0), 0); E.crankG.setAttribute("transform", `translate(141,-82) rotate(${f1(tn * 160)})`); }
    }
    OBJ.bridge_cabin = {
      make: (g, o) => makeCabin(g, o), draw: (E, o, t, on, S) => drawCabin(E, o, t, on, S),
      seat(o, seat, t, S) { const { s, f } = cabinPose(o, S), z = o.z ?? o.y; if (seat === "door") return { x: o.x + f * 35 * s, y: o.y, s, face: -f, z: z + 1 }; return { x: o.x - f * 34 * s, y: o.y - 24 * s, s, face: f, z: z - 1 }; }, // inside: on the raised floor, head and chest in the window
      point(E, o, name, t, S) { const { s, f } = cabinPose(o, S), L = name === "door" ? [35, -60] : name === "crank" ? [141, -82] : [-35, -110]; return [o.x + f * L[0] * s, o.y + L[1] * s]; },
    };

    // ---------------------------------------------------------------- morse_lamp: a signal lamp blinking text in real Morse
    // { type: "morse_lamp", x, y (far: the lamp, stage px) | follow: { actor, hand?, dx?, dy? } (near: the lens of the signal_lamp
    //   the actor holds; dx/dy figure units from the hand, default [7, 9]), text: "TWO TWO ALIVE", wpm? (8), t0? (when the message
    //   starts, shot time; negative = already under way), repeat?: gap s (loop the message), color? ("#fff3d6"), r? (core px, 6),
    //   halo? (px, 70), flare?: true (a cross flare on the bright marks), beam?: true (near lamps: a soft cone the way the actor faces)
    //   } — PARIS timing: dot = 1.2 / wpm s, dash 3 dots, 1 between marks, 3 between letters, 7 between words. Fast lamp shutter
    //   attack/decay. The narrator reads the words (no subtitles drawn). MORSE.duration(text, wpm) gives the message length.
    const MORSE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..", "-": "-....-" };
    function morseMarks(text, wpm) {
      const d = 1.2 / (wpm || 8), out = []; let t = 0;
      const words = String(text || "").toUpperCase().split(/\s+/).filter(Boolean);
      words.forEach((wd, wi) => { [...wd].forEach((ch, ci) => { const code = MORSE[ch]; if (!code) return; [...code].forEach((m, mi) => { const len = m === "-" ? 3 * d : d; out.push([t, t + len]); t += len + (mi < code.length - 1 ? d : 0); }); if (ci < wd.length - 1) t += 3 * d; }); if (wi < words.length - 1) t += 7 * d; });
      return { marks: out, dur: t };
    }
    function makeMorse(g, o) {
      e25Front(g, o);
      const E = { G: el("g", { opacity: 0 }, g) }, id = e25id("m"), defs = el("defs", {}, E.G), col = o.color || "#fff3d6";
      E.halo = el("circle", { r: o.halo ?? 70, fill: e25Grad(defs, id + "h", "radialGradient", [[0, col, 0.9], [0.18, col, 0.55], [0.5, col, 0.16], [1, col, 0]]) }, E.G);
      if (o.follow && o.beam !== false) E.beam = el("path", { fill: e25Grad(defs, id + "b", "linearGradient", [[0, col, 0.45], [1, col, 0]], { x1: 0, y1: 0, x2: 1, y2: 0 }) }, E.G);
      E.flare = el("path", { fill: "none", stroke: col, "stroke-width": 2.2, "stroke-linecap": "round" }, E.G);
      E.core = el("circle", { r: o.r ?? 6, fill: "#ffffff" }, E.G);
      E.M = morseMarks(o.text, o.wpm);
      return E;
    }
    function morseLevel(M, o, t) {
      let a = t - (o.t0 ?? o.at ?? 0); if (a < 0) return 0;
      if (o.repeat != null && o.repeat !== false) { const per = M.dur + (+o.repeat || 2); a %= per; }
      for (const [m0, m1] of M.marks) { if (a < m0 - 0.02) break; if (a <= m1 + 0.06) { const up = clamp((a - m0) / 0.03, 0, 1), dn = 1 - clamp((a - m1) / 0.06, 0, 1); return Math.min(up, dn); } }
      return 0;
    }
    function drawMorse(E, o, t, on, S) {
      let x = o.x, y = o.y, fc = 1, sc = 1;
      if (o.follow && S.actors[o.follow.actor]) { const A = S.actors[o.follow.actor]; if (!A.handPx || !A.cur || A.cur.hidden) { E.G.setAttribute("opacity", 0); return; } const h = A.handPx[o.follow.hand ?? 1], hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), off = o.follow.dx != null || o.follow.dy != null ? [o.follow.dx ?? 0, o.follow.dy ?? 0] : [7, 9]; fc = A.cur.face || 1; x = h[0] + fc * off[0] * hs; y = h[1] + off[1] * hs; sc = hs / 1.8; }
      const lv = on ? morseLevel(E.M, o, t) : 0;
      E.G.setAttribute("opacity", on && lv > 0.01 ? 1 : 0); if (lv <= 0.01) return;
      E.halo.setAttribute("cx", f1(x)); E.halo.setAttribute("cy", f1(y)); E.halo.setAttribute("r", f1((o.halo ?? 70) * (0.7 + 0.3 * lv) * (o.follow ? sc : 1))); E.halo.setAttribute("opacity", lv.toFixed(3));
      E.core.setAttribute("cx", f1(x)); E.core.setAttribute("cy", f1(y)); E.core.setAttribute("r", f1((o.r ?? 6) * (o.follow ? sc : 1))); E.core.setAttribute("opacity", lv.toFixed(3));
      const fl = (o.flare !== false) ? (o.halo ?? 70) * 0.55 * lv * (o.follow ? sc : 1) : 0;
      E.flare.setAttribute("d", fl > 1 ? `M${f1(x - fl)},${f1(y)} L${f1(x + fl)},${f1(y)} M${f1(x)},${f1(y - fl * 0.6)} L${f1(x)},${f1(y + fl * 0.6)}` : "M0,0"); E.flare.setAttribute("opacity", (0.8 * lv).toFixed(3));
      if (E.beam) { const L = (o.beamLen ?? 900) * sc, sp = L * 0.16; E.beam.setAttribute("d", `M${f1(x)},${f1(y - 3)} L${f1(x + fc * L)},${f1(y - sp - L * 0.04)} L${f1(x + fc * L)},${f1(y + sp - L * 0.04)} L${f1(x)},${f1(y + 3)} Z`); E.beam.setAttribute("opacity", (0.7 * lv).toFixed(3)); E.beam.setAttribute("transform", fc < 0 ? `` : ``); }
    }
    OBJ.morse_lamp = { make: (g, o) => makeMorse(g, o), draw: (E, o, t, on, S) => drawMorse(E, o, t, on, S) };
    OBJ.morse_lamp.duration = (text, wpm) => morseMarks(text, wpm).dur;
    OBJ.morse_lamp.marks = (text, wpm) => morseMarks(text, wpm).marks;

    // ---------------------------------------------------------------- log_screen: the signal tower's train log (legible rows)
    // { type: "log_screen", quad: [tl, tr, bl] (stage px, as `screen`), title? (header row), rows: [ "15:30 LINE CLOSED TO BRENNOCK" |
    //   { time, text, red?: true, color? } ], at? (rows appear from), step? (s per row, 0 = all at once), select?: n (row index that
    //   gets the highlight bar, default the red one), cursor?: true, die?: t (the screen dies: picture collapses to a line, a dot,
    //   black), flicker?, diagram?: true (a small track diagram strip over the log), bg?, color? } — the font is fitted to the
    //   longest row, so keep the quad ≥ ~550 px wide on screen (camera push) for it to read.
    function makeLog(g, o, id) {
      const W = 640, rows = (o.rows || []).map((r) => (typeof r === "string" ? { text: r } : r)), nR = rows.length + (o.title ? 1 : 0) + (o.diagram ? 2 : 0);
      const Hh = o.h || Math.round(W * 0.62), [p0, p1, p3] = o.quad;
      const M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]];
      const G = el("g", { opacity: 0, transform: `matrix(${M.map((v) => v.toFixed(5)).join(",")})` }, g), uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "lg";
      const glow = el("rect", { x: -26, y: -26, width: W + 52, height: Hh + 52, rx: 30, fill: o.glowColor || "#9fd8ff", opacity: 0.1 }, G);
      const cp = el("clipPath", { id: uid }, el("defs", {}, G)); el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6 }, cp);
      const C = el("g", { "clip-path": `url(#${uid})` }, G);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: o.bg || "#08121a" }, C); const Pic = el("g", {}, C);
      const longest = Math.max(10, ...rows.map((r) => ((r.time ? r.time + "  " : "") + (r.text || "")).length), (o.title || "").length);
      const fs = Math.min(40, (W - 36) / (longest * 0.61)), lh = Math.min(fs * 1.5, (Hh - 20) / Math.max(1, nR));
      let y = 14;
      if (o.diagram) { // a track diagram strip: two lines with points and block marks
        const dg = el("g", {}, Pic), yy = y + lh * 0.7; el("path", { d: `M16,${yy} L${W - 16},${yy} M16,${yy + lh * 0.8} L${W * 0.42},${yy + lh * 0.8} L${W * 0.5},${yy} M${W * 0.58},${yy} L${W * 0.66},${yy + lh * 0.8} L${W - 16},${yy + lh * 0.8}`, fill: "none", stroke: "#4fd27a", "stroke-width": 4 }, dg);
        for (const x of [W * 0.2, W * 0.75]) el("rect", { x: x - 22, y: yy - 6, width: 44, height: 12, fill: "#e8c43a" }, dg);
        el("rect", { x: W * 0.86, y: yy + lh * 0.8 - 6, width: 34, height: 12, fill: "#ff4a3a" }, dg); y += lh * 2;
      }
      if (o.title) { el("rect", { x: 0, y: y - 4, width: W, height: lh, fill: "#1d3a4e" }, Pic); const tt = el("text", { x: 18, y: y + lh * 0.72 - 4, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": f1(fs), fill: "#bfe9ff" }, Pic); tt.textContent = o.title; y += lh + 4; }
      const sel = o.select ?? rows.findIndex((r) => r.red);
      const R = rows.map((r, i) => {
        const g2 = el("g", { opacity: 0 }, Pic);
        if (i === sel) el("rect", { x: 6, y: y - 2, width: W - 12, height: lh, fill: r.red ? "#4a0e0e" : "#173246", stroke: r.red ? "#ff4a3a" : "none", "stroke-width": 2, rx: 3 }, g2);
        const tx = el("text", { x: 18, y: y + lh * 0.72, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": f1(fs), fill: r.color || (r.red ? "#ff5a4a" : o.color || "#cfeee0"), style: "white-space:pre" }, g2);
        tx.textContent = (r.time ? r.time + "  " : "") + (r.text || "");
        y += lh; return g2;
      });
      for (let yy = 0; yy < Hh; yy += 5) el("rect", { x: 0, y: yy, width: W, height: 1.6, fill: "#000", opacity: 0.16 }, C);
      const cur = o.cursor ? el("rect", { x: 18, y: y + 4, width: fs * 0.6, height: lh * 0.7, fill: o.color || "#cfeee0" }, Pic) : null;
      const off = el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#050607", opacity: 0 }, C), line = el("rect", { x: 0, y: Hh / 2 - 2, width: W, height: 4, fill: "#e8f6ff", opacity: 0 }, C), dot = el("circle", { cx: W / 2, cy: Hh / 2, r: 6, fill: "#ffffff", opacity: 0 }, C);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: INK, "stroke-width": 7, rx: 6 }, G);
      return { G, R, Pic, off, line, dot, cur, W, Hh, glow };
    }
    function drawLog(E, o, t, on) {
      const fl = o.flicker ? (Math.sin(t * 41) > 0.9 ? 0.6 : 1) : 1;
      E.G.setAttribute("opacity", on ? (fl * (o.alpha ?? 1)).toFixed(3) : 0);
      const a = o.at || 0, st = o.step ?? 0.4;
      E.R.forEach((r, i) => r.setAttribute("opacity", st ? smooth(seg(t, a + 0.15 + i * st, a + 0.3 + i * st)).toFixed(3) : 1));
      if (E.cur) E.cur.setAttribute("opacity", Math.floor(t * 2) % 2 ? 0 : 1);
      const d = o.die != null ? t - o.die : -1;
      if (d < 0) { E.Pic.setAttribute("transform", ""); E.off.setAttribute("opacity", 0); E.line.setAttribute("opacity", 0); E.dot.setAttribute("opacity", 0); E.glow.setAttribute("opacity", 0.1 * fl); return; }
      const k = clamp(1 - d / 0.09, 0.012, 1), cx = E.W / 2, cy = E.Hh / 2;
      E.Pic.setAttribute("transform", `translate(0,${f1(cy)}) scale(1,${k.toFixed(4)}) translate(0,${f1(-cy)})`);
      E.off.setAttribute("opacity", d < 0.09 ? (d / 0.09 * 0.6).toFixed(3) : 1);
      E.line.setAttribute("opacity", d >= 0.06 && d < 0.2 ? 1 : 0); E.line.setAttribute("width", f1(E.W * clamp(1 - (d - 0.09) / 0.11, 0.02, 1))); E.line.setAttribute("x", f1(cx - E.W * clamp(1 - (d - 0.09) / 0.11, 0.02, 1) / 2));
      E.dot.setAttribute("opacity", d >= 0.18 && d < 0.6 ? (1 - (d - 0.18) / 0.42).toFixed(3) : 0);
      E.glow.setAttribute("opacity", 0);
    }
    OBJ.log_screen = { make: (g, o, id) => makeLog(g, o, id), draw: (E, o, t, on) => drawLog(E, o, t, on) };

    // ---------------------------------------------------------------- hand_chain: the shed door's hand chain loop over a pulley
    // { type: "hand_chain", x (the chain's line, stage px), top: y (pulley centre), bottom: y (the loop's bottom, ≈ waist height),
    //   s? (px per rig unit: link size), haul: [[t0, t1]] | [[t0, t1, dir]] (the chain runs: dir 1 = the front strand comes down —
    //   the door drops), speed? (units/s, 90), wheel?: true, color? } — the planner pairs it with `rolldoor { door, open }` keys
    //   over the same seconds and the hauling actors' hands on the front strand (hands: IK or pose `pull`).
    function makeChain(g, o) {
      const E = { G: el("g", {}, g) }, Q = Qm(E.G);
      E.wheel = el("g", {}, E.G); const Qw = Qm(E.wheel); Qw(circ(0, 0, 16), "#3b3f44", 2.6); Qw("M-13,0 L13,0 M0,-13 L0,13 M-9,-9 L9,9 M-9,9 L9,-9", "none", 0, { stroke: "#7a8187", "stroke-width": 2.2 }); Qw(circ(0, 0, 4), "#c9cdd1", 1.2);
      E.front = Q("M0,0", "none", 0, { stroke: INK, "stroke-width": 6.4, "stroke-dasharray": "7 3" }); E.frontC = Q("M0,0", "none", 0, { stroke: o.color || "#b6bcc1", "stroke-width": 3.6, "stroke-dasharray": "7 3" });
      E.back2 = Q("M0,0", "none", 0, { stroke: INK, "stroke-width": 5.4, "stroke-dasharray": "7 3" }); E.backC = Q("M0,0", "none", 0, { stroke: shadeHex(o.color || "#b6bcc1", 0.7), "stroke-width": 3, "stroke-dasharray": "7 3" });
      E.G.insertBefore(E.back2, E.front); E.G.insertBefore(E.backC, E.front);
      return E;
    }
    function drawChain(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const s = o.s || scaleAt(S.plate, o.bottom ?? o.y ?? 900) * 0.6, x = o.x, y0 = o.top, y1 = o.bottom, r = 16 * s, sp = o.speed ?? 90;
      let run = 0, mv = false; for (const [a, b, dir] of o.haul || []) { if (t > a) run += (Math.min(t, b) - a) * (dir ?? 1); if (t >= a && t < b) mv = true; }
      const off = run * sp * s, sway = mv ? Math.sin(t * 9) * 4 * s : Math.sin(t * 1.3) * 1.5 * s;
      E.wheel.setAttribute("transform", `translate(${f1(x)},${f1(y0)}) scale(${s.toFixed(3)}) rotate(${f1(-(off / r) / D2R)})`);
      if (o.wheel === false) E.wheel.setAttribute("opacity", 0); // H2-E020 v05: a PAINTED hoist's chain wheel (gate_hoist_day): only the code chain runs
      const fx = x - r * 0.9, bx = x + r * 0.9, loop = `Q${f1(x + sway)},${f1(y1 + 40 * s)} `;
      const d1 = `M${f1(fx)},${f1(y0)} L${f1(fx + sway)},${f1(y1)}`, d2 = `M${f1(bx)},${f1(y0)} L${f1(bx + sway * 0.6)},${f1(y1)} ${loop.replace("Q", "M")}`;
      E.front.setAttribute("d", d1 + ` Q${f1(x + sway)},${f1(y1 + 30 * s)} ${f1(bx + sway * 0.6)},${f1(y1)}`); E.frontC.setAttribute("d", E.front.getAttribute("d"));
      E.back2.setAttribute("d", `M${f1(bx)},${f1(y0)} L${f1(bx + sway * 0.6)},${f1(y1)}`); E.backC.setAttribute("d", E.back2.getAttribute("d"));
      void d2;
      for (const p of [E.front, E.frontC]) { p.setAttribute("stroke-dasharray", `${f1(7 * s * 1.6)} ${f1(3 * s * 1.6)}`); p.setAttribute("stroke-dashoffset", f1(-off)); }
      for (const p of [E.back2, E.backC]) { p.setAttribute("stroke-dasharray", `${f1(7 * s * 1.6)} ${f1(3 * s * 1.6)}`); p.setAttribute("stroke-dashoffset", f1(off)); }
      E.front.setAttribute("stroke-width", f1(6.4 * s * 1.4)); E.frontC.setAttribute("stroke-width", f1(3.6 * s * 1.4)); E.back2.setAttribute("stroke-width", f1(5.4 * s * 1.4)); E.backC.setAttribute("stroke-width", f1(3 * s * 1.4));
    }
    OBJ.hand_chain = { make: (g, o) => makeChain(g, o), draw: (E, o, t, on, S) => drawChain(E, o, t, on, S), point(E, o, name) { return name === "top" ? [o.x, o.top] : [o.x - 12, lerp(o.top, o.bottom, 0.75)]; } };

    // ---------------------------------------------------------------- door_jack: a steel screw jack wedged under a door handle
    // { type: "door_jack", foot: [x, y] (on the floor), to: [x, y] (under the handle / against the latch), at? (it appears), s? (px
    //   per rig unit), shake?: [[t, dur, amp]] (the door jumps: the jack judders), color? } — sorted with the actors at the foot y.
    function makeJack(g, o) { const E = { G: el("g", {}, g) }, Q = Qm(E.G); E.base = Q("M0,0", "#3b3f44", 2.4); E.tubeK = Q("M0,0", "none", 0, { stroke: INK }); E.tube = Q("M0,0", "none", 0, { stroke: o.color || "#c8322a" }); E.scr = Q("M0,0", "none", 0, { stroke: "#9aa1a7" }); E.bar = Q("M0,0", "none", 0, { stroke: INK }); E.bar2 = Q("M0,0", "none", 0, { stroke: "#c9cdd1" }); E.cap = Q("M0,0", "#4a5055", 2); return E; }
    function drawJack(E, o, t, on, S) {
      e25Adopt(E, o, S); o._z = o.z ?? o.foot[1];
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const s = o.s || scaleAt(S.plate, o.foot[1]); let jx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) jx += Math.sin((t - a) * 70) * (amp ?? 2) * (1 - (t - a) / d);
      const A = o.foot, B = [o.to[0] + jx, o.to[1]], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-u[1], u[0]], w = 5 * s;
      const at = (k, dn) => [A[0] + u[0] * L * k + n[0] * dn, A[1] + u[1] * L * k + n[1] * dn];
      E.base.setAttribute("d", polyD([at(0, -14 * s), at(0, 14 * s), at(0.05, 10 * s), at(0.05, -10 * s)]));
      E.tubeK.setAttribute("d", `M${P2(at(0.04, 0))} L${P2(at(0.62, 0))}`); E.tubeK.setAttribute("stroke-width", f1(w * 2.4 + 3)); E.tube.setAttribute("d", E.tubeK.getAttribute("d")); E.tube.setAttribute("stroke-width", f1(w * 2.4));
      E.scr.setAttribute("d", `M${P2(at(0.62, 0))} L${P2(at(0.96, 0))}`); E.scr.setAttribute("stroke-width", f1(w * 1.2)); E.scr.setAttribute("stroke-dasharray", `${f1(2 * s)} ${f1(1.5 * s)}`);
      E.bar.setAttribute("d", `M${P2(at(0.6, -16 * s))} L${P2(at(0.6, 16 * s))}`); E.bar.setAttribute("stroke-width", f1(w * 0.8 + 3)); E.bar2.setAttribute("d", E.bar.getAttribute("d")); E.bar2.setAttribute("stroke-width", f1(w * 0.8));
      E.cap.setAttribute("d", polyD([at(0.96, -9 * s), at(0.96, 9 * s), at(1, 11 * s), at(1, -11 * s)]));
    }
    OBJ.door_jack = { make: (g, o) => makeJack(g, o), draw: (E, o, t, on, S) => drawJack(E, o, t, on, S) };

    // ---------------------------------------------------------------- fuel_hose: the fuel point's hose from a pump to the tank filler
    // { type: "fuel_hose", from: [x, y] (the pump outlet), to: [x, y] | { actor, hand } | { obj, pt } (the filler: the tank's point),
    //   reach?: [[t, 0..1]] (how far the nozzle has been carried from the pump toward `to`), flow?: [[t0, t1]] (diesel running:
    //   pulses run along the hose, the pump dial spins), pump?: { x, y, s? } (a pump cabinet with a dial at its foot), sag?, w? (hose
    //   px, 12), color? } — drawn in front (a hose over the tank deck); `front: false` puts it under the figures.
    function makeHose(g, o) {
      e25Front(g, o);
      const E = { G: el("g", {}, g) }, Q = Qm(E.G), id = e25id("h");
      if (o.pump) { E.pump = el("g", {}, E.G); const Qp = Qm(E.pump); Qp("M-30,0 L30,0 L30,-110 L-30,-110 Z", "#d9dcd8", 2.6); Qp("M-30,-110 L30,-110 L26,-120 L-26,-120 Z", "#c8322a", 2.2); Qp(circ(0, -78, 15), "#f4f2ea", 2); E.needle = Qp("M0,-78 L0,-90", "none", 0, { stroke: "#c8322a", "stroke-width": 2.6 }); Qp(rrect(-18, -48, 18, -30, 3), "#2a3540", 1.6); Qp("M-30,-20 L30,-20", "none", 0, { stroke: "#8a8f94", "stroke-width": 2 }); }
      E.hk = Q("M0,0", "none", 0, { stroke: INK }); E.hc = Q("M0,0", "none", 0, { stroke: o.color || "#22262a" }); E.pulse = Q("M0,0", "none", 0, { stroke: "#5b6166", "stroke-dasharray": "10 40" });
      E.noz = el("g", {}, E.G); const Qn = Qm(E.noz); Qn("M0,-5 L22,-6 L40,-3 L40,3 L22,5 L0,6 Z", "#c9a21e", 2.2); Qn("M8,4 Q10,18 20,20 L24,17 Q16,14 16,4 Z", "#2b2f33", 1.8); Qn("M40,-2 L56,-1 L56,2 L40,2 Z", "#9aa1a7", 1.6);
      void id; return E;
    }
    function drawHose(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const pt = (v) => { if (Array.isArray(v)) return v; if (v && v.actor && S.actors[v.actor] && S.actors[v.actor].handPx) return S.actors[v.actor].handPx[v.hand ?? 1]; if (v && v.obj) return e25Point(S, v.obj, v.pt ?? v.at, t); return null; };
      const A = o.from, B0 = pt(o.to) || A, k = clamp(kNum(o.reach, t, 1), 0, 1), B = [lerp(A[0], B0[0], k), lerp(A[1], B0[1], k)];
      const s = o.s || scaleAt(S.plate, A[1]) * 0.6, L = Math.hypot(B[0] - A[0], B[1] - A[1]), sag = (o.sag ?? Math.max(40, L * 0.18)) * (k < 1 ? 1.4 : 1);
      const ground = Math.max(A[1], B[1]) + sag, M = [(A[0] + B[0]) / 2, Math.min(ground, (A[1] + B[1]) / 2 + sag)];
      const d = `M${P2(A)} Q${P2(M)} ${P2(B)}`, w = (o.w ?? 12) * s;
      E.hk.setAttribute("d", d); E.hk.setAttribute("stroke-width", f1(w + 4)); E.hc.setAttribute("d", d); E.hc.setAttribute("stroke-width", f1(w));
      const fl = inRanges(o.flow, t); E.pulse.setAttribute("d", fl ? d : "M0,0"); E.pulse.setAttribute("stroke-width", f1(w * 0.45)); E.pulse.setAttribute("stroke-dashoffset", f1(-t * 160));
      const ang = Math.atan2(B[1] - M[1], B[0] - M[0]) / D2R;
      E.noz.setAttribute("transform", `translate(${P2(B)}) rotate(${f1(ang)}) scale(${(s * 1.2).toFixed(3)}) translate(-6,0)`);
      if (E.pump) { const P = o.pump, ps = P.s || scaleAt(S.plate, P.y) * 0.9; E.pump.setAttribute("transform", `translate(${f1(P.x)},${f1(P.y)}) scale(${ps.toFixed(3)})`); E.needle.setAttribute("transform", `rotate(${f1(fl ? (t * 220) % 360 : 0)},0,-78)`); }
    }
    OBJ.fuel_hose = { make: (g, o) => makeHose(g, o), draw: (E, o, t, on, S) => drawHose(E, o, t, on, S) };

    // ---------------------------------------------------------------- firing_box: the demolition firing box in a nest of sandbags
    // { type: "firing_box", x, y (ground under the box), s?, face?, cable?: [[x, y], …] (the firing cable away over the sandbags,
    //   stage px), sandbags?: true (a low ring of bags behind and beside it), armed?: [[t0, t1]] (the red ready lamp), fire?: t (the
    //   handle is twisted / pushed: a spark at the terminals, the lamp turns green), color? ("#4a6a3a") } — sorted with the actors.
    //   Point "handle" (where a hand goes).
    function makeFiring(g, o) {
      const E = { G: el("g", {}, g) }, Q = Qm(E.G), col = o.color || "#4a6a3a", bag = "#b8a57a";
      if (o.sandbags !== false) { const r = rng(hash("e25fb" + (o.x | 0))); let d = ""; for (let row = 0; row < 2; row++) for (let i = -3; i <= 3; i++) { if (row === 0 && Math.abs(i) < 1) continue; const x = i * 46 + (row ? 23 : 0), y = -row * 24 - (Math.abs(i) < 2 ? 22 : 0), w = 24 + r() * 3; d += `M${f1(x - w)},${f1(y)} Q${f1(x - w - 6)},${f1(y - 13)} ${f1(x - w + 2)},${f1(y - 25)} Q${f1(x)},${f1(y - 31)} ${f1(x + w - 2)},${f1(y - 25)} Q${f1(x + w + 6)},${f1(y - 13)} ${f1(x + w)},${f1(y)} Q${f1(x)},${f1(y + 4)} ${f1(x - w)},${f1(y)} Z `; } E.bagG = Q(d, bag, 2.4); }
      E.cable = el("path", { fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g.parentNode ? E.G : E.G);
      E.cable2 = el("path", { fill: "none", stroke: "#3a3f2e", "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
      E.box = el("g", {}, E.G); const Qb = Qm(E.box);
      Qb("M-24,0 L24,0 L24,-30 L-24,-30 Z", col, 2.6); Qb("M24,0 L34,-6 L34,-34 L24,-30 Z", shadeHex(col, 0.75), 2.2); Qb("M-24,-30 L24,-30 L34,-34 L-14,-34 Z", shadeHex(col, 1.18), 2.2);
      Qb("M-14,-12 L-6,-12 L-6,-6 L-14,-6 Z M6,-12 L14,-12 L14,-6 L6,-6 Z", "#c9cdd1", 1.4);
      E.lamp = Qb(circ(0, -22, 4), "#7a1f1a", 1.4);
      // the T plunger (2026-11-03: pushed straight DOWN into its collar — was a twisting handle): rod + T bar, collar on the lid
      Qb("M3,-32 Q8,-34.6 13,-32 Q8,-29.4 3,-32 Z", "#2b2f33", 1.4);
      E.rod = Qb("M8,-32 L8,-52", "none", 0, { stroke: INK, "stroke-width": 5 }); E.rodC = Qb("M8,-32 L8,-52", "none", 0, { stroke: "#9aa1a6", "stroke-width": 1.8 });
      E.handle = el("g", {}, E.box); const Qh = Qm(E.handle); Qh("M-6,-54 L22,-54", "none", 0, { stroke: INK, "stroke-width": 7.4 }); Qh("M-6,-54 L22,-54", "none", 0, { stroke: "#2b2f33", "stroke-width": 4.6 }); Qh("M-3,-55.2 L19,-55.2", "none", 0, { stroke: "#5b6166", "stroke-width": 1.2 });
      E.spark = Qm(E.G)("M0,0", "none", 0, { stroke: "#ffe08a", "stroke-width": 2.6, opacity: 0 });
      E.halo = el("circle", { cx: 0, cy: -22, r: 10, fill: "#ff4a3a", opacity: 0 }, E.box);
      return E;
    }
    // the plunger now (0 up … 1 home): `plunger: [[t, 0..1]] | n` keys, else it is driven home over the 0.14 s before `fire`
    const FIRE_TRAVEL = 18;
    const plungerAt = (o, t) => (o.plunger != null ? clamp(keyAt(o.plunger, t, 0), 0, 1) : o.fire != null ? Math.pow(clamp((t - (o.fire - 0.14)) / 0.14, 0, 1), 1.6) : 0);
    function drawFiring(E, o, t, on, S) {
      e25Adopt(E, o, S); o._z = o.z ?? o.y;
      const s = o.s || scaleAt(S.plate, o.y), f = o.face || 1;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      E.box.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y)}) scale(${(f * s).toFixed(4)},${s.toFixed(4)})`);
      if (E.bagG) E.bagG.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y + 4 * s)}) scale(${(s * 0.72).toFixed(4)})`);
      const cab = [[o.x + f * 30 * s, o.y - 8 * s], ...(o.cable || [[o.x + f * 260 * s, o.y + 6 * s]])]; let d = `M${P2(cab[0])}`; for (let i = 1; i < cab.length; i++) { const a = cab[i - 1], b = cab[i]; d += ` Q${f1((a[0] + b[0]) / 2)},${f1(Math.max(a[1], b[1]) + 8 * s)} ${P2(b)}`; }
      E.cable.setAttribute("d", d); E.cable2.setAttribute("d", d); E.cable.setAttribute("stroke-width", f1(5 * s + 1.6)); E.cable2.setAttribute("stroke-width", f1(3 * s));
      const fa = o.fire != null ? t - o.fire : -1, pd = plungerAt(o, t) * FIRE_TRAVEL, ty = -54 + pd;
      E.handle.setAttribute("transform", `translate(0,${pd.toFixed(2)})`); E.rod.setAttribute("d", `M8,-32 L8,${(ty + 1).toFixed(2)}`); E.rodC.setAttribute("d", `M8,-32 L8,${(ty + 1).toFixed(2)}`);
      E.box.setAttribute("transform", `translate(${f1(o.x)},${f1(o.y + (fa >= 0 && fa < 0.1 ? (1 - fa / 0.1) * 0.8 * s : 0))}) scale(${(f * s).toFixed(4)},${s.toFixed(4)})`); // a small jolt as it bottoms out
      const armed = inRanges(trRanges(o.armed), t);
      E.lamp.setAttribute("fill", fa >= 0 ? "#5aff7a" : armed ? (Math.sin(t * 9) > 0 ? "#ff4a3a" : "#a8261c") : "#7a1f1a");
      E.halo.setAttribute("opacity", fa >= 0 ? 0.35 : armed ? 0.3 : 0); E.halo.setAttribute("fill", fa >= 0 ? "#5aff7a" : "#ff4a3a");
      if (fa >= 0 && fa < 0.35) { const cx = o.x, cy = o.y - 9 * s; let sd = ""; for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (i - 2.5) * 0.45, r0 = 6 * s, r1 = r0 + (14 + 30 * fa) * s; sd += `M${f1(cx + Math.cos(an) * r0)},${f1(cy + Math.sin(an) * r0)} L${f1(cx + Math.cos(an) * r1)},${f1(cy + Math.sin(an) * r1)} `; } E.spark.setAttribute("d", sd); E.spark.setAttribute("opacity", (1 - fa / 0.35).toFixed(3)); } else E.spark.setAttribute("opacity", 0);
    }
    OBJ.firing_box = { make: (g, o) => makeFiring(g, o), draw: (E, o, t, on, S) => drawFiring(E, o, t, on, S), point(E, o, name, t, S) { const s = o.s || scaleAt(S.plate, o.y), f = o.face || 1; return [o.x + f * 8 * s, o.y + (-56 + plungerAt(o, t) * FIRE_TRAVEL) * s]; } };
    OBJ.morse_lamp.MORSE = MORSE;
  }
  // ==== H2-E025 RAIL END
  // ==== H2-E025 GUN BEGIN
  // ================================================================ H2-E025 v03.1 (2026-11-03): the tank's main gun fires HE into
  // the dead, and the tank runs them over. Guide: H2_SHOT_GUIDE "Main gun + run-over (v03.1)". Pieces here:
  //   OBJ main_gun   (also `gunfire { vehicle, weapon: "main" }`) a round from the 120 mm gun: muzzle fireball + blast wave + smoke
  //                  ring/cloud + dust off the ground, the tube recoils, the tank rocks back, a shell streak to `target`, an HE burst
  //   OBJ he_burst   the HE burst on the ground (also alone: "seen from the target end"): explosion + dust ring + soil + scorch;
  //                  crowds inside r are thrown back and lie still, eyes closed; between r and r2 knocked onto their backsides
  //                  and get up. `explosion { kill: { r, r2 } }` does the same crowd kill.
  //   crowd crush    C.crush = { vehicle } — the members in the tank's path go down under the hull nose as it reaches them and
  //                  lie flattened behind it; the ones just off the path are shoved down and get up; the hull bumps over them
  //   fence crush    fence { crush: { vehicle } } — the fence goes flat when the tank's nose reaches it (sideways in side view)
  // Hooks outside this block (small): drawCrowd asks C._e25 (per-member events), drawFence takes o.fallX (falls sideways).
  {
    let G25N = 0; const gid = (p) => `g25${p}${++G25N}`;
    const grad = (defs, id, stops) => { const g = el("radialGradient", { id }, defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, g); return `url(#${id})`; };
    const fx = (v) => (Math.round(v * 10) / 10).toString();
    const hsh = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const TKG = { gp: [80, -118], glen: 290, nose: 214, tail: -216, wf: 152, wr: -160, half: 103 };
    // H2-E036 F08 (motion 13): crowd `crush { vehicle }` / `flat { vehicle }` under a TRUCK (swat_truck, box_truck, army_truck, lorry, any
    // side-view road vehicle): the hull geometry comes from the vehicle's own drawing (nose / tail / wheels / under-body height) instead
    // of the tank's. A tank, and every vehicle below motion 13, keeps TKG exactly as before.
    const GEO25 = (vo) => {
      if (!vo || vo.kind === "tank" || !M13() || !VEH[vo.kind]) return TKG;
      if (vo._geo25) return vo._geo25;
      const M = VEH[vo.kind], L = M.L || 360, ws = (M.wheels || []).map((w) => w[0]), G = M.crushGeo || {};
      return (vo._geo25 = { ...TKG, nose: G.nose ?? L / 2 + 14, tail: G.tail ?? -L / 2 - 8, wf: G.wf ?? (ws.length ? Math.max(...ws) : L * 0.33), wr: G.wr ?? (ws.length ? Math.min(...ws) : -L * 0.33),
        half: G.half ?? 100, cl: G.cl ?? L / 2, ch: G.ch ?? 46, truck: true });
    };
    const firstT = (fn, t0, t1, dt) => { for (let t = t0; t <= t1 + 1e-6; t += dt || 1 / 60) if (fn(t)) return t; return null; };
    const objById = (S, id) => { const ob = S.objs.find((q) => q.o.id === id); return ob ? ob.o : null; };
    const isMainGun = (o) => o.type === "main_gun" || (o.type === "gunfire" && o.weapon === "main");

    // ---- the gun's muzzle at time t: point, screen direction of the bore, how much the bore lies in the picture plane (fs: 1 =
    // broadside, 0 = straight at / away from the camera), px per rig unit, the ground under the tank
    function muzzleAt(S, vo, t) {
      const [x, y] = tractorAt(vo, t), s = vo.s || scaleAt(S.plate, y, M13() ? x : undefined);
      if (vo.view === "front") { const e0 = clamp(keyAt(vo.elev, t, -3), -20, 10), my = TKG.gp[1] + TKG.glen * Math.sin(e0 * D2R); return { p: [x, y + my * s], dir: [0, 1], fs: 0, k: s, f: 1, ground: y, x, front: true }; }
      const G = VEH.tank.gunAt(vo, t, S, "main"), yaw = keyAt(vo.turret, t, 0), c = Math.cos(yaw * D2R), a = G.ang * D2R;
      return { p: G.p, dir: [Math.cos(a), Math.sin(a)], fs: Math.abs(c), k: G.k, f: G.f, ground: y, x, toward: Math.sin(yaw * D2R) };
    }
    // the rounds of one main_gun object: [{ t, target, tb (burst time) }]
    function roundsOf(o) {
      if (o._rounds) return o._rounds;
      const ts = o.shots || (o.at != null ? [o.at] : [0]), T = o.target, multi = Array.isArray(T) && Array.isArray(T[0]);
      return (o._rounds = ts.map((t, i) => { const tg = multi ? T[Math.min(i, T.length - 1)] : T || null; return { t, target: tg, tb: t + (o.flight ?? 0.1) }; }));
    }
    // recoil of the tube (rig units back along the bore) and the hull's rock, from the rounds that name this tank
    function recoilAt(vo, t) { let r = 0; for (const g of vo._g25 || []) { const u = t - g.t; if (u < 0 || u > 0.9) continue; r = Math.max(r, u < 0.05 ? 26 * (u / 0.05) : 26 * (1 - smooth((u - 0.05) / 0.8))); } return r; }
    function rockAt(vo, t) {
      if (vo.view === "front") return 0;
      let a = 0;
      for (const g of vo._g25 || []) { const u = t - g.t; if (u >= 0 && u < 2.4) a += -(g.amp ?? 2.2) * g.c * Math.exp(-u * 2.6) * Math.sin(2 * Math.PI * 1.35 * u); }
      for (const b of vo._b25 || []) { const u = t - b.t; if (u >= 0 && u < 0.9) a += b.sg * (b.amp ?? 0.9) * (u < 0.3 ? Math.sin((Math.PI * u) / 0.3) : -0.35 * Math.exp(-(u - 0.3) * 6) * Math.sin(((u - 0.3) * Math.PI) / 0.2)); }
      return a;
    }

    // ---- the tank: split the 120 mm tube from the mantlet (it slides back under it), rock on the suspension, front-view hop
    {
      const T = VEH.tank, mk0 = T.make, dr0 = T.draw, rk0 = T.rock;
      T.make = function (V, o, P) {
        const r = mk0.call(this, V, o, P);
        if (V.gun && !V.tube) { const kids = Array.from(V.gun.children || V.gun.childNodes || []), mant = kids[0]; V.tube = el("g", {}, V.gun); kids.slice(1).forEach((k) => V.tube.appendChild(k)); if (mant) V.gun.appendChild(mant); }
        return r;
      };
      T.draw = function (V, o, t, k) {
        const r = dr0.call(this, V, o, t, k), rec = recoilAt(o, t);
        if (V.tube) V.tube.setAttribute("transform", rec > 0.01 ? `translate(${(-rec).toFixed(2)},0)` : "");
        if (o.view === "front" && V.fbore) {
          const hop = Math.min(1, rec / 26) * 3.2;
          V.body.setAttribute("transform", `translate(0,${((k.vib || 0) - hop).toFixed(2)})`);
          if (rec > 0.01) V.fbore.setAttribute("transform", V.fbore.getAttribute("transform") + ` scale(${(1 - 0.22 * rec / 26).toFixed(3)})`);
        }
        return r;
      };
      T.rock = (o, t) => (rk0 ? rk0(o, t) : 0) + rockAt(o, t);
    }

    // ---- OBJ main_gun: { vehicle, at | shots: [t…], target?: [x, y] | [[x, y]…] (per shot), flight? (0.1 s: burst = t + flight),
    //   size? (1: muzzle blast), smoke? (true), dust? (true), streak? (true), burst?: false | { size, r, r2, … he_burst fields },
    //   shake?: true | amp, flash?: true, rock? (deg, 2.2) }
    function makeMainGun(g, o) {
      const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
      const E = { g }, id = gid("m"), defs = el("defs", {}, g);
      const smk = grad(defs, id + "s", [[0, "#d6d0c4", 1], [0.5, "#c4bdaf", 0.92], [0.8, "#aea696", 0.45], [1, "#a39b8b", 0]]);
      const dst = grad(defs, id + "d", [[0, "#cdb994", 0.9], [0.6, "#bba57e", 0.6], [1, "#a9946d", 0]]);
      const hal = grad(defs, id + "h", [[0, "#fff8d8", 0.95], [0.35, "#ffcf5a", 0.6], [1, "#ff8a2a", 0]]);
      E.dust = Array.from({ length: 16 }, () => el("circle", { fill: dst, opacity: 0 }, g));
      E.smoke = Array.from({ length: 22 }, () => el("circle", { fill: smk, opacity: 0 }, g));
      E.trail = el("path", { fill: "none", stroke: "#dcd6ca", "stroke-linecap": "round", opacity: 0 }, g);
      E.wave = el("ellipse", { fill: "none", stroke: "#fffbe8", opacity: 0 }, g);
      E.halo = el("circle", { fill: hal, opacity: 0 }, g);
      E.fire = el("path", { fill: "#ff9a2a", stroke: "#b8361a", "stroke-linejoin": "round", opacity: 0 }, g);
      E.star = el("path", { fill: "#ffd84a", opacity: 0 }, g);
      E.core = el("path", { fill: "#fffdf2", opacity: 0 }, g);
      E.trO = el("path", { fill: "none", stroke: "#ff9a3a", "stroke-linecap": "round", opacity: 0 }, g);
      E.trI = el("path", { fill: "none", stroke: "#fffbe0", "stroke-linecap": "round", opacity: 0 }, g);
      return E;
    }
    function drawMainGun(E, o, t, on, S) {
      const off = () => { [E.trail, E.wave, E.halo, E.fire, E.star, E.core, E.trO, E.trI].forEach((e) => e.setAttribute("opacity", 0)); E.dust.forEach((e) => e.setAttribute("opacity", 0)); E.smoke.forEach((e) => e.setAttribute("opacity", 0)); };
      const vo = on ? objById(S, o.vehicle) : null;
      if (!vo) return off();
      const R = roundsOf(o); let ri = -1; for (let i = 0; i < R.length; i++) if (R[i].t <= t) ri = i;
      if (ri < 0) return off();
      const rd = R[ri], a = t - rd.t, M = muzzleAt(S, vo, rd.t), S0 = (o.size ?? 1) * M.k, d = M.dir, pp = [-d[1], d[0]], fs = M.fs, h = (i, k) => hsh(i + ri * 31, k);
      const at = (c, al, ac) => [c[0] + d[0] * al + pp[0] * ac, c[1] + d[1] * al + pp[1] * ac];
      // fireball: a spiky star stretched along the bore (round when the gun points at the camera), yellow inside, a white core
      if (a < 0.12) {
        const g0 = 0.65 + 0.35 * Math.min(1, a / 0.03), fade = a < 0.05 ? 1 : 1 - (a - 0.05) / 0.07, c = at(M.p, (8 + 10 * fs) * S0, 0), N = 11;
        const star = (k, j) => { let s = ""; for (let i = 0; i < N * 2; i++) { const th = (i / (N * 2)) * Math.PI * 2, out = i % 2 === 0, fw = Math.max(0, Math.cos(th)); const r = (out ? 1 + 3.6 * fs * fw * fw + 0.35 * h(i, j) : 0.55 + 1.1 * fs * fw) * (24 + 30 * (1 - fs)) * S0 * k * g0; const q = at(c, Math.cos(th) * r, Math.sin(th) * r * (0.62 + 0.38 * (1 - fs))); s += (i ? " L" : "M") + fx(q[0]) + "," + fx(q[1]); } return s + " Z"; };
        E.fire.setAttribute("d", star(1, 1)); E.fire.setAttribute("stroke-width", fx(1.2 * S0)); E.fire.setAttribute("opacity", fade.toFixed(3));
        E.star.setAttribute("d", star(0.62, 2)); E.star.setAttribute("opacity", fade.toFixed(3));
        E.core.setAttribute("d", star(0.3, 3)); E.core.setAttribute("opacity", Math.min(1, fade * 1.3).toFixed(3));
        E.halo.setAttribute("cx", fx(c[0])); E.halo.setAttribute("cy", fx(c[1])); E.halo.setAttribute("r", fx((100 + 130 * (1 - fs)) * S0)); E.halo.setAttribute("opacity", (0.75 * fade).toFixed(3));
      } else [E.fire, E.star, E.core, E.halo].forEach((e) => e.setAttribute("opacity", 0));
      // blast wave: a thin white ring racing out from the muzzle
      if (a < 0.32) { const u = a / 0.32, rx = (24 + 270 * Math.sqrt(u)) * S0; E.wave.setAttribute("cx", fx(M.p[0] + d[0] * fs * 20 * S0)); E.wave.setAttribute("cy", fx(M.p[1] + d[1] * fs * 20 * S0)); E.wave.setAttribute("rx", fx(rx)); E.wave.setAttribute("ry", fx(rx * (0.5 + 0.5 * (1 - fs)))); E.wave.setAttribute("stroke-width", fx((2.6 * (1 - u) + 0.4) * S0)); E.wave.setAttribute("opacity", (0.85 * Math.pow(1 - u, 1.5)).toFixed(3)); }
      else E.wave.setAttribute("opacity", 0);
      // smoke: a ring of puffs round the bore (edge-on in side view, a full ring head-on) racing forward, + a forward cloud; drifts up
      const life = o.smokeLife ?? 4.5, wind = o.wind ?? 10;
      E.smoke.forEach((c, i) => {
        if (o.smoke === false || a > life) return c.setAttribute("opacity", 0);
        const e1 = 1 - Math.exp(-a * 8), e2 = 1 - Math.exp(-a * 4.5), w = 0.75 + 0.5 * h(i, 4);
        let q, r;
        if (i < 12) { const ph = (i / 12) * Math.PI * 2 + 0.3, rr = (52 * e1 + 14 * a) * S0, cen = at(M.p, (10 + 60 * e2) * fs * S0, 0); q = [cen[0] + pp[0] * Math.cos(ph) * rr + d[0] * Math.sin(ph) * rr * (0.22 + 0.78 * (1 - fs)), cen[1] + pp[1] * Math.cos(ph) * rr + d[1] * Math.sin(ph) * rr * (0.22 + 0.78 * (1 - fs))]; if (fs < 0.3) q = [cen[0] + Math.cos(ph) * rr, cen[1] + Math.sin(ph) * rr * 0.9]; r = (12 + 21 * Math.sqrt(a)) * S0 * w; }
        else { const k2 = i - 12, dist = (30 + (110 + 90 * h(i, 5)) * e2) * S0 * Math.max(fs, 0.15), lat = (h(i, 6) - 0.5) * 90 * e2 * S0 * (1 + (1 - fs)); q = at(M.p, dist, lat); r = (20 + (34 + 8 * (k2 % 3)) * Math.sqrt(a)) * S0 * w; }
        q = [q[0] + wind * a * (0.6 + h(i, 7)), q[1] - (6 + 12 * h(i, 8)) * a * S0];
        const al = (i < 12 ? 0.85 : 0.8) * Math.min(1, a / 0.03) * Math.pow(1 - a / life, 1.1);
        c.setAttribute("cx", fx(q[0])); c.setAttribute("cy", fx(q[1])); c.setAttribute("r", fx(r)); c.setAttribute("opacity", al.toFixed(3));
      });
      // dust kicked up off the ground under the gun (side view: under and ahead of the muzzle; head-on: both sides of the hull)
      E.dust.forEach((c, i) => {
        const b = a - 0.03 - 0.02 * h(i, 9), lf = 3.2;
        if (o.dust === false || b < 0 || b > lf) return c.setAttribute("opacity", 0);
        const e = 1 - Math.exp(-b * 3.2), w = 0.7 + 0.6 * h(i, 10); let x, y;
        if (M.front) { const sd = i % 2 ? 1 : -1; x = M.x + sd * (TKG.half * 1.05 + (20 + 150 * h(i, 11)) * e) * S0 / (o.size ?? 1); y = M.ground + (2 + 10 * h(i, 12)) * S0 - (6 + 26 * h(i, 13)) * e * S0; }
        else { const ux = M.p[0] - d[0] * 40 * S0 * fs, sp = (h(i, 11) - 0.35) * 2; x = ux + sp * (60 + 250 * e) * S0 * Math.max(0.5, fs); y = M.ground - (4 + 36 * h(i, 13) * e) * S0 + (h(i, 12) - 0.5) * 10 * S0; }
        c.setAttribute("cx", fx(x + wind * b)); c.setAttribute("cy", fx(y)); c.setAttribute("r", fx((12 + 32 * Math.sqrt(b)) * S0 * w)); c.setAttribute("opacity", (0.72 * Math.min(1, b / 0.06) * Math.pow(1 - b / lf, 1.2)).toFixed(3));
      });
      // the shell streak: muzzle → target in `flight` s (no target: straight on out of frame), then a thin fading trail
      const fl = o.flight ?? 0.1, T = rd.target, p0 = at(M.p, 6 * S0 * fs, 0), stk = o.streak !== false && !(M.front && !T); // head-on with no target: the round comes at the camera (no streak)
      const end = T || [p0[0] + d[0] * 2600, p0[1] + d[1] * 2600];
      if (stk && a <= fl) {
        const u = clamp(a / fl, 0, 1), hd = Math.min(1, u * 1.05 + 0.08), tl = Math.max(0, hd - 0.42), P = (v) => [p0[0] + (end[0] - p0[0]) * v, p0[1] + (end[1] - p0[1]) * v];
        const dd = `M${fx(P(tl)[0])},${fx(P(tl)[1])} L${fx(P(hd)[0])},${fx(P(hd)[1])}`;
        E.trO.setAttribute("d", dd); E.trI.setAttribute("d", dd); E.trO.setAttribute("stroke-width", fx(3.6 * S0)); E.trI.setAttribute("stroke-width", fx(1.5 * S0)); E.trO.setAttribute("opacity", 0.9); E.trI.setAttribute("opacity", 1);
      } else { E.trO.setAttribute("opacity", 0); E.trI.setAttribute("opacity", 0); }
      if (stk && a > fl * 0.5 && a < fl + 0.6) { E.trail.setAttribute("d", `M${fx(p0[0])},${fx(p0[1])} L${fx(end[0])},${fx(end[1])}`); E.trail.setAttribute("stroke-width", fx(1.6 * S0)); E.trail.setAttribute("opacity", (0.5 * clamp(1 - (a - fl) / 0.6, 0, 1)).toFixed(3)); }
      else E.trail.setAttribute("opacity", 0);
    }
    OBJ.main_gun = { make: (g, o) => makeMainGun(g, o), draw: (E, o, t, on, S) => drawMainGun(E, o, t, on, S) };
    { const gm = OBJ.gunfire.make, gd = OBJ.gunfire.draw; OBJ.gunfire = { ...OBJ.gunfire, make: (g, o) => (o.weapon === "main" ? makeMainGun(g, o) : gm(g, o)), draw: (E, o, t, on, S) => (o.weapon === "main" ? drawMainGun(E, o, t, on, S) : gd(E, o, t, on, S)) }; }

    // ---- OBJ he_burst: { x, y (the ground where it lands), at, size? (1 = fireball ≈ 2.3 m at that depth; px = 120 × scale),
    //   r? (kill radius px along the ground, 1.15 × fireball), r2? (knock-down radius, 2.1 ×), flat? (2.2: depth weighs that much
    //   more), crowds?: false | [crowd indices], debris?, smoke? (s, 6), scorch? (true), shake?: true | amp, flash?: true, seed? }
    // Sorted with the actors at its ground y (the dead in front of it stay in front of the fireball); the scorch lies on the ground.
    const burstR = (S, o) => (o.size ?? 1) * 120 * (o.s || scaleAt(S.plate, o.y));
    function makeBurst(g, o) {
      const S = o._stage, R = burstR(S, o), E = { g, R }, id = gid("b"), defs = el("defs", {}, g), r = rng(hash("he" + (o.seed ?? 0) + (o.x | 0) + (o.y | 0)));
      const dst = grad(defs, id + "d", [[0, "#c8b38c", 0.9], [0.6, "#b49e78", 0.55], [1, "#a38e69", 0]]);
      E.scorchG = el("g", {}, S && S.back ? S.back : g);
      const sc = grad(el("defs", {}, E.scorchG), id + "c", [[0, "#17130f", 1], [0.55, "#221c17", 0.85], [0.8, "#2c2520", 0.5], [1, "#3a312a", 0]]);
      E.scorch = el("ellipse", { cx: o.x, cy: o.y, rx: fx(R * 0.85), ry: fx(R * 0.2), fill: sc, opacity: 0 }, E.scorchG);
      E.low = Array.from({ length: 7 }, (_, i) => ({ c: el("ellipse", { fill: dst, opacity: 0 }, g), dx: (i - 3) * 0.32 + (r() - 0.5) * 0.2, w: 0.8 + r() * 0.5 }));
      E.subG = el("g", {}, g);
      E.x = { x: o.x, y: o.y - R * 0.45, at: o.at ?? 0, size: R, debris: o.debris ?? 7, ring: true, smoke: o.smoke ?? 4.5, seed: o.seed ?? 0, front: false, _stage: S };
      E.X = OBJ.explosion.make(E.subG, E.x);
      E.ring = Array.from({ length: 18 }, (_, i) => ({ c: el("circle", { fill: dst, opacity: 0 }, g), ph: (i / 18) * Math.PI * 2 + r() * 0.3, w: 0.7 + r() * 0.6 }));
      E.soil = Array.from({ length: 16 }, () => ({ c: el("path", { d: "M-1,-0.7 L0.9,-1 L1.1,0.6 L-0.8,0.9 Z", fill: "#3e3226", stroke: INK, "stroke-width": 0.2, opacity: 0 }, g), vx: (r() - 0.5) * 2.6, vy: 1.2 + r() * 1.8, sz: 3 + r() * 5, sp: (r() - 0.5) * 900, land: (r() - 0.3) * 0.25 }));
      E.spray = el("path", { fill: "none", stroke: "#4a3b2c", "stroke-linecap": "round", opacity: 0 }, g);
      o._z = o.y;
      return E;
    }
    function drawHeBurst(E, o, t, on) { // own name: a block-level drawBurst replaced the debris-burst helper above (sloppy-mode hoisting)
      const a = t - (o.at ?? 0), R = E.R, x = o.x, y = o.y;
      E.scorch.setAttribute("opacity", on && o.scorch !== false && a > 0.04 ? (0.95 * Math.min(1, (a - 0.04) / 0.15)).toFixed(3) : 0);
      o._z = o.z ?? y;
      OBJ.explosion.draw(E.X, E.x, t, on);
      const live = on && a >= 0;
      E.low.forEach((L, i) => { const b = a - 0.08 - i * 0.03, lf = o.smoke ?? 6; if (!live || b < 0 || b > lf) return L.c.setAttribute("opacity", 0); const e = 1 - Math.exp(-b * 2.2), rx = R * L.w * (0.5 + 1.1 * e); L.c.setAttribute("cx", fx(x + L.dx * R * (1 + 1.6 * e) + 12 * b)); L.c.setAttribute("cy", fx(y - R * 0.12 * (0.5 + e))); L.c.setAttribute("rx", fx(rx)); L.c.setAttribute("ry", fx(rx * 0.36)); L.c.setAttribute("opacity", (0.6 * Math.min(1, b / 0.12) * Math.pow(1 - b / lf, 1.1)).toFixed(3)); });
      E.ring.forEach((P, i) => { if (!live || a > 3.2) return P.c.setAttribute("opacity", 0); const e = 1 - Math.exp(-a * 3.6), rho = R * (0.35 + 1.9 * e); P.c.setAttribute("cx", fx(x + Math.cos(P.ph) * rho + 8 * a)); P.c.setAttribute("cy", fx(y + Math.sin(P.ph) * rho * 0.22 - R * 0.1 * e)); P.c.setAttribute("r", fx(R * P.w * (0.16 + 0.26 * Math.sqrt(a)))); P.c.setAttribute("opacity", (0.7 * Math.min(1, a / 0.05) * Math.pow(1 - a / 3.2, 1.2)).toFixed(3)); });
      const k = R / 150, g = 2400 * k;
      E.soil.forEach((D) => { if (!live || a > 2.4) return D.c.setAttribute("opacity", 0); const vx = D.vx * 380 * k, vy = D.vy * 520 * k, tl = (2 * vy) / g, b = Math.min(a, tl); const px = x + vx * b, py = y - R * 0.2 - vy * b + 0.5 * g * b * b + (a > tl ? D.land * R * 0.2 : 0); D.c.setAttribute("transform", `translate(${fx(px)},${fx(Math.min(py, y + D.land * R * 0.2))}) rotate(${fx(D.sp * b)}) scale(${fx(D.sz * k * 1.6)})`); D.c.setAttribute("opacity", a > 1.8 ? ((2.4 - a) / 0.6).toFixed(3) : 1); });
      if (live && a > 0.05 && a < 0.5) { let d = ""; for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (i - 2.5) * 0.3, L = R * (0.6 + 0.9 * Math.sin(Math.min(1, (a - 0.05) / 0.3) * Math.PI / 2)) * (0.7 + 0.3 * hsh(i, 3)), L0 = L * Math.max(0, (a - 0.15) / 0.35); d += `M${fx(x + Math.cos(an) * L0 * 0.5)},${fx(y - R * 0.2 + Math.sin(an) * L0)} L${fx(x + Math.cos(an) * L * 0.5)},${fx(y - R * 0.2 + Math.sin(an) * L)} `; } E.spray.setAttribute("d", d); E.spray.setAttribute("stroke-width", fx(2.6 * k)); E.spray.setAttribute("opacity", (0.85 * (1 - a / 0.5)).toFixed(3)); }
      else E.spray.setAttribute("opacity", 0);
    }
    OBJ.he_burst = { make: (g, o) => makeBurst(g, o), draw: (E, o, t, on) => drawHeBurst(E, o, t, on) };

    // ---- per-member crowd events (C._e25ev[i] = sorted [{ t (crowd clock), kind: kill|knock|crush, … }]; drawCrowd asks C._e25)
    const addEv = (C, i, e) => { (C._e25ev[i] ||= []).push(e); };
    const zJ0 = (z) => joints(z ? POSE.z_stand() : POSE.stand());
    const faceOf = (m, cs) => (cs.mv && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.phased && cs.P.face !== undefined ? phaseFace(cs.P, cs.x, m.face) : cs.dir || m.face);
    const SHUT = { eyes: "closed", mouth: "none", noBlink: true };
    function groundPuff(F, show, tau, w) {
      if (!F._d25) F._d25 = el("ellipse", { cx: 0, cy: 0, fill: "#cdbf9e" }, F.g);
      if (!show || tau < 0 || tau > 0.8) return F._d25.setAttribute("opacity", 0);
      F._d25.setAttribute("cx", fx(w || 0)); F._d25.setAttribute("rx", fx(12 + 30 * tau)); F._d25.setAttribute("ry", fx(3 + 7 * tau)); F._d25.setAttribute("cy", fx(-2 - 7 * tau)); F._d25.setAttribute("opacity", (0.6 * (1 - tau / 0.8)).toFixed(3));
    }
    // r6 (owner 2026-11-03: "crushed bodies poke out at the track ends"): the x extent of a pose (figure units, face 1), and a clip
    // that cuts a crushed body away inside the tank's ground footprint (x0..x1, from ytop down; stage px) — set in the member's own
    // units (its transform is translate + scale only), so a head or feet never show under the raised idler / sprocket while the
    // hull covers the rest; outside the footprint (in front of the nose, behind the tail) the body shows
    const spanX = (J) => { let a = 1e9, b = -1e9; const P = (q) => { if (q) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); } }; [J.hip, J.neck, J.sh].forEach(P); ["knee", "foot", "toe", "elbow", "hand"].forEach((k) => (J[k] || []).forEach(P)); if (J.head && J.head.c) { a = Math.min(a, J.head.c[0] - 11); b = Math.max(b, J.head.c[0] + 11); } return [a - 3, b + 3]; };
    function footClip(F, x0, x1, ytop) {
      const g = F.g, tr = g.getAttribute("transform") || ""; let tx = 0, ty = 0, sx = 1, sy = 1, ok = true;
      tr.replace(/(translate|scale|rotate|matrix|skewX|skewY)\(([^)]*)\)/g, (_, k, a) => { const v = a.split(/[\s,]+/).filter(Boolean).map(Number); if (k === "translate") { tx += sx * v[0]; ty += sy * (v[1] || 0); } else if (k === "scale") { sx *= v[0]; sy *= v.length > 1 ? v[1] : v[0]; } else ok = false; return ""; });
      if (!ok || !sx || !sy || !isFinite(tx + ty + x0 + x1 + ytop)) { g.removeAttribute("clip-path"); return; }
      if (!F._cp25) { F._cp25 = gid("cp"); const cp = el("clipPath", { id: F._cp25 }, el("defs", {}, g)); F._cpp25 = el("path", { "clip-rule": "evenodd" }, cp); }
      const a = (x0 - tx) / sx, b = (x1 - tx) / sx, c = (ytop - ty) / sy, d = (ytop + 1e4 - ty) / sy, B = 1e6;
      F._cpp25.setAttribute("d", `M${-B},${-B} H${B} V${B} H${-B} Z M${fx(Math.min(a, b))},${fx(Math.min(c, d))} H${fx(Math.max(a, b))} V${fx(Math.max(c, d))} H${fx(Math.min(a, b))} Z`);
      g.setAttribute("clip-path", `url(#${F._cp25})`);
    }
    function memberHook(C, m, mi, tz, plate, z) {
      const ev = C._e25ev[mi];
      if (!ev) return null;
      if (m.F._cp25) m.F.g.removeAttribute("clip-path"); // drawCrushed sets it again while it is crushed
      let sh = 0, dx = 0, dy = 0;
      for (const e of ev) {
        if (e.kind === "flat") { drawFlat(C, m, e, plate, z, tz); return true; }
        if (e.kind === "flatDead") { if (e.t0 === undefined) flatDeadAt(C, m, mi, e); if (e.t0 == null || tz < e.t0) return null; drawFlat(C, m, e, plate, z, tz); return true; }
        if (tz < e.t) break;
        const cs = crowdState(C, m, e.t - sh), p0 = [cs.x + dx, cs.y + dy], f0 = faceOf(m, cs), ms = scaleAt(plate, p0[1], p0[0], C.ground) * (C.scale || 1), tau = tz - e.t;
        if (e.kind === "knock") { const D = e.fall + e.sit + e.rise; if (tau < D) { drawKnock(m, e, tau, p0, f0, ms, z); return true; } sh += D; dx += e.px; dy += e.py; continue; }
        if (e.kind === "kill") drawThrown(m, e, tau, p0, f0, ms, z);
        else drawCrushed(C, m, e, tau, p0, f0, ms, z, tz);
        return true;
      }
      if (m.F._d25) m.F._d25.setAttribute("opacity", 0);
      return sh || dx || dy ? { tz: tz - sh, dx, dy } : null;
    }
    // r6: crowd `flat: { lie?: "lie_back"|"lie_side"|"lie_front" (or lies: [per member]), vehicle?: "<tank id>" }` — the dead ALREADY
    // run over (a later shot of a crush): lying flattened (×1.05 / ×0.7) where they stand, eyes closed, still. With `vehicle` a body
    // the tank's footprint still touches stays hidden under it, and shows (dust puff) once the tank has wholly left it.
    // H2-E036 fix pass (motion 13): crowd `crush: { vehicle, dead: true }` — the members ALREADY killed (a fire / a kill wave) where the
    // truck's footprint rolls over the spot they lie on: hidden under it from that moment, then shown flattened (dust puff) once it has
    // left — never driven through as if not there. Resolved at the first draw (the kill times need the shot's objects).
    function flatDeadAt(C, m, mi, e) {
      e.t0 = null; const KL = C.kill ? crowdKills(C, e.mem) : null, Kk = KL && KL[mi]; if (!Kk) return;
      const cs = crowdState(C, m, Kk.t), vo = e.vo, f = vo.face || 1, T1 = e.S.shotDur + 0.5, K = e.K;
      e.x = cs.x; e.y = cs.y; e.face = cs.mv && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.dir || m.face || 1;
      const tc = firstT((t) => { if (crowdClock(C, t) < Kk.t) return false; const [vx, vy] = tractorAt(vo, t), vs = vo.s || scaleAt(e.S.plate, vy, vx), dy = e.y - vy;
        if (dy < -(K.band ?? 60 * vs) || dy > (K.near ?? 10 * vs)) return false;
        return (vx + f * GEO25(vo).nose * vs - (e.x - f * 8 * vs)) * f >= 0 && (e.x - (vx + f * GEO25(vo).tail * vs)) * f >= 0; }, 0, T1);
      if (tc != null) e.t0 = crowdClock(C, tc);
    }
    function drawFlat(C, m, e, plate, z, tz) {
      const cs = e.x != null ? null : crowdState(C, m, 0), x = e.x ?? cs.x, y = e.y ?? cs.y, f0 = e.face || m.face || 1, ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1), J = joints(POSE[e.lie] ? POSE[e.lie]() : POSE.lie_back()); // e.x / e.y / e.face: flatDead (H2-E036)
      const sp = spanX(J), k = f0 * ms * 1.05, b0 = x + Math.min(k * sp[0], k * sp[1]), b1 = x + Math.max(k * sp[0], k * sp[1]);
      const foot = (t) => { const [vx, vy] = tractorAt(e.vo, t), vs = e.vo.s || scaleAt(e.S.plate, vy, M13() ? vx : undefined), hw = (e.vo.view === "front" ? (GEO25(e.vo).truck ? GEO25(e.vo).half : 104) : (GEO25(e.vo).cl ?? 206)) * vs; return { c0: vx - hw, c1: vx + hw, vy, vs, on: vx + hw > b0 - 20 * ms && vx - hw < b1 + 20 * ms }; };
      let F = null; if (e.vo) { F = foot(tz); if (e.tRev === undefined) { e.tRev = null; let was = false; for (let t = 0; t <= e.S.shotDur + 0.5; t += 1 / 60) { const q = foot(t).on; if (was && !q) { e.tRev = t; break; } was = was || q; } } }
      m.cy = F && F.on ? Math.min(y, F.vy - 1) : y;
      draw(m.F, { x, y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", exprOver: SHUT, t: tz, noShadow: false });
      m.F.g.setAttribute("transform", m.F.g.getAttribute("transform") + " scale(1.050,0.700)");
      if (m.F._puff) bodyPuff(m.F, null, -1, false);
      groundPuff(m.F, e.tRev != null, tz - (e.tRev ?? 1e9), (sp[0] + sp[1]) / 2);
      if (F) footClip(m.F, F.on ? Math.min(F.c0, b0 - 20 * ms) : F.c0, F.on ? Math.max(F.c1, b1 + 20 * ms) : F.c1, F.on ? Math.min(F.vy - (GEO25(e.vo).ch ?? 62) * F.vs, y - 50 * ms) : F.vy - (GEO25(e.vo).ch ?? 62) * F.vs);
    }
    // knocked down (the edge of a blast, shoved aside by the hull): driven back, sits down hard, eyes open, scrambles up
    function drawKnock(m, e, tau, p0, f0, ms, z) {
      const u = smooth(clamp(tau / 0.45, 0, 1)), x = p0[0] + e.px * u, y = p0[1] + e.py * u;
      let J;
      if (tau < e.fall + e.sit) J = downJ("sit", tau, zJ0(z), e.fall);
      else { const v = clamp((tau - e.fall - e.sit) / e.rise, 0, 1), A0 = joints(RISE.sit[0]), B = joints(RISE.sit[1]), Cc = joints(POSE.crouch()), Z = zJ0(z); J = v < 0.4 ? blendJ(A0, B, smooth(v / 0.4)) : v < 0.72 ? blendJ(B, Cc, smooth((v - 0.4) / 0.32)) : blendJ(Cc, Z, smooth((v - 0.72) / 0.28)); }
      m.cy = y;
      draw(m.F, { x, y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", t: tau, noShadow: false });
      bodyPuff(m.F, J, tau, e.puff !== false);
      groundPuff(m.F, true, tau - e.fall * 0.7, 0);
    }
    // killed by the HE burst: lifted off the feet and thrown back away from it, tumbling, lands flat, a bounce, lies still
    function drawThrown(m, e, tau, p0, f0, ms, z) {
      const s0 = e.u0, hh = e.h, Dx = (30 + 150 * s0) * ms * (0.8 + 0.4 * hh) * (e.thr ?? 1), H = (20 + 80 * s0) * ms * (0.7 + 0.6 * hh), fl = 0.4 + 0.35 * s0, face = -e.dir;
      const spin = 80 + (s0 > 0.55 ? 360 : 0) + 30 * hh;
      let x, y, J, lift = 0;
      const lie = joints(POSE[e.lie]());
      if (tau < fl) {
        const u = tau / fl, ee = 1 - Math.pow(1 - u, 1.7);
        x = p0[0] + e.dir * Dx * ee; y = p0[1] + e.dy * ee; lift = H * 4 * u * (1 - u);
        const fb = joints({ ...POSE.fall_back(), rot: -spin * ee, pivot: [0, -50] });
        J = u > 0.75 && spin < 200 ? blendJ(fb, lie, smooth((u - 0.75) / 0.25)) : fb;
        if (spin >= 200 && u > 0.8) J = blendJ(fb, lie, smooth((u - 0.8) / 0.2));
      } else {
        const b = tau - fl; x = p0[0] + e.dir * Dx; y = p0[1] + e.dy; lift = b < 0.22 ? Math.sin((b / 0.22) * Math.PI) * 6 * ms * (0.5 + s0) : 0; J = lie;
      }
      m.cy = y;
      draw(m.F, { x, y: y - lift, s: ms, face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.12 ? SHUT : null, t: tau, noShadow: tau < fl });
      bodyPuff(m.F, J, tau, true);
      groundPuff(m.F, true, tau - fl, -10);
    }
    // run over: the hull nose catches it (it folds back / forward under the front), it lies flattened under and behind the tracks
    function drawCrushed(C, m, e, tau, p0, f0, ms, z, tz) {
      const vo = e.vo, S = e.S, tS = e.tc + tau; // shot time (≈ crowd clock past the hit)
      const [vx, vy] = tractorAt(vo, tS), vs = vo.s || scaleAt(S.plate, vy, M13() ? vx : undefined), fT = e.f;
      let x = p0[0], y = p0[1];
      if (e.front) { // head-on: drops below the hull front, then it is under the tank
        const J = downJ("fold", tau, zJ0(z), 0.35);
        // r6: under a TURNING tank (e.foot from block "COAX+TURN"): it is dragged wholly inside the hull's current footprint as it
        // folds (never a head or feet out past the track ends) and cut away under it
        const Ft = e.foot ? e.foot(tS) : null;
        if (Ft) { const sp = spanX(J), k = f0 * ms, lo = Math.min(k * sp[0], k * sp[1]), hi = Math.max(k * sp[0], k * sp[1]), m2 = 8 * ms; let xc = x; if (xc + hi > Ft.x1 - m2) xc = Ft.x1 - m2 - hi; if (xc + lo < Ft.x0 + m2) xc = Ft.x0 + m2 - lo; x = lerp(x, xc, smooth(clamp(tau / 0.35, 0, 1))); }
        m.cy = Math.min(y, vy - 1);
        draw(m.F, { x, y: y + Math.min(1, tau / 0.35) * 6 * ms, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.18 ? SHUT : null, t: tau, noShadow: false });
        bodyPuff(m.F, J, tau, true); groundPuff(m.F, false, -1);
        if (Ft) footClip(m.F, Ft.x0, Ft.x1, Ft.y);
        return;
      }
      // r6: it comes to rest WHOLLY under the hull (its leading end behind the idler) by the time it lies flat — dragged under as
      // it folds — and is cut away inside the track footprint, so it shows only as the sprocket rolls off it, flat behind the tank
      const G25 = GEO25(vo), FOLD = 0.42, CL = G25.cl ?? 206, lieK = e.style === "fwd" ? "lie_front" : e.style === "fold" ? "lie_side" : "lie_back";
      const nose = vx + fT * G25.nose * vs, push = clamp((nose - e.nose0) * fT, 0, 24 * ms);
      if (e.rx == null) {
        const sp = spanX(joints(POSE[lieK]())), k = f0 * ms * 1.05, tR = e.tc + FOLD, [qx, qy] = tractorAt(vo, tR), qs = vo.s || scaleAt(S.plate, qy, M13() ? qx : undefined);
        const x0 = p0[0] + fT * clamp((qx + fT * G25.nose * qs - e.nose0) * fT, 0, 24 * ms), lead = Math.max(fT * (x0 + k * sp[0]), fT * (x0 + k * sp[1])), lim = fT * (qx + fT * (CL - 14) * qs);
        e.rx = x0 - fT * Math.max(0, lead - lim);
        // it shows again only once the rear of the footprint has passed ALL of it (never half out under the sprocket): tR2, with a
        // dust puff round its middle (e.mid, figure units)
        e.bx = [e.rx + Math.min(k * sp[0], k * sp[1]), e.rx + Math.max(k * sp[0], k * sp[1])]; e.mid = (sp[0] + sp[1]) / 2;
        const far = Math.max(fT * e.bx[0], fT * e.bx[1]);
        e.tR2 = firstT((t) => { const w = tractorAt(vo, t), s2 = vo.s || scaleAt(S.plate, w[1], M13() ? w[0] : undefined); return fT * (w[0] - fT * CL * s2) >= far + 4 * ms; }, e.tc, S.shotDur + 0.5);
      }
      x = tau < FOLD ? lerp(p0[0] + fT * push, e.rx, smooth(tau / FOLD)) : e.rx;
      if (y > e.vy0 - 6 * ms) y = lerp(y, e.vy0 - 6 * ms, smooth(clamp(tau / 0.4, 0, 1))); // one in front of the track line is dragged under it
      const J = tau < FOLD ? downJ(e.style, tau, zJ0(z), FOLD) : joints(POSE[lieK]());
      const tail = vx + fT * G25.tail * vs, under = (x - tail) * fT > -10 * ms && (nose - x) * fT > -30 * ms;
      m.cy = under ? Math.min(y, vy - 1) : y;
      draw(m.F, { x, y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.2 ? SHUT : null, t: tau, noShadow: false });
      if (tau > 0.38) { const k = smooth(clamp((tau - 0.38) / 0.25, 0, 1)), tr = m.F.g.getAttribute("transform"); m.F.g.setAttribute("transform", tr + ` scale(${(1 + 0.05 * k).toFixed(3)},${(1 - 0.3 * k).toFixed(3)})`); }
      bodyPuff(m.F, J, tau, true);
      groundPuff(m.F, e.tR2 != null, tS - (e.tR2 ?? 1e9), e.mid);
      { let c0 = vx - CL * vs, c1 = vx + CL * vs, yt = vy - (G25.ch ?? 62) * vs; if (tau >= FOLD && (e.tR2 == null || tS < e.tR2)) { c0 = Math.min(c0, e.bx[0] - 20 * ms); c1 = Math.max(c1, e.bx[1] + 20 * ms); yt = Math.min(yt, y - 50 * ms); } footClip(m.F, c0, c1, yt); }
    }

    // ---- mount: rounds → bursts → crowd kills; crush timing; fences; shake / flash; the tank's recoil + bumps
    function gunMount(S) {
      const st = S.shot.stage;
      const fxAdd = (k, v) => { st.fx = st.fx || {}; (st.fx[k] = st.fx[k] || []).push(v); };
      // 1) main gun rounds: recoil / rock on the tank, a burst object per round with a target
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (!isMainGun(o)) continue;
        const vo = objById(S, o.vehicle); if (!vo) continue;
        for (const rd of roundsOf(o)) {
          const yaw = keyAt(vo.turret, rd.t, 0);
          (vo._g25 ||= []).push({ t: rd.t, c: Math.cos(yaw * D2R), amp: o.rock ?? 3 });
          if (o.shake) fxAdd("shake", [rd.t, 0.3, (typeof o.shake === "number" ? o.shake : 7) * 0.7]);
          if (o.flash) fxAdd("flash", [rd.t, 0.1, "#fff3d0", 0.3]);
          if (rd.target && o.burst !== false) {
            const bo = { type: "he_burst", x: rd.target[0], y: rd.target[1], at: rd.tb, shake: o.shake, flash: o.flash, seed: (o.seed ?? 0) + rd.t, ...(typeof o.burst === "object" ? o.burst : {}), _auto: true };
            bo._stage = S; const g = el("g", {}, null);
            S.objs.push({ o: bo, g, E: OBJ.he_burst.make(g, bo, `${S.shot.id}hb${S.objs.length}`), sortable: true });
          }
        }
      }
      // 2) bursts and explosions with `kill` → crowd events (thrown / knocked)
      const blasts = [];
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "he_burst" && o.layer !== "back" && o.front !== true) ob.sortable = true; // sorted with the actors at its ground y
        if (o.type === "he_burst") { const R = burstR(S, o); blasts.push({ x: o.x, y: o.y, t: o.at ?? 0, r: o.r ?? R * 1.15, r2: o.r2 ?? R * 2.1, flat: o.flat ?? 2.2, crowds: o.crowds, thr: o.throw ?? 1, dir: o.dir }); if (o.shake) fxAdd("shake", [o.at ?? 0, 0.5, typeof o.shake === "number" ? o.shake : 9]); if (o.flash) fxAdd("flash", [o.at ?? 0, 0.14, "#fff3d0", 0.35]); }
        else if (o.type === "explosion" && o.kill) { const R = o.size ?? 160, K = o.kill === true ? {} : o.kill; blasts.push({ x: o.x, y: K.y ?? o.y + R * 0.45, t: o.at ?? 0, r: K.r ?? R * 1.1, r2: K.r2 ?? R * 2, flat: K.flat ?? 2.2, crowds: K.crowds, thr: K.throw ?? 1, dir: K.dir }); }
      }
      S.crowds.forEach((cw, ci) => {
        const C = cw.C, mem = cw.m; if (C.kind === "animal") return;
        C._e25ev = C._e25ev || [];
        if (C.flat) { const Fk = C.flat === true ? {} : C.flat, vf = Fk.vehicle ? objById(S, Fk.vehicle) : null; mem.forEach((m, i) => addEv(C, i, { kind: "flat", t: -1e9, lie: (Fk.lies && Fk.lies[i % Fk.lies.length]) || Fk.lie || "lie_back", vo: vf, S })); return; }
        for (const B of blasts) {
          if (B.crowds === false || (Array.isArray(B.crowds) && !B.crowds.includes(ci))) continue;
          const tz = crowdClock(C, B.t);
          mem.forEach((m, i) => {
            const p = crowdState(C, m, tz), d = Math.hypot(p.x - B.x, (p.y - B.y) * B.flat), hh = hsh(i, ci + 7);
            if (d >= B.r2) return;
            const dir = B.dir || (Math.abs(p.x - B.x) < B.r * 0.12 ? (hh < 0.5 ? -1 : 1) : Math.sign(p.x - B.x)), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1);
            if (d < B.r) addEv(C, i, { kind: "kill", t: tz + (d / B.r2) * 0.06, dir, u0: 1 - d / B.r, h: hh, thr: B.thr ?? 1, dy: (p.y - B.y) * 0.25 * (1 - d / B.r), lie: hh < 0.6 ? "lie_back" : "lie_side" });
            else { const u = 1 - (d - B.r) / (B.r2 - B.r); addEv(C, i, { kind: "knock", t: tz + (d / B.r2) * 0.08, fall: 0.6, sit: 1.0 + 1.4 * hh, rise: 1.1, px: dir * (14 + 30 * u) * ms, py: (p.y - B.y) * 0.08 }); }
          });
        }
        // 3) run over: C.crush = { vehicle, band? (px of ground depth the hull covers behind its track line; 60 × scale), near? (px in
        //    front of it, 10 × scale), shove? (px either side: knocked aside, 40 × scale), bump? (deg, 0.9) }
        const K = C.crush; if (!K) return;
        const vo = objById(S, K.vehicle || K); if (!vo) return;
        const front = vo.view === "front", f = vo.face || 1, T1 = S.shotDur + 0.5;
        const deadK = K.dead && M13() && !front && C.kill ? (C.kill.fire ? [C.kill] : [].concat(C.kill)) : null; // H2-E036 fix pass: crush.dead (flatDeadAt)
        mem.forEach((m, i) => {
          if (deadK) { addEv(C, i, { kind: "flatDead", t: -1e9, vo, S, K, mem, lie: hsh(i, ci + 5) < 0.5 ? "lie_back" : "lie_side" }); return; }
          const pos = (t) => crowdState(C, m, crowdClock(C, t)), V = (t) => { const [x, y] = tractorAt(vo, t); return { x, y, s: vo.s || scaleAt(S.plate, y, M13() ? x : undefined) }; };
          const inBand = (t) => { const p = pos(t), v = V(t), dy = p.y - v.y; if (front) { const ax = Math.abs(p.x - v.x); return ax < GEO25(vo).half * 0.95 * v.s ? 2 : ax < GEO25(vo).half * 0.95 * v.s + (K.shove ?? 40 * v.s) ? 1 : 0; } const tw = VEH[vo.kind] && VEH[vo.kind].twoW, band = K.band ?? (tw ? 14 : 60) * v.s, near = K.near ?? (tw ? 8 : 10) * v.s, sh = K.shove ?? (tw ? 30 : 40) * v.s; return dy >= -band && dy <= near ? 2 : dy >= -band - sh && dy <= near + sh ? 1 : 0; };
          const reached = (t) => { const p = pos(t), v = V(t); if (front) return v.y >= p.y - 3 * v.s && v.y <= p.y + 60 * v.s; return (v.x + f * GEO25(vo).nose * v.s - (p.x - f * 8 * v.s)) * f >= 0 && (p.x - (v.x + f * GEO25(vo).tail * v.s)) * f >= 0; };
          const tc = firstT((t) => reached(t) && inBand(t) > 0, 0, T1); if (tc == null) return;
          const kind = inBand(tc), p = pos(tc), v = V(tc), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), hh = hsh(i, ci + 3);
          if (kind === 1) { const out = front ? Math.sign(p.x - v.x) : 0; addEv(C, i, { kind: "knock", t: crowdClock(C, tc), fall: 0.5, sit: 0.9 + 1.2 * hh, rise: 1.1, px: front ? out * (24 + 16 * hh) * ms : f * (22 + 18 * hh) * ms, py: front ? 10 * ms : (p.y - v.y > 0 ? 34 : -14) * ms }); return; }
          if (VEH[vo.kind] && VEH[vo.kind].twoW) { // motion 27 fix: a two-wheeler never runs a body flat — it is flung aside off the bike's line (fast)
            // or knocked down and gets up (slow: a bicycle, a walking pace); the machine wobbles at the hit (tw27Dyn reads vo._h27)
            const w1 = V(tc + 0.04), w0 = V(tc - 0.04), spd = Math.hypot(w1.x - w0.x, w1.y - w0.y) / 0.08 / Math.max(0.05, v.s), side = front ? Math.sign(p.x - v.x) || (hh < 0.5 ? -1 : 1) : Math.sign(p.y - v.y) || (hh < 0.5 ? -1 : 1);
            (vo._h27 ||= []).push({ t: tc, sd: side, amp: clamp(spd / 260, 0.35, 1.2) });
            if (spd < (K.throwAt ?? 140)) { addEv(C, i, { kind: "knock", t: crowdClock(C, tc), fall: 0.45, sit: 1.0 + 1.2 * hh, rise: 1.1, px: front ? side * (26 + 14 * hh) * ms : f * (26 + 20 * hh) * ms, py: front ? 12 * ms : side * (18 + 12 * hh) * ms }); return; }
            const u0 = clamp(0.12 + spd / 900, 0.2, 0.45); // a light machine: a short low fling (a truck's blast-sized throw read as a cannon shot)
            addEv(C, i, { kind: "kill", t: crowdClock(C, tc), dir: front ? side : f, u0, h: hh, thr: front ? 0.7 : 0.9, dy: front ? 18 * ms : side * (26 + 26 * hh) * ms, lie: hh < 0.5 ? "lie_back" : "lie_side" });
            return;
          }
          const cs = crowdState(C, m, crowdClock(C, tc)), fm = faceOf(m, cs);
          const e = { kind: "crush", t: crowdClock(C, tc), tc, vo, S, f, front, nose0: v.x + f * GEO25(vo).nose * v.s, vy0: v.y, style: hh < 0.3 ? "fold" : fm === -f ? "back" : "fwd" };
          if (!front) {
            const at = (q) => firstT((t) => { const w = V(t); return (w.x + f * q * w.s - p.x) * f >= 0; }, tc, T1);
            e.tRear = at(GEO25(vo).tail + 10); const tw = at(GEO25(vo).wf), tr = at(GEO25(vo).wr), amp = (K.bump ?? 0.9) * (0.75 + 0.5 * hh);
            if (tw != null) (vo._b25 ||= []).push({ t: tw, sg: -1, amp }); if (tr != null) (vo._b25 ||= []).push({ t: tr, sg: 1, amp: amp * 0.8 });
          }
          addEv(C, i, e);
        });
      });
      S.crowds.forEach((cw) => { const C = cw.C; if (C._e25ev && C._e25ev.some(Boolean)) { C._e25ev.forEach((L) => L && L.sort((a, b) => a.t - b.t)); C._e25 = memberHook; } });
      // 4) fences flattened by the tank: fence { crush: { vehicle, dur? (0.5) } }
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "fence" || !o.crush) continue;
        const vo = objById(S, o.crush.vehicle || o.crush); if (!vo) continue;
        const front = vo.view === "front", f = vo.face || 1, a = o.from, b = o.to, fxm = (a[0] + b[0]) / 2, fym = Math.max(a[1], b[1]);
        const tc = firstT((t) => { const [x, y] = tractorAt(vo, t), s = vo.s || scaleAt(S.plate, y, M13() ? x : undefined); return front ? y >= fym - 2 * s : (x + f * GEO25(vo).nose * s - Math.min(a[0], b[0]) * (f > 0 ? 1 : 0) - Math.max(a[0], b[0]) * (f > 0 ? 0 : 1)) * f >= 0; }, 0, S.shotDur + 0.5);
        if (tc == null) continue;
        const du = o.crush.dur ?? 0.5;
        o.lean = [[tc - 0.01, 0], [tc + 0.12, 0.3]]; o.fall = [[tc + 0.1, 0], [tc + 0.1 + du, 1]];
        if (front) o.dir = 1; else o.fallX = f;
        o._crushT = tc; o._crushV = vo; void fxm;
      }
    }
    HOOKS.onMount("e025_gun", { post: gunMount });
    if (H2_E025) H2_E025._g25 = { memberHook, hsh, firstT, rockAt }; // for block "H2-E025 COAX+TURN"
    // a flattened fence lies under the tank: sorted behind it from the moment the nose reaches it
    { const d0 = OBJ.fence.draw; OBJ.fence.draw = (E, o, t, on, S) => { const r = d0(E, o, t, on, S); if (o._crushV && t >= o._crushT) { const vy = tractorAt(o._crushV, t)[1]; o._z = Math.min(o._z, vy - 2); } return r; }; }
  }
  // ==== H2-E025 GUN END
  // ==== H2-E025 COAX+TURN BEGIN
  // ================================================================ H2-E025 owner fix (2026-11-03): the tank's COAXIAL machine gun
  // and the tank TURNING between side view and front view. Guide: H2_SHOT_GUIDE "Coax MG + turning (H2-E025 fix)". Opt-in only:
  // a tank without `coax` / a coax gunfire / `turn` draws exactly as before. Hooks: VEH.tank._k (tank block), H2_E025._g25 (GUN
  // block), the vehicle ride code passes t to seatFor(o, sk, t).
  //   coax     a 7.62 mm machine gun in the mantlet beside the 120 mm gun (a short barrel stub over the main tube, moving with
  //            `turret` / `elev`); `gunfire { vehicle, weapon: "coax", bursts | shots, target?: "<actor>" | [x, y], targets? }`
  //            fires from it: flash, tracers, brass thrown out of the turret side onto the deck; an actor target takes a bullet
  //            hit (kill by default; `hit` adds fields, e.g. down: "drape"); [x, y] targets kick up ground spurts by themselves.
  //   turn     tank key `turn: [[t, "side"|"front"], …]` — between two keys with different views the hull swings round: the side
  //            drawing squashes toward the hull centre and shears into depth while the front drawing grows in (cross-fade), the
  //            tracks run, dust at the track ends, a slight rock; riders move between their side and front seats; crowd `crush`
  //            on a turning tank uses its turning footprint (members under it fold and lie under the hull).
  //   DOWN.drape  a kill fall that ends bent double over something waist-high (the sandbags), still.
  {
    const T = VEH.tank, K = T && T._k, G = H2_E025 && H2_E025._g25;
    if (K && G) {
      const { TK, tankPt, makeFront, drawFront, FRONT_SEATS, FRONT_RIM, fMuzzleY } = K;
      const W = 206, L = 430, CX = { x0: 22, x1: 64, y: -8.5 }, CF = [-15, -114]; // coax: gun-local stub; front-view port
      let NT = 0;
      const kids = (n) => Array.from((n && (n.children || n.childNodes)) || []), lastKid = (n) => { const k = kids(n); return k[k.length - 1] || null; };
      const sib = (n, d) => { const k = kids(n.parentNode), i = k.indexOf(n); return i < 0 ? null : k[i + d] || null; };
      FIRE.coax = { gap: 0.075, flash: 0.045, size: 0.85, brass: [2.4, 0.9], recoil: { lean: 0, ht: 0, dur: 0.05 }, smoke: 0.3, tracerEvery: 2 };
      DOWN.drape = [[{ lean: 34, bob: 6, ht: 20, legs: [{ a: 18, k: 24 }, { a: -14, k: 16 }], arms: [{ a: 60, e: 30 }, { a: 40, e: 40 }] }, 0.1],
        [{ lean: 70, bob: 4, ht: 26, legs: [{ a: 10, k: 8 }, { a: -8, k: 6 }], arms: [{ a: 40, e: 10 }, { a: 24, e: 16 }] }, 0.4],
        [{ lean: 96, bob: 2, ht: 34, legs: [{ a: 8, k: 2 }, { a: -6, k: 4 }], arms: [{ a: 14, e: 8 }, { a: 4, e: 14 }] }, 0.8]];
      const kdOf = (o) => o.turnDepth ?? 0.29;
      const shOf = (o) => o.turnShear ?? 0.1; // the drawings' shear into depth while turning (kept small: a bigger one sinks the nose) // screen-y px of ground depth per unit (the side view's 60-unit band over the 206-unit width)
      // ---- the turn: phi (deg) 0 = side view, 90 = front view
      const turnKeys = (o) => o._tk || (o._tk = (o.turn || []).map(([t, v]) => [+t, v === "front" ? 1 : 0]).sort((a, b) => a[0] - b[0]));
      function phiAt(o, t) {
        const Kk = turnKeys(o);
        if (!Kk.length) return o.view === "front" ? 90 : 0;
        if (t < Kk[0][0]) return Kk[0][1] * 90;
        let v = Kk[0][1];
        for (let i = 0; i < Kk.length; i++) if (t >= Kk[i][0]) { const n = Kk[i + 1]; if (n && t < n[0] && n[1] !== Kk[i][1]) return 90 * lerp(Kk[i][1], n[1], smooth(seg(t, Kk[i][0], n[0]))); v = Kk[i][1]; }
        return v * 90;
      }
      // the active turn now: { u (0..1), a (s since it ended; null while turning), dir } or null
      function turnNow(o, t) {
        const Kk = turnKeys(o);
        for (let i = 0; i + 1 < Kk.length; i++) { const a = Kk[i], b = Kk[i + 1]; if (a[1] === b[1]) continue; if (t >= a[0] && t < b[0]) return { u: (t - a[0]) / (b[0] - a[0]), dur: b[0] - a[0] }; if (t >= b[0] && t < b[0] + 1.4) return { u: 1, a: t - b[0], dur: b[0] - a[0] }; }
        return null;
      }
      const turnRock = (o, t) => { const n = o.turn ? turnNow(o, t) : null; if (!n) return 0; const A = o.turnRock ?? 1; return n.a == null ? A * 0.9 * Math.sin(Math.PI * n.u) * Math.sin(2 * Math.PI * 1.6 * n.u) : -A * 1.1 * Math.exp(-n.a * 3.2) * Math.sin(2 * Math.PI * 1.3 * n.a); };
      const trackTravel = (o, t) => (o.turn ? (phiAt(o, t) * D2R) * (W / 2) * 1.6 : 0); // pivot turn: the tracks run against each other
      // r6 (owner 2026-11-03: "two tanks on top of each other mid-turn"): ONE drawing at a time. The outgoing view squashes to a
      // narrow width (side ×0.4 ≈ 172 units, sheared into depth), the views SWAP in one frame at phi = turnSwap (52°) when both
      // are the same narrow width, under a dust burst from the pivoting tracks, and the incoming view expands (front ×0.84 → 1).
      const PHS = (o) => o.turnSwap ?? 52;
      const sxS = (o, ph) => 1 - 0.6 * (1 - Math.cos(clamp(ph / PHS(o), 0, 1) * Math.PI / 2)); // side drawing x-scale
      const sxF = (o, ph) => 0.84 + 0.16 * Math.sin(clamp((ph - PHS(o)) / (90 - PHS(o)), 0, 1) * Math.PI / 2); // front drawing x-scale
      // the swap times (s) of every turn: the burst peaks there
      const swapTimes = (o) => o._tsw || (o._tsw = (() => {
        const Kk = turnKeys(o), out = [];
        for (let i = 0; i + 1 < Kk.length; i++) { const a = Kk[i], b = Kk[i + 1]; if (a[1] === b[1]) continue; const goal = b[1] ? PHS(o) / 90 : 1 - PHS(o) / 90; let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (smooth(m) < goal) lo = m; else hi = m; } out.push(a[0] + (b[0] - a[0]) * (lo + hi) / 2); }
        return out;
      })());
      // riders: a quick blend across the swap (≈ 2 frames)
      const frontW = (o, ph) => smooth(clamp((ph - PHS(o) + 4) / 8, 0, 1));
      // a seat (rig units) on the turning tank: its place on the squashed side drawing (sheared) blended into its place on the
      // front drawing (sheared) across the swap
      function turnSeat(o, sk, t) {
        const ph = phiAt(o, t), p = ph * D2R, c = Math.cos(p), s = Math.sin(p), kd = shOf(o), w = frontW(o, ph), a = sxS(o, ph), b = sxF(o, ph);
        const Sd = T.seats[sk] || T.seats.hatch, F = FRONT_SEATS[sk] || [Sd[0] * 0.1, Sd[1]];
        return [lerp(Sd[0] * a, F[0] * b, w), lerp(Sd[1] + Sd[0] * s * kd, F[1] - F[0] * c * kd, w)];
      }

      // ---- make: coax stub (+ front port), the front drawing for a turning tank
      const mk0 = T.make, mt0 = T.makeTop, dr0 = T.draw, rk0 = T.rock, ga0 = T.gunAt, sf0 = T.seatFor, rc0 = T.riderCut;
      const tones = (o) => { const col = o.color || "#5b6340"; return { col, dk: shadeHex(col, 0.72), dk2: shadeHex(col, 0.55), lt: shadeHex(col, 1.18) }; };
      const painters = (par) => [(d, fill, w, p2) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, p2 || par), (d, stroke, w, p2) => el("path", { d, fill: "none", stroke, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, p2 || par)];
      const coaxPort = (par, dk2) => { const g = el("g", { opacity: 0 }, par); el("circle", { cx: CF[0], cy: CF[1], r: 3.6, fill: dk2, stroke: INK, "stroke-width": 1.6 }, g); el("circle", { cx: CF[0], cy: CF[1], r: 1.7, fill: "#0c0d0b" }, g); return g; };
      T.make = function (V, o, P) {
        if (o.turn) { delete o.view; o._tk = null; }
        const r = mk0.call(this, V, o, P), C = tones(o);
        if (o.view === "front") V.coaxF = coaxPort(V.body, C.dk2);
        else if (V.gun) { // the coax stub: over the main tube, out of the mantlet face (the mantlet hides its root)
          const g = (V.coax = el("g", { opacity: 0 }, null)), mant = lastKid(V.gun);
          el("path", { d: `M${CX.x0},${CX.y - 2.2} L${CX.x1 - 4},${CX.y - 1.8} L${CX.x1 - 4},${CX.y + 1.8} L${CX.x0},${CX.y + 2.2} Z`, fill: "#2b2e31", stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }, g);
          el("path", { d: `M${CX.x1 - 5},${CX.y - 2.6} L${CX.x1},${CX.y - 2.6} L${CX.x1},${CX.y + 2.6} L${CX.x1 - 5},${CX.y + 2.6} Z`, fill: "#1c1e20", stroke: INK, "stroke-width": 1.2 }, g);
          el("path", { d: `M${CX.x0 + 4},${CX.y - 0.6} L${CX.x1 - 7},${CX.y - 0.5}`, fill: "none", stroke: "#5a5f63", "stroke-width": 0.9 }, g);
          if (mant && mant !== V.tube) V.gun.insertBefore(g, mant); else V.gun.appendChild(g);
        }
        if (o.turn) {
          V.sh0 = sib(V.body, -1);
          V.sideG = el("g", {}, null); V.body.parentNode.insertBefore(V.sideG, V.body); V.sideG.appendChild(V.body);
          V.frontG = el("g", {}, null); { const nx = sib(V.sideG, 1); if (nx) V.sideG.parentNode.insertBefore(V.frontG, nx); else V.sideG.parentNode.appendChild(V.frontG); }
          V.F = { body: el("g", {}, V.frontG), g: V.frontG };
          const [P2, Ln2] = painters(V.F.body);
          makeFront(V.F, o, C.col, C.dk, C.dk2, C.lt, P2, Ln2);
          V.coaxF = coaxPort(V.F.body, C.dk2);
          // pivot dust at the track ends (unsquashed)
          const fid = "tkt" + String(o.id || "t").replace(/[^a-zA-Z0-9_-]/g, "") + ++NT, gd = el("g", {}, null);
          V.frontG.parentNode.insertBefore(gd, V.frontG);
          const fl = el("filter", { id: fid, x: "-60%", y: "-60%", width: "220%", height: "220%" }, el("defs", {}, gd)); el("feGaussianBlur", { stdDeviation: 4 }, fl);
          const soft = el("g", { filter: `url(#${fid})` }, gd);
          V.tdust = Array.from({ length: 16 }, () => el("circle", { fill: "#b9ad95", opacity: 0 }, soft));
          // r6: the swap burst — in FRONT of both drawings (over the tracks and lower hull) at the one-frame swap
          const fb = fid + "b", flb = el("filter", { id: fb, x: "-80%", y: "-150%", width: "260%", height: "400%" }, el("defs", {}, gd)); el("feGaussianBlur", { stdDeviation: 9 }, flb);
          const gb = (V.tbG = el("g", { filter: `url(#${fb})`, opacity: 0 }, null)); { const nx = sib(V.frontG, 1); if (nx) V.frontG.parentNode.insertBefore(gb, nx); else V.frontG.parentNode.appendChild(gb); }
          V.tburst = Array.from({ length: 11 }, (_, i) => ({ c: el("ellipse", { fill: i % 2 ? "#b5a688" : "#a8987b" }, gb), h1: G.hsh(i, 41), h2: G.hsh(i, 43), h3: G.hsh(i, 47) }));
        }
        return r;
      };
      T.makeTop = function (V, o) {
        const n0 = kids(V.g).length, r = mt0 ? mt0.call(this, V, o) : undefined;
        if (V.sideG && kids(V.g).length > n0) V.sideG.appendChild(lastKid(V.g)); // mud lip / dust / start smoke squash with the side drawing
        return r;
      };
      T.draw = function (V, o, t, k) {
        const r = dr0.call(this, V, o, t, k);
        const on = !!(o.coax || o._coax);
        if (V.coax) V.coax.setAttribute("opacity", on ? 1 : 0);
        if (V.coaxF) V.coaxF.setAttribute("opacity", on ? 1 : 0);
        if (!V.sideG) return r;
        const p = phiAt(o, t) * D2R, c = Math.cos(p), s = Math.sin(p), kd = kdOf(o), sh = shOf(o), ph = p / D2R;
        const fr = ph >= PHS(o), xa = sxS(o, ph), xb = sxF(o, ph), af = fr ? 1 : 0; // r6: ONE drawing at a time (swap in one frame)
        V.sideG.setAttribute("transform", `matrix(${xa.toFixed(4)},${(s * sh).toFixed(4)},0,1,0,0)`);
        V.sideG.setAttribute("opacity", fr ? 0 : 1); V.sideG.style && (V.sideG.style.display = fr ? "none" : "");
        V.frontG.setAttribute("transform", `matrix(${xb.toFixed(4)},${(-c * sh).toFixed(4)},0,1,0,0)`);
        V.frontG.setAttribute("opacity", fr ? 1 : 0); V.frontG.style && (V.frontG.style.display = fr ? "" : "none");
        if (V.sh0 && V.sh0.setAttribute) V.sh0.setAttribute("rx", (0.52 * (fr ? W * xb : L * xa)).toFixed(1));
        // tracks: the belt and wheels also run for the turn; the front view's links too
        const [x, y] = tractorAt(o, t), d = ((x - o.x) * (o.face || 1)) / k.s + ((y - o.y) / k.s) / kd * s, tr = trackTravel(o, t), dd = d + tr;
        if (V.tw) V.tw.forEach((w) => w.sp.setAttribute("transform", `rotate(${(dd / w.r / D2R).toFixed(2)})`));
        [V.belt2, V.belt3].forEach((q) => q && q.setAttribute("stroke-dashoffset", (-dd).toFixed(2)));
        if (af > 0.002) {
          drawFront(V.F, o, t, k);
          V.F.body.setAttribute("transform", `translate(0,${(k.vib || 0).toFixed(2)})`);
          const fo = (y - o.y) / k.s * 3 + tr; V.F.fl.forEach((q) => q.setAttribute("stroke-dashoffset", (-fo).toFixed(2)));
        }
        // pivot dust at both track ends while the hull swings (and while it moves in front view)
        const n = turnNow(o, t), sp = n ? (n.a == null ? Math.sin(Math.PI * Math.min(1, n.u * 1.15)) : Math.max(0, 1 - n.a / 0.9) * 0.5) : 0, ext = fr ? W / 2 * xb : L / 2 * xa;
        V.tdust.forEach((q, i) => {
          const side = i % 2 ? 1 : -1, u = (t * 1.1 + i / 16) % 1, k3 = i % 4, x0 = k3 === 3 ? (((i * 37) % 100) / 100 - 0.5) * ext * 1.6 : side * ext * (0.8 + 0.08 * k3);
          q.setAttribute("cx", (x0 + (k3 === 3 ? 0 : side) * u * 60).toFixed(1)); q.setAttribute("cy", (-6 - u * 40).toFixed(1));
          q.setAttribute("r", (12 + u * 44).toFixed(1)); q.setAttribute("opacity", o.dust === false ? 0 : ((0.5 + 0.25 * Math.exp(-Math.pow((ph - PHS(o)) / 12, 2))) * sp * (1 - u)).toFixed(3));
        });
        // r6: the swap burst — a thick wash of dust over the tracks + lower hull, up over ~0.12 s before the swap, thinning over 0.5 s after
        if (V.tburst) {
          let dt = 1e9; for (const ts of swapTimes(o)) if (Math.abs(t - ts) < Math.abs(dt)) dt = t - ts;
          const I = o.dust === false ? 0 : dt < -0.1 || dt > 0.32 ? 0 : dt < 0 ? smooth(1 + dt / 0.1) : 1 - smooth(dt / 0.32), g = Math.max(0, dt + 0.1);
          V.tbG.setAttribute("opacity", (0.8 * I).toFixed(3)); V.tbG.style && (V.tbG.style.display = I > 0 ? "" : "none"); // one soft cloud (opaque blobs, group alpha: no scallops)
          if (I > 0) V.tburst.forEach((B, i) => { // even = big billows thrown up at the two track ends, odd = a low band along the ground
            const hw = 86 + 60 * g, end = i % 2 === 0, sd = (i >> 1) % 2 ? 1 : -1, r = end ? 30 + 18 * B.h3 + 46 * g : 20 + 12 * B.h3 + 30 * g;
            B.c.setAttribute("cx", (end ? sd * (hw * (0.82 + 0.2 * B.h1) + g * 40) : (i / (V.tburst.length - 1) - 0.5) * 1.7 * hw + (B.h1 - 0.5) * 16).toFixed(1));
            B.c.setAttribute("cy", (end ? -22 - 30 * B.h2 - g * 46 : -6 - 10 * B.h2 - g * 10).toFixed(1));
            B.c.setAttribute("rx", r.toFixed(1)); B.c.setAttribute("ry", (r * (end ? 0.8 : 0.5)).toFixed(1));
          });
        }
        return r;
      };
      T.rock = (o, t) => (rk0 ? rk0(o, t) : 0) + (o.turn ? turnRock(o, t) : 0);
      T.seatFor = (o, sk, t) => (o.turn ? turnSeat(o, sk, t ?? 0) : sf0 ? sf0(o, sk, t) : null);
      T.riderCut = (o, sk, t) => {
        if (!o.turn) return rc0 ? rc0(o, sk, t) : null;
        const ph = phiAt(o, t);
        if (ph < 8) return null;
        const sp = turnSeat(o, sk, t), w = frontW(o, ph), fr = ph >= PHS(o);
        if (!FRONT_SEATS[sk] && sk) return fr ? { y: -2000 } : { y: sp[1] + 60 }; // deck / glacis: hidden behind the turret once it faces you
        const off = sk === "driver" ? lerp(-85, -73, w) : lerp(-48, -50, w);
        return { y: sp[1] + off, holes: ph > 75 ? [[0, fMuzzleY(o, t), 10.4]] : [], pose: fr ? (sk === "driver" ? "stand_front" : FRONT_RIM) : undefined };
      };

      // ---- the coax as a mounted weapon (gunfire { vehicle, weapon: "coax" })
      function coaxAt(o, t, S) {
        const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, ph = o.turn ? phiAt(o, t) : o.view === "front" ? 90 : 0;
        if (ph >= (o.turn ? PHS(o) : 45)) { // head-on: the port on the mantlet; the burst comes at the camera (aim it with a target)
          const P = (q) => [x + f * q[0] * s, y + q[1] * s];
          return { p: P(CF), eject: P([CF[0] + 30, -104]), grip: P(CF), ang: 90, k: s, f, floor: y };
        }
        const yaw = keyAt(o.turret, t, 0), c = Math.cos(yaw * D2R), sx = K.turretSx(o, t), gk = (Math.abs(c) < 0.1 ? Math.sign(c || 1) * 0.1 : c) / sx, r = keyAt(o.elev, t, -3) * D2R;
        const at = (q) => tankPt(o, t, S, [TK.gp[0] + q[0] * gk * Math.cos(r) - q[1] * Math.sin(r), TK.gp[1] + q[0] * gk * Math.sin(r) + q[1] * Math.cos(r)], true);
        const p = at([CX.x1, CX.y]), p0 = at([CX.x1 - 20, CX.y]);
        return { p: p.slice(0, 2), eject: tankPt(o, t, S, [72, -112], true).slice(0, 2), grip: p0.slice(0, 2), ang: Math.atan2(p[1] - p0[1], p[0] - p0[0]) / D2R, k: p[2], f: p[3], floor: tankPt(o, t, S, [72, -101]).slice(0, 2)[1] };
      }
      T.gunAt = (o, t, S, weapon) => (weapon === "coax" ? coaxAt(o, t, S) : ga0(o, t, S, weapon));
      { const gm = OBJ.gunfire.make; OBJ.gunfire = { ...OBJ.gunfire, make: (g, o) => { if (o.weapon === "coax" && !o.kind) o.kind = "coax"; return gm(g, o); } }; }

      // ---- mount: coax rounds → hits / ground spurts; crush under a turning tank
      function coaxMount(S) {
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "gunfire" || o.weapon !== "coax" || !o.vehicle) continue;
          const vob = S.objs.find((q) => q.o.id === o.vehicle); if (!vob || vob.o.kind !== "tank") continue;
          const vo = vob.o; vo._coax = true;
          if (o.target == null && !o.targets) continue;
          const ts = shotTimes(o), tg = (o._tg = gunTargets(o)), dead = new Set(), spurts = [];
          ts.forEach((Tm, i) => {
            const g = tg[i]; if (g == null) return;
            const M = coaxAt(vo, Tm, S), B = typeof g === "string" ? S.actors[g] : null;
            let tx, ty;
            if (B) { const [bx, by] = posBefore(B, Tm), hb = (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1), fb = faceBefore(B, Tm), q = bodyPt(joints(poseOf(poseBefore(B, Tm))), o.pt || "head"); tx = bx + fb * q[0] * hb; ty = by + q[1] * hb; }
            else if (Array.isArray(g)) [tx, ty] = g; else return;
            const fly = Math.max(0.02, (Math.hypot(tx - M.p[0], ty - M.p[1]) - 60) / 5200);
            if (B) {
              if (o.hit === false || dead.has(g) || B._shotDead) return;
              const kill = o.kill !== false; if (kill) { dead.add(g); B._shotDead = true; }
              (B.do ||= []).push({ t: Tm + fly, hit: { kind: "bullet", weight: kill ? "kill" : "light", pt: o.pt || "head", down: kill ? "back" : false, dir: Math.sign(tx - M.p[0]) || 1, stop: kill, fx: false, ...(o.hit || {}) } });
              B.do.sort((a, b) => a.t - b.t);
            } else if (o.spurts !== false) spurts.push({ x: tx, y: ty, t: Tm + fly });
          });
          spurts.forEach((q, j) => { const bo = { type: "bullet_hit", x: q.x, y: q.y, at: q.t, kind: o.spurtKind || "ground", _stage: S }; const g = el("g", {}, S.front); S.objs.push({ o: bo, g, E: OBJ.bullet_hit.make(g, bo, `${S.shot.id}cx${j}`), sortable: false }); });
        }
      }
      // r6: the turning hull's ground footprint on screen now (the drawing on show: squashed side ±206 or front ±104 units; from 62
      // units above the track line down) — a body crushed under it is dragged inside it and cut away there (block GUN drawCrushed)
      const turnFoot = (vo, S) => (t) => { const [x, y] = tractorAt(vo, t), s = vo.s || scaleAt(S.plate, y, M13() ? x : undefined), ph = phiAt(vo, t), hw = ph >= PHS(vo) ? 104 * sxF(vo, ph) : 206 * sxS(vo, ph); return { x0: x - hw * s, x1: x + hw * s, y: y - 62 * s }; };
      function turnCrushMount(S, stash) {
        for (const { C, ci, mem, K: Kc } of stash) {
          const vo = (S.objs.find((q) => q.o.id === (Kc.vehicle || Kc)) || {}).o; if (!vo) continue;
          C._e25ev = C._e25ev || [];
          const kd = kdOf(vo), f = vo.face || 1, T1 = S.shotDur + 0.5, mar = Kc.shove ?? 40;
          const V = (t) => { const [x, y] = tractorAt(vo, t), s = vo.s || scaleAt(S.plate, y, M13() ? x : undefined), p = phiAt(vo, t) * D2R; return { x, y, s, c: Math.cos(p), n: Math.sin(p) }; };
          const where = (P, v) => { const cy = v.y - (W / 2 * v.c + L / 2 * v.n) * kd * v.s, dx = (P.x - v.x) / v.s, dd = (P.y - cy) / (kd * v.s), al = dx * f * v.c + dd * v.n, ac = -dx * f * v.n + dd * v.c; return Math.abs(al) <= L / 2 - (Kc.deep ?? 60) && Math.abs(ac) <= W / 2 - 10 ? 2 : Math.abs(al) <= L / 2 + mar && Math.abs(ac) <= W / 2 + mar ? 1 : 0; };
          mem.forEach((m, i) => {
            const pos = (t) => crowdState(C, m, crowdClock(C, t));
            const tc = G.firstT((t) => where(pos(t), V(t)) > 0, 0, T1); if (tc == null) return;
            const p = pos(tc), v = V(tc), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), hh = G.hsh(i, ci + 3);
            const t2 = G.firstT((t) => where(pos(t), V(t)) === 2, tc, Math.min(T1, tc + 0.45));
            if (t2 == null) { const out = Math.sign(p.x - v.x) || 1; (C._e25ev[i] ||= []).push({ kind: "knock", t: crowdClock(C, tc), fall: 0.5, sit: 0.9 + 1.2 * hh, rise: 1.1, px: out * (24 + 16 * hh) * ms, py: 8 * ms }); return; }
            const pc = pos(t2), vc = V(t2);
            (C._e25ev[i] ||= []).push({ kind: "crush", t: crowdClock(C, t2), tc: t2, vo, S, f, front: true, nose0: vc.x, vy0: vc.y, style: "fold", foot: turnFoot(vo, S) });
            (vo._b25 ||= []).push({ t: t2 + 0.05, sg: -1, amp: (Kc.bump ?? 0.9) * (0.75 + 0.5 * hh) }); void pc;
          });
          if (C._e25ev.some(Boolean)) { C._e25ev.forEach((Lq) => Lq && Lq.sort((a, b) => a.t - b.t)); C._e25 = G.memberHook; }
        }
      }
      HOOKS.onMount("e025_coaxTurn", {
        pre: (S) => {
          const stash = [];
          S.crowds.forEach((cw, ci) => { const C = cw.C, Kc = C.crush; if (!Kc || C.kind === "animal") return; const vo = (S.objs.find((q) => q.o.id === (Kc.vehicle || Kc)) || {}).o; if (vo && vo.kind === "tank" && vo.turn) { stash.push({ C, ci, mem: cw.m, K: Kc }); delete C.crush; } });
          S._e25stash = stash;
        },
        post: (S) => {
          coaxMount(S);
          turnCrushMount(S, S._e25stash || []);
          delete S._e25stash;
        },
      });
    }
  }
  // ==== H2-E025 COAX+TURN END