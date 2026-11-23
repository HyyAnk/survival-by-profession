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