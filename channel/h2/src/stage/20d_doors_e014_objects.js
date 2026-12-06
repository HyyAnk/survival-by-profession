  // ---------------------------------------------------------------- hinged doors and gates (engine pass 2026-10-21, stage px)
  // object { type:"hinge", kind: "door"|"steel"|"field_gate"|"bars", x, y (hinge foot), w, h, side: 1 (opens to the right of
  //   the hinge) | -1, open:[[t, 0..1]] (0 shut, 1 swung ~85° open), toward?: true (swings toward the camera: the free edge
  //   grows), color?, shake?:[[t,dur,amp]], z? } — sorted with the actors at z = y (people walk in front / behind it).
  // ---------------------------------------------------------------- H2-E013 (bus driver): mirrors on posts, sun glints, ladders
  // mirror = a round bus crossview mirror bolted to a post: { type: "mirror", x, y (the post foot on the ground), h? (mount height
  //   in figure units, default 120; ≈ 90 = face height of one of the dead beating at its own face), post?: "lamp" | "barrier" |
  //   "pillar" | "none" (the plate paints the post), s?, face? (1 = the bracket sticks out and the mirror turns to the right),
  //   turn? (0 = face-on to the camera … 0.6; default 0.3), swing?: [[t, deg]] (it swings on its bracket), shake?: [[t0, t1]]
  //   (rattling under blows), flash?: [[t0, t1]] (a sun glint star on its face), tape?: true (blue tape round the bracket),
  //   reflect?: true (a faint blurred grey-green dead head inside the face), z? } — sorted with the actors at its foot y.
  // ---------------------------------------------------------------- H2-E014 objects: hand siren, scope cart
  // "hand_siren" = a big old round hand-cranked air-raid siren on a short iron tripod (rig units, a person = 100: drum Ø ≈ 0.7 m
  //   centred 80 units up, the crank hub at [12, −61] ≈ waist height). { x, y (feet of the stand), s? (px per unit) | scale? (×
  //   the plate size at y, default 1), face? (1 = crank on the right), color? (#4f5a52), crank: [[t0, t1, rate?]] (rev/s, default
  //   1.2: the handle turns, the rotor spins up behind the slots and coasts down ≈ 2.5 s after), rings: true | number (ring size ×,
  //   expanding sound rings both sides of the drum while the rotor runs), ringColor? }. Grip: an actor step `grip: { obj:
  //   "<siren id>", hand?: 1 | 0 | "both" }` puts the hand(s) on the crank knob every frame (the arm turns with it).
  const SIREN = { hub: [12, -61], r: 11, drum: [0, -80], R: 23, h: 24 };
  function sirenSpin(o, t) {
    // crank turns (rev) and the rotor speed 0..1 (follows the crank with lag, coasts down when it stops)
    let rev = 0, v = 0, rot = 0; const dt = 1 / 30;
    for (const [a, b, rate] of o.crank || []) {
      if (t < a) continue; const rr = rate || 1.2;
      rev += rr * (Math.min(t, b) - a);
      const vs = (tt) => (tt <= b ? Math.min(1, (tt - a) / 1.2) : Math.max(0, Math.min(1, (b - a) / 1.2) * (1 - (tt - b) / 2.5)));
      v = Math.max(v, vs(t));
      const end = Math.min(t, b + 2.5); for (let tt = a; tt < end; tt += dt) rot += vs(tt) * Math.min(dt, end - tt) * 7 * (rr / 1.2);
    }
    return { rev, v, rot };
  }
  function sirenGeom(o, t, S) {
    const s = o.s || (S ? scaleAt(S.plate, o.y) : 1) * (o.scale || 1), f = o.face || 1, sp = sirenSpin(o, t), th = sp.rev * 2 * Math.PI + (o.phase || 0);
    const g = [SIREN.hub[0] + SIREN.r * Math.cos(th), SIREN.hub[1] + SIREN.r * Math.sin(th)];
    return { s, f, sp, th, g, grip: [o.x + f * g[0] * s, o.y + g[1] * s] };
  }
  function makeSiren(svg, o, id) {
    const g = el("g", {}, svg), col = o.color || "#4f5a52", dk = shadeHex(col, 0.7), lt = shadeHex(col, 1.25), iron = "#3d4440", rust = "#8a4a2a";
    const P = (d, fill, w, par) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, par || g);
    const bar = (d, c, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); };
    const E = { g };
    // tripod (far leg first), column, gearbox
    bar("M0,-42 L5,-1", shadeHex(iron, 0.75), 2.6);
    bar("M0,-42 L-21,-1 M0,-42 L21,-1", iron, 3.2);
    P("M-25,-2.4 L-17,-2.4 L-17,0 L-25,0 Z M17,-2.4 L25,-2.4 L25,0 L17,0 Z", iron, 1.2);
    bar("M0,-56 L0,-40", iron, 4.4);
    P("M-10,-67 L10,-67 L10,-55 L-10,-55 Z", col, 2);
    el("path", { d: "M-10,-58 L10,-58", stroke: dk, "stroke-width": 1.2 }, g);
    // the drum: dark inside, the rotor vanes moving behind the slots, then the shell with its vertical slots (clip = slots)
    const cid = String(id || "siren").replace(/[^a-zA-Z0-9_-]/g, "") + "sl", defs = el("defs", {}, g), cp = el("clipPath", { id: cid }, defs);
    const [dx, dy] = SIREN.drum, R = SIREN.R, y0 = dy - SIREN.h / 2, y1 = dy + SIREN.h / 2, n = 18;
    let slots = "";
    for (let k = 0; k < n; k++) { const ph = (k + 0.5) * (2 * Math.PI / n); if (Math.cos(ph) < 0.15) continue; const xc = dx + R * Math.sin(ph), w = 3.2 * Math.cos(ph); slots += `M${(xc - w / 2).toFixed(2)},${(y0 + 4).toFixed(1)} L${(xc + w / 2).toFixed(2)},${(y0 + 4).toFixed(1)} L${(xc + w / 2).toFixed(2)},${(y1 - 4).toFixed(1)} L${(xc - w / 2).toFixed(2)},${(y1 - 4).toFixed(1)} Z `; }
    el("path", { d: slots }, cp);
    P(`M${dx - R},${y1} L${dx - R},${y0} L${dx + R},${y0} L${dx + R},${y1} Z`, col, 2.4);
    const inner = el("g", { "clip-path": `url(#${cid})` }, g);
    el("rect", { x: dx - R, y: y0, width: 2 * R, height: SIREN.h, fill: "#141816" }, inner);
    E.vanes = Array.from({ length: 8 }, () => el("rect", { y: y0 + 3, height: SIREN.h - 6, fill: "#9aa29c" }, inner));
    E.blur = el("rect", { x: dx - R, y: y0, width: 2 * R, height: SIREN.h, fill: "#7d857f", opacity: 0 }, inner);
    el("path", { d: slots, fill: "none", stroke: INK, "stroke-width": 0.9 }, g);
    // top band, bottom flange, the domed cap with its knob; shading + rust
    P(`M${dx - R - 1.5},${y0 + 3} L${dx + R + 1.5},${y0 + 3} L${dx + R + 1.5},${y0 - 1} L${dx - R - 1.5},${y0 - 1} Z`, lt, 1.6);
    P(`M${dx - R - 2},${y1 + 2} L${dx + R + 2},${y1 + 2} L${dx + R + 2},${y1 - 2} L${dx - R - 2},${y1 - 2} Z`, lt, 1.6);
    P(`M${dx - R + 1},${y0 - 1} C${dx - R + 3},${y0 - 9} ${dx - 10},${y0 - 12} ${dx},${y0 - 12} C${dx + 10},${y0 - 12} ${dx + R - 3},${y0 - 9} ${dx + R - 1},${y0 - 1} Z`, col, 2.2);
    P(`M${dx - 3},${y0 - 11} L${dx - 2.4},${y0 - 16} L${dx + 2.4},${y0 - 16} L${dx + 3},${y0 - 11} Z`, iron, 1.4);
    el("path", { d: `M${dx + R - 4},${y0 + 1} L${dx + R - 4},${y1 - 1}`, stroke: dk, "stroke-width": 3, opacity: 0.6 }, g);
    el("path", { d: `M${dx - 11},${y0 - 6} C${dx - 5},${y0 - 10} ${dx + 5},${y0 - 10} ${dx + 10},${y0 - 8}`, fill: "none", stroke: lt, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
    for (const [rx, ry, a, b] of [[-14, -86, 2.6, 1.6], [7, -71, 3.2, 1.4], [-6, -99, 2.2, 1.2], [3, -63, 2, 1.2], [-12, -22, 1.6, 2.4], [13, -14, 1.4, 2]]) el("ellipse", { cx: rx, cy: ry, rx: a, ry: b, fill: rust, opacity: 0.75 }, g);
    // the crank: hub on the gearbox side, the arm, the wooden knob (drawn per frame)
    E.arm = [el("path", { fill: "none", stroke: INK, "stroke-width": 5.2, "stroke-linecap": "round" }, g), el("path", { fill: "none", stroke: "#6e767c", "stroke-width": 2.8, "stroke-linecap": "round" }, g)];
    el("circle", { cx: SIREN.hub[0], cy: SIREN.hub[1], r: 3.2, fill: iron, stroke: INK, "stroke-width": 1.4 }, g);
    E.knob = el("ellipse", { rx: 3, ry: 3.6, fill: "#6b4a2f", stroke: INK, "stroke-width": 1.4 }, g);
    if (o.rings) { const rg = el("g", {}, svg); E.rings = OBJ.ringwaves.make(rg, { color: o.ringColor || "#fff3c4" }); }
    return E;
  }
  function drawSiren(E, o, t, on, S) {
    const G = sirenGeom(o, t, S), { s, f, sp, g } = G, f1 = (v) => v.toFixed(2);
    E.g.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
    E.g.setAttribute("opacity", on ? 1 : 0);
    E.arm.forEach((e) => e.setAttribute("d", `M${SIREN.hub[0]},${SIREN.hub[1]} L${f1(g[0])},${f1(g[1])}`));
    E.knob.setAttribute("cx", f1(g[0])); E.knob.setAttribute("cy", f1(g[1]));
    const R = SIREN.R - 2;
    E.vanes.forEach((v, k) => { const ph = sp.rot * 2 * Math.PI + (k * Math.PI) / 4, c = Math.cos(ph), w = 2.6 * Math.max(0.2, Math.abs(c)); v.setAttribute("x", f1(SIREN.drum[0] + R * Math.sin(ph) - w / 2)); v.setAttribute("width", f1(w)); v.setAttribute("opacity", c > 0 ? 1 : 0); });
    E.blur.setAttribute("opacity", (0.75 * smooth(clamp((sp.v - 0.3) / 0.5, 0, 1))).toFixed(3));
    if (E.rings) {
      const sc = (typeof o.rings === "number" ? o.rings : 1) * s * 2.1, [dx, dy] = SIREN.drum;
      OBJ.ringwaves.draw(E.rings, { x: o.x + f * dx * s, y: o.y + dy * s, scale: sc, period: 0.5 + 0.4 * (1 - sp.v) }, t, on && sp.v > 0.15);
      E.rings.arcs.forEach((p) => p.setAttribute("opacity", (+p.getAttribute("opacity") * Math.min(1, sp.v * 1.4)).toFixed(3)));
    }
  }

  // "scope_cart" = a hospital endoscopy tower on four castors (rig units: ≈ 1.75 m = 100 tall; the monitor at the top, screen
  //   32 × 20 units), a processor + light-source box on the shelves, the black scope cable from the light source to `cable: [x, y]`
  //   (stage px; it drops to the floor, loops, runs along the floor — e.g. to the gap under a door). { x, y (castors on the floor),
  //   s? | scale?, face?, feed: "off" | "feet" | "stair" | "landing" | "kitchen", turn?: t (feed "feet": at t the feet turn and run
  //   out of the strip), cable? }. The screen = a round green-tinted endoscope image with a vignette and a slight barrel bend,
  //   moving (swaying feet / heads, scope wobble). screen_only: true = the monitor alone, big, centred on x, y, `w` px wide
  //   (default 960) — a close-up insert of the feed.
  const FEED_W = 160, FEED_H = 100;
  function buildFeed(G, o, id) {
    const kind = o.feed || "off", defs = el("defs", {}, G), uid = String(id || "feed").replace(/[^a-zA-Z0-9_-]/g, "");
    const r = rng(hash("feed" + kind + (o.seed || 0)));
    const sc = el("clipPath", { id: uid + "s" }, defs); el("rect", { x: 0, y: 0, width: FEED_W, height: FEED_H }, sc);
    G = el("g", { "clip-path": `url(#${uid}s)` }, G);
    el("rect", { x: 0, y: 0, width: FEED_W, height: FEED_H, fill: "#050606" }, G);
    if (kind === "off") { el("path", { d: "M18,0 L60,0 L22,100 L0,100 L0,40 Z", fill: "#ffffff", opacity: 0.05 }, G); return () => {}; }
    const cc = el("clipPath", { id: uid + "c" }, defs); el("circle", { cx: 80, cy: 50, r: 62 }, cc);
    const vg = el("radialGradient", { id: uid + "v", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
    for (const [of, a] of [[0.5, 0], [0.8, 0.5], [1, 0.95]]) el("stop", { offset: of, "stop-color": "#000", "stop-opacity": a }, vg);
    const view = el("g", { "clip-path": `url(#${uid}c)` }, G), W = el("g", {}, view);
    const bend = (x, y) => [x, y - (y - 50) * Math.pow((x - 80) / 80, 2) * 0.28]; // barrel bend: off-centre lines bow toward the middle
    const pth = (pts) => pts.map((p, i) => { const q = bend(p[0], p[1]); return `${i ? "L" : "M"}${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join(" ");
    const band = (yTop, yBot, n) => { const a = [], b = []; for (let i = 0; i <= n; i++) { const x = -10 + (180 * i) / n; a.push([x, yTop]); b.push([x, yBot]); } return pth(a.concat(b.reverse())) + " Z"; };
    let upd = () => {};
    if (kind === "feet") {
      // under the door at floor level: the black door bottom, a narrow strip of light, a dozen pairs of grey-green shins + feet
      el("path", { d: band(40, 74, 24), fill: "#eef6d0" }, W);
      el("path", { d: band(66, 74, 24), fill: "#b9c79a" }, W); // the lit floor beyond
      const pairs = Array.from({ length: 12 }, (_, i) => ({ x: 8 + (i + r() * 0.7) * 12.4, z: 0.75 + r() * 0.5, ph: r() * 6.28, fr: 0.7 + r() * 0.6, dir: r() < 0.5 ? 1 : -1, d: r() * 0.5, lean: (r() - 0.5) * 6, sk: el("g", {}, W) }));
      pairs.sort((a, b) => a.z - b.z);
      pairs.forEach((p) => { p.sk.parentNode.appendChild(p.sk); p.legs = [0, 1].map(() => ({ sh: el("path", { fill: "#6f8268", stroke: "#141a12", "stroke-width": 0.9, "stroke-linejoin": "round" }, p.sk), ft: el("path", { fill: "#56644f", stroke: "#1a2018", "stroke-width": 0.9, "stroke-linejoin": "round" }, p.sk) })); });
      el("path", { d: band(-20, 57, 24), fill: "#0a0c0b" }, W); // the door
      el("path", { d: pth(Array.from({ length: 25 }, (_, i) => [-10 + i * 7.5, 57])), fill: "none", stroke: "#2a302c", "stroke-width": 1.4 }, W);
      el("path", { d: band(74, 130, 24), fill: "#151a16" }, W); // our side of the floor
      el("path", { d: band(74, 82, 24), fill: "#3a4636", opacity: 0.7 }, W); // the light spilling onto it
      upd = (t) => {
        pairs.forEach((p, i) => {
          const tt = o.turn != null ? t - (o.turn + p.d * 0.6) : -1, gone = tt > 0, dir = gone ? 1 : p.dir;
          const run = gone ? Math.pow(tt, 1.6) * 120 + tt * 30 : 0, k = p.z * (gone ? Math.max(0.6, 1 - tt * 0.3) : 1);
          const fy = 73 - (1 - p.z) * 6;
          p.legs.forEach((L, j) => {
            const sw = gone ? Math.sin(tt * 14 + j * Math.PI) * 5 : Math.sin(t * p.fr * 2.2 + p.ph + j * 0.9) * 1.6, bx = p.x + run + (j ? 3.6 : -1.2) * k + sw * k * 0.4;
            const lift = gone ? Math.max(0, Math.sin(tt * 14 + j * Math.PI)) * 3 * k : Math.max(0, Math.sin(t * p.fr * 1.3 + p.ph + j * Math.PI)) * 0.8;
            const top = [bx - sw * k * 1.6 + p.lean, 30], an = [bx, fy - 4 * k - lift];
            L.sh.setAttribute("d", pth([[top[0] - 1.5 * k, top[1]], [top[0] + 1.5 * k, top[1]], [an[0] + 1.3 * k, an[1]], [an[0] - 1.3 * k, an[1]]]) + " Z");
            L.ft.setAttribute("d", pth([[an[0] - 1.6 * k * dir, an[1] - 0.6], [an[0] + 1.4 * k * dir, an[1] - 0.4], [an[0] + 3.4 * k * dir, an[1] + 1.8 * k], [an[0] + 5.6 * k * dir, an[1] + 2.6 * k], [an[0] + 6.4 * k * dir, an[1] + 3.4 * k], [an[0] + 6 * k * dir, an[1] + 4 * k], [an[0] - 1.6 * k * dir, an[1] + 4 * k], [an[0] - 2.4 * k * dir, an[1] + 2.6 * k]]) + " Z");
          });
        });
      };
    } else if (kind === "stair") {
      // looking up a dark stairwell: flights zig-zagging away, each landing packed with dead heads and shoulders
      el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#0b0f0d" }, W);
      el("path", { d: pth([[-10, 100], [40, 70], [120, 70], [60, 44], [96, 44], [74, 30], [84, 30]]), fill: "none", stroke: "#3c4a40", "stroke-width": 2.2 }, W);
      el("path", { d: pth([[170, 96], [128, 72], [36, 72], [92, 46], [64, 46], [86, 32], [76, 32]]), fill: "none", stroke: "#2c3830", "stroke-width": 1.6 }, W);
      const rows = [[30, 3.4, 11, 0.35], [46, 5.6, 9, 0.55], [72, 9, 7, 0.9]], heads = [];
      for (const [ry, hr, n, lit] of rows) for (let i = 0; i < n; i++) {
        const x = 80 + (i - (n - 1) / 2) * hr * 2.3 + (r() - 0.5) * hr, y = ry + (r() - 0.5) * hr * 0.8, hg = el("g", {}, W);
        el("path", { d: `M${x - hr * 1.6},${y + hr * 3} C${x - hr * 1.5},${y + hr * 1.3} ${x + hr * 1.5},${y + hr * 1.3} ${x + hr * 1.6},${y + hr * 3} Z`, fill: shadeHex("#2c3530", 0.6 + lit * 0.5), stroke: "#060807", "stroke-width": 0.8 }, hg);
        el("circle", { cx: x, cy: y, r: hr, fill: shadeHex("#7d8f74", 0.45 + lit * 0.6), stroke: "#060807", "stroke-width": 0.8 }, hg);
        if (r() < 0.7) for (const ex of [-0.35, 0.35]) el("circle", { cx: x + ex * hr, cy: y - hr * 0.1, r: Math.max(0.35, hr * 0.12), fill: "#060807" }, hg);
        heads.push({ g: hg, ph: r() * 6.28, a: hr * 0.12 });
      }
      upd = (t) => heads.forEach((h) => h.g.setAttribute("transform", `translate(${(Math.sin(t * 1.3 + h.ph) * h.a * 3).toFixed(2)},${(Math.sin(t * 2.1 + h.ph) * h.a).toFixed(2)})`));
    } else if (kind === "landing") {
      // a dim landing: back wall, floor in perspective, the stair rail; two dead standing, swaying
      el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#1a211c" }, W);
      el("path", { d: pth([[-10, 66], [170, 66], [170, 110], [-10, 110]]) + " Z", fill: "#2f3a31" }, W);
      el("path", { d: pth([[30, 66], [0, 100]]) + " " + pth([[130, 66], [160, 100]]) + " " + pth([[-10, 66], [170, 66]]), fill: "none", stroke: "#45524a", "stroke-width": 1.2 }, W);
      el("path", { d: pth([[112, 40], [170, 70]]) + " " + pth([[120, 40], [120, 66]]), fill: "none", stroke: "#52605a", "stroke-width": 2 }, W);
      const dead = [[62, 68, 1], [96, 70, 1.12]].map(([x, y, k], i) => { const dg = el("g", {}, W);
        el("path", { d: `M${x},${y - 34 * k} L${x},${y - 14 * k} M${x},${y - 14 * k} L${x - 4 * k},${y} M${x},${y - 14 * k} L${x + 4 * k},${y} M${x},${y - 29 * k} L${x + 11 * k},${y - 27 * k} M${x},${y - 29 * k} L${x + 10 * k},${y - 24 * k}`, fill: "none", stroke: "#070908", "stroke-width": 2.4 * k, "stroke-linecap": "round" }, dg);
        el("circle", { cx: x + 1 * k, cy: y - 40 * k, r: 6.4 * k, fill: "#8a9c80", stroke: "#070908", "stroke-width": 1.4 * k }, dg);
        for (const ex of [1.6, 4.4]) el("circle", { cx: x + ex * k, cy: y - 41 * k, r: 0.8 * k, fill: "#070908" }, dg);
        return { g: dg, x, y, ph: i * 2.1 }; });
      upd = (t) => dead.forEach((d) => d.g.setAttribute("transform", `rotate(${(Math.sin(t * 1.1 + d.ph) * 3).toFixed(2)},${d.x},${d.y})`));
    } else if (kind === "kitchen") {
      // a ward kitchen floor: tiles in perspective, base cupboards, the fridge corner, a cup on its side
      el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#27302a" }, W);
      el("path", { d: pth([[-10, 46], [170, 46], [170, 110], [-10, 110]]) + " Z", fill: "#8e9a8a" }, W);
      let tl = ""; for (let i = -6; i <= 6; i++) tl += pth([[80 + i * 9, 46], [80 + i * 30, 104]]) + " "; for (const y of [52, 60, 71, 86]) tl += pth([[-10, y], [170, y]]) + " ";
      el("path", { d: tl, fill: "none", stroke: "#5d6a5c", "stroke-width": 0.9 }, W);
      el("path", { d: pth([[-10, 10], [44, 18], [44, 50], [-10, 58]]) + " Z", fill: "#c9cfc4", stroke: "#2a302c", "stroke-width": 1 }, W);
      el("path", { d: pth([[14, 14], [14, 54]]) + " " + pth([[30, 16], [30, 52]]), fill: "none", stroke: "#6d776c", "stroke-width": 1 }, W);
      el("path", { d: pth([[126, 6], [170, 0], [170, 60], [126, 50]]) + " Z", fill: "#dfe3dc", stroke: "#2a302c", "stroke-width": 1 }, W);
      el("path", { d: "M90,74 L100,70 L104,78 L94,82 Z", fill: "#f0efe8", stroke: "#2a302c", "stroke-width": 0.8 }, W);
      el("ellipse", { cx: 104, cy: 74, rx: 2, ry: 4, fill: "#d8d6cc", stroke: "#2a302c", "stroke-width": 0.8, transform: "rotate(-24,104,74)" }, W);
    }
    // the endoscope look: green tint, a hot centre, the round vignette, a thin bright rim; a faint flicker band
    el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#3fbf6a", opacity: 0.22, style: "mix-blend-mode:multiply" }, view);
    el("rect", { x: 0, y: 0, width: 160, height: 100, fill: "#9dffb0", opacity: 0.08 }, view);
    el("circle", { cx: 80, cy: 50, r: 62, fill: `url(#${uid}v)` }, view);
    el("circle", { cx: 80, cy: 50, r: 61.6, fill: "none", stroke: "#b9f0c4", "stroke-width": 0.7, opacity: 0.35 }, G);
    const fl = el("rect", { x: 0, width: 160, height: 1.6, fill: "#d8ffe0", opacity: 0 }, view);
    return (t) => {
      upd(t);
      W.setAttribute("transform", `translate(${(Math.sin(t * 0.9) * 1.2 + Math.sin(t * 2.3) * 0.4).toFixed(2)},${(Math.sin(t * 1.3 + 1) * 0.8).toFixed(2)})`);
      const u = (t * 0.37) % 1; fl.setAttribute("y", (u * 110 - 5).toFixed(1)); fl.setAttribute("opacity", (0.07 + 0.04 * Math.sin(t * 31)).toFixed(3));
    };
  }
  function makeScopeCart(svg, o, id) {
    const E = { g: el("g", {}, svg) };
    const P = (d, fill, w, par) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 1.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, par || E.g);
    if (o.screen_only) {
      // the monitor alone, big: a dark bezel round the 16:10 screen
      E.mon = el("g", {}, svg);
      P("M-6,-6 L166,-6 Q172,-6 172,0 L172,100 Q172,106 166,106 L-6,106 Q-12,106 -12,100 L-12,0 Q-12,-6 -6,-6 Z", "#2b2f33", 1.6, E.mon);
      E.upd = buildFeed(el("g", {}, E.mon), o, id);
      P("M150,101.6 L156,101.6", "none", 1, E.mon).setAttribute("stroke", "#5aa86a");
      return E;
    }
    E.cable = [el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg), el("path", { fill: "none", stroke: "#26292c", "stroke-linecap": "round", "stroke-linejoin": "round" }, svg)];
    const c = el("g", {}, E.g), body = "#e3e6e2", post = "#c9cfd4";
    // far castors, base, near castors
    for (const x of [-11, 15]) { P(`M${x},-7 L${x},-4`, "none", 1.4, c); el("circle", { cx: x, cy: -2.6, r: 2.6, fill: "#3a3f44", stroke: INK, "stroke-width": 1.2 }, c); }
    P("M-19,-11 L19,-11 L19,-6 L-19,-6 Z", body, 1.6, c);
    for (const x of [-15, 13]) { P(`M${x},-7 L${x},-4 L${x - 1.6},-4`, "none", 1.4, c); el("circle", { cx: x - 1.6, cy: -2.6, r: 2.6, fill: "#2b2f33", stroke: INK, "stroke-width": 1.2 }, c); el("circle", { cx: x - 1.6, cy: -2.6, r: 0.9, fill: "#9aa1a7" }, c); }
    // the two posts, shelves, boxes, the keyboard tray, the monitor
    for (const x of [-15, 13]) P(`M${x - 1.4},-74 L${x + 1.4},-74 L${x + 1.4},-11 L${x - 1.4},-11 Z`, post, 1.2, c);
    P("M-17,-30 L17,-30 L17,-14 L-17,-14 Z", body, 1.6, c);
    el("circle", { cx: 9, cy: -22, r: 3.4, fill: "#2b2f33", stroke: INK, "stroke-width": 1 }, c);
    el("circle", { cx: 9, cy: -22, r: 1.4, fill: "#e9f6ff" }, c);
    el("path", { d: "M-13,-20 L-3,-20", stroke: "#9aa1a7", "stroke-width": 2.2, "stroke-linecap": "round" }, c);
    P("M-17,-48 L17,-48 L17,-34 L-17,-34 Z", body, 1.6, c);
    P("M-13,-45 L-1,-45 L-1,-39 L-13,-39 Z", "#1f3a2a", 0.8, c);
    for (const x of [4, 8, 12]) el("circle", { cx: x, cy: -41, r: 1, fill: x === 4 ? "#5ad07a" : "#9aa1a7" }, c);
    P("M-18,-58 L20,-58 L20,-55 L-18,-55 Z", "#cfd3d6", 1.2, c);
    P("M-13,-61 L13,-61 L15,-58 L-15,-58 Z", "#3a3f44", 1, c);
    // the scope itself hung on a hook on the post: the control head and a coil of its tube
    P("M15,-70 L19,-70", "none", 1.6, c);
    el("ellipse", { cx: 20, cy: -60, rx: 4.4, ry: 8, fill: "none", stroke: INK, "stroke-width": 2.4 }, c); el("ellipse", { cx: 20, cy: -60, rx: 4.4, ry: 8, fill: "none", stroke: "#26292c", "stroke-width": 1.2 }, c);
    P("M17,-74 L21,-74 L22,-66 L18,-66 Z", "#3a3f44", 1, c);
    P("M-2,-78 L2,-78 L2,-74 L-2,-74 Z", "#3a3f44", 1, c);
    P("M-18,-102 L18,-102 L18,-78 L-18,-78 Z", "#2b2f33", 1.6, c);
    const f = o.face || 1;
    E.screen = el("g", { transform: f < 0 ? "translate(16,-100) scale(-0.2,0.2)" : "translate(-16,-100) scale(0.2,0.2)" }, c);
    E.upd = buildFeed(E.screen, o, id);
    return E;
  }
  function drawScopeCart(E, o, t, on, S) {
    if (o.screen_only) {
      const w = o.w || 960, k = w / FEED_W;
      E.mon.setAttribute("transform", `translate(${(o.x - w / 2).toFixed(1)},${(o.y - (FEED_H * k) / 2).toFixed(1)}) scale(${k.toFixed(4)})`);
      E.mon.setAttribute("opacity", on ? 1 : 0); E.g.setAttribute("opacity", 0);
      if (on) E.upd(t);
      return;
    }
    const s = o.s || scaleAt(S.plate, o.y) * (o.scale || 1), f = o.face || 1;
    E.g.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
    E.g.setAttribute("opacity", on ? 1 : 0);
    if (on) E.upd(t);
    const show = on && o.cable;
    E.cable.forEach((p, i) => { p.setAttribute("opacity", show ? 1 : 0); p.setAttribute("stroke-width", ((i ? 1.3 : 2.9) * s).toFixed(2)); });
    if (!show) return;
    // light-source port → down to the floor → one loop → along the floor to the end point
    const px = o.x + f * 9 * s, py = o.y - 22 * s, [ex, ey] = o.cable, fy = o.y - 0.8 * s, dir = Math.sign(ex - px) || f, lx = px + dir * 26 * s, lr = 7 * s;
    const d = `M${px.toFixed(1)},${py.toFixed(1)} C${(px + dir * 8 * s).toFixed(1)},${(py + 4 * s).toFixed(1)} ${(px + dir * 8 * s).toFixed(1)},${fy.toFixed(1)} ${(px + dir * 16 * s).toFixed(1)},${fy.toFixed(1)}`
      + ` L${lx.toFixed(1)},${fy.toFixed(1)} C${(lx + dir * lr * 1.4).toFixed(1)},${fy.toFixed(1)} ${(lx + dir * lr * 1.4).toFixed(1)},${(fy - lr * 1.6).toFixed(1)} ${lx.toFixed(1)},${(fy - lr * 1.6).toFixed(1)} C${(lx - dir * lr * 1.2).toFixed(1)},${(fy - lr * 1.6).toFixed(1)} ${(lx - dir * lr * 0.8).toFixed(1)},${(fy - 0.4 * s).toFixed(1)} ${(lx + dir * lr * 0.4).toFixed(1)},${(fy - 0.2 * s).toFixed(1)}`
      + ` C${((lx + ex) / 2).toFixed(1)},${(fy + 1.2 * s).toFixed(1)} ${((lx + ex) / 2).toFixed(1)},${(ey + 0.6 * s).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
    E.cable.forEach((p) => p.setAttribute("d", d));
  }

  function makeMirror(svg, o, id) {
    const G = el("g", {}, svg), post = o.post || "lamp", h = o.h ?? 120, turn = clamp(o.turn ?? 0.3, 0, 0.7);
    const line = (d, w, c) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); };
    let px = 0;
    if (post === "lamp") { line("M0,0 L0,-300 C0,-316 20,-320 36,-316", 5, "#6c747a"); el("path", { d: "M30,-320 L52,-315 L50,-307 L32,-310 Z", fill: "#3a3f44", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, G); px = 3.6; }
    else if (post === "barrier") { const top = Math.max(104, h + 12); el("path", { d: `M-7,0 L7,0 L6,${-top} L-6,${-top} Z`, fill: "#c9cdd0", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, G); el("path", { d: `M-10,${-top} L10,${-top} L10,${-top - 20} L-10,${-top - 20} Z`, fill: "#5a5f64", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, G); px = 7; }
    else if (post === "pillar") { el("path", { d: `M-18,0 L18,0 L18,${-(h + 90)} L-18,${-(h + 90)} Z`, fill: "#b9b6ad", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, G); px = 18; }
    const SG = el("g", {}, G), C = [px + 24, -h], rx = 13 * (1 - turn), ry = 13, depth = 1.2 + 5 * turn;
    // the bracket: a clamp on the post and a short black arm out to the back of the disc
    el("path", { d: `M${px - 1},${-h - 6} L${px + 4},${-h - 6} L${px + 4},${-h + 8} L${px - 1},${-h + 8} Z`, fill: "#2b2f33", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, SG);
    const arm = `M${px + 3},${-h + 2} L${px + 12},${-h + 1} L${C[0] - depth - rx * 0.4},${-h}`;
    el("path", { d: arm, fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, SG);
    el("path", { d: arm, fill: "none", stroke: "#2b2f33", "stroke-width": 3.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, SG);
    if (o.tape) el("path", { d: `M${px + 7},${-h - 2.4} L${px + 11},${-h - 2.6} L${px + 11},${-h + 4} L${px + 7},${-h + 4.2} Z`, fill: "#2f6fd0", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, SG);
    // housing, rubber rim, silvery convex face (+ the dead face inside it), sheen and a curved shine
    el("ellipse", { cx: C[0] - depth, cy: C[1], rx: rx * 1.02 + 0.6, ry: ry * 1.02, fill: "#2b2f33", stroke: INK, "stroke-width": 2.4 }, SG);
    el("ellipse", { cx: C[0], cy: C[1], rx, ry, fill: "#1c1e21", stroke: INK, "stroke-width": 2.6 }, SG);
    el("ellipse", { cx: C[0], cy: C[1], rx: rx * 0.82, ry: ry * 0.82, fill: "#d2dde3" }, SG);
    let R = null;
    if (o.reflect) {
      const cid = String(id || "m").replace(/[^a-zA-Z0-9_-]/g, "") + "mr", cp = el("clipPath", { id: cid }, el("defs", {}, SG));
      el("ellipse", { cx: C[0], cy: C[1], rx: rx * 0.82, ry: ry * 0.82 }, cp);
      const RG = el("g", { "clip-path": `url(#${cid})` }, SG); R = el("g", {}, RG);
      for (const [r, op] of [[6.6, 0.18], [5.2, 0.26], [4, 0.34]]) el("circle", { cx: C[0], cy: C[1] - 1.6, r, fill: "#7f9479", opacity: op }, R);
      el("ellipse", { cx: C[0], cy: C[1] + 9, rx: 9, ry: 4.6, fill: "#5a6458", opacity: 0.3 }, R);
      el("circle", { cx: C[0] - 1.6, cy: C[1] - 2.4, r: 0.9, fill: "#f4f6f2", opacity: 0.55 }, R); el("circle", { cx: C[0] + 1.8, cy: C[1] - 2.4, r: 0.9, fill: "#f4f6f2", opacity: 0.55 }, R);
    }
    el("ellipse", { cx: C[0] + rx * 0.12, cy: C[1] - ry * 0.12, rx: rx * 0.5, ry: ry * 0.5, fill: "#f2f6f8", opacity: 0.55 }, SG);
    el("path", { d: `M${(C[0] - rx * 0.62).toFixed(1)},${(C[1] - ry * 0.16).toFixed(1)} Q${(C[0] - rx * 0.56).toFixed(1)},${(C[1] - ry * 0.56).toFixed(1)} ${(C[0] - rx * 0.14).toFixed(1)},${(C[1] - ry * 0.64).toFixed(1)}`, fill: "none", stroke: "#ffffff", "stroke-width": 1.6, "stroke-linecap": "round" }, SG);
    // the sun glint (flash): a four-point star with a soft halo on the face
    const GL = el("g", { opacity: 0 }, SG), gc = [C[0] - rx * 0.3, C[1] - ry * 0.4];
    el("circle", { cx: gc[0], cy: gc[1], r: 16, fill: "#fffbe6", opacity: 0.35 }, GL); el("circle", { cx: gc[0], cy: gc[1], r: 7, fill: "#ffffff", opacity: 0.6 }, GL);
    el("path", { d: `M${gc[0] - 26},${gc[1]} L${gc[0] + 26},${gc[1]} M${gc[0]},${gc[1] - 26} L${gc[0]},${gc[1] + 26} M${gc[0] - 9},${gc[1] - 9} L${gc[0] + 9},${gc[1] + 9} M${gc[0] - 9},${gc[1] + 9} L${gc[0] + 9},${gc[1] - 9}`, fill: "none", stroke: "#ffffff", "stroke-width": 2.2, "stroke-linecap": "round" }, GL);
    return { G, SG, R, GL, gc, pv: [px + 2, -h] };
  }
  function drawMirror(E, o, t, on, S) {
    const s = o.s || scaleAt(S.plate, o.y), f = o.face || 1;
    o._z = o.z ?? o.y;
    E.G.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
    const sh = inRanges(o.shake, t) ? 4 * Math.sin(t * 38) + 2.4 * Math.sin(t * 61 + 1) : 0, a = keyAt(o.swing, t, 0) + sh;
    E.SG.setAttribute("transform", a ? `rotate(${a.toFixed(2)},${E.pv[0]},${E.pv[1]})` : "");
    if (E.R) E.R.setAttribute("transform", `translate(${(1.2 * Math.sin(t * 7)).toFixed(2)},${(0.6 * Math.sin(t * 11)).toFixed(2)})`);
    const fl = inRanges(o.flash, t), k = fl ? 0.75 + 0.25 * Math.sin(t * 14) : 0;
    E.GL.setAttribute("opacity", fl ? k.toFixed(3) : 0);
    E.GL.setAttribute("transform", fl ? `translate(${E.gc[0].toFixed(1)},${E.gc[1].toFixed(1)}) scale(${k.toFixed(3)}) translate(${(-E.gc[0]).toFixed(1)},${(-E.gc[1]).toFixed(1)})` : "");
    E.G.setAttribute("opacity", on ? 1 : 0);
  }
  // glint = a sun flash off a mirror: { type: "glint", x, y, at, dur?, size? (px, default 40), to?: [x, y] (the flash streaks
  //   across to there — "a flash goes skimming across the city"), blinks?: n (blinks n times in `dur`: a far answering flash),
  //   color? } — drawn in front.
  function makeGlint(g, o) {
    const c = o.color || "#fffbe6", G = el("g", { opacity: 0 }, g);
    return { G, halo: el("circle", { r: 1, fill: c, opacity: 0.32 }, G), halo2: el("circle", { r: 1, fill: "#ffffff", opacity: 0.55 }, G), rays: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round" }, G), core: el("circle", { r: 1, fill: "#ffffff" }, G), streak: el("path", { fill: "none", stroke: c, "stroke-linecap": "round", opacity: 0 }, g), streak2: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g) };
  }
  function drawGlint(E, o, t, on) {
    const a = o.at || 0, d = o.dur ?? (o.to ? 1.2 : 0.6), u = (t - a) / d, sz = o.size || 40, f = (v) => v.toFixed(1);
    if (!on || u < 0 || u > 1) { E.G.setAttribute("opacity", 0); E.streak.setAttribute("opacity", 0); E.streak2.setAttribute("opacity", 0); return; }
    const fp = o.follow ? followPt({ from: "hand", ...o }) : null; // H2-E019: follow: "<actor>" (from: "hand" default | "head", hand, dx, dy)
    let x = fp ? fp[0] : o.x, y = fp ? fp[1] : o.y, k;
    if (o.blinks) { const ph = (u * o.blinks) % 1; k = ph < 0.55 ? Math.sin((ph / 0.55) * Math.PI) : 0; }
    else if (o.to) {
      const e = EASE.inOut(u), x0 = fp ? fp[0] : o.x, y0 = fp ? fp[1] : o.y, p = (q) => [lerp(x0, o.to[0], q), lerp(y0, o.to[1], q)], hd = p(e), tl = p(Math.max(0, e - 0.28));
      x = hd[0]; y = hd[1]; k = Math.min(1, u * 10, (1 - u) * 5);
      for (const [S2, w] of [[E.streak, sz * 0.32], [E.streak2, sz * 0.1]]) { S2.setAttribute("d", `M${f(tl[0])},${f(tl[1])} L${f(hd[0])},${f(hd[1])}`); S2.setAttribute("stroke-width", f(w)); S2.setAttribute("opacity", (0.75 * k).toFixed(3)); }
    } else k = Math.pow(Math.sin(u * Math.PI), 0.6);
    const L = sz * (0.35 + 0.65 * k), L2 = L * 0.38;
    E.halo.setAttribute("cx", f(x)); E.halo.setAttribute("cy", f(y)); E.halo.setAttribute("r", f(L * 0.7));
    E.halo2.setAttribute("cx", f(x)); E.halo2.setAttribute("cy", f(y)); E.halo2.setAttribute("r", f(L * 0.26));
    E.core.setAttribute("cx", f(x)); E.core.setAttribute("cy", f(y)); E.core.setAttribute("r", f(sz * 0.07 + 1));
    E.rays.setAttribute("d", `M${f(x - L)},${f(y)} L${f(x + L)},${f(y)} M${f(x)},${f(y - L)} L${f(x)},${f(y + L)} M${f(x - L2)},${f(y - L2)} L${f(x + L2)},${f(y + L2)} M${f(x - L2)},${f(y + L2)} L${f(x + L2)},${f(y - L2)}`);
    E.rays.setAttribute("stroke-width", f(Math.max(1.4, sz * 0.05)));
    E.G.setAttribute("opacity", k.toFixed(3));
  }
  // ladder = an aluminium ladder between two stage points: { type: "ladder", from: [x, y], to: [x, y], s? (figure size there;
  //   default the plate's ground at the lower end), w? (rail spacing, figure units, 16), color?, go?: { at, dur, from?, to?,
  //   ease? } (the ends move: lowered from the roof onto the bus), layer: "actors" + z? to sort it with the figures (default:
  //   behind every actor) } — lies, leans or bridges two roofs.
  function makeLadder(g, o) { const p = () => el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, g), q = () => el("path", { fill: "none", stroke: o.color || "#c9cfd4", "stroke-linecap": "round" }, g); return { rI: p(), rC: q(), sI: p(), sC: q() }; }
  function drawLadder(E, o, t, on, S) {
    let A = o.from, B = o.to;
    if (o.go) { const u = EASE[o.go.ease || "inOut"](seg(t, o.go.at || 0, (o.go.at || 0) + (o.go.dur || 1))); if (o.go.from) A = [lerp(A[0], o.go.from[0], u), lerp(A[1], o.go.from[1], u)]; if (o.go.to) B = [lerp(B[0], o.go.to[0], u), lerp(B[1], o.go.to[1], u)]; }
    const s = o.s || scaleAt(S.plate, Math.max(A[1], B[1])), v = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(v[0], v[1]) || 1, n = [-v[1] / L, v[0] / L], w = ((o.w || 16) * s) / 2, f = (q) => q.toFixed(1);
    o._z = o.z ?? Math.max(A[1], B[1]);
    const rails = `M${f(A[0] + n[0] * w)},${f(A[1] + n[1] * w)} L${f(B[0] + n[0] * w)},${f(B[1] + n[1] * w)} M${f(A[0] - n[0] * w)},${f(A[1] - n[1] * w)} L${f(B[0] - n[0] * w)},${f(B[1] - n[1] * w)}`;
    let rungs = ""; const m = Math.max(2, Math.round(L / (16.6 * s)));
    for (let k = 1; k < m; k++) { const c = [A[0] + (v[0] * k) / m, A[1] + (v[1] * k) / m]; rungs += `M${f(c[0] + n[0] * w)},${f(c[1] + n[1] * w)} L${f(c[0] - n[0] * w)},${f(c[1] - n[1] * w)} `; }
    E.rI.setAttribute("d", rails); E.rC.setAttribute("d", rails); E.sI.setAttribute("d", rungs); E.sC.setAttribute("d", rungs);
    E.rI.setAttribute("stroke-width", f(3.4 * s)); E.rC.setAttribute("stroke-width", f(1.9 * s)); E.sI.setAttribute("stroke-width", f(2.6 * s)); E.sC.setAttribute("stroke-width", f(1.3 * s));
    for (const e of [E.rI, E.rC, E.sI, E.sC]) e.setAttribute("opacity", on ? 1 : 0);
  }
  function makeHinge(svg, o) {
    const g = el("g", {}, svg), k = o.kind || "door";
    const col = o.color || { door: "#7a5233", steel: "#8a9196", field_gate: "#b39a6e", bars: "#8e959b" }[k] || "#7a5233", line = shadeHex(col, 0.55);
    const H = { g, k, col, line };
    if (k === "door" || k === "steel") { H.panel = el("path", { fill: col, stroke: line, "stroke-width": 3, "stroke-linejoin": "round" }, g); H.lines = el("path", { fill: "none", stroke: line, "stroke-width": 2 }, g); H.knob = el("path", { fill: "none", stroke: shadeHex(col, 0.35), "stroke-width": 5, "stroke-linecap": "round" }, g); }
    else H.frame = el("path", { fill: "none", stroke: line, "stroke-width": k === "bars" ? 5 : 7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), H.fill = el("path", { fill: "none", stroke: col, "stroke-width": k === "bars" ? 2.6 : 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    return H;
  }
  function drawHinge(H, o, t, on) {
    let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 55) * (amp ?? 2) * (1 - (t - a) / d);
    const v = keyAt(o.open, t, 0), ang = v * 85 * D2R, side = o.side || 1, w = o.w || 120, h = o.h || 220;
    const fx = o.x + dx + side * w * Math.cos(ang), grow = 1 + (o.toward ? 0.14 : -0.1) * Math.sin(ang), dy = (h * (grow - 1)) / 2;
    const hb = [o.x + dx, o.y], ht = [o.x + dx, o.y - h], fb = [fx, o.y + dy * 0.6], ft = [fx, o.y - h - dy];
    const L = (u, a, b) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], Q = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    const At = (u, vv) => L(vv, L(u, hb, fb), L(u, ht, ft)); // u along the width (0 hinge → 1 free edge), vv up the height
    if (H.panel) {
      H.panel.setAttribute("d", `M${Q(hb)} L${Q(fb)} L${Q(ft)} L${Q(ht)} Z`);
      const insets = H.k === "steel" ? [0.33, 0.66].map((vv) => `M${Q(At(0.04, vv))} L${Q(At(0.96, vv))}`).join(" ") : `M${Q(At(0.15, 0.1))} L${Q(At(0.85, 0.1))} L${Q(At(0.85, 0.45))} L${Q(At(0.15, 0.45))} Z M${Q(At(0.15, 0.55))} L${Q(At(0.85, 0.55))} L${Q(At(0.85, 0.9))} L${Q(At(0.15, 0.9))} Z`;
      H.lines.setAttribute("d", insets);
      H.knob.setAttribute("d", H.k === "steel" ? `M${Q(At(0.2, 0.47))} L${Q(At(0.9, 0.47))}` : `M${Q(At(0.88, 0.48))} L${Q(At(0.9, 0.48))}`);
    } else {
      const parts = [`M${Q(hb)} L${Q(ht)}`, `M${Q(fb)} L${Q(ft)}`];
      if (H.k === "bars") { parts.push(`M${Q(At(0, 0.04))} L${Q(At(1, 0.04))}`, `M${Q(At(0, 0.97))} L${Q(At(1, 0.97))}`); for (let i = 1; i < 9; i++) parts.push(`M${Q(At(i / 9, 0.04))} L${Q(At(i / 9, 0.97))}`); }
      else { for (const vv of [0.1, 0.3, 0.5, 0.7, 0.92]) parts.push(`M${Q(At(0, vv))} L${Q(At(1, vv))}`); parts.push(`M${Q(At(0.02, 0.1))} L${Q(At(0.98, 0.92))}`); }
      const d = parts.join(" "); H.frame.setAttribute("d", d); H.fill.setAttribute("d", d);
    }
    o._z = o.z ?? o.y;
    H.g.setAttribute("opacity", on ? 1 : 0);
  }

  // ---------------------------------------------------------------- plate doors (2026-10-21, owner: a door that moves must
  // match the painted door's shape, angle and look). The door is MEASURED once per plate in plates_meta[plate].doors[name]
  // (pipeline/h2/plate_zoom.py) and a shot only names it: rolldoor { door, open, shake } / hinge { door, open, shake }.
  // The moving door is cut from the plate itself (its painted slats / leaf), so it keeps the painting's lines, colours and
  // light (night and dawn variants included), and every edge follows the measured perspective.
  //   roll: { kind: "roll", quad: [tl, tr, br, bl] (top = where the painted curtain's bottom strip starts, bottom = the floor),
  //          rail: u (height of that bottom strip — rail + handle — as a fraction of the quad's height),
  //          src: { quad (the painted slats above it), slats: n, cycle?: how many of the lowest painted slats the moving
  //          curtain repeats (default 1: one evenly lit slat, no banding) } }   open 1 = as painted, 0 = shut to the floor
  //   leaf: { kind: "leaf", quad: closed corners [tl, tr, br, bl], hinge: "left"|"right"|"top"|"bottom", open: the corners
  //          swung 90° (same order; the hinge corners repeat), painted: "closed"|"open" (what the plate shows), inside?: colour
  //          of the opening behind a painted-closed door, patch?: { poly?, from: [dx, dy] } (plate copied from an offset over
  //          a painted-open leaf once it moves: asphalt under a lorry ramp), tex?: { u, v } (clean part of the painted leaf),
  //          z? }   open 0 = closed, 1 = 90°
  function affine(src, dst) { // the matrix taking three src points onto three dst points
    const [[x1, y1], [x2, y2], [x3, y3]] = src, det = x1 * (y2 - y3) - x2 * (y1 - y3) + x3 * (y1 - y2) || 1e-9;
    const inv = [[(y2 - y3) / det, (y3 - y1) / det, (y1 - y2) / det], [(x3 - x2) / det, (x1 - x3) / det, (x2 - x1) / det], [(x2 * y3 - x3 * y2) / det, (x3 * y1 - x1 * y3) / det, (x1 * y2 - x2 * y1) / det]];
    const row = (k) => [0, 1, 2].map((r) => dst[0][k] * inv[r][0] + dst[1][k] * inv[r][1] + dst[2][k] * inv[r][2]);
    const X = row(0), Y = row(1);
    return `matrix(${X[0].toFixed(5)} ${Y[0].toFixed(5)} ${X[1].toFixed(5)} ${Y[1].toFixed(5)} ${X[2].toFixed(2)} ${Y[2].toFixed(2)})`;
  }
  const P2 = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const grow = (pts, px) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); return pts.map((p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + ((p[0] - c[0]) / d) * px, p[1] + ((p[1] - c[1]) / d) * px]; }); };
  function plateImage(S, parent, attrs, plate) { return el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", plate || S.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", ...attrs }, parent); }
  function texPiece(S, parent, defs, id, iron, plate) { // a piece of the plate clipped to a moving polygon and mapped by an affine matrix
    const cp = el("clipPath", { id }, defs), poly = el("polygon", { points: "0,0" }, cp);
    const g = el("g", { "clip-path": `url(#${id})`, opacity: 0 }, parent);
    // H2-E015 `seeThrough`: the plate's `<plate>__iron.png` (only the dark ironwork, transparent gaps; pipeline/h2/iron.py)
    const img = iron ? el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", S.plate + "__iron").replace(/\.jpg$/, ".png"), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, g) : plateImage(S, g, {}, plate);
    return { poly, img, g };
  }
  const HINGE_OF = { left: [0, 0, 3, 3], right: [1, 1, 2, 2], top: [0, 1, 1, 0], bottom: [3, 2, 2, 3] }; // hinge corner per corner
  // H2-E045 pass E: plates_meta door `arch: { spring: v (0.2: where the arch springs, a fraction of the height from the top), kind?:
  // "pointed" (default) | "round" }` — an arched door measured as a quad: the leaf and the opening behind it are cut to the arch, so
  // the quad's top corners (painted wall) never swing with the leaf nor turn into a dark slab corner (look2 S3 0:17)
  function archUV45(A) {
    const vs = clamp(A.spring ?? 0.2, 0.02, 0.9), out = [[0, 1], [0, vs]], n = 12;
    if (A.kind === "round") { for (let i = 1; i < 2 * n; i++) { const th = Math.PI - (i / (2 * n)) * Math.PI; out.push([0.5 + 0.5 * Math.cos(th), vs - vs * Math.sin(th)]); } }
    else { const kv = vs / 0.866; for (let i = 1; i <= n; i++) { const u = 0.5 * i / n; out.push([u, vs - kv * Math.sqrt(Math.max(0, 1 - (u - 1) * (u - 1)))]); } for (let i = n - 1; i >= 1; i--) { const u = 0.5 * i / n; out.push([1 - u, vs - kv * Math.sqrt(Math.max(0, 1 - (u - 1) * (u - 1)))]); } }
    out.push([1, vs], [1, 1]); return out;
  }
  const archPts45 = (UV, C) => UV.map(([u, v]) => { const a = [lerp(C[0][0], C[1][0], u), lerp(C[0][1], C[1][1], u)], b = [lerp(C[3][0], C[2][0], u), lerp(C[3][1], C[2][1], u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; });
  function makePlateDoor(g, o, id) {
    const S = o._stage, D = (plateMeta(S.plate).doors || {})[o.door];
    if (!D) throw new Error(`door "${o.door}" is not measured on plate ${S.plate} (plates_meta.doors)`);
    id = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
    const E = { plateDoor: true, D, G: el("g", {}, g), pieces: [] }, defs = el("defs", {}, E.G), tint = S.shot.stage.tint;
    const shade = (parent, pts) => { if (!tint) return null; const r = el("polygon", { points: pts || "0,0", fill: tint.color || "#06142a", opacity: tint.alpha ?? 0.35 }, parent); S.fgTint.push(r); return r; };
    if (D.kind === "roll") {
      const Q = D.quad, SQ = D.src.quad, hL = Q[3][1] - Q[0][1], hR = Q[2][1] - Q[1][1];
      E.uTop = Math.min((SQ[0][1] - Q[0][1]) / hL, (SQ[1][1] - Q[1][1]) / hR); // the painted slats' top, in the quad's u
      E.s = ((SQ[3][1] - SQ[0][1]) / hL + (SQ[2][1] - SQ[1][1]) / hR) / 2 / D.src.slats; // one slat, in u
      const n = Math.ceil((D.rail + 1 - E.uTop) / E.s) + 2;
      // src.plate (H2-E019): slats from a pixel-locked twin painted SHUT (a plate painted rolled-up shows none)
      for (let k = 0; k <= n; k++) E.pieces.push(texPiece(S, E.G, defs, `${id}d${k}`, false, D.src.plate));
    } else {
      E.under = el("g", {}, S.back || E.G);
      const udefs = el("defs", {}, E.under), poly = (D.patch && D.patch.poly) || D.open;
      if (D.painted === "open") {
        const cp = el("clipPath", { id: `${id}pt` }, udefs); el("polygon", { points: poly.map(P2).join(" ") }, cp);
        const pg = el("g", { "clip-path": `url(#${id}pt)` }, E.under), f = (D.patch && D.patch.from) || [0, 40];
        plateImage(S, pg, { transform: `translate(${-f[0]},${-f[1]})` });
        shade(pg);
      } else if (o.insidePlate) {
        // H2-E010: the opening shows another plate of the same camera (a variant with the gate painted open) instead of a flat colour
        const cp = el("clipPath", { id: `${id}ip` }, udefs); el("polygon", { points: D.quad.map(P2).join(" ") }, cp);
        const pg = el("g", { "clip-path": `url(#${id}ip)` }, E.under);
        el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.insidePlate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, pg);
        shade(pg);
      } else if (o.interior || D.interior) interior15(S, E.under, udefs, id, D, o.interior || D.interior, shade); // H2-E037 pass C
      else el("polygon", { points: D.quad.map(P2).join(" "), fill: D.inside || "#16191c" }, E.under);
      E.under.setAttribute("opacity", 0);
      // H2-E015: `seeThrough: true` (a gate leaf) moves only the ironwork (the plate's __iron.png) and leaves no flat opening, so a
      // crowd pressed on the far side shows between the bars; pair it with the shot's `fgOff: ["bars"]` (no doubled ironwork)
      E.seeThrough = !!o.seeThrough;
      let LG = E.G;
      if (D.arch && D.kind === "leaf") { // H2-E045 pass E: the arched cut (opening: static; leaf: follows the swinging corners)
        E.archUV = archUV45(D.arch);
        el("polygon", { points: archPts45(E.archUV, D.quad).map(P2).join(" ") }, el("clipPath", { id: `${id}ao` }, udefs)); E.under.setAttribute("clip-path", `url(#${id}ao)`);
        E.archP = el("polygon", { points: "0,0" }, el("clipPath", { id: `${id}al` }, defs)); LG = el("g", { "clip-path": `url(#${id}al)` }, E.G);
      }
      E.pieces.push(texPiece(S, LG, defs, `${id}a`, E.seeThrough), texPiece(S, LG, defs, `${id}b`, E.seeThrough));
    }
    E.tint = shade(E.G);
    return E;
  }
  // ---- H2-E037 engine pass C (2026-11-19; H2_SHOT_GUIDE "Doors that move", guide/set-pieces.md "A door that opens onto a room"):
  // hinge `interior` (object field, or the door's plates_meta field) on a door painted CLOSED — what the opening shows instead of a flat
  // colour (`inside`). `interior: true | { color? (D.inside | "#16191c"), floor? (0.24: the threshold light's depth, 0 = none),
  // light? ("#c9b48a": the light falling in from this side), jamb? (true: the wall's thickness on the hinge side), plate?: "<plate id>",
  // src?: [x0, y0, x1, y1] (that plate's region, stage px, mapped onto the opening; default the door's own box) }` — a dark room going
  // back (darker at the top), the outside light lying on its floor past the threshold, the jamb; with `plate` a cut of any painted
  // plate (a dark corridor, a store room — another place's plate, or a twin) fills the opening, dimmed by the shot's tint.
  function interior15(S, under, defs, id, D, I, shade) {
    I = I === true ? {} : I;
    const Q = D.quad, col = I.color || D.inside || "#16191c", pts = Q.map(P2).join(" ");
    const lp = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    if (I.plate) {
      const cp = el("clipPath", { id: `${id}i15` }, defs); el("polygon", { points: pts }, cp);
      const pg = el("g", { "clip-path": `url(#${id}i15)` }, under), xs = Q.map((q) => q[0]), ys = Q.map((q) => q[1]);
      const R = I.src || [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      el("polygon", { points: pts, fill: col }, pg);
      const im = el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", I.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, pg);
      im.setAttribute("transform", affine([[R[0], R[1]], [R[2], R[1]], [R[0], R[3]]], [Q[0], Q[1], Q[3]]));
      shade(pg);
      return;
    }
    if (I.paint) return interiorPaint45(under, defs, id, D, I, col, Q, lp); // H2-E045 pass E: a painted room, not a flat slab
    const gid = `${id}g15`, gr = el("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: "0", "stop-color": shadeCol15(col, 0.55) }, gr); el("stop", { offset: "0.7", "stop-color": col }, gr); el("stop", { offset: "1", "stop-color": shadeCol15(col, 1.25) }, gr);
    const ys = Q.map((q) => q[1]);
    gr.setAttribute("gradientUnits", "userSpaceOnUse"); gr.setAttribute("x1", 0); gr.setAttribute("x2", 0); gr.setAttribute("y1", Math.min(...ys)); gr.setAttribute("y2", Math.max(...ys));
    el("polygon", { points: pts, fill: `url(#${gid})` }, under);
    const fl = I.floor ?? 0.24;
    if (fl > 0) { const [tl, tr, br, bl] = Q, a = lp(bl, tl, fl * 0.35), b = lp(br, tr, fl * 0.35), c = lp(lp(bl, br, 0.12), lp(tl, tr, 0.12), fl), d = lp(lp(bl, br, 0.88), lp(tl, tr, 0.88), fl); el("polygon", { points: [bl, br, b, d, c, a].map(P2).join(" "), fill: I.light || "#c9b48a", opacity: 0.22 }, under); }
    if (I.jamb !== false) { const hc = HINGE_OF[D.hinge || "left"], hi = [0, 1, 2, 3].filter((i) => hc[i] === i); if (hi.length === 2) { const [p, q] = hi.map((i) => Q[i]), mid = Q.reduce((m, r) => [m[0] + r[0] / 4, m[1] + r[1] / 4], [0, 0]), w = 0.09; el("polygon", { points: [p, q, lp(q, mid, w * 2), lp(p, mid, w * 2)].map(P2).join(" "), fill: shadeCol15(col, 1.7), opacity: 0.85 }, under); } }
    el("polygon", { points: pts, fill: "none", stroke: INK, "stroke-width": 1.2, opacity: 0.6 }, under);
  }
  // ---- H2-E045 engine pass E (2026-12-06; guide/set-pieces.md "A door that opens onto a room" → `paint`): `interior: { paint: true,
  // color?, light?, reach? (0.55: how far the threshold light reaches in; the flat interior's `floor` is ignored), vp?: [u, v] (the vanishing point in the opening, [0.5, 0.52]),
  // depth? (0.42: the back wall's size ÷ the opening's), square?: true (a level back wall — a pointed / slanted-top leaf, a double door's
  // halves with vp [1, v] / [0, v] then join into one wall), grain? (0.07), jamb? }` — a painted room seen through the opening: ceiling, side walls,
  // a back wall and a floor in one-point perspective (soft-edged planes, darker going back), the outside light falling in as a soft
  // pool on the floor, a few faint joints in the walls / floor running to the vanishing point, a soft shadow inside the frame and a
  // light paint grain — so an open door never reads as a flat slab with a flat floor shape (look2 S3: 0:17, 3:56, 13:25, 24:17, 28:37,
  // 31:22). Opt-in (the door's plates_meta `interior` or the hinge object): every other interior draws as before.
  function interiorPaint45(under, defs, id, D, I, col, Q, lp) {
    const [tl, tr, br, bl] = Q, pts = Q.map(P2).join(" "), cid = `${id}ip45`, sh = (k) => shadeCol15(col, k), lt = I.light || "#c9b48a";
    el("polygon", { points: pts }, el("clipPath", { id: cid }, defs));
    const G = el("g", { "clip-path": `url(#${cid})` }, under);
    const w = Math.max(8, (Math.hypot(tr[0] - tl[0], tr[1] - tl[1]) + Math.hypot(br[0] - bl[0], br[1] - bl[1])) / 2), h = Math.max(8, (Math.hypot(bl[0] - tl[0], bl[1] - tl[1]) + Math.hypot(br[0] - tr[0], br[1] - tr[1])) / 2);
    const vu = (I.vp && I.vp[0]) ?? 0.5, vv = (I.vp && I.vp[1]) ?? 0.52, at = (u, v) => lp(lp(tl, bl, v), lp(tr, br, v), u), VP = at(vu, vv), dk = clamp(I.depth ?? 0.42, 0.15, 0.85);
    const B = Q.map((q) => lp(VP, q, dk));
    if (I.square) { const yT = Math.min(B[0][1], B[1][1]), yB = Math.max(B[2][1], B[3][1]); B[0] = [B[0][0], yT]; B[1] = [B[1][0], yT]; B[2] = [B[2][0], yB]; B[3] = [B[3][0], yB]; } // a pointed leaf: a level back wall
    const [btl, btr, bbr, bbl] = B, poly = (a) => a.map(P2).join(" ");
    const blur = (sd, nm) => { const f = el("filter", { id: `${id}${nm}`, x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: Math.max(0.6, sd).toFixed(2) }, f); return `url(#${id}${nm})`; };
    const lin = (nm, a, b, stops) => { const g = el("linearGradient", { id: `${id}${nm}`, gradientUnits: "userSpaceOnUse", x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1) }, defs); for (const [o, c, op] of stops) el("stop", { offset: o, "stop-color": c, "stop-opacity": op ?? 1 }, g); return `url(#${id}${nm})`; };
    // the planes (soft edges: blurred a little), each darker toward the back
    const P = el("g", { filter: blur(Math.min(w, h) * 0.025, "pb45") }, G);
    el("polygon", { points: pts, fill: sh(0.7) }, P);
    el("polygon", { points: poly([tl, tr, btr, btl]), fill: lin("ce45", lp(tl, tr, 0.5), lp(btl, btr, 0.5), [[0, sh(0.62)], [1, sh(0.4)]]) }, P); // ceiling
    el("polygon", { points: poly([tl, btl, bbl, bl]), fill: lin("wl45", lp(tl, bl, 0.5), lp(btl, bbl, 0.5), [[0, sh(1.0)], [1, sh(0.62)]]) }, P); // left wall
    el("polygon", { points: poly([btr, tr, br, bbr]), fill: lin("wr45", lp(tr, br, 0.5), lp(btr, bbr, 0.5), [[0, sh(0.95)], [1, sh(0.58)]]) }, P); // right wall
    el("polygon", { points: poly([bbl, bbr, br, bl]), fill: lin("fl45", lp(bl, br, 0.5), lp(bbl, bbr, 0.5), [[0, sh(1.3)], [1, sh(0.78)]]) }, P); // floor
    el("polygon", { points: poly(B), fill: lin("bw45", lp(btl, btr, 0.5), lp(bbl, bbr, 0.5), [[0, sh(0.42)], [0.7, sh(0.55)], [1, sh(0.66)]]) }, P); // back wall
    // a few faint joints: floor joints running to the vanishing point, courses on the side walls, a skirting line on the back wall
    const J = [], jc = sh(1.55);
    for (const u of [0.22, 0.42, 0.62, 0.82]) J.push([lp(bl, br, u), lp(bbl, bbr, u)]);
    for (const v of [0.3, 0.62]) { J.push([lp(tl, bl, v), lp(btl, bbl, v)]); J.push([lp(tr, br, v), lp(btr, bbr, v)]); }
    J.push([lp(bbl, btl, 0.08), lp(bbr, btr, 0.08)]);
    el("path", { d: J.map(([a, b]) => `M${P2(a)} L${P2(b)}`).join(" "), fill: "none", stroke: jc, "stroke-width": Math.max(0.5, w * 0.006).toFixed(2), opacity: 0.22, "stroke-linecap": "round", filter: blur(0.5, "jb45") }, G);
    // the light falling in: a soft pool on the floor from the threshold, fading as it goes in (and a faint spill up the near walls)
    const fl = clamp(I.reach ?? 0.55, 0, 1);
    if (fl > 0) {
      const pa = lp(bl, bbl, fl), pb = lp(br, bbr, fl), Lg = lin("lp45", lp(bl, br, 0.5), lp(pa, pb, 0.5), [[0, lt, 0.5], [0.55, lt, 0.2], [1, lt, 0]]);
      el("polygon", { points: poly([lp(bl, br, 0.06), lp(bl, br, 0.94), lp(pb, pa, 0.12), lp(pb, pa, 0.88)]), fill: Lg, filter: blur(w * 0.06, "lb45") }, G);
      el("polygon", { points: poly([lp(tl, bl, 0.55), lp(btl, bbl, 0.55), bbl, bl]), fill: lt, opacity: 0.07, filter: blur(w * 0.05, "ls45") }, G);
      el("polygon", { points: poly([lp(tr, br, 0.55), lp(btr, bbr, 0.55), bbr, br]), fill: lt, opacity: 0.06, filter: blur(w * 0.05, "lr45") }, G);
    }
    // the shadow inside the frame (the lintel and the jambs cast in), soft
    el("polygon", { points: pts, fill: "none", stroke: sh(0.25), "stroke-width": (Math.min(w, h) * 0.16).toFixed(1), opacity: 0.55, filter: blur(Math.min(w, h) * 0.06, "fs45") }, G);
    el("polygon", { points: poly([tl, tr, lp(tr, br, 0.12), lp(tl, bl, 0.12)]), fill: sh(0.3), opacity: 0.45, filter: blur(h * 0.04, "ls245") }, G);
    // a light paint grain (the plates are painted, not flat)
    const gr = I.grain ?? 0.07;
    if (gr > 0) { const f = el("filter", { id: `${id}gn45`, x: 0, y: 0, width: 1, height: 1 }, defs); el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.07", numOctaves: 2, seed: 7, result: "n" }, f); el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 1.4 -0.55" }, f); const xs = Q.map((q) => q[0]), ys = Q.map((q) => q[1]); el("rect", { x: Math.min(...xs).toFixed(1), y: Math.min(...ys).toFixed(1), width: (Math.max(...xs) - Math.min(...xs)).toFixed(1), height: (Math.max(...ys) - Math.min(...ys)).toFixed(1), fill: "#fff", filter: `url(#${id}gn45)`, opacity: gr }, G); }
    if (I.jamb !== false) { const hc = HINGE_OF[D.hinge || "left"], hi = [0, 1, 2, 3].filter((i) => hc[i] === i); if (hi.length === 2) { const [p, q] = hi.map((i) => Q[i]), mid = Q.reduce((m, r) => [m[0] + r[0] / 4, m[1] + r[1] / 4], [0, 0]); el("polygon", { points: [p, q, lp(q, mid, 0.14), lp(p, mid, 0.14)].map(P2).join(" "), fill: sh(1.5), opacity: 0.7, filter: blur(1, "jm45") }, G); } }
    el("polygon", { points: pts, fill: "none", stroke: INK, "stroke-width": 1.2, opacity: 0.45 }, under);
  }
  function shadeCol15(hex, k) { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex)); if (!m) return hex; const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k)))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); }
  function drawPlateDoor(E, o, t, on) {
    const D = E.D;
    // H2-E025 (2026-11-03): a door painted ON an occluded object (a cabin / building cut out as a plate occluder: all four door
    // corners inside its polygon) used to stay hidden under that occluder (it sorts by its own z, which is ≈ the door's); now the
    // door + its dark opening draw just above the occluder (o.z still overrides)
    if (E.cover === undefined && D.kind !== "roll" && o._stage) {
      E.cover = null;
      const st = o._stage.shot.stage, off = new Set(st.fgOff || []), fgs = ((plateMeta(o._stage.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []);
      for (const f of fgs) if (f.z != null && f.poly && D.quad.every((p) => inPoly(f.poly, p[0], p[1]))) E.cover = Math.max(E.cover ?? -1e9, f.z);
      if (E.cover != null && E.under && E.under.parentNode !== E.G) E.G.insertBefore(E.under, E.G.firstChild);
    }
    let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d);
    const v = clamp(keyAt(o.open, t, D.kind === "roll" ? 1 : 0), 0, 1);
    const hide = (p) => p.g.setAttribute("opacity", 0);
    if (D.kind === "roll") {
      const [tl, tr, br, bl] = D.quad, QL = (u) => [lerp(tl[0], bl[0], u), lerp(tl[1], bl[1], u)], QR = (u) => [lerp(tr[0], br[0], u), lerp(tr[1], br[1], u)];
      const L = (u) => { const p = QL(u); return [p[0] + dx, p[1]]; }, R = (u) => { const p = QR(u); return [p[0] + dx, p[1]]; };
      const [stl, str, sbr, sbl] = D.src.quad, SL = (w) => [lerp(stl[0], sbl[0], w), lerp(stl[1], sbl[1], w)], SR = (w) => [lerp(str[0], sbr[0], w), lerp(str[1], sbr[1], w)];
      // the curtain's bottom: as painted at open 1, on the floor at 0; strips stack up from it (rail first, then slats that
      // cycle through the painted ones), so the slats travel with the curtain
      const b = D.rail + (1 - D.rail) * (1 - v), shown = on && v < 0.999, n = D.src.slats, cyc = D.src.cycle || 1;
      E.pieces.forEach((p, k) => {
        let u0, u1, src;
        if (k === 0) { u0 = b - D.rail; u1 = b; src = D.src.plate ? [QL(1 - D.rail), QR(1 - D.rail), QL(1)] : [QL(0), QR(0), QL(D.rail)]; } // the twin paints the rail on the floor
        else { u1 = b - D.rail - (k - 1) * E.s; u0 = u1 - E.s; const j = (k - 1) % cyc, w0 = 1 - (j + 1) / n, w1 = 1 - j / n; src = [SL(w0), SR(w0), SL(w1)]; }
        if (!shown || u1 <= E.uTop) return hide(p);
        const top = Math.max(u0, E.uTop) - 0.002;
        p.poly.setAttribute("points", [L(top), R(top), R(u1), L(u1)].map(P2).join(" "));
        p.img.setAttribute("transform", affine(src, [L(u0), R(u0), L(u1)]));
        p.g.setAttribute("opacity", 1);
      });
      if (E.tint) E.tint.setAttribute("points", shown ? [L(E.uTop), R(E.uTop), R(b), L(b)].map(P2).join(" ") : "0,0");
      return;
    }
    // H2-E022 slide: { kind: "slide", quad: the closed leaf [tl, tr, br, bl], dir: -1 | 1 (slides toward the quad's left / right
    // edge), travel?: 0.96 (of its own width), inside? } — the painted leaf slides along the wall's line (its top and bottom
    // edges extended), opaque, uncovering the opening (inside colour / insidePlate); two leaves = two doors sliding apart
    if (D.kind === "slide") {
      const Q = D.quad, k = (D.dir || 1) * (D.travel ?? 0.96) * v, top = (u) => [lerp(Q[0][0], Q[1][0], u) + dx, lerp(Q[0][1], Q[1][1], u)], bot = (u) => [lerp(Q[3][0], Q[2][0], u) + dx, lerp(Q[3][1], Q[2][1], u)];
      const cur = [top(k), top(1 + k), bot(1 + k), bot(k)], tris = [[0, 1, 3], [1, 2, 3]];
      E.pieces.forEach((p, i) => { const T = tris[i]; p.poly.setAttribute("points", grow(T.map((j) => cur[j]), 0.7).map(P2).join(" ")); p.img.setAttribute("transform", affine(T.map((j) => Q[j]), T.map((j) => cur[j]))); p.g.setAttribute("opacity", on ? 1 : 0); });
      if (E.tint) E.tint.setAttribute("points", on ? cur.map(P2).join(" ") : "0,0");
      E.under.setAttribute("opacity", on && v > 0.001 ? 1 : 0);
      o._z = o.z ?? D.z ?? Math.max(Q[2][1], Q[3][1], E.cover != null ? E.cover + 0.5 : -1e9);
      return;
    }
    // leaf: each free corner runs on the ellipse through its closed and 90°-open positions (an affine view of the swing),
    // the leaf is the painted one (closed or open) mapped onto the moving corners in two triangles
    const th = (v * Math.PI) / 2, c = Math.cos(th), sn = Math.sin(th), Q = D.quad, O = D.open, hc = HINGE_OF[D.hinge || "left"];
    const cur = Q.map((q, i) => { const H = Q[hc[i]]; if (hc[i] === i) return [q[0] + dx, q[1]]; return [H[0] + (q[0] - H[0]) * c + (O[i][0] - H[0]) * sn + dx, H[1] + (q[1] - H[1]) * c + (O[i][1] - H[1]) * sn]; });
    // H2-E016 (2026-11-21): a leaf with a non-finite corner (bad shake / open key) hides for that frame instead of drawing NaN
    if (!cur.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) { E.pieces.forEach(hide); if (E.tint) E.tint.setAttribute("points", "0,0"); return; }
    // tex: { u: [a, b], v: [c, d] } takes only a clean part of the painted leaf (u across tl→tr, v down tl→bl) — e.g. the
    // part a painted barrier does not cover — stretched over the whole leaf
    let src = D.painted === "open" ? O : Q;
    if (D.tex) { const [a, b] = D.tex.u || [0, 1], [c2, d2] = D.tex.v || [0, 1], B = (u, w) => { const t0 = [lerp(src[0][0], src[1][0], u), lerp(src[0][1], src[1][1], u)], b0 = [lerp(src[3][0], src[2][0], u), lerp(src[3][1], src[2][1], u)]; return [lerp(t0[0], b0[0], w), lerp(t0[1], b0[1], w)]; }; src = [B(a, c2), B(b, c2), B(b, d2), B(a, d2)]; }
    const tris = [[0, 1, 3], [1, 2, 3]];
    E.pieces.forEach((p, k) => { const T = tris[k]; p.poly.setAttribute("points", grow(T.map((i) => cur[i]), 0.7).map(P2).join(" ")); p.img.setAttribute("transform", affine(T.map((i) => src[i]), T.map((i) => cur[i]))); p.g.setAttribute("opacity", on ? 1 : 0); });
    if (E.archP) E.archP.setAttribute("points", grow(archPts45(E.archUV, cur), 0.7).map(P2).join(" ")); // H2-E045 pass E: the arched leaf
    if (E.tint) E.tint.setAttribute("points", on ? cur.map(P2).join(" ") : "0,0");
    E.under.setAttribute("opacity", on && !E.seeThrough && (D.painted === "open" ? v < 0.999 : v > 0.001) ? 1 : 0);
    o._z = o.z ?? D.z ?? Math.max(...[0, 1, 2, 3].filter((i) => hc[i] === i).map((i) => Q[i][1]), E.cover != null ? E.cover + 0.5 : -1e9);
  }
