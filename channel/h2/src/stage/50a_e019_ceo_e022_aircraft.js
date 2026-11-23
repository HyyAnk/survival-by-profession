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
