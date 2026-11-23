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