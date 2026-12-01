  // ---- H2-E041 engine pass B, piece A (2026-12-01): the double-deck jet as a set piece that MOVES — guide/aircraft.md "H2-E041 items (pass B)".
  // New names only (no motion level): OBJ `bigjet` (the fictional double-deck airliner side-on: drawn in code in metres, or the PAINTED jet of a
  // plate cut out along `art.poly` and moved as one piece — the same frame, so every overlay (window rows, flames, smoke, wheels' dust, slides,
  // the rope) sits on either), crowd `rundown: { jet }` (the dead on the runway run down by its wheels and engine pods, swallowed by a running
  // engine), OBJ `window_rows` (window rows lit / night / black going out one after another — on a painted jet or on a `bigjet`), OBJ
  // `fence_burst` (fence posts and wire flying where the nose goes through) and `wall_cave` (a painted shed wall caving in round the nose).
  // Shared helpers for the other pass-B modules: `H2Stage.E041B` (jet state / points / events).
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0), r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0);
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const JINK = "#141414", sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const fr = (v) => v - Math.floor(v), hsh = (n) => fr(Math.sin(n * 127.1 + 311.7) * 43758.5453);
    const urlJ = (id) => (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", id);
    const sidJ = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    // a value, or keys [[t, v], …] (linear), at t
    const kv = (v, t, d0) => { if (v == null) return d0; if (typeof v === "number") return v; if (v === true) return 1; if (v === false) return 0; if (!Array.isArray(v) || !v.length) return d0; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const a = v[i - 1], b = v[i]; return a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0] || 1)); } return v[v.length - 1][1]; };
    const inWin = (w, t) => (w === true ? true : Array.isArray(w) ? w.some((q) => (Array.isArray(q) ? t >= q[0] && t < q[1] : false)) : false);
    const circ = (x, y, r) => `M${r2(x - r)},${r2(y)}a${r2(r)},${r2(r)} 0 1,0 ${r2(2 * r)},0a${r2(r)},${r2(r)} 0 1,0 ${r2(-2 * r)},0Z`;
    const X41 = (window.H2Stage.E041B = window.H2Stage.E041B || {});
    X41.kv = kv; X41.hid = hid; X41.sm = sm; X41.hsh = hsh; X41.circ = circ;

    // ================================================================ the jet's frame
    // Local metres: origin = the MAIN GEAR's contact on the ground (centreline), x forward (to the nose), h up, lat toward the camera.
    const JET = { nose: 36, tail: -37, noseGear: 30, top: 10.9, belly: 2.4, fin: 24, lower: 5.0, upper: 8.0, wheelN: 0.62, wheelM: 0.7,
      pods: { near_in: { lat: 14, x0: 11.2, x1: 5.4 }, near_out: { lat: 26, x0: 2.2, x1: -3.4 }, far_in: { lat: -14, x0: 11.2, x1: 5.4 }, far_out: { lat: -26, x0: 2.2, x1: -3.4 } }, podH: 3.1, podR: 1.5,
      points: { nose: [36, 5.4], tail: [-37, 7.4], cockpit_window: [32.4, 7.3], upper_front: [24, 8.0], upper_rear: [-18, 8.0], lower_front: [27.5, 5.0], lower_mid: [13.5, 5.0], lower_rear: [-22, 5.0],
        nose_gear: [30, 0], main_gear: [0, 0], belly_panel: [-5, 2.4], fin_top: [-37, 24], roof: [0, 10.9], wing_tip: [-18, 6.4, 38] } };
    function jetPrep(o, S) {
      if (o._j41 && o._j41.S === S) return o._j41;
      const dur = (S && S.shotDur) || 12, dt = 1 / 30, n = Math.ceil((dur + 3) / dt) + 2, W = new Float64Array(n);
      for (let i = 1; i < n; i++) W[i] = W[i - 1] + kv(o.cruise, (i - 0.5) * dt, 0) * dt; // the world scrolled past a held jet (px)
      const mv = (o.moves || []).slice().sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
      return hid(o, "_j41", { S, dur, dt, n, W, mv });
    }
    function jetBase(o, t, S) { // where the main gear stands on the SCREEN, the world scrolled so far
      const P = jetPrep(o, S); let x = o.x ?? 960, y = o.y ?? 800;
      for (const M of P.mv) { const a = M.at ?? 0, d = Math.max(0.01, M.dur ?? 2); if (t <= a) break; const u = (EASE[M.ease || "inOut"] || EASE.inOut)(clamp((t - a) / d, 0, 1)), to = M.to || [x, y]; const nx = lerp(x, to[0], u), ny = lerp(y, to[1] ?? y, u); if (t < a + d) { x = nx; y = ny; break; } x = to[0]; y = to[1] ?? y; }
      const i = clamp(t / P.dt, 0, P.n - 2), i0 = Math.floor(i), w = P.W[i0] + (P.W[i0 + 1] - P.W[i0]) * (i - i0);
      return { x, y, w };
    }
    function jetAt(o, t, S) {
      const B = jetBase(o, t, S), face0 = o.face === -1 ? -1 : 1;
      const ppm = o.ppm ?? ((S ? scaleAt(S.plate, B.y, B.x, o.ground) : 0.25) * 100) / 1.8 * (o.scale || 1);
      // the 180° turn on the circle: yaw 0 → 180 (the side view narrows to edge-on and opens out mirrored)
      let yaw = 0; if (o.turn) { const T = o.turn; yaw = 180 * sm((t - (T.at ?? 0)) / Math.max(0.1, T.dur ?? 6)); }
      const face = yaw > 90 ? -face0 : face0;
      // speed along its nose (m/s): its own moves + the scroll
      const e = 0.05, B1 = jetBase(o, t + e, S), B0 = jetBase(o, t - e, S), v = (face0 * ((B1.x - B0.x) + face0 * (B1.w - B0.w))) / (2 * e) / Math.max(1e-3, ppm) * (yaw > 90 ? -1 : 1);
      // the landing: nose up until the mains touch, then the nose wheel comes down
      let pitch = kv(o.pitch, t, 0), alt = kv(o.alt, t, 0);
      if (o.land) { const L = o.land, a = L.at ?? 1, fl = L.flare ?? 5, nd = L.nose ?? 1.5; pitch += t < a ? -fl : -fl * (1 - sm((t - a) / nd)); if (o.alt == null) alt += t < a ? (L.sink ?? 2.2) * (a - t) : 0; }
      // the nose gear folding: the nose drops onto the belly (a hard little bounce)
      let fold = 0; const F = o.nose_fold; if (F != null) { const fa = typeof F === "object" ? F.at ?? 0 : F, fd = (typeof F === "object" && F.dur) || 0.34; const u = clamp((t - fa) / fd, 0, 1); fold = u * u; if (t > fa + fd) { const q = t - fa - fd; fold = 1 - 0.07 * Math.exp(-q * 7) * Math.abs(Math.cos(q * 16)); } pitch += fold * ((typeof F === "object" && F.deg) || (o.art ? 4.4 : 5.4)); }
      const sink = kv(o.sink, t, 0);
      return { X: B.x, Y: B.y, w: B.w, ppm, face, face0, yaw, v, pitch, alt, fold, sink, y0: B.y };
    }
    // a local point (x m forward, h m up, lat m toward the camera) on the screen
    function jetPt(o, t, S, p, st) {
      const A = st || jetAt(o, t, S), dk = dkOf(o), c = Math.cos(A.pitch * D2R), s = Math.sin(A.pitch * D2R), cy = Math.cos(A.yaw * D2R);
      const x = p[0], h = p[1], lat = p[2] || 0, xr = x * c + h * s, hr = -x * s + h * c;
      return [A.X + A.face0 * (xr * cy) * A.ppm, A.Y - (hr + A.alt - A.sink) * A.ppm + lat * dk * A.ppm, A.ppm];
    }
    // the jet's own measures: the coded one's, or the painted one's (art.pods lips / exhausts, art.nose_gear, art.gear)
    function geoOf(o) {
      if (o._g41) return o._g41; const G = { noseGear: JET.noseGear, mainFront: 3.0, mainSpan: 7.5, pods: {} };
      for (const [n, Pd] of Object.entries(JET.pods)) G.pods[n] = { lat: Pd.lat, x0: Pd.x0, x1: Pd.x1, h: JET.podH };
      if (o.art && o.art.nose && o.art.tail) { const F = artFrame(o), a = o.art;
        if (a.nose_gear) { const xs = a.nose_gear.map((p) => F.toLocal(p)[0]); G.noseGear = (Math.min(...xs) + Math.max(...xs)) / 2; }
        if (a.gear) { const q0 = F.toLocal([a.gear[0], 0])[0], q1 = F.toLocal([a.gear[1], 0])[0]; G.mainFront = Math.max(q0, q1); G.mainSpan = Math.abs(q0 - q1) + 1.5; }
        for (const [n, Pp] of Object.entries(a.pods || {})) { const q0 = F.toLocal(Pp.lip), q1 = F.toLocal(Pp.exhaust); G.pods[n] = { lat: G.pods[n] ? G.pods[n].lat : 14, x0: q0[0], x1: q1[0], h: (q0[1] + q1[1]) / 2 }; if (n.startsWith("near")) { const fn = n.replace("near", "far"); G.pods[fn] = { ...G.pods[n], lat: -G.pods[n].lat }; } } }
      return hid(o, "_g41", G);
    }
    const dkOf = (o) => o.depthK ?? (o.art ? 0.06 : 0.3);
    const laneY = (o, A, lat) => A.Y + lat * dkOf(o) * A.ppm;
    const findJet = (S, id) => { const ob = (S.objs || []).find((q) => q.o && q.o.type === "bigjet" && (id == null || q.o.id === id)); return ob ? ob.o : null; };
    X41.jetAt = jetAt; X41.jetPt = jetPt; X41.findJet = findJet; X41.JET = JET;
    // a named point of a jet (H2Stage.E041B.point(S, "<jet id>", "upper_rear", t) → [x, y, px per metre])
    X41.point = (S, id, name, t) => { const o = findJet(S, id); if (!o) return null; const p = Array.isArray(name) ? name : (o.points && o.points[name]) || JET.points[name]; return p ? jetPt(o, t, S, p) : null; };

    // engines: o.engines = { near_in: { on: [[t0, t1]] | true, start?: t (spools up from t), flameout?: t, reverse?: [[t0, t1]] }, … } | "all"
    function engState(o, name, t) {
      const E = o.engines; if (!E) return { k: 0 };
      const c = E === "all" || E === true ? { on: true } : E[name]; if (!c) return { k: 0 };
      const fo = c.flameout; let k = 0;
      if (c.start != null) k = sm((t - c.start) / (c.spool ?? 2.6)); else if (c.on === true || inWin(c.on, t)) k = 1;
      if (c.stop != null && t > c.stop) k *= 1 - sm((t - c.stop) / 2.5);
      if (fo != null && t >= fo) return { k: Math.max(0, 1 - (t - fo) / 0.9) * 0.4, dead: true, since: t - fo, rev: false };
      return { k, rev: inWin(c.reverse, t), start: c.start != null ? t - c.start : null };
    }

    // ================================================================ drawing the coded jet (local metres, y = −h)
    const P = (a) => a.map((p, i) => `${i ? "L" : "M"}${r2(p[0])},${r2(-p[1])}`).join(" ") + " Z";
    function hullPath() {
      return "M36,-5.4 C35.6,-6.6 34.4,-7.6 32.6,-8.5 C30.4,-9.7 27,-10.7 22,-10.9 L-16,-10.9 C-24,-10.8 -31,-9.6 -37,-7.9 L-37.3,-7.2 C-31,-5.6 -22,-3.4 -12,-2.5 L24,-2.4 C29,-2.5 32.6,-3.2 34.6,-4.2 C35.5,-4.7 35.9,-5.0 36,-5.4 Z";
    }
    function makeCoded(E, o, uid) {
      const d = el("defs", {}, E.hull), lg = (id, x1, y1, x2, y2, stops) => { const g = el("linearGradient", { id: uid + id, gradientUnits: "userSpaceOnUse", x1, y1, x2, y2 }, d); stops.forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a ?? 1 }, g)); return `url(#${uid + id})`; };
      const C = { hull: o.color || "#f3f2ec", belly: o.bellyColor || "#1d2e4f", fin: o.finColor || "#e0962a", pod: "#e9e7df", dark: "#3b3f45" };
      const gH = lg("gh", 0, -10.9, 0, -2.4, [[0, "#ffffff"], [0.22, C.hull], [0.62, "#d9d7cf"], [1, "#a9a8a2"]]);
      const gP = lg("gp", 0, -1.5, 0, 1.5, [[0, "#ffffff"], [0.35, C.pod], [1, "#8f8e89"]]);
      const gW = lg("gw", 0, -6.4, 0, -3, [[0, "#b9bbbd"], [1, "#74777b"]]);
      const sw = 0.1;
      // ---- far side: far wing + far pods (behind the hull)
      const dk = dkOf(o), W3 = (a) => P(a.map((p) => [p[0], p[1] - p[2] * dk])); // [x, h, lat] → the side frame (nearer = lower)
      E.farW = el("path", { d: W3([[11, 4.4, -3.3], [-14.5, 6.3, -38], [-18.6, 6.3, -38], [-9, 4.0, -3.3]]), fill: "#8d9195", stroke: JINK, "stroke-width": sw, "stroke-linejoin": "round" }, E.far);
      // ---- the hull
      E.finG = el("g", {}, E.hull);
      el("path", { d: P([[-22, 10.6], [-33, 23.6], [-39.4, 24], [-36.6, 8.2], [-30, 9.6]]), fill: C.fin, stroke: JINK, "stroke-width": sw, "stroke-linejoin": "round" }, E.finG);
      el("path", { d: P([[-30.6, 20.8], [-38.8, 21.2], [-39.2, 23.2], [-32.6, 23]]), fill: "#f4c56e", opacity: 0.55 }, E.finG);
      el("path", { d: "M-33.6,-9 L-38.4,-21", fill: "none", stroke: "#8a5a12", "stroke-width": 0.06, opacity: 0.6 }, E.finG);
      E.body = el("path", { d: hullPath(), fill: gH, stroke: JINK, "stroke-width": 0.13, "stroke-linejoin": "round" }, E.hull);
      const cp = el("clipPath", { id: uid + "hc" }, d); el("path", { d: hullPath() }, cp);
      const inH = el("g", { "clip-path": `url(#${uid}hc)` }, E.hull);
      el("path", { d: "M40,-4.05 C30,-3.7 20,-3.6 -8,-3.6 C-20,-3.7 -30,-5.4 -40,-7.6 L-40,0 L40,0 Z", fill: C.belly }, inH); // the navy belly
      el("path", { d: "M40,-4.25 C30,-3.9 20,-3.8 -8,-3.8 C-20,-3.9 -30,-5.6 -40,-7.8", fill: "none", stroke: "#c9a23a", "stroke-width": 0.09 }, inH);
      el("path", { d: "M-40,-10.9 L40,-10.9 L40,-10.2 C20,-10.5 0,-10.5 -40,-10.2 Z", fill: "#ffffff", opacity: 0.7 }, inH); // crown highlight
      el("path", { d: "M36,-5.4 C34,-5.2 31,-5.0 28,-4.9", fill: "none", stroke: "#8f8e89", "stroke-width": 0.05 }, inH);
      // panel lines + doors
      let pl = ""; for (const x of [30.2, 21, 12, 3, -6, -15, -24, -31]) pl += `M${x},-10.8 L${x},-2.5 `;
      el("path", { d: pl + "M33,-7.0 L-33,-7.0", fill: "none", stroke: "#9a9993", "stroke-width": 0.035, opacity: 0.7 }, inH);
      let dr = ""; const door = (x, f) => { dr += `M${r2(x - 0.55)},${r2(-f)} l0,-1.95 q0,-0.2 0.2,-0.2 l0.7,0 q0.2,0 0.2,0.2 l0,1.95 Z `; };
      [27.5, 13.5, -4, -22].forEach((x) => door(x, 5.0)); [24, 2, -18].forEach((x) => door(x, 8.0));
      el("path", { d: dr, fill: "none", stroke: "#6d6c68", "stroke-width": 0.07 }, inH);
      // grime: thin streaks under the doors and behind the wing root
      let gr = ""; for (let i = 0; i < 26; i++) { const x = -30 + i * 2.35 + hsh(i) * 1.2, y0 = -4.4 - hsh(i + 9) * 2.6; gr += `M${r2(x)},${r2(y0)} l${r2(-0.15 - hsh(i + 3) * 0.2)},${r2(0.6 + hsh(i + 5) * 1.3)} `; }
      el("path", { d: gr, fill: "none", stroke: "#77756d", "stroke-width": 0.05, opacity: 0.35, "stroke-linecap": "round" }, inH);
      // the cockpit glass
      el("path", { d: "M31.3,-7.75 L33.5,-7.3 L34.5,-6.75 L33.0,-6.55 L31.2,-6.7 Z", fill: "#1c2633", stroke: JINK, "stroke-width": 0.07, "stroke-linejoin": "round" }, E.hull);
      el("path", { d: "M32.2,-7.5 L32.5,-6.62 M33.4,-7.25 L33.5,-6.6", fill: "none", stroke: "#cfd6de", "stroke-width": 0.06 }, E.hull);
      el("path", { d: "M31.6,-7.55 L33.2,-7.22 L33.1,-7.0 L31.6,-7.25 Z", fill: "#7fa3c4", opacity: 0.5 }, E.hull);
      // tailplane (near side) + the tail cone
      el("path", { d: P([[-28.5, 7.5], [-37.6, 7.0], [-39.6, 6.7], [-34, 6.9]]), fill: gW, stroke: JINK, "stroke-width": sw, "stroke-linejoin": "round", transform: "translate(0,1.2)" }, E.hull);
      // window rows (their lights are drawn by the state — see drawWindows)
      E.winG = el("g", {}, E.hull);
      // gear (hull layer): nose gear group pivots at its top when it folds; body + wing gear
      E.ngG = el("g", {}, E.hull);
      el("path", { d: "M30,-3.0 L30,-0.7 M29.3,-2.9 L30,-1.7", fill: "none", stroke: "#8b8f94", "stroke-width": 0.26, "stroke-linecap": "round" }, E.ngG);
      el("path", { d: "M29.6,-3.05 L29.2,-2.2 L29.6,-2.2 Z M30.5,-3.05 L30.9,-2.2 L30.5,-2.2 Z", fill: "#d5d4cd", stroke: JINK, "stroke-width": 0.05 }, E.ngG);
      E.nw = el("g", { transform: "translate(30,-0.62)" }, E.ngG); wheel(E.nw, JET.wheelN);
      E.mgG = el("g", {}, E.hull);
      el("path", { d: "M1.4,-4.2 L1.4,-0.9 M-2.4,-3.0 L-2.4,-0.9 M0.6,-0.72 L2.2,-0.72 M-3.9,-0.72 L-0.9,-0.72 M1.4,-2.6 L3.0,-3.9", fill: "none", stroke: "#8b8f94", "stroke-width": 0.3, "stroke-linecap": "round" }, E.mgG);
      E.mw = [2.2, 0.6, -0.9, -2.4, -3.9].map((x) => { const g = el("g", { transform: `translate(${x},-0.7)` }, E.mgG); wheel(g, JET.wheelM); return g; });
      // ---- near side: the wing + pylons + pods
      const gW2 = lg("gw2", 0, -5, 0, 6, [[0, "#c9cbcc"], [1, "#84878b"]]);
      E.nearW = el("path", { d: W3([[12, 4.3, 3.2], [-14.5, 6.3, 38], [-16.4, 6.5, 38.6], [-18.8, 6.3, 38], [-12.5, 5.0, 16], [-8.5, 3.9, 3.2]]), fill: gW2, stroke: JINK, "stroke-width": sw, "stroke-linejoin": "round" }, E.nin);
      el("path", { d: W3([[10.6, 4.35, 3.6], [-14.8, 6.32, 37.4]]).replace(" Z", ""), fill: "none", stroke: "#f1f1ee", "stroke-width": 0.16, opacity: 0.85 }, E.nin);
      el("path", { d: W3([[-6.2, 4.0, 5], [-15.6, 5.8, 30]]).replace(" Z", "") + " " + W3([[3, 4.5, 8], [-9.4, 4.6, 8.6]]).replace(" Z", "") + " " + W3([[-4, 5.2, 22], [-13.6, 5.4, 22.6]]).replace(" Z", ""), fill: "none", stroke: "#6d7074", "stroke-width": 0.05, opacity: 0.8 }, E.nin);
      E.flap = el("path", { d: W3([[-8.8, 3.6, 4], [-18.4, 5.9, 36], [-19.9, 5.2, 36], [-10.4, 2.9, 4]]), fill: "#8b8f94", stroke: JINK, "stroke-width": 0.06, opacity: 0 }, E.nin);
      E.pods = {};
      for (const [name, Pd] of Object.entries(JET.pods)) {
        const near = Pd.lat > 0, par = name === "near_in" ? E.nin : name === "near_out" ? E.nout : E.far, g = el("g", {}, par), L = Pd.x0 - Pd.x1, cx = (Pd.x0 + Pd.x1) / 2;
        const inner = el("g", { transform: `translate(${r2(cx)},${r2(-JET.podH + Pd.lat * dk)}) scale(${r3(1 + Pd.lat * 0.0035)})` }, g), R = JET.podR, hl = L / 2;
        el("path", { d: `M${r2(hl - 2.2)},${r2(-R)} L${r2(-hl + 0.4)},${r2(-R - 1.6)} L${r2(-hl - 1.4)},${r2(-R - 1.7)} L${r2(-hl + 0.2)},${r2(-R + 0.2)} Z`, fill: near ? "#9da1a5" : "#6f7377", stroke: JINK, "stroke-width": 0.07, "stroke-linejoin": "round" }, inner); // pylon
        const body = el("path", { d: `M${r2(hl)},${r2(-R * 0.94)} C${r2(hl * 0.2)},${r2(-R * 1.08)} ${r2(-hl * 0.5)},${r2(-R * 0.98)} ${r2(-hl)},${r2(-R * 0.62)} L${r2(-hl)},${r2(R * 0.62)} C${r2(-hl * 0.5)},${r2(R * 0.98)} ${r2(hl * 0.2)},${r2(R * 1.08)} ${r2(hl)},${r2(R * 0.94)} C${r2(hl + 0.28)},${r2(R * 0.4)} ${r2(hl + 0.28)},${r2(-R * 0.4)} ${r2(hl)},${r2(-R * 0.94)} Z`, fill: near ? gP : "#8d8f8e", stroke: JINK, "stroke-width": 0.1, "stroke-linejoin": "round" }, inner);
        el("path", { d: `M${r2(hl - 0.9)},${r2(-R * 1.0)} C${r2(hl - 0.5)},${r2(-R * 0.4)} ${r2(hl - 0.5)},${r2(R * 0.4)} ${r2(hl - 0.9)},${r2(R * 1.0)}`, fill: "none", stroke: "#b9bbbd", "stroke-width": 0.16 }, inner); // the polished lip ring
        el("path", { d: `M${r2(-hl * 0.15)},${r2(-R)} L${r2(-hl * 0.15)},${r2(R)}`, fill: "none", stroke: "#77756d", "stroke-width": 0.05, opacity: 0.7 }, inner);
        el("path", { d: `M${r2(-hl)},${r2(-R * 0.5)} L${r2(-hl - 0.9)},${r2(-R * 0.3)} L${r2(-hl - 0.9)},${r2(R * 0.3)} L${r2(-hl)},${r2(R * 0.5)} Z`, fill: "#4a4d51", stroke: JINK, "stroke-width": 0.07 }, inner); // the exhaust cone
        const mouth = el("ellipse", { cx: r2(hl + 0.05), cy: 0, rx: 0.3, ry: r2(R * 0.9), fill: "#22252a", stroke: JINK, "stroke-width": 0.06 }, inner);
        const fan = el("path", { fill: "none", stroke: "#8a8f96", "stroke-width": 0.07 }, inner);
        const rev = el("path", { d: `M${r2(-hl * 0.2)},${r2(-R * 1.02)} L${r2(-hl * 0.2)},${r2(R * 1.02)}`, fill: "none", stroke: "#15171a", "stroke-width": 0.5, opacity: 0 }, inner);
        E.pods[name] = { g, inner, body, mouth, fan, rev, cx, L, near };
      }
    }
    function wheel(g, r) {
      el("circle", { r: r2(r), fill: "#1e1f22", stroke: JINK, "stroke-width": 0.07 }, g); el("circle", { r: r2(r * 0.45), fill: "#b8bcc0", stroke: "#55585c", "stroke-width": 0.04 }, g);
      el("path", { d: `M${r2(-r * 0.42)},0 L${r2(r * 0.42)},0 M0,${r2(-r * 0.42)} L0,${r2(r * 0.42)}`, fill: "none", stroke: "#55585c", "stroke-width": 0.06 }, g);
    }
    // the front / rear view pieces shown through the turn: the wings' span and the fuselage's round section
    function makeFront(E, o, uid) {
      const g = E.front; E.fWing = el("g", {}, g); E.fBody = el("g", {}, g);
      el("path", { d: "M-40,-6.6 L-3,-4.6 L3,-4.6 L40,-6.6 L40,-6.2 L3,-3.7 L-3,-3.7 L-40,-6.2 Z", fill: "#a7abae", stroke: JINK, "stroke-width": 0.1, "stroke-linejoin": "round" }, E.fWing);
      el("path", { d: "M-15,-8.4 L15,-8.4 L15,-8.1 L-15,-8.1 Z", fill: "#a7abae", stroke: JINK, "stroke-width": 0.08 }, E.fWing);
      for (const lat of [-26, -14, 14, 26]) { el("circle", { cx: lat, cy: -JET.podH - Math.abs(lat) * 0.03, r: JET.podR, fill: "#e9e7df", stroke: JINK, "stroke-width": 0.1 }, E.fWing); el("circle", { cx: lat, cy: -JET.podH - Math.abs(lat) * 0.03, r: JET.podR * 0.78, fill: "#22252a" }, E.fWing); }
      el("path", { d: "M-0.25,-10.6 L-0.2,-24 L0.2,-24 L0.25,-10.6 Z", fill: o.finColor || "#e0962a", stroke: JINK, "stroke-width": 0.08 }, E.fBody);
      el("ellipse", { cx: 0, cy: -6.65, rx: 3.55, ry: 4.25, fill: o.color || "#f3f2ec", stroke: JINK, "stroke-width": 0.13 }, E.fBody);
      el("path", { d: "M-3.3,-5.0 C-2.6,-2.2 2.6,-2.2 3.3,-5.0 C2,-4.4 -2,-4.4 -3.3,-5.0 Z", fill: o.bellyColor || "#1d2e4f" }, E.fBody);
      E.fGlass = el("path", { d: "M-2.1,-7.9 L2.1,-7.9 L2.5,-7.0 L-2.5,-7.0 Z", fill: "#1c2633", stroke: JINK, "stroke-width": 0.07 }, E.fBody);
      el("path", { d: "M-0.5,-2.6 L-0.5,-0.6 M0.5,-2.6 L0.5,-0.6 M-5.6,-3.6 L-5.6,-0.7 M5.6,-3.6 L5.6,-0.7 M-2.4,-2.7 L-2.4,-0.7 M2.4,-2.7 L2.4,-0.7", fill: "none", stroke: "#8b8f94", "stroke-width": 0.28 }, E.fBody);
      for (const x of [-0.5, 0.5, -5.6, 5.6, -2.4, 2.4]) el("ellipse", { cx: x, cy: -0.66, rx: 0.3, ry: 0.66, fill: "#1e1f22" }, E.fBody);
    }
    // the PAINTED jet: o.art = { plate, poly (outline, plate px), nose: [x, y], tail: [x, y], ground: y (the wheels' contact line), main?: x (the
    //   main gear's x; else from nose / tail), layers?: [{ poly, lat }] (pieces nearer the camera than the hull — the near pods — re-drawn at their
    //   own depth so the dead between hull and pod are hidden by the pod), nose_gear?: poly (folds away), hide?: [poly…] (never drawn) }
    function artFrame(o) {
      const a = o.art, L = Math.abs(a.nose[0] - a.tail[0]) || 1, mpp = (JET.nose - JET.tail) / L, sx = a.nose[0] >= a.tail[0] ? 1 : -1; // the sprite's own nose direction
      const main = a.main ?? a.nose[0] - sx * (JET.nose / mpp), gy = a.ground ?? Math.max(a.nose[1], a.tail[1]) + 5.4 / mpp;
      return { mpp, sx, main, gy, tf: `matrix(${r3(sx * mpp)},0,0,${r3(mpp)},${r3(-sx * main * mpp)},${r3(-gy * mpp)})`, toLocal: (p) => [sx * (p[0] - main) * mpp, (gy - p[1]) * mpp] };
    }
    function makeArt(E, o, uid) {
      const a = o.art, F = artFrame(o), d = el("defs", {}, E.hull), pts = (pl) => pl.map((p) => `${r1(p[0])},${r1(p[1])}`).join(" ");
      const piece = (parent, poly, holes, id) => {
        const cp = el("clipPath", { id: uid + id }, d); let dd = "M" + poly.map((p) => `${r1(p[0])},${r1(p[1])}`).join(" L") + " Z"; for (const h of holes || []) dd += " M" + h.map((p) => `${r1(p[0])},${r1(p[1])}`).join(" L") + " Z";
        el("path", { d: dd, "clip-rule": "evenodd", "fill-rule": "evenodd" }, cp);
        const g = el("g", { transform: F.tf }, parent), gi = el("g", { "clip-path": `url(#${uid + id})` }, g);
        el("image", { href: urlJ(a.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, gi);
        const tn = a.tint === false ? null : a.tint || (o._stage && o._stage.shot.stage.tint) || null; if (tn) el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: tn.color || "#06142a", opacity: tn.alpha ?? 0.35 }, gi);
        return g;
      };
      const holes = [...(a.hide || []), ...(a.nose_gear ? [a.nose_gear] : [])];
      piece(E.hull, a.poly, holes, "ap");
      E.ngG = el("g", {}, E.hull); if (a.nose_gear) piece(E.ngG, a.nose_gear, null, "ag");
      (a.layers || []).forEach((Ly, i) => { const par = (Ly.lat ?? 14) > 20 ? E.nout : (Ly.lat ?? 14) > 0 ? E.nin : E.far; piece(par, Ly.poly, null, "al" + i); });
      E.winG = el("g", {}, E.hull); E.art = F; E.pods = {};
      // invisible pod anchors (the fan / flames are drawn in the fx layers at these places)
      for (const [name, Pd] of Object.entries(JET.pods)) { const P2 = (a.pods && a.pods[name]) || null, near = Pd.lat > 0, par = name === "near_in" ? E.nin : name === "near_out" ? E.nout : E.far; let cx = (Pd.x0 + Pd.x1) / 2, L = Pd.x0 - Pd.x1, hy = JET.podH; if (P2) { const q0 = F.toLocal(P2.lip), q1 = F.toLocal(P2.exhaust); cx = (q0[0] + q1[0]) / 2; L = Math.abs(q0[0] - q1[0]); hy = (q0[1] + q1[1]) / 2 + (o.art.flat ? 0 : 0); } const g = el("g", {}, par), inner = el("g", { transform: `translate(${r2(cx)},${r2(-hy)})` }, g); E.pods[name] = { g, inner, cx, L, near, art: true, hy, flatY: !!P2 }; }
    }

    // window rows: o.cabin_lights = { upper?: state | [[t, state]], lower?: …, out?: { at, gap? (s per group, 0.5), row?: "upper" | "lower" | "both", from?: "nose" | "tail", groups? (8), to?: state ("black") }, flicker? }
    // states: "lit" (warm) | "night" (dim blue) | "black". On a painted jet give `art.rows: { upper: { from: [x, y], to: [x, y], n, w?, h? }, lower }`
    // (plate px) and `art.painted: "lit" | "black"` (what the picture shows: only the difference is drawn).
    const WST = { lit: ["#ffd98a", 1], night: ["#5d7fae", 0.75], black: ["#14171c", 1], off: ["#14171c", 1] };
    function rowsOf(o, E) {
      if (E._rows) return E._rows; const R = {};
      const mk = (name, x0, x1, h, n, w, hh) => { R[name] = Array.from({ length: n }, (_, i) => ({ x: lerp(x0, x1, n > 1 ? i / (n - 1) : 0), h, w, hh })); };
      if (o.art && o.art.rows) { for (const [name, r] of Object.entries(o.art.rows)) { const a = E.art.toLocal(r.from), b = E.art.toLocal(r.to), n = r.n ?? 40;
        // `xs` (plate px, measured by jet_cutout.py `--row name:box:auto`): one window per painted window — door gaps keep their place
        if (Array.isArray(r.xs) && r.xs.length) { const dx = (r.to[0] - r.from[0]) || 1; R[name] = r.xs.map((x) => { const u = (x - r.from[0]) / dx, q = E.art.toLocal([x, lerp(r.from[1], r.to[1], u)]); return { x: q[0], h: q[1], w: (r.w ?? 5) * E.art.mpp, hh: (r.h ?? 7) * E.art.mpp }; }); continue; }
        R[name] = Array.from({ length: n }, (_, i) => ({ x: lerp(a[0], b[0], n > 1 ? i / (n - 1) : 0), h: lerp(a[1], b[1], n > 1 ? i / (n - 1) : 0), w: (r.w ?? 5) * E.art.mpp, hh: (r.h ?? 7) * E.art.mpp })); } }
      else { mk("upper", 22.6, -19.5, 9.05, 58, 0.34, 0.46); mk("lower", 26.2, -27, 6.1, 72, 0.34, 0.46); }
      for (const [name, L] of Object.entries(R)) { const g = el("g", {}, E.winG); L.forEach((w) => { w.el = el("rect", { x: r2(w.x - w.w / 2), y: r2(-w.h - w.hh / 2), width: r2(w.w), height: r2(w.hh), rx: r2(w.w * 0.3), fill: "#14171c" }, g); }); R[name].glow = el("path", { fill: "none", stroke: "#ffd98a", "stroke-width": 1.5, "stroke-linecap": "round", opacity: 0 }, E.winG); }
      return (E._rows = R);
    }
    function stateAt(v, t, d0) { if (v == null) return d0; if (typeof v === "string") return v; let s = d0; for (const k of v) if (t >= k[0]) s = k[1]; return s; }
    function winState(o, name, i, n, t) {
      const CL = o.cabin_lights || {}; let st = stateAt(CL[name], t, o.art ? o.art.painted || "black" : "black");
      const O = CL.out; if (O && (O.row == null || O.row === "both" || O.row === name)) { const G = O.groups ?? 8, gi = Math.floor((i / n) * G), k = (O.from || "nose") === "nose" ? gi : G - 1 - gi, off = (O.row === "both" || O.row == null) && name === "lower" ? G : 0; if (t >= (O.at ?? 0) + (k + off) * (O.gap ?? 0.5)) st = O.to || "black"; }
      const N = CL.on; if (N && (N.row == null || N.row === "both" || N.row === name)) { const G = N.groups ?? 8, gi = Math.floor((i / n) * G), k = (N.from || "nose") === "nose" ? gi : G - 1 - gi; if (t >= (N.at ?? 0) + k * (N.gap ?? 0.5)) st = N.to || "lit"; }
      return st;
    }
    function drawWindows(E, o, t) {
      const R = rowsOf(o, E), painted = o.art ? o.art.painted || null : null;
      for (const [name, L] of Object.entries(R)) {
        let gd = "", lit = 0;
        L.forEach((w, i) => {
          const st = winState(o, name, i, L.length, t), c = WST[st] || WST.black, fl = st === "lit" && o.cabin_lights && o.cabin_lights.flicker ? 0.85 + 0.15 * Math.sin(t * 23 + i * 1.7) * Math.sin(t * 7.1 + i) : 1;
          if (w._st !== st) { w._st = st; w.el.setAttribute("fill", c[0]); }
          const op = painted && painted === st ? 0 : c[1] * fl; if (w._op !== op) { w._op = op; w.el.setAttribute("opacity", r2(op)); }
          if (st === "lit") { lit++; if (i % 3 === 0) gd += `M${r2(w.x - 0.5)},${r2(-w.h)} L${r2(w.x + 0.5)},${r2(-w.h)} `; }
        });
        L.glow.setAttribute("d", gd); L.glow.setAttribute("opacity", lit ? 0.16 : 0);
      }
    }

    // ================================================================ particles (world px; drawn at world − scroll)
    function pool(g, n, attrs) { return Array.from({ length: n }, () => el("circle", { opacity: 0, ...attrs }, g)); }
    function putPuffs(PL, list) { let k = 0; for (const p of list) { if (k >= PL.length) break; const c = PL[k++]; c.setAttribute("cx", r1(p[0])); c.setAttribute("cy", r1(p[1])); c.setAttribute("r", r1(Math.max(0.5, p[2]))); c.setAttribute("opacity", r3(clamp(p[3], 0, 1))); if (p[4]) c.setAttribute("fill", p[4]); } for (; k < PL.length; k++) if (PL[k]._on !== 0) PL[k].setAttribute("opacity", 0); }
    // a steady emitter: `rate` puffs / s born at src(tb) (world px) while on(tb); each lives `life` s
    function emit(out, t, rate, life, on, src, shape, seed) {
      const k1 = Math.floor(t * rate), k0 = Math.max(0, k1 - Math.ceil(life * rate));
      for (let k = k0; k <= k1; k++) { const tb = k / rate, age = t - tb; if (age < 0 || age > life || !on(tb)) continue; const p = src(tb, k); if (!p) continue; shape(out, p, age / life, age, hsh(k * 1.37 + seed), hsh(k * 2.11 + seed + 5), k); }
    }

    // ================================================================ OBJ bigjet
    // { type: "bigjet", id, layer: "actors" (sorted with the figures: set it), x, y (the MAIN GEAR on the runway centreline), face: 1 | -1 (nose
    //   right / left), ppm? (px per metre; default from the plate's ground at y), scale?, depthK? (0.3: screen px down per metre toward the camera,
    //   in metres — the lanes of the pods), moves?: [{ at, dur, to: [x, y], ease? }], cruise?: px/s | [[t, px/s]] (held in frame while the world
    //   scrolls: pair with `plate_scroll { speed }` of the same keys; the run-down crowds scroll by themselves), turn?: { at, dur? (6) } (180° on
    //   the turning circle), land?: { at, flare? (5°), nose? (1.5 s), sink? (m/s 2.2) } | alt?: [[t, m]], pitch?: [[t, deg]] (+ = nose down),
    //   nose_fold?: t | { at, dur?, deg? (5.4) } (the nose gear folds, the nose drops on its belly), sink?: [[t, m]], slide?: [[t0, t1]] (the belly
    //   slide: dust, sparks, a furrow), grass?: [[t0, t1]] (wheels on soft ground: earth thrown), engines?: { near_in: { on | start, spool?,
    //   flameout?, reverse?, stop? }, near_out, far_in, far_out } | "all", crash?: { at, dust? (1) } (the stop against a wall: a dust burst at the
    //   nose, a shake), cabin_lights? (window rows — see drawWindows), flaps?: [[t, 0..1]], art? (the painted jet — see makeArt), shadow?: false,
    //   shake?: false, color? / bellyColor? / finColor?, points?: { name: [x m, h m, lat m] } }
    function jetWorld(o, S, t, p) { const q = jetPt(o, t, S, p), A = jetAt(o, t, S); return [q[0] + A.face0 * A.w, q[1]]; } // a local point in WORLD px (scroll added)
    OBJ.bigjet = {
      make(g, o, id) {
        const uid = sidJ(id) + "j", S = o._stage;
        const E = { hull: g, uid, far: el("g", {}, null), nin: el("g", {}, null), nout: el("g", {}, null), fx: el("g", {}, null), front: el("g", { opacity: 0 }, null) };
        E.layers = [{ g: E.far, z: 0 }, { g: E.nin, z: 0 }, { g: E.nout, z: 0 }, { g: E.front, z: 0 }, { g: E.fx, z: 0 }];
        E.gnd = el("g", {}, S && S.back ? S.back : g); E.shadow = el("ellipse", { fill: "#000", opacity: 0 }, E.gnd); E.furrow = el("path", { fill: "none", stroke: "#3d3324", "stroke-linecap": "round", opacity: 0 }, E.gnd); E.skid = el("path", { fill: "none", stroke: "#1b1b1b", opacity: 0 }, E.gnd);
        if (o.art && o.art.plate && o.art.poly) makeArt(E, o, uid); else makeCoded(E, o, uid);
        makeFront(E, o, uid);
        // fx (screen space): shimmer, flames, smoke, dust, sparks
        const d = el("defs", {}, E.fx), bl = el("filter", { id: uid + "bl", x: "-40%", y: "-40%", width: "180%", height: "180%" }, d); el("feGaussianBlur", { stdDeviation: 5 }, bl);
        E.K = F13.kit(d, uid + "k");
        E.dustG = el("g", { filter: `url(#${uid}bl)` }, E.fx); E.dust = pool(E.dustG, 110, { fill: "#b9ad93" });
        E.smokeG = el("g", { filter: `url(#${uid}bl)` }, E.fx); E.smoke = pool(E.smokeG, 70, { fill: "#2b2a29" });
        E.shim = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, E.fx);
        E.fl = {}; for (const name of Object.keys(JET.pods)) { const fg = el("g", {}, E.fx), L = F13.layers(fg, E.K); const fg2 = el("g", {}, E.fx), L2 = F13.layers(fg2, E.K); E.fl[name] = { g: fg, g2: fg2, back: F13.unit(L, E.K), fwd: F13.unit(L2, E.K) }; }
        E.spark = el("path", { fill: "none", stroke: "#ffd27a", "stroke-linecap": "round", opacity: 0 }, E.fx);
        E.chunk = el("path", { fill: "#5a4a35", stroke: "none", opacity: 0 }, E.fx);
        return E;
      },
      draw(E, o, t, on, S) {
        const show = on ? 1 : 0; for (const g of [E.hull, E.far, E.nin, E.nout, E.fx, E.gnd]) g.setAttribute("opacity", show); if (!on) { E.front.setAttribute("opacity", 0); return; }
        const A = jetAt(o, t, S), dk = dkOf(o), ppm = A.ppm, cy = Math.cos(A.yaw * D2R), sy = Math.abs(Math.sin(A.yaw * D2R));
        // wheel bumps over bodies (events from the run-down crowds)
        let bump = 0; for (const b of o._bumps41 || []) { const q = t - b; if (q >= 0 && q < 0.3) bump += Math.sin(q * 34) * (1 - q / 0.3); } bump = clamp(bump, -1.4, 1.4) * 0.07;
        const base = `translate(${r1(A.X)},${r1(A.Y - (A.alt - A.sink + bump) * ppm)})`, sx = A.face0 * cy;
        const side = `${base} scale(${r3(sx * ppm)},${r3(ppm)}) rotate(${r2(A.pitch)})`, sideOp = Math.abs(cy) < 0.1 ? 0 : 1;
        for (const g of [E.hull, E.far, E.nin, E.nout]) { g.setAttribute("transform", side); g.setAttribute("opacity", sideOp); }
        if (E.nearW && !o.art) { const fk = kv(o.flaps, t, 0); E.flap.setAttribute("opacity", r2(fk)); E.flap.setAttribute("transform", `translate(0,${r2(fk * 0.7)})`); }
        // depth: hull at the centreline, the near wing + inner pod, the outer pod, the far side
        o._z = A.Y; E.layers[0].z = laneY(o, A, -14) + 1; E.layers[1].z = laneY(o, A, 14) + 2; E.layers[2].z = laneY(o, A, 26) + 2; E.layers[3].z = A.Y + 1; E.layers[4].z = laneY(o, A, 30) + 6;
        // the turn: the wings' span opens as the side view narrows
        if (sy > 0.06) { E.front.setAttribute("opacity", 1); E.front.setAttribute("transform", `${base} scale(${r3(ppm)},${r3(ppm)})`); E.fWing.setAttribute("transform", `scale(${r3(sy)},1)`); const bo = sm((sy - 0.72) / 0.22); E.fBody.setAttribute("opacity", r2(bo)); E.fGlass.setAttribute("opacity", A.yaw < 90 === (A.face0 > 0) ? 1 : 1); } else E.front.setAttribute("opacity", 0);
        // gear: wheels roll, the nose gear folds back
        const roll = ((jetBase(o, t, S).x * A.face0 + A.w) / ppm);
        if (E.nw) { E.nw.setAttribute("transform", `translate(30,-0.62) rotate(${r1((roll / JET.wheelN) * 57.3 % 360)})`); E.mw.forEach((g, i) => g.setAttribute("transform", `translate(${[2.2, 0.6, -0.9, -2.4, -3.9][i]},-0.7) rotate(${r1(((roll / JET.wheelM) * 57.3 + i * 40) % 360)})`)); }
        if (E.ngG) { const f = clamp(A.fold * 1.15, 0, 1); E.ngG.setAttribute("transform", o.art ? `translate(0,${r2(-f * 0.4)})` : `rotate(${r1(-f * 82)},30,-3.0)`); E.ngG.setAttribute("opacity", f > 0.96 ? 0 : 1); }
        if (o.cabin_lights || !o.art) drawWindows(E, o, t);
        // ground shadow under the belly
        if (o.shadow !== false) { const a0 = jetPt(o, t, S, [-2, 0], { ...A, pitch: 0, alt: 0, sink: 0 }), k = clamp(1 - A.alt / 12, 0.15, 1); E.shadow.setAttribute("cx", r1(a0[0])); E.shadow.setAttribute("cy", r1(A.Y + 2 * dk * ppm)); E.shadow.setAttribute("rx", r1(Math.max(4, (34 * Math.abs(cy) + 30 * sy) * ppm))); E.shadow.setAttribute("ry", r1(Math.max(2, (9 * dk + 0.6) * ppm * (0.6 + 0.4 * k)))); E.shadow.setAttribute("opacity", r2(0.2 * k)); }
        drawFx(E, o, t, S, A);
      },
      // other modules ask where a named point is: OBJ.bigjet.point(E, o, name, t, S) → [x, y]
      point(E, o, name, t, S) { const p = Array.isArray(name) ? name : (o.points && o.points[name]) || JET.points[name]; return p ? jetPt(o, t, S, p) : null; },
    };

    function drawFx(E, o, t, S, A) {
      const ppm = A.ppm, dk = dkOf(o), f0 = A.face0, scr = (wp) => [wp[0] - f0 * A.w, wp[1]];
      const dust = [], smoke = [];
      // ---- engines: fan, shimmer, start puff, reverse haze, the cough of fire, black smoke
      let shim = "", shimOp = 0;
      for (const [name, Pd] of Object.entries(JET.pods)) {
        const es = engState(o, name, t), Q = E.pods[name], Gp = geoOf(o).pods[name], lat = Gp.lat, hy = Gp.h, art = !!o.art;
        const lip = jetPt(o, t, S, [Gp.x0, hy, lat], A), exh = jetPt(o, t, S, [Gp.x1 - (art ? 0 : 0.8), hy, lat], A), dir = -f0 * Math.cos(A.yaw * D2R);
        if (art && lat < 0) continue; // a painted jet shows its near pods only
        if (Q && Q.fan) { const sp = es.k > 0.02 ? t * (4 + 26 * es.k) : (es.dead ? 6.2 : 0); let fd = ""; for (let i = 0; i < 5; i++) { const y = Math.sin(sp + i * 1.256) * JET.podR * 0.8; fd += `M${r2(Q.L / 2 - 0.2)},${r2(y)} L${r2(Q.L / 2 + 0.28)},${r2(y * 0.96)} `; } Q.fan.setAttribute("d", fd); Q.fan.setAttribute("opacity", es.k > 0.5 ? 0.35 : 0.9); Q.rev.setAttribute("opacity", es.rev ? 0.9 : 0); }
        const Fl = E.fl[name]; let fb = 0, ff = 0;
        if (es.k > 0.05 && !es.dead) { // heat shimmer streaming back from the exhaust
          const n = 5, len = (9 + 16 * es.k) * ppm;
          for (let i = 0; i < n; i++) { const yy = exh[1] + (i - 2) * 0.42 * ppm, ph = t * 9 + i * 1.9; shim += `M${r1(exh[0])},${r1(yy)} `; for (let k = 1; k <= 6; k++) shim += `L${r1(exh[0] + dir * (len * k) / 6)},${r1(yy + Math.sin(ph - k * 1.1) * (0.12 + 0.07 * k) * ppm - k * 0.05 * ppm)} `; }
          shimOp = Math.max(shimOp, 0.1 + 0.16 * es.k);
          if (es.start != null && es.start < 1.6) emit(smoke, t, 14, 1.5, (tb) => tb >= (o.engines[name].start ?? 0) && tb < (o.engines[name].start ?? 0) + 1.1, () => exh, (out, p, u, age, r, r2b) => out.push([p[0] + dir * (2 + 9 * u) * ppm, p[1] - (0.4 + 2.2 * u * r) * ppm, (0.7 + 2.6 * u) * ppm, 0.42 * (1 - u), "#6b6a68"]), 11);
          if (es.rev) emit(dust, t, 16, 1.1, () => true, () => lip, (out, p, u, age, r, r2b) => out.push([p[0] - dir * (1 + 12 * u) * ppm, p[1] + (r - 0.3) * 1.6 * ppm * u, (0.8 + 2.4 * u) * ppm, 0.3 * (1 - u), "#d7d3c8"]), 23);
        }
        if (es.dead) { // the cough: three bangs of flame out of the back (and one out of the mouth), then thick dark smoke
          const q = es.since; for (const [tb, k] of [[0, 1], [0.32, 0.75], [0.71, 0.5]]) { const u = (q - tb) / 0.26; if (u >= 0 && u < 1) fb = Math.max(fb, k * Math.sin(Math.PI * Math.sqrt(u))); }
          const uf = (q - 0.05) / 0.3; if (uf >= 0 && uf < 1) ff = Math.sin(Math.PI * uf);
          const fo = o.engines[name].flameout;
          emit(smoke, t, 13, 3.2, (tb) => tb >= fo && tb < fo + (o.engines[name].smoke ?? 9), (tb) => { const A2 = jetAt(o, tb, S), q2 = jetPt(o, tb, S, [Gp.x1 - 0.8, hy, lat], A2); return [q2[0] + f0 * A2.w, q2[1]]; }, (out, p, u, age, r, r2b) => { const s = scr(p); out.push([s[0] + (r - 0.5) * 1.2 * ppm, s[1] - (0.3 + 5.5 * u * (0.6 + 0.8 * r2b)) * ppm, (0.9 + 3.4 * u) * ppm, 0.62 * (1 - u) * Math.min(1, u * 8), r > 0.5 ? "#2b2a29" : "#45423f"]); }, 37);
        }
        const rotB = dir > 0 ? 90 : -90;
        Fl.g.setAttribute("opacity", fb > 0.01 ? 1 : 0); Fl.g2.setAttribute("opacity", ff > 0.01 ? 1 : 0);
        Fl.g.setAttribute("transform", `translate(${r1(exh[0])},${r1(exh[1])}) rotate(${rotB})`); Fl.g2.setAttribute("transform", `translate(${r1(lip[0])},${r1(lip[1])}) rotate(${-rotB})`);
        if (fb > 0.01) F13.drawU(Fl.back, 0, 0, 1.0 * ppm, 9.5 * ppm * fb, t * 2.2, 0.37, 0, 1); else F13.hideU(Fl.back);
        if (ff > 0.01) F13.drawU(Fl.fwd, 0, 0, 0.9 * ppm, 3.6 * ppm * ff, t * 2.6, 0.61, 0, 1); else F13.hideU(Fl.fwd);
      }
      E.shim.setAttribute("d", shim); E.shim.setAttribute("opacity", r2(shimOp)); E.shim.setAttribute("stroke-width", r1(Math.max(1, 0.16 * ppm)));
      // ---- the landing: tyre smoke where the mains (then the nose wheels) touch
      if (o.land) { const L = o.land, a = L.at ?? 1, nd = L.nose ?? 1.5; for (const [tb, px, n] of [[a, -1, 16], [a + nd, 30, 7]]) { const q = t - tb; if (q < 0 || q > 2.4) continue; const wp = jetWorld(o, S, tb, [px, 0.3]), s = scr(wp); for (let i = 0; i < n; i++) { const r = hsh(i * 3.1 + px), u = q / 2.4; dust.push([s[0] - f0 * (r * 9 + 14 * u * (0.4 + r)) * ppm, s[1] - (0.3 + 2.6 * u * hsh(i + 7)) * ppm + (hsh(i + 2) - 0.5) * 6 * dk * ppm, (0.6 + 2.8 * u) * ppm, 0.6 * (1 - u) * Math.min(1, q * 12), "#d9d6cf"]); } }
        // black rubber left on the concrete
        const q = t - a; if (q > 0) { const w0 = jetWorld(o, S, a, [-2, 0]), w1 = jetWorld(o, S, Math.min(t, a + 0.9), [-2, 0]), s0 = scr(w0), s1 = scr(w1); E.skid.setAttribute("d", `M${r1(s0[0])},${r1(s0[1] - 1.2 * dk * ppm)} L${r1(s1[0])},${r1(s1[1] - 1.2 * dk * ppm)} M${r1(s0[0])},${r1(s0[1] + 1.6 * dk * ppm)} L${r1(s1[0])},${r1(s1[1] + 1.6 * dk * ppm)}`); E.skid.setAttribute("stroke-width", r1(Math.max(1, 0.5 * dk * ppm))); E.skid.setAttribute("opacity", 0.4); } else E.skid.setAttribute("opacity", 0); }
      // ---- wheels on soft ground: earth and grass thrown behind the gear
      if (o.grass) emit(dust, t, 22, 0.9, (tb) => inWin(o.grass, tb) && Math.abs(jetAt(o, tb, S).v) > 1, (tb, k) => jetWorld(o, S, tb, [k % 3 === 0 ? 29.4 : -3.6, 0.2, (hsh(k) - 0.5) * 9]), (out, p, u, age, r, r2b) => { const s = scr(p); out.push([s[0] - f0 * (1 + 4 * u) * ppm * r, s[1] - (0.2 + 1.8 * u * r2b) * ppm, (0.35 + 1.3 * u) * ppm, 0.5 * (1 - u), "#7d6a4a"]); }, 53);
      // ---- the belly slide: dust rolling off the nose and along the belly, sparks, the furrow left behind
      let sp = "", spOp = 0, ch = "";
      if (o.slide) {
        emit(dust, t, 30, 1.9, (tb) => inWin(o.slide, tb) && Math.abs(jetAt(o, tb, S).v) > 0.6, (tb, k) => jetWorld(o, S, tb, [k % 2 ? 31 + hsh(k) * 3 : 4 + hsh(k) * 24, 0.2, (hsh(k + 4) - 0.5) * 7]), (out, p, u, age, r, r2b) => { const s = scr(p); out.push([s[0] - f0 * 3 * u * ppm * r, s[1] - (0.3 + 4.6 * u * (0.4 + r2b)) * ppm, (0.8 + 3.6 * u) * ppm, 0.55 * (1 - u) * Math.min(1, u * 9), r > 0.5 ? "#a5977b" : "#8a7b62"]); }, 71);
        if (inWin(o.slide, t) && Math.abs(A.v) > 1) { const c = jetPt(o, t, S, [30, 0.1], A); for (let i = 0; i < 14; i++) { const ph = fr(t * (5 + hsh(i) * 4) + hsh(i + 3)), a = (-0.2 - hsh(i + 1) * 0.9), L = (1.2 + 3 * ph) * ppm, x0 = c[0] - f0 * (hsh(i + 5) * 5) * ppm, y0 = c[1] + (hsh(i + 2) - 0.5) * 3 * dk * ppm; sp += `M${r1(x0 - f0 * L * Math.cos(a))},${r1(y0 + L * Math.sin(a) + ph * ph * 1.4 * ppm)} l${r1(-f0 * 0.6 * ppm)},${r1(-0.18 * ppm)} `; } spOp = 0.95;
          for (let i = 0; i < 9; i++) { const ph = fr(t * 2.3 + hsh(i + 20)), x0 = c[0] + f0 * 4 * ppm - f0 * ph * 9 * ppm, y0 = c[1] - Math.sin(ph * Math.PI) * (1.6 + 2.6 * hsh(i)) * ppm; ch += circ(x0, y0, (0.12 + 0.2 * hsh(i + 8)) * ppm); } }
        // the furrow: the track of the nose from the slide's start to now
        const w = (Array.isArray(o.slide) && Array.isArray(o.slide[0]) ? o.slide[0] : [0, 1e9]), t0 = w[0], t1 = Math.min(t, w[1] ?? 1e9);
        if (t1 > t0) { let d = ""; const n = 16; for (let i = 0; i <= n; i++) { const tb = lerp(t0, t1, i / n), s = scr(jetWorld(o, S, tb, [30, 0])); d += `${i ? "L" : "M"}${r1(s[0])},${r1(s[1])} `; } E.furrow.setAttribute("d", d); E.furrow.setAttribute("stroke-width", r1(Math.max(2, 5.5 * dk * ppm))); E.furrow.setAttribute("opacity", 0.5); } else E.furrow.setAttribute("opacity", 0);
      } else E.furrow.setAttribute("opacity", 0);
      // ---- the stop against the wall: one big burst of dust at the nose that hangs and drifts
      if (o.crash) { const C = o.crash, a = C.at ?? 0, q = t - a, life = C.hang ?? 6; if (q >= 0 && q < life) { const c = scr(jetWorld(o, S, a, [34, 3])), u = q / life, k = C.dust ?? 1; for (let i = 0; i < 34; i++) { const r = hsh(i * 1.7), r2b = hsh(i * 2.9 + 4), an = -Math.PI * (0.05 + 0.9 * r), sp2 = (4 + 13 * r2b) * ppm * k * (1 - Math.exp(-q * 2.2)); dust.push([c[0] + Math.cos(an) * sp2 * 1.5 - f0 * 4 * ppm * u + q * 6, c[1] + Math.sin(an) * sp2 * 0.75 - 1.2 * q * ppm * r, (2 + 5.5 * Math.min(1, q * 1.4) + 3 * u) * ppm * k * (0.6 + 0.6 * r), 0.6 * (1 - u) * Math.min(1, q * 14), i % 3 ? "#b1a48a" : "#93876f"]); } } }
      E.spark.setAttribute("d", sp); E.spark.setAttribute("opacity", spOp); E.spark.setAttribute("stroke-width", r1(Math.max(1.2, 0.14 * ppm)));
      E.chunk.setAttribute("d", ch); E.chunk.setAttribute("opacity", ch ? 0.9 : 0);
      putPuffs(E.dust, dust); putPuffs(E.smoke, smoke);
    }

    // ================================================================ crowd `rundown` — the dead on the runway run down by the jet
    // crowd { …, rundown: { jet: "<bigjet id>", frac? (1), all?: true (the ones BETWEEN the gear and the pods are knocked down by the wing's wash
    //   too), ingest?: false (a running engine swallows the ones in front of its mouth — the default), getup?: false | s (the washed ones get up),
    //   scroll?: false (a crowd painted to the screen while the world scrolls) } } — every member is hit when the part of the jet in ITS lane
    //   reaches it: the nose wheels (|lat| ≤ 1 m), the main gear (≤ 6.8 m), an engine pod (14 ± 1.9 m, 26 ± 1.9 m either side, at head height).
    //   The ones in the hull's lane go under the nose first (it passes over their heads) and fold under the wheels behind it. Wheels: knocked
    //   flat along the travel, hidden under the bogie as it rolls over, lying still behind it; pods: thrown back off the lip (fast) or spun aside
    //   (slow); a running engine: lifted off their feet into the mouth and gone (a dry puff out of the back). Cartoon — no blood, closed eyes.
    //   Events: H2Stage.E041B.rundown(S) (kills per kind, the ingests' times: put the engine's `flameout` after a few of them).
    const SHUT41 = { eyes: "closed", mouth: "none", noBlink: true };
    function rdEvents(S, C, members, o, R) {
      const Pp = jetPrep(o, S), dt = 0.04, ev = members.map(() => null), frac = R.frac ?? 1, f0 = o.face === -1 ? -1 : 1, dk = dkOf(o);
      const gearHalf = R.gear ?? 6.8, steps = Math.ceil((Pp.dur + 0.5) / dt), G = geoOf(o), lanes = R.lanes ?? dk > 0.12;
      const pick = members.map((m, mi) => { const r = hsh(m.ph * 91.3 + mi * 7.7); return r < (R.mix ? R.mix[0] : 0.14) ? "nose" : r < (R.mix ? R.mix[0] + R.mix[1] : 0.52) ? "main" : hsh(m.ph * 17.1 + mi) < 0.5 ? "near_in" : "near_out"; });
      const cs = members.map((m) => { const p = crowdState(C, m, 0); return [p.x, p.y]; });
      let prev = null;
      for (let i = 0; i <= steps; i++) {
        const t = i * dt, A = jetAt(o, t, S); if (A.yaw > 1 && A.yaw < 179) { prev = null; continue; }
        const dir = A.yaw > 90 ? -f0 : f0, wx = A.X + f0 * A.w;
        if (prev && A.v > 0.8) members.forEach((m, mi) => {
          if (ev[mi] || hsh(m.ph * 613.7 + mi) >= frac) return;
          if (i % 6 === 0) { const p = crowdState(C, m, t); cs[mi] = [p.x, p.y]; }
          const lat = (cs[mi][1] - A.Y) / (dk * A.ppm), al = Math.abs(lat); let off, kind, pod = null;
          if (!lanes) { const pk = pick[mi]; if (pk === "nose") { off = G.noseGear + 0.6; kind = "nose"; } else if (pk === "main") { off = G.mainFront; kind = "main"; } else { off = G.pods[pk].x0; kind = "pod"; pod = pk; } }
          else if (al <= 1.0) { off = G.noseGear + 0.6; kind = "nose"; }
          else if (al <= gearHalf) { off = G.mainFront; kind = "main"; }
          else if (Math.abs(al - 14) <= 1.9) { pod = lat > 0 ? "near_in" : "far_in"; off = G.pods[pod].x0; kind = "pod"; }
          else if (Math.abs(al - 26) <= 1.9) { pod = lat > 0 ? "near_out" : "far_out"; off = G.pods[pod].x0; kind = "pod"; }
          else if (R.all && al < 28) { off = -6; kind = "wash"; }
          else return;
          const d1 = (dir * (cs[mi][0] - wx)) / A.ppm, d0 = (dir * (cs[mi][0] - prev.wx)) / prev.ppm; // metres ahead of the main gear
          let ing = false; if (kind === "pod" && R.ingest !== false) { const es = engState(o, pod, t); ing = es.k > 0.5 && !es.dead && (!lanes || Math.abs(al - (pod.endsWith("in") ? 14 : 26)) <= 1.3); }
          const o2 = off + (ing ? 3.2 : 0);
          if (d0 > o2 && d1 <= o2) { const u = (d0 - o2) / Math.max(1e-6, d0 - d1), th = t - dt + dt * u, rr = hsh(m.ph * 31.7 + mi * 0.618), v = A.v;
            let rs = kind === "wash" ? "wash" : ing ? "ingest" : kind === "pod" ? (v > 9 ? (rr < 0.7 ? "thrown" : "aside") : rr < 0.45 ? "thrown" : "aside") : "flat";
            ev[mi] = { t: th, kind, pod, rs, lat, v, dir, x0: cs[mi][0], y0: cs[mi][1], off, r: rr, jet: o.id }; }
        });
        prev = { wx, ppm: A.ppm };
      }
      return ev;
    }
    function drawVictim(S, C, m, e, tau, plate, z, o) {
      const A = jetAt(o, e.t + tau, S), ppm = A.ppm, f0 = A.face0, ms = scaleAt(plate, e.y0, e.x0, C.ground) * (C.scale || 1), scr = (wx) => wx - f0 * A.w, rs = e.rs, d = e.dir;
      const J0 = joints(z ? POSE.z_stand() : POSE.stand());
      let x = e.x0, y = e.y0, J, face = -d, lift = 0, alpha = 1, cy = y, dur = 0.5;
      if (rs === "ingest") { // off its feet into the engine's mouth, then gone
        const Pd = geoOf(o).pods[e.pod], T = 0.34, u = clamp(tau / T, 0, 1), lip = jetPt(o, e.t + tau, S, [Pd.x0 + 0.2, Pd.h, Pd.lat], A), wl = lip[0] + f0 * A.w;
        const eu = u * u; x = lerp(e.x0, wl, eu); y = lerp(e.y0, lip[1] + 0.9 * ppm, eu); J = joints({ lean: -30 - 50 * u, ht: -20, air: true, legs: [{ a: -30 - 40 * u, k: 20 }, { a: -50 - 30 * u, k: 34 }], arms: [{ a: 150, e: 10 }, { a: 170, e: 20 }] });
        alpha = u > 0.82 ? 0 : 1; face = d; cy = laneY(o, A, Pd.lat) - 2; dur = T;
        m.cy = cy; draw(m.F, { x: scr(x), y, s: ms * (1 - 0.35 * eu), face, joints: J, expr: z ? "zombie" : "worried", t: tau, noShadow: true, alpha });
        bodyPuff(m.F, J, tau, false); if (m.F._d41) m.F._d41.setAttribute("opacity", 0); return true;
      }
      const sp = Math.min(40, e.v);
      if (rs === "thrown") { dur = 0.78; const thr = (2.6 + sp * 0.3) * (0.7 + 0.6 * e.r) * ppm, u = EASE.out(clamp(tau / (dur * 0.85), 0, 1)), ul = clamp(tau / (dur * 0.7), 0, 1); x = e.x0 + d * thr * u; lift = (0.8 + sp * 0.05) * ppm * 4 * ul * (1 - ul); y = e.y0 + Math.sign(e.lat || 1) * 1.2 * dk0(o) * ppm * u; J = downJ("thrown", tau, J0, dur); face = -d; }
      else if (rs === "aside") { dur = 0.72; const u = EASE.out(clamp(tau / (dur * 0.85), 0, 1)); x = e.x0 + d * (1.2 + 1.5 * e.r) * ppm * u; y = e.y0 + Math.sign(e.lat || 1) * (2.4 + 1.8 * e.r) * dk0(o) * ppm * u; J = downJ("spin", tau, J0, dur); face = -d; }
      else if (rs === "wash") { dur = 0.8; const u = EASE.out(clamp(tau / dur, 0, 1)); x = e.x0 - d * (0.8 + 1.4 * e.r) * ppm * u; J = downJ("back", tau, J0, dur); face = d; }
      else { // flat: knocked along the travel, under the wheels, lying behind them
        dur = 0.42; const u = EASE.out(clamp(tau / (dur * 1.4), 0, 1)); x = e.x0 + d * (0.7 + 1.1 * e.r + sp * 0.04) * ppm * u; J = downJ(e.r < 0.5 ? "back" : "fwd", tau, J0, dur); face = e.r < 0.5 ? -d : d;
        const span = e.kind === "nose" ? 1.6 : geoOf(o).mainSpan, pass = span / Math.max(1.5, e.v); if (tau < pass + 0.1) cy = A.Y - 3; // hidden behind the bogie while it rolls over
      }
      m.cy = cy;
      draw(m.F, { x: scr(x), y: y - lift, s: ms, face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.14 ? SHUT41 : null, t: tau, noShadow: !!lift, alpha: 1 });
      bodyPuff(m.F, J, tau, true);
      if (!m.F._d41) m.F._d41 = el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g);
      const ua = tau - dur * 0.62; if (ua < 0 || ua > 0.7) m.F._d41.setAttribute("opacity", 0); else { m.F._d41.setAttribute("cx", -12); m.F._d41.setAttribute("cy", r1(-2 - 6 * ua)); m.F._d41.setAttribute("rx", r1(10 + 22 * ua)); m.F._d41.setAttribute("ry", r1(3 + 5 * ua)); m.F._d41.setAttribute("opacity", r3(0.5 * (1 - ua / 0.7))); }
      return true;
    }
    const dk0 = dkOf;
    function mountRundown(S) {
      const bumps = new Map(), sum = [];
      for (const cw of S.crowds || []) {
        const C = cw.C, R = C.rundown; if (!R || C.kind === "animal") continue;
        const o = findJet(S, R.jet); if (!o) { (S._e41warn = S._e41warn || hid(S, "_e41warn", [])).push(`rundown: no bigjet "${R.jet}"`); continue; }
        const members = cw.m, ev = rdEvents(S, C, members, o, R), prevHook = C._e25, scrollOn = R.scroll !== false && o.cruise != null;
        // the kill list other passes / the gates read (an ordinary kill wave of the crowd keeps its own entries)
        const K0 = C.kill ? crowdKills(C, members).slice() : new Array(members.length).fill(null);
        ev.forEach((e, i) => { if (!e) return; if (e.rs === "wash" && R.getup !== false && R.getup != null) return; if (!K0[i] || K0[i].t > e.t) K0[i] = { t: e.t, style: e.rs === "thrown" ? "thrown" : e.rs === "aside" ? "spin" : "fwd", fx: true, dur: 0.8, _jet41: e }; });
        if (!C.kill) C.kill = []; hid(C, "_kills", K0);
        if (!bumps.has(o)) bumps.set(o, []); ev.forEach((e) => { if (e && e.rs === "flat") bumps.get(o).push(e.t); });
        sum.push({ crowd: S.crowds.indexOf(cw), jet: o.id, ev });
        hid(C, "_e25", (C2, m, mi, tz, plate, z) => {
          const e = ev[mi];
          if (e && tz >= e.t) { if (e.rs === "wash" && R.getup != null && R.getup !== false && tz > e.t + 0.8 + R.getup) { /* got up again: carries on */ } else if (drawVictim(S, C2, m, e, tz - e.t, plate, z, o)) return true; }
          else if (m.F && m.F._d41) m.F._d41.setAttribute("opacity", 0);
          const r = prevHook ? prevHook(C2, m, mi, tz, plate, z) : null; if (r === true) return true;
          if (!scrollOn) return r;
          const A = jetAt(o, tz, S), dx = -(o.face === -1 ? -1 : 1) * A.w; return r && typeof r === "object" ? { tz: r.tz, dx: (r.dx || 0) + dx, dy: r.dy || 0 } : { tz, dx, dy: 0 };
        });
      }
      for (const [o, L] of bumps) hid(o, "_bumps41", L.sort((a, b) => a - b).filter((t, i, a2) => !i || t - a2[i - 1] > 0.09));
      hid(S, "_rd41", sum);
    }
    X41.rundown = (S) => (S._rd41 || []).map((q) => { const n = { nose: 0, main: 0, pod: 0, wash: 0, ingest: 0 }, ing = []; q.ev.forEach((e) => { if (!e) return; if (e.rs === "ingest") { n.ingest++; ing.push(Math.round(e.t * 100) / 100); } else n[e.kind]++; }); return { crowd: q.crowd, jet: q.jet, n, total: q.ev.filter(Boolean).length, ingests: ing.sort((a, b) => a - b), first: Math.min(...q.ev.filter(Boolean).map((e) => e.t)), last: Math.max(...q.ev.filter(Boolean).map((e) => e.t)) }; });

    // ================================================================ OBJ window_rows — rows of windows over a PAINTED jet (or any painted building)
    // { type: "window_rows", rows: [{ from: [x, y], to: [x, y], n | xs: [x…] (each painted window's x), w? (px 6), h? (px 8), state?: "lit" | "night" | "black" | [[t, state]] }], painted?:
    //   "lit" | "black" (what the plate shows — that state draws nothing), out?: { at, gap? (0.5 s), groups? (8), from?: "left" | "right", rows?: "all"
    //   | "each" (each row after the one before), to? ("black") }, on?: { … the same, to: "lit" }, flicker?, glow? (0.16), front? }
    OBJ.window_rows = {
      make(g, o) { const E = { g: el("g", {}, g), rows: [] }; (o.rows || []).forEach((r) => { const XS = Array.isArray(r.xs) && r.xs.length ? r.xs : null, n = XS ? XS.length : r.n ?? 30, L = Array.from({ length: n }, (_, i) => { const u = XS ? (XS[i] - r.from[0]) / ((r.to[0] - r.from[0]) || 1) : n > 1 ? i / (n - 1) : 0, x = XS ? XS[i] : lerp(r.from[0], r.to[0], u), y = lerp(r.from[1], r.to[1], u), w = r.w ?? 6, h = r.h ?? 8; return { x, y, el: el("rect", { x: r1(x - w / 2), y: r1(y - h / 2), width: r1(w), height: r1(h), rx: r1(w * 0.3), opacity: 0 }, E.g) }; }); L.glow = el("path", { fill: "none", stroke: "#ffd98a", "stroke-linecap": "round", "stroke-width": r1((r.h ?? 8) * 1.9), opacity: 0, style: "filter:blur(" + r1((r.h ?? 8) * 0.45) + "px)" }, E.g); E.rows.push(L); }); return E; },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.rows.forEach((L, ri) => { const r = o.rows[ri]; let gd = "", lit = 0;
          L.forEach((w, i) => { let st = stateAt(r.state, t, o.painted || "black");
            for (const [O, dflt] of [[o.out, "black"], [o.on, "lit"]]) { if (!O) continue; const G = O.groups ?? 8, gi = Math.floor((i / L.length) * G), k = (O.from || "left") === "left" ? gi : G - 1 - gi, off = O.rows === "each" ? ri * G : 0; if (t >= (O.at ?? 0) + (k + off) * (O.gap ?? 0.5)) st = O.to || dflt; }
            const c = WST[st] || WST.black, fl = st === "lit" && o.flicker ? 0.85 + 0.15 * Math.sin(t * 23 + i * 1.7) * Math.sin(t * 7.1 + i) : 1, op = o.painted && o.painted === st ? 0 : c[1] * fl;
            if (w._st !== st) { w._st = st; w.el.setAttribute("fill", c[0]); } if (w._op !== op) { w._op = op; w.el.setAttribute("opacity", r2(op)); }
            // the glow: one soft band along each run of lit windows (round dabs every third window read as blots)
            const on = st === "lit" && !(o.painted === "lit"); if (on) { lit++; if (L._r0 == null) L._r0 = i; }
            if ((!on || i === L.length - 1) && L._r0 != null) { const a = L[L._r0], b = on ? w : L[i - 1]; gd += `M${r1(a.x)},${r1(a.y)} L${r1(b.x)},${r1(b.y)} `; L._r0 = null; } });
          L.glow.setAttribute("d", gd); L.glow.setAttribute("opacity", lit ? o.glow ?? 0.16 : 0); });
      },
    };

    // ================================================================ OBJ fence_burst — the fence where the nose goes through
    // { type: "fence_burst", line: [[x, y], [x, y]] (the fence's foot line where it is hit: near end → far end), h? (px 60), posts? (5), at | jet:
    //   "<bigjet id>" (bursts when its nose crosses the line), dir? (1 | −1: the way the pieces fly; default the jet's), color? ("#8c8f93"), wire?
    //   ("#b9bcc0"), dust?: false } — posts spin away end over end, the wire whips and falls, a dust kick; before the hit nothing is drawn (the
    //   fence is the painted one: pair with `plate_fade` to the broken twin, or a `cover`: "<twin plate>" + `poly` shown from the hit on).
    function burstT(o, S) { if (o._bt41 != null && o._bt41.S === S) return o._bt41.t; let T = o.at ?? null; if (T == null && o.jet) { const j = findJet(S, o.jet), mx = (o.line[0][0] + o.line[1][0]) / 2; if (j) { const P = jetPrep(j, S); for (let t = 0; t < P.dur + 1; t += 0.02) { const A = jetAt(j, t, S), n = jetPt(j, t, S, [JET.nose, 3], A), d = (n[0] - mx) * A.face; if (d >= 0) { T = t; break; } } } } hid(o, "_bt41", { S, t: T }); return T; }
    OBJ.fence_burst = {
      make(g, o, id) { const E = { g: el("g", {}, g) }, n = o.posts ?? 5; if (o.cover && o.poly) { const uid = sidJ(id) + "fb", cp = el("clipPath", { id: uid }, el("defs", {}, E.g)); el("polygon", { points: o.poly.map((p) => p.join(",")).join(" ") }, cp); E.cov = el("g", { "clip-path": `url(#${uid})`, opacity: 0 }, E.g); el("image", { href: urlJ(o.cover), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, E.cov); } E.posts = Array.from({ length: n }, () => el("path", { fill: "none", stroke: o.color || "#8c8f93", "stroke-linecap": "round", opacity: 0 }, E.g)); E.wire = el("path", { fill: "none", stroke: o.wire || "#b9bcc0", "stroke-width": 1.2, opacity: 0 }, E.g); E.dust = pool(E.g, 14, { fill: "#b9ad93" }); return E; },
      draw(E, o, t, on, S) {
        const T = burstT(o, S), q = T == null ? -1 : t - T; E.g.setAttribute("opacity", on && q >= 0 ? 1 : 0); if (!on || q < 0) return;
        if (E.cov) E.cov.setAttribute("opacity", 1);
        const j = o.jet ? findJet(S, o.jet) : null, dir = o.dir ?? (j ? jetAt(j, T, S).face : 1), h = o.h ?? 60, n = E.posts.length, g = 900; let wd = "";
        E.posts.forEach((p, i) => { const u = n > 1 ? i / (n - 1) : 0.5, bx = lerp(o.line[0][0], o.line[1][0], u), by = lerp(o.line[0][1], o.line[1][1], u), r = hsh(i * 3.3 + 1), r2b = hsh(i * 5.1 + 2), vx = dir * (260 + 380 * r), vy = -(260 + 360 * r2b), land = (-vy + Math.sqrt(vy * vy + 2 * g * h * 0.4)) / g, qq = Math.min(q, land), x = bx + vx * qq, y = by - h * 0.5 + vy * qq + 0.5 * g * qq * qq, a = (q < land ? q : land) * (5 + 6 * r) * dir + (q >= land ? 1.45 * dir : 0), ca = Math.cos(a) * h * 0.5, sa = Math.sin(a) * h * 0.5;
          p.setAttribute("d", `M${r1(x - sa)},${r1(y + ca)} L${r1(x + sa)},${r1(y - ca)}`); p.setAttribute("stroke-width", r1(Math.max(2, h * 0.07))); p.setAttribute("opacity", 1);
          wd += `${i ? "L" : "M"}${r1(x + sa)},${r1(y - ca + Math.sin(q * 20 + i) * 6 * Math.exp(-q * 2))} `; });
        E.wire.setAttribute("d", wd); E.wire.setAttribute("opacity", r2(0.9));
        const mx = (o.line[0][0] + o.line[1][0]) / 2, my = (o.line[0][1] + o.line[1][1]) / 2, dl = []; if (o.dust !== false && q < 2.2) for (let i = 0; i < 14; i++) { const r = hsh(i * 7.7), u = q / 2.2; dl.push([mx + dir * (20 + 160 * u) * r + (hsh(i) - 0.5) * 60, my - (10 + 90 * u * hsh(i + 3)), 12 + 46 * u, 0.5 * (1 - u), "#b9ad93"]); } putPuffs(E.dust, dl);
      },
    };

    // ================================================================ OBJ wall_cave — a painted sheet-metal wall caving in round the nose
    // { type: "wall_cave", quad: [tl, tr, br, bl] (the wall panel that gives, plate px), at | jet: "<bigjet id>" (when its nose reaches the quad's
    //   near edge), dur? (0.7), depth? (0.5: how far the hole opens, 0..1 of the quad), sheets? (6), color? ("#7f8a92"), dark? ("#15181b"),
    //   dust? (1) | false } — a dark torn hole opens from the hit side, the sheets round it buckle, tear off and fall, dust rolls out; pair with a
    //   `plate_fade` to the painted WRECK twin under the dust ≈ 1 s later (the code hole is only the moment of the hit).
    OBJ.wall_cave = {
      make(g, o) { const E = { g: el("g", {}, g) }; E.hole = el("path", { fill: o.dark || "#15181b", stroke: JINK, "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, E.g); E.sh = Array.from({ length: o.sheets ?? 6 }, () => el("path", { fill: o.color || "#7f8a92", stroke: JINK, "stroke-width": 1.4, "stroke-linejoin": "round", opacity: 0 }, E.g)); E.dust = pool(E.g, 22, { fill: "#b3a78f" }); return E; },
      draw(E, o, t, on, S) {
        let T = o.at ?? null; if (T == null && o.jet) { if (!o._wc41 || o._wc41.S !== S) { let tt = null; const j = findJet(S, o.jet); if (j) { const Pq = jetPrep(j, S), f = jetAt(j, 0, S).face, edge = f > 0 ? Math.min(o.quad[0][0], o.quad[3][0]) : Math.max(o.quad[1][0], o.quad[2][0]); for (let q = 0; q < Pq.dur + 1; q += 0.02) { const A = jetAt(j, q, S), n = jetPt(j, q, S, [JET.nose, 4], A); if ((n[0] - edge) * A.face >= 0) { tt = q; break; } } } hid(o, "_wc41", { S, t: tt }); } T = o._wc41.t; }
        const q = T == null ? -1 : t - T; E.g.setAttribute("opacity", on && q >= 0 ? 1 : 0); if (!on || q < 0) return;
        const Q = o.quad, j = o.jet ? findJet(S, o.jet) : null, dir = o.dir ?? (j ? jetAt(j, T, S).face : 1), u = EASE.out(clamp(q / (o.dur ?? 0.7), 0, 1)), dep = (o.depth ?? 0.5) * u;
        const L = dir > 0 ? [Q[0], Q[3]] : [Q[1], Q[2]], Rr = dir > 0 ? [Q[1], Q[2]] : [Q[0], Q[3]], at2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
        const top = at2(L[0], Rr[0], dep), bot = at2(L[1], Rr[1], dep * 0.85), midT = at2(L[0], Rr[0], dep * 0.55), midB = at2(L[1], Rr[1], dep * 0.6), hT = lerp(L[0][1], L[1][1], 0.18), hM = lerp(L[0][1], L[1][1], 0.52);
        E.hole.setAttribute("d", `M${r1(L[0][0])},${r1(hT)} L${r1(midT[0])},${r1(lerp(midT[1], midB[1], 0.1))} L${r1(top[0])},${r1(lerp(top[1], bot[1], 0.34))} L${r1(lerp(top[0], bot[0], 0.5) + dir * 14 * u)},${r1(hM)} L${r1(bot[0])},${r1(lerp(top[1], bot[1], 0.8))} L${r1(midB[0])},${r1(lerp(midT[1], midB[1], 0.97))} L${r1(L[1][0])},${r1(L[1][1])} Z`); E.hole.setAttribute("opacity", r2(Math.min(1, q * 9)));
        const H = Math.abs(L[1][1] - L[0][1]), W = Math.abs(Rr[0][0] - L[0][0]);
        E.sh.forEach((p, i) => { const r = hsh(i * 2.3 + 7), r2b = hsh(i * 4.1 + 3), y0 = L[0][1] + H * (0.1 + 0.8 * (i / E.sh.length)), x0 = lerp(L[0][0], Rr[0][0], dep * (0.5 + 0.5 * r)), w = W * (0.07 + 0.05 * r), h = H * (0.2 + 0.1 * r2b), ft = Math.max(0, q - 0.12 - r * 0.3), fall = Math.min(L[1][1] - y0 - h * 0.3, 0.5 * 900 * ft * ft), a = (dir * (14 + 50 * r) * Math.min(1, q * 3) + ft * 120 * dir * (r2b - 0.3)) * D2R, cx = x0 + dir * ft * (30 + 80 * r), cy = y0 + fall, c = Math.cos(a), s = Math.sin(a), pt = (px, py) => `${r1(cx + px * c - py * s)},${r1(cy + px * s + py * c)}`;
          p.setAttribute("d", `M${pt(-w / 2, -h / 2)} L${pt(w / 2, -h / 2 + h * 0.08)} L${pt(w / 2 - w * 0.2, 0)} L${pt(w / 2, h / 2)} L${pt(-w / 2, h / 2 - h * 0.06)} Z`); p.setAttribute("opacity", 1); });
        const dl = []; if (o.dust !== false && q < 5) { const k = o.dust ?? 1, cx = lerp(L[0][0], L[1][0], 0.5), cy = L[1][1]; for (let i = 0; i < 22; i++) { const r = hsh(i * 9.1), u2 = q / 5; dl.push([cx - dir * (30 + 240 * u2) * r + (hsh(i + 2) - 0.5) * W * 0.5, cy - (20 + H * 0.9 * hsh(i + 5)) * Math.min(1, q * 1.6) - 30 * u2, (26 + 90 * Math.min(1, q)) * k * (0.6 + 0.6 * r), 0.55 * (1 - u2) * Math.min(1, q * 10), i % 2 ? "#b3a78f" : "#978b74"]); } } putPuffs(E.dust, dl);
      },
    };

    // ================================================================ mount: the run-down, camera shake on the big hits (a world event — not a blow)
    function jetBangs(S) { const out = []; for (const ob of S.objs || []) { const o = ob.o; if (!o || o.type !== "bigjet" || o.shake === false) continue; if (o.land) out.push([o.land.at ?? 1, 0.5, 5], [(o.land.at ?? 1) + (o.land.nose ?? 1.5), 0.3, 3]); if (o.nose_fold != null) { const a = typeof o.nose_fold === "object" ? o.nose_fold.at ?? 0 : o.nose_fold; out.push([a + 0.3, 0.7, 9]); } if (o.slide && Array.isArray(o.slide[0])) for (const w of o.slide) out.push([w[0], Math.max(0.2, (w[1] ?? w[0] + 2) - w[0]), 3.2, true]); if (o.crash) out.push([o.crash.at ?? 0, 0.9, 11]); for (const [n, c] of Object.entries(o.engines && typeof o.engines === "object" ? o.engines : {})) if (c && c.flameout != null) out.push([c.flameout, 0.3, 4], [c.flameout + 0.32, 0.25, 3]); } return out; }
    HOOKS.onMount("e041b_jet", { post: (S) => { mountRundown(S); hid(S, "_jb41", jetBangs(S)); } });
    HOOKS.onCam("e041b_jet", (S, C, c, t) => { for (const [a, d, amp, steady] of S._jb41 || []) if (t >= a && t < a + d) { const k = steady ? 0.6 + 0.4 * Math.sin(t * 9) : 1 - (t - a) / d; c.x += Math.sin(t * 71) * amp * k; c.y += Math.cos(t * 53) * amp * k; } }, 6);

    // events for foley (pipeline/h2/foley.mjs reads H2Stage.E041B.events): { T, g, vol, why, key, x }
    X41._ev = X41._ev || [];
    X41._ev.push((S) => { const out = []; for (const ob of S.objs || []) { const o = ob.o; if (!o) continue;
      if (o.type === "bigjet") { const id = o.id || "jet", x = o.x; if (o.land) out.push({ T: o.land.at ?? 1, g: "jet-touchdown", vol: 0.9, why: "jet wheels touch", key: id + "td", x }); if (o.nose_fold != null) out.push({ T: (typeof o.nose_fold === "object" ? o.nose_fold.at ?? 0 : o.nose_fold) + 0.05, g: "jet-gear-crack", vol: 1, why: "nose gear folds", key: id + "ng", x }); if (o.slide && Array.isArray(o.slide[0])) for (const w of o.slide) out.push({ T: w[0], g: "jet-belly-scrape", vol: 0.9, why: "belly slide", key: id + "bs" + w[0], x }); if (o.crash) out.push({ T: o.crash.at ?? 0, g: "jet-crash-wall", vol: 1, why: "jet into the wall", key: id + "cr", x });
        for (const [n, c] of Object.entries(o.engines && typeof o.engines === "object" ? o.engines : {})) { if (!c) continue; if (c.start != null) out.push({ T: c.start, g: "jet-engine-start", vol: 0.85, why: "engine start " + n, key: id + n + "st", x }); if (c.flameout != null) out.push({ T: c.flameout, g: "jet-flameout", vol: 1, why: "engine coughs fire " + n, key: id + n + "fo", x }); if (Array.isArray(c.reverse)) for (const w of c.reverse) out.push({ T: w[0], g: "jet-reverse", vol: 0.9, why: "reverse thrust", key: id + n + "rv" + w[0], x }); } }
      if (o.type === "fence_burst") { const T = burstT(o, S); if (T != null) out.push({ T, g: "fence-burst", vol: 0.85, why: "fence torn through", key: (o.id || "fb") + "b", x: o.line[0][0] }); }
      if (o.type === "wall_cave" && (o.at != null || (o._wc41 && o._wc41.t != null))) out.push({ T: o.at ?? o._wc41.t, g: "jet-crash-wall", vol: 0.9, why: "wall caves in", key: (o.id || "wc") + "c", x: o.quad[0][0] }); }
      for (const q of S._rd41 || []) { let last = -9; q.ev.filter(Boolean).sort((a, b) => a.t - b.t).forEach((e, i) => { if (e.t - last < 0.22) return; last = e.t; out.push({ T: e.t, g: e.rs === "ingest" ? "jet-ingest" : "truck-runover-thump", vol: 0.7, why: "run down by the jet (" + e.rs + ")", key: "rd" + q.crowd + "_" + i, x: e.x0 }); }); }
      return out; });
    X41.events = (S) => { const out = []; for (const f of X41._ev) { try { out.push(...(f(S) || [])); } catch (e) { /* a piece without its data */ } } return out; };
  }
