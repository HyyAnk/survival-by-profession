  // ================================================================ H2-E041 ENGINE PASS C · THE SKY, DAY 0–1 (stage, 2026-12-01)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items (pass C)". No motion level: new object types only.
  //   OBJ holding_stack (a dozen jets' lights circling in the dark at different heights) · OBJ ditching (a far jet out of fuel sinking
  //   to the sea with its lights on and sliding in) · OBJ light_rows (rows of far lights — a runway, an apron, streets — that go dark
  //   row by row / one by one).
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const rnd = (s) => (hash(String(s)) % 100003) / 100003;
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const guard = (k) => { if (OBJ[k]) throw new Error("H2 stage: E041 pass C object name taken: " + k); };
    const P = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const pool = (E, key, g, list) => { const A = E[key] || (E[key] = []); for (let i = 0; i < list.length; i++) { const q = list[i], e = A[i] || (A[i] = P(g, {})); e.setAttribute("d", q.d); e.setAttribute("fill", q.fill || "none"); e.setAttribute("stroke", q.stroke || "none"); e.setAttribute("stroke-width", f1(q.sw ?? 0)); e.setAttribute("opacity", f3(q.op ?? 1)); } for (let i = list.length; i < A.length; i++) A[i].setAttribute("opacity", 0); };
    const circ = (c, rx, ry) => `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(-2 * rx)},0 Z`;
    const defs = (S) => S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg));
    const blurG = (S, g, sd, id) => { try { const f = el("filter", { id, x: "-80%", y: "-80%", width: "260%", height: "260%" }, defs(S)); el("feGaussianBlur", { stdDeviation: sd }, f); g.setAttribute("filter", `url(#${id})`); } catch (e) { /* validator */ } };
    const uid = (id, tag) => String(id || tag).replace(/[^a-zA-Z0-9_-]/g, "") + tag;
    // a light = a soft halo + a hard core (the halo list is drawn blurred)
    const lamp = (halo, core, c, r, col, k) => { if (k <= 0.01) return; halo.push({ d: circ(c, r * 3.6), fill: col, op: 0.62 * k }); core.push({ d: circ(c, r), fill: col, op: Math.min(1, k) }, { d: circ(c, r * 0.45), fill: "#ffffff", op: 0.8 * Math.min(1, k) }); };

    // ---------------------------------------------------------------- holding_stack
    // { type: "holding_stack", id, cx, cy (the stack's middle on the frame), rx (px: half the racetrack's length), ry? (px: its depth as
    //   seen, 0.2 rx), n? (12 jets), gap? (px between two heights, 30), period? (s per lap, 50), s? (1: the size of a near jet's lights),
    //   seed?, windows? (true: a short row of lit windows on a jet's near leg), body? (0.5: how much of a dark hull shows against the sky;
    //   0 = lights only), leave?: [{ i, at, to: [x, y], dur? (14) }] (jet i breaks off the stack and sinks away toward `to`), out?: [{ i,
    //   at }] (its lights go out: gone), at?, until? }
    // — every jet flies a long racetrack at its own height and place in the lap: red (left wing) + green (right wing) wingtip lights, a
    // white tail light, a red beacon that pulses, white strobes that double-flash; far side small and dim, near side bigger with its
    // window row. Drawn over the plate (the night sky through a cockpit windscreen / a cabin window: put the frame's own occluder in front).
    guard("holding_stack");
    OBJ.holding_stack = {
      make(g, o, id) { const E = { uid: uid(id || o.id, "hs"), G: el("g", {}, g) }; E.body = el("g", {}, E.G); E.halo = el("g", {}, E.G); E.core = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!E.bl) { E.bl = true; blurG(S, E.halo, 3.2 * (o.s ?? 1), E.uid + "b"); }
        const n = o.n ?? 12, rx = o.rx ?? 520, ry = o.ry ?? rx * 0.2, gap = o.gap ?? 30, per = o.period ?? 50, s0 = o.s ?? 1, seed = o.seed ?? 0, B = [], H = [], C = [];
        const order = []; for (let i = 0; i < n; i++) order.push(i);
        const jets = order.map((i) => {
          const ph = rnd(seed + ":p" + i), dirn = 1, a = (t / (per * (0.9 + 0.2 * rnd(seed + ":q" + i))) + ph) * 2 * Math.PI * dirn, lvl = i - (n - 1) / 2;
          // a racetrack: two straights joined by half circles — squash the cosine so they dwell on the long legs
          const cs = Math.cos(a), sn = Math.sin(a), ex = Math.sign(cs) * Math.pow(Math.abs(cs), 0.6);
          let x = (o.cx ?? 960) + rx * ex * (0.82 + 0.18 * rnd(seed + ":r" + i)), y = (o.cy ?? 400) + lvl * gap + ry * sn * (0.5 + 0.5 * rnd(seed + ":s" + i)), depth = sn, k = 1;
          let head = -sn * dirn; // + = flying toward +x
          const lv = (o.leave || []).find((q) => q.i === i && t >= q.at);
          if (lv) { const u = sm((t - lv.at) / (lv.dur ?? 14)); x = lerp(x, lv.to[0], u); y = lerp(y, lv.to[1], u); depth = lerp(depth, -1, u); k = 1 - 0.5 * u; head = lv.to[0] >= x ? 1 : -1; }
          const ot = (o.out || []).find((q) => q.i === i && t >= q.at); if (ot) k *= t - ot.at < 0.5 && ((t - ot.at) * 14) % 1 > 0.5 ? 0.6 : 0;
          return { i, x, y, depth, head, k, sz: s0 * (0.5 + 0.34 * (depth + 1)) * (1 + 0.12 * lvl / Math.max(1, n)) };
        }).sort((a, b) => a.depth - b.depth);
        for (const J of jets) {
          const u = J.sz, L = 70 * u, hd = J.head >= 0 ? 1 : -1, turn = 1 - Math.min(1, Math.abs(J.head) * 1.6), near = (J.depth + 1) / 2, kk = J.k * (0.45 + 0.55 * near);
          if (kk <= 0.01) continue;
          const len = L * (1 - 0.75 * turn), nose = [J.x + hd * len * 0.5, J.y], tail = [J.x - hd * len * 0.5, J.y - 1.2 * u];
          // the hull: a dark sliver + a fin, barely there
          if ((o.body ?? 0.5) > 0) { B.push({ d: `M${pt(tail)} L${pt([tail[0] - hd * 2 * u, tail[1] - 9 * u])} L${pt([tail[0] + hd * 9 * u * (1 - turn), tail[1] - 1.5 * u])} L${pt(nose)} Q${pt([nose[0] + hd * 5 * u, nose[1] + 2.4 * u])} ${pt([nose[0] - hd * 2 * u, nose[1] + 3.6 * u])} L${pt([tail[0], tail[1] + 3 * u])} Z`, fill: o.bodyColor || "#0a0d14", op: (o.body ?? 0.5) * (0.35 + 0.65 * near) * J.k });
            B.push({ d: `M${pt([J.x - hd * len * 0.12, J.y + 1.5 * u])} L${pt([J.x - hd * len * (0.3 + 0.2 * turn), J.y + (5 + 9 * turn) * u])} L${pt([J.x + hd * len * 0.1, J.y + 2.4 * u])} Z`, fill: o.bodyColor || "#0a0d14", op: (o.body ?? 0.5) * 0.9 * (0.35 + 0.65 * near) * J.k }); }
          // a lit window row on the near leg
          if (o.windows !== false && near > 0.55 && turn < 0.5) { let wd = ""; const nw = 9; for (let w = 0; w < nw; w++) { if (rnd(seed + ":w" + J.i + ":" + w) < 0.2) continue; const wx = lerp(tail[0] + hd * len * 0.18, nose[0] - hd * len * 0.16, w / (nw - 1)); wd += `M${f1(wx - 0.9 * u)},${f1(J.y + 0.3 * u)} h${f1(1.8 * u)} v${f1(1.3 * u)} h${f1(-1.8 * u)} Z `; } if (wd) C.push({ d: wd, fill: "#ffd98a", op: 0.85 * J.k * sm((near - 0.55) / 0.25) }); }
          // nav lights: the wing nearest us shows its colour (left wing red, right wing green); head-on / tail-on both show
          const wingN = [J.x - hd * len * 0.22, J.y + (4.5 + 8 * turn) * u], wingF = [J.x - hd * len * 0.06, J.y - (1.5 + 6 * turn) * u], nearCol = (hd > 0) === (J.depth > 0) ? "#ff3b30" : "#35e06b", farCol = nearCol === "#ff3b30" ? "#35e06b" : "#ff3b30";
          lamp(H, C, wingN, 2.2 * u, nearCol, kk); lamp(H, C, wingF, 1.6 * u, farCol, kk * (0.25 + 0.75 * turn));
          lamp(H, C, [tail[0] - hd * 1.5 * u, tail[1] - 0.5 * u], 1.7 * u, "#f4f6ff", kk * 0.8);
          // the red beacon (a slow pulse) under the belly, the strobes (a white double flash) at the wingtips
          const bp = (t * 0.95 + rnd(seed + ":b" + J.i)) % 1, bk = bp < 0.16 ? Math.sin((bp / 0.16) * Math.PI) : 0; lamp(H, C, [J.x, J.y + 3.4 * u], 2.4 * u, "#ff2a1f", kk * bk);
          const sp = (t * 0.8 + rnd(seed + ":t" + J.i)) % 1, sk = sp < 0.045 || (sp > 0.11 && sp < 0.155) ? 1 : 0; if (sk) { lamp(H, C, wingN, 3.4 * u, "#ffffff", kk * 1.4); H.push({ d: circ(wingN, 18 * u), fill: "#ffffff", op: 0.35 * kk }); }
          // the landing light when it comes at us round the near end
          if (turn > 0.65 && J.depth > -0.2) lamp(H, C, nose, 2.2 * u, "#fff6d8", kk * sm((turn - 0.65) / 0.3));
        }
        pool(E, "pb", E.body, B); pool(E, "ph", E.halo, H); pool(E, "pc", E.core, C);
      },
    };

    // ---------------------------------------------------------------- ditching
    // { type: "ditching", id, from: [x, y], to: [x, y] (where it meets the water: `to[1]` = the sea line there), at? (0), dur? (9: the
    //   long flat glide), len? (px, 120: the jet's length on the frame), run? (px it slides on along the water, 1.6 × len), lights? (true),
    //   out? (s after the touch that its lights die, 2.2), sink? (s it takes to go under after it stops, 4), color? ("#10141c": the hull
    //   against the dawn), spray? ("#e9eef2"), glow? (true: its lights mirrored on the water), until? }
    // — far and small: a dark airliner sliver with its window row, nav lights and beacon on, both engines dead, coming down in a flat
    // glide, nose a little high; it touches tail first, a long low white plume runs out behind it and settles, it slows, the nose comes
    // down, the lights go out, the tail lifts a little and it slides under; a pale patch of foam and two slow rings are left, then
    // nothing. No fire, no blast. `H2Stage.E041C.ditchTimes(o)` = { touch, stop, gone }.
    guard("ditching");
    const dtTimes = (o) => { const at = o.at ?? 0, dur = o.dur ?? 9, touch = at + dur, stop = touch + (o.slide ?? 3.2), gone = stop + (o.sink ?? 4); return { at, touch, stop, gone }; };
    OBJ.ditching = {
      make(g, o, id) { const E = { uid: uid(id || o.id, "dt"), G: el("g", {}, g) }; E.refl = el("g", {}, E.G); E.spray = el("g", {}, E.G); E.jet = el("g", {}, E.G); E.halo = el("g", {}, E.G); E.core = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!E.bl) { E.bl = true; blurG(S, E.halo, 2.6, E.uid + "h"); blurG(S, E.spray, 2.2, E.uid + "s"); blurG(S, E.refl, 3, E.uid + "r"); }
        const T = dtTimes(o), L = o.len ?? 120, u = L / 120, hd = o.to[0] >= o.from[0] ? 1 : -1, run = o.run ?? L * 1.6, sea = o.to[1], col = o.color || "#10141c";
        const J = [], H = [], C = [], SP = [], RF = [];
        let x, y, pitch, sub = 0, lit = o.lights === false ? 0 : 1;
        if (t < T.touch) { const w = clamp((t - T.at) / (T.touch - T.at), 0, 1), e = 1 - Math.pow(1 - w, 1.6); x = lerp(o.from[0], o.to[0], w); y = lerp(o.from[1], o.to[1], e); pitch = -lerp(2, 6.5, sm((w - 0.7) / 0.3)); }
        else { const v = t - T.touch, w = clamp(v / (T.stop - T.touch), 0, 1), e = 1 - Math.pow(1 - w, 2.4); x = o.to[0] + hd * run * e; y = sea; pitch = -lerp(6.5, -2, sm(w * 1.4)); if (t > T.stop) { const z = clamp((t - T.stop) / (T.gone - T.stop), 0, 1); sub = sm(z); pitch = lerp(2, 16, sm(z)); } if (v > (o.out ?? 2.2)) lit = v - (o.out ?? 2.2) < 0.4 && (v * 11) % 1 > 0.5 ? 0.5 : 0; }
        const a = pitch * D2R, ca = Math.cos(a), sa = Math.sin(a), yy = y + sub * 16 * u, X = (px, py) => [x + hd * (px * ca - py * sa) * u, yy + (px * sa + py * ca) * u];
        // hull (nose at +60, tail at −60), fin, tailplane, wing, two engine pods
        const hull = `M${pt(X(-60, -3))} L${pt(X(-58, -7))} L${pt(X(34, -8))} Q${pt(X(54, -8))} ${pt(X(60, -1))} Q${pt(X(54, 4))} ${pt(X(36, 4.5))} L${pt(X(-40, 4))} Z`;
        const fin = `M${pt(X(-58, -6))} L${pt(X(-66, -27))} L${pt(X(-56, -27))} L${pt(X(-40, -7))} Z`, wing = `M${pt(X(6, 1))} L${pt(X(-24, 12))} L${pt(X(-12, 12))} L${pt(X(18, 2))} Z`, pod = `M${pt(X(-2, 6))} L${pt(X(12, 6))} L${pt(X(13, 11))} L${pt(X(-1, 11))} Z M${pt(X(-18, 9))} L${pt(X(-6, 9))} L${pt(X(-5, 13))} L${pt(X(-17, 13))} Z`;
        J.push({ d: fin + " " + hull + " " + wing + " " + pod, fill: col, op: 1 }, { d: `M${pt(X(-50, -6.6))} L${pt(X(46, -7.2))}`, stroke: "#39424f", sw: 0.8 * u, op: 0.7 });
        if (lit > 0) {
          let wd = ""; for (let i = 0; i < 26; i++) { if (rnd("dw" + i) < 0.14) continue; const c = X(-46 + i * 3.6, -2.4); wd += `M${f1(c[0] - 0.9 * u)},${f1(c[1] - 0.9 * u)} h${f1(1.8 * u)} v${f1(1.8 * u)} h${f1(-1.8 * u)} Z `; }
          C.push({ d: wd, fill: "#ffd98a", op: 0.95 * lit }); H.push({ d: `M${pt(X(-48, -5))} L${pt(X(46, -5.5))} L${pt(X(46, 1))} L${pt(X(-48, 1))} Z`, fill: "#ffd98a", op: 0.4 * lit });
          lamp(H, C, X(-22, 12), 1.5 * u, hd > 0 ? "#ff3b30" : "#35e06b", lit); lamp(H, C, X(-64, -26), 1.2 * u, "#f4f6ff", lit * 0.9);
          const bp = (t * 0.95) % 1; lamp(H, C, X(0, 6), 1.7 * u, "#ff2a1f", lit * (bp < 0.16 ? Math.sin((bp / 0.16) * Math.PI) : 0));
          const sp = (t * 0.8 + 0.3) % 1; if (sp < 0.045 || (sp > 0.11 && sp < 0.155)) lamp(H, C, X(-22, 12), 2.6 * u, "#ffffff", lit * 1.3);
          if (t < T.touch + 0.6) lamp(H, C, X(52, 3), 2.3 * u, "#fff6d8", lit);
          // the lights on the water: a broken shimmer under it, stronger as it comes down
          if (o.glow !== false) { const hgt = Math.max(0, sea - yy), k = clamp(1 - hgt / (260 * u), 0, 1) * lit; for (let i = 0; i < 7; i++) { const rx = (10 + 12 * rnd("rf" + i)) * u, cx = x + hd * (-44 + i * 14) * u + Math.sin(t * 2 + i) * 3 * u; RF.push({ d: circ([cx, sea + (4 + i % 3 * 3.5) * u + hgt * 0.04], rx, 1.3 * u), fill: "#ffd98a", op: 0.22 * k }); } }
        }
        // the plume: from the touch a long low wall of spray behind the tail, growing with the speed and falling back; foam, then rings
        if (t >= T.touch) {
          const v = t - T.touch, spd = Math.pow(1 - clamp(v / (T.stop - T.touch), 0, 1), 1.4), scol = o.spray || "#e9eef2";
          for (let i = 0; i < 34; i++) { const r1 = rnd("ds" + i), r2 = rnd("dt" + i), born = (i / 34) * (T.stop - T.touch) * 0.85, age = v - born; if (age < 0 || age > 3.2) continue; const bx = o.to[0] + hd * run * (1 - Math.pow(1 - clamp(born / (T.stop - T.touch), 0, 1), 2.4)) - hd * 18 * u, up = Math.sin(Math.min(1, age / 1.6) * Math.PI) * (3 + 9 * r1) * u * (0.5 + 0.9 * (1 - born / (T.stop - T.touch))), rr = (4 + 6 * r2 + 5 * age) * u; SP.push({ d: circ([bx - hd * age * 22 * u * r2, sea - up], rr * 2.4, rr * 0.55), fill: scol, op: 0.5 * clamp(age / 0.15, 0, 1) * clamp(1 - (age - 1.1) / 2.1, 0, 1) }); }
          if (spd > 0.02) SP.push({ d: `M${pt(X(-58, 3))} Q${pt([x - hd * (80 + 70 * spd) * u, sea - (9 + 15 * spd) * u])} ${pt([x - hd * (170 + 160 * spd) * u, sea])} L${pt(X(-30, 5))} Z`, fill: scol, op: 0.6 * spd });
          // foam along the track + the last rings where it went under
          const tr = clamp(v / 1.2, 0, 1) * clamp(1 - (t - T.gone - 1) / 5, 0, 1); SP.push({ d: `M${f1(o.to[0])},${f1(sea)} L${f1(x)},${f1(sea)}`, stroke: scol, sw: 2.4 * u, op: 0.45 * tr });
          if (t > T.stop) for (let i = 0; i < 2; i++) { const w = (t - T.stop - i * 1.6) / 6; if (w <= 0 || w >= 1) continue; SP.push({ d: circ([o.to[0] + hd * run, sea + 1.5 * u], (20 + 150 * w) * u, (2 + 9 * w) * u), stroke: scol, sw: 1.4 * u, op: 0.5 * (1 - w) }); }
        }
        // the hull goes under: cut at the water line (a simple fade by depth — far and small)
        const vis = t >= T.gone ? 0 : 1 - 0.9 * sub;
        E.jet.setAttribute("opacity", f3(vis)); E.halo.setAttribute("opacity", f3(vis)); E.core.setAttribute("opacity", f3(vis));
        pool(E, "pj", E.jet, J); pool(E, "ph", E.halo, H); pool(E, "pc", E.core, C); pool(E, "ps", E.spray, SP); pool(E, "pr", E.refl, RF);
      },
      times: dtTimes,
    };

    // ---------------------------------------------------------------- light_rows
    // { type: "light_rows", id, rows: [{ a: [x, y], b: [x, y], n, color? ("#ffd9a0"), size? (px, 2.2), size2? (size at the `b` end: a row
    //   running away), twin?: [dx, dy] (a second line beside it: both edges of a runway) }], twinkle? (0.15), halo? (1), out?: { at, gap?
    //   (s between two rows, 0.7), order?: "list" | "reverse", each? (s: inside a row the lamps die one after another over this long, 0 =
    //   the whole row at once), flicker? (true: a last stutter) } | [{ row, at, each? }], on?: { at, gap?, each? } (they come ON row by
    //   row instead), at?, until? }
    // — lamps as soft dots with halos over a DARK plate: an airport from the air, its runway edges, apron and approach bars; a district's
    // streets. `out` kills them row by row ("the lights going dark row by row"). Over a plate PAINTED lit use `plate_fade` regions to its
    // dark twin instead (owner rule: twins, never black shapes).
    guard("light_rows");
    OBJ.light_rows = {
      make(g, o, id) { const E = { uid: uid(id || o.id, "lr"), G: el("g", {}, g) }; E.halo = el("g", {}, E.G); E.core = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!E.bl) { E.bl = true; blurG(S, E.halo, 2.4, E.uid + "h"); }
        const rows = o.rows || [], H = [], C = [], O = o.out, N = o.on, nR = rows.length;
        const swT = (cfg, ri) => { if (!cfg) return null; if (Array.isArray(cfg)) { const q = cfg.find((x) => x.row === ri); return q ? { at: q.at, each: q.each ?? 0 } : null; } const k = cfg.order === "reverse" ? nR - 1 - ri : ri; return { at: (cfg.at ?? 0) + k * (cfg.gap ?? 0.7), each: cfg.each ?? 0, flicker: cfg.flicker !== false }; };
        rows.forEach((R, ri) => {
          const n = Math.max(1, R.n || 1), so = swT(O, ri), sn = swT(N, ri), col = R.color || "#ffd9a0";
          for (let i = 0; i < n; i++) {
            const u = n === 1 ? 0.5 : i / (n - 1), c = [lerp(R.a[0], R.b[0], u), lerp(R.a[1], R.b[1], u)], sz = lerp(R.size ?? 2.2, R.size2 ?? R.size ?? 2.2, u), r1 = rnd(ri + ":" + i);
            let k = 1 - (o.twinkle ?? 0.15) * (0.5 + 0.5 * Math.sin(t * (2 + 5 * r1) + r1 * 40));
            if (sn) { const t0 = sn.at + sn.each * u; k *= t >= t0 ? (t - t0 < 0.3 && ((t - t0) * 16 + r1) % 1 > 0.6 ? 0.3 : 1) : 0; }
            if (so) { const t0 = so.at + so.each * u; if (t >= t0) k *= so.flicker && t - t0 < 0.28 && ((t - t0) * 18 + r1) % 1 > 0.55 ? 0.6 : 0; }
            if (k <= 0.01) continue;
            for (const off of R.twin ? [[0, 0], [R.twin[0] * (sz / (R.size ?? 2.2)), R.twin[1] * (sz / (R.size ?? 2.2))]] : [[0, 0]]) { const p = [c[0] + off[0], c[1] + off[1]]; H.push({ d: circ(p, sz * 3 * (o.halo ?? 1)), fill: col, op: 0.45 * k }); C.push({ d: circ(p, sz), fill: col, op: k }, { d: circ(p, sz * 0.42), fill: "#ffffff", op: 0.75 * k }); }
          }
        });
        pool(E, "ph", E.halo, H); pool(E, "pc", E.core, C);
      },
    };
    if (typeof E041C !== "undefined") E041C.ditchTimes = dtTimes;
  }
