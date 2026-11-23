  // ---- H2-E031 engine pass 2B (2026-11-10)
  // Guides: guide/set-pieces.md "H2-E031 pass 2B" (rack_fold palette + reveal, net_booth front, batting_cage storage, pallet, orange,
  // sight_hud centre/path, crowd bang in back view), guide/vehicles.md "H2-E031 pass 2B" (reach_truck heap, car door + tyre).
  // Additive: wrappers that only act on the new fields, two new object types (pallet, orange), one hook line in the crowd's bang pose.
  // Reads agent C's helpers through OBJ.__c31 (a one-line export at the end of block C).
  {
    const C31 = OBJ.__c31 || null, UMb = 57;
    const g1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), g2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString(), g3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const PTb = (p) => `${g1(p[0])},${g1(p[1])}`;
    const pathB = (parent, d, fill, w, extra) => el("path", Object.assign({ d: d || "M0,0", fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, extra || {}), parent);
    const kvB = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const layerB = (S, g, z, sortable) => { const lo = { type: "__layer31", z: z ?? 0 }; S.objs.push({ o: lo, g, E: {}, sortable: sortable !== false }); return lo; };
    const adoptB = (E, o, S) => { if (E._adB || !S || o.layer === "back") return; E._adB = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    // keys [[t, x, y] | [t, [x, y]]] → [x, y] (smooth between keys)
    const pathAtB = (P, t) => { if (!P || !P.length) return null; const pt = (k) => (Array.isArray(k[1]) ? k[1] : [k[1], k[2]]); if (t <= P[0][0]) return pt(P[0]); for (let i = 0; i < P.length - 1; i++) if (t < P[i + 1][0]) { const u = smooth(clamp((t - P[i][0]) / Math.max(1e-6, P[i + 1][0] - P[i][0]), 0, 1)), a = pt(P[i]), b = pt(P[i + 1]); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; } return pt(P[P.length - 1]); };

    // ================================================================ 1. rack_fold: palette + per-bay reveal (+ the twin plate per bay)
    // New fields: palette?: "warehouse_dawn" | { upright, beam, box, box_top, box_edge, tin, tin_label, water, water_top, water_edge,
    //   pallet, dust } (any subset; missing tops are derived; dust = the dust cloud's colour), or the flat keys box_color, box_edge, tin_color, water_color, pallet_color;
    //   reveal?: "bay" (each bay is drawn only from its own lean start: the PAINTED bay shows until then — one object replaces one
    //   object per bay), reveal_lead? (s, 0.03), reveal_plate?: "<twin plate id>" | { plate, dur? (the bay's fall), dir? ("down"),
    //   feather? (0.18), pad? (px, 24) } (a plate_fade per bay over the bay's own region, from the bay's reveal time: the painted run
    //   gives way to the twin bay by bay); load_h? (m: the tallest load on a pallet, ±15 % — match the plate's painted cartons). The end heap (`state: "down"`) uses the same palette.
    const RFPAL = {
      // sampled from H2-E031 aisle40_side_dawn (blue-grey uprights, rust-orange beams, grey-beige cartons, blue-grey tins)
      warehouse_dawn: { upright: "#44667f", beam: "#a8653c", box: "#7d7664", box_top: "#8f8873", box_edge: "#4f493c", tin: "#5b6e6d", tin_label: "#7d6a4e", water: "#8fb0bf", water_top: "#a9c4d0", water_edge: "#56788a", pallet: "#6b604d", dust: "#8e989c" },
      // agent C's default colours (bright day warehouse)
      day: { upright: "#2f5f9e", beam: "#e8742a", box: "#c9a46c", box_top: "#dcbd8a", box_edge: "#8c6a3c", tin: "#9aa3aa", tin_label: "#b8322a", water: "#cfe0ea", water_top: "#e4eff5", water_edge: "#7fa7c2", pallet: "#a07848" },
    };
    function rfPalOf(o) {
      const has = o.palette || o.box_color || o.box_edge || o.tin_color || o.water_color || o.pallet_color; if (!has) return null;
      const base = RFPAL.day, P = typeof o.palette === "string" ? RFPAL[o.palette] || {} : o.palette || {}, out = { ...base };
      for (const k of Object.keys(P)) out[k] = P[k];
      if (P.box && !P.box_top) out.box_top = shadeHex(P.box, 1.12); if (P.box && !P.box_edge) out.box_edge = shadeHex(P.box, 0.66);
      if (P.water && !P.water_top) out.water_top = shadeHex(P.water, 1.1); if (P.water && !P.water_edge) out.water_edge = shadeHex(P.water, 0.7);
      if (o.box_color) { out.box = o.box_color; if (!P.box_top) out.box_top = shadeHex(o.box_color, 1.12); if (!o.box_edge && !P.box_edge) out.box_edge = shadeHex(o.box_color, 0.66); }
      if (o.box_edge) out.box_edge = o.box_edge; if (o.tin_color) out.tin = o.tin_color;
      if (o.water_color) { out.water = o.water_color; if (!P.water_top) out.water_top = shadeHex(o.water_color, 1.1); }
      if (o.pallet_color) out.pallet = o.pallet_color;
      if (o.upright) out.upright = o.upright; if (o.beam) out.beam = o.beam;
      return out;
    }
    if (OBJ.rack_fold && C31) {
      const rf0 = OBJ.rack_fold, mk0 = rf0.make, dr0 = rf0.draw;
      rf0.make = (g, o, id) => {
        const pal = rfPalOf(o);
        // the uprights / beams are read from the object: give the palette's when the shot does not set them
        const o2 = pal && (!o.upright || !o.beam) ? o : null;
        if (o2) { if (!o.upright) Object.defineProperty(o, "upright", { value: pal.upright, enumerable: false, configurable: true, writable: true }); if (!o.beam) Object.defineProperty(o, "beam", { value: pal.beam, enumerable: false, configurable: true, writable: true }); }
        if (pal && pal.dust && !o.dust_color) Object.defineProperty(o, "dust_color", { value: pal.dust, enumerable: false, configurable: true, writable: true });
        const E = mk0(g, o, id);
        if (o.load_h != null && E && E.bays) E.bays.forEach((B) => B.loads.forEach((L) => { L.h1 = Math.min(L.h1, L.h0 + 0.14 * UMb + o.load_h * UMb * (0.85 + 0.3 * L.jit)); }));
        if (pal && E && E.bays) E.bays.forEach((B) => {
          B.loads.forEach((L, i) => { const R = B.L[i]; if (!R) return; const k = L.kind;
            R.face.setAttribute("fill", k === "boxes" ? pal.box : k === "water" ? pal.water : pal.tin); R.top.setAttribute("fill", k === "boxes" ? pal.box_top : k === "water" ? pal.water_top : shadeHex(pal.tin, 1.18));
            R.det.setAttribute("stroke", k === "boxes" ? pal.box_edge : k === "water" ? pal.water_edge : pal.tin_label); R.pal.setAttribute("fill", pal.pallet); });
          B.tins.forEach((T) => { T.b.setAttribute("fill", shadeHex(pal.tin, 1.15)); T.l.setAttribute("fill", pal.tin_label); });
        });
        return E;
      };
      rf0.draw = (E, o, t, on, S) => {
        dr0(E, o, t, on, S);
        if (o.reveal !== "bay" || o.hit == null || o.state === "down" || !S || !E.bays || !E.bays.length) return;
        const G = C31.rfGeo(o, S);
        E.bays.forEach((B, k) => { const T = C31.rfTimes(o, G, k); if (t < T.l0 - (o.reveal_lead ?? 0.03)) B.g.setAttribute("opacity", 0); });
      };
    }
    // mount: one plate_fade per bay (reveal_plate)
    function rfRevealMount(S, ob) {
      const o = ob.o; if (!o.reveal_plate || o.hit == null || o.state === "down" || !C31 || !OBJ.plate_fade) return;
      const R = typeof o.reveal_plate === "string" ? { plate: o.reveal_plate } : o.reveal_plate; if (!R.plate) return;
      const G = C31.rfGeo(o, S), pad = R.pad ?? 24;
      for (let k = 0; k < G.nb; k++) {
        const T = C31.rfTimes(o, G, k), F = C31.rfFinal(o, G, k), P0 = { th1: 0, th2: 0, c: 1, slew: 0 }, P1 = { th1: F.th1f, th2: F.th2f, c: F.cf, slew: F.slew };
        const pts = [];
        for (const P of [P0, P1]) for (const a of [0, 1]) for (const d of [0, -G.dp]) for (const h of [0, G.knee, G.H]) pts.push(C31.rfMap(G, k, P, a, d, h).p);
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
        const at = T.l0 - (o.reveal_lead ?? 0.03), po = { type: "plate_fade", plate: R.plate, at, dur: R.dur ?? Math.max(0.2, T.imp - at), dir: R.dir || "down", feather: R.feather ?? 0.18, region: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], _stage: S, _b2: true };
        const g = el("g", {}, S.back); S.objs.push({ o: po, g, E: OBJ.plate_fade.make(g, po, `${S.shot.id}rv${k}`), sortable: false });
      }
    }

    // ================================================================ 2. reach_truck `buried`: a heap of tangled racking (not a dome)
    // The buried mound is now drawn as the fallen racking itself: bent blue uprights with their bracing, orange beams, crushed cartons,
    // pallet boards and tins in the rack_fold palette (palette / upright / beam / box_color … on the truck object; default
    // "warehouse_dawn"), piled to the roof guard with a GAP round the near half door: the cab shows through it, and the dented door
    // (`door` keys) swings OUT of the heap toward the camera (drawn over the heap). `heap: "dome"` = agent C's old mound.
    function rtHeap2(g, o, K) {
      const r = rng(hash("rth2" + (o.id || "") + (o.seed ?? 0))), pal0 = rfPalOf(o), dflt = !pal0, pal = pal0 || { ...RFPAL.day, ...RFPAL.warehouse_dawn };
      const sh = (c, k) => shadeHex(c, dflt ? k * 0.9 : k); // the default dawn steel a little dimmer (hazy air)
      const P = (x, y, z) => C31.rtP(K, x, y, z ?? 40);
      const hole = { x0: -44, x1: 6, y0: -66, y1: -16 };
      const hitHole = (pts, m) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), mm = m ?? 2; return Math.max(...xs) > hole.x0 - mm && Math.min(...xs) < hole.x1 + mm && Math.max(...ys) > hole.y0 - mm && Math.min(...ys) < hole.y1 + mm; };
      const D = (pts, z) => "M" + pts.map((p) => PTb(P(p[0], p[1], z))).join(" L");
      // a steel member: square tube with an ink outline and a lit edge; one sharp kink
      const member = (pts, c, w) => { const d = D(pts); pathB(g, d, null, 0, { stroke: INK, "stroke-width": w + 3.4, "stroke-linecap": "butt" }); pathB(g, d, null, 0, { stroke: c, "stroke-width": w, "stroke-linecap": "butt" }); pathB(g, d, null, 0, { stroke: shadeHex(c, 1.3), "stroke-width": Math.max(1, w * 0.22), "stroke-linecap": "butt", transform: `translate(0,${-w * 0.28})` }); };
      const carton = (cx, cy, w, h, a, kind, back) => {
        const cs = Math.cos(a), sn = Math.sin(a), q = (u, v) => [cx + u * cs - v * sn, cy + u * sn + v * cs], k = r() * 0.25;
        const pts = [q(-w / 2, -h / 2 + k * h), q(w / 2, -h / 2), q(w / 2 + k * 6, h / 2), q(-w / 2, h / 2)];
        if (hitHole(pts, 4)) return false;
        const c = kind === "water" ? pal.water : kind === "tins" ? shadeHex(pal.tin, 1.12) : pal.box, tp = kind === "water" ? pal.water_top : kind === "tins" ? shadeHex(pal.tin, 1.32) : pal.box_top, ed = kind === "water" ? pal.water_edge : kind === "tins" ? pal.tin_label : pal.box_edge, dk = back ? 0.78 : 1;
        if (r() < 0.55) pathB(g, D([pts[0], pts[1], [pts[1][0] + 7, pts[1][1] - 6], [pts[0][0] + 7, pts[0][1] - 6]]) + " Z", shadeHex(tp, dk), 1.7);
        pathB(g, D(pts) + " Z", shadeHex(c, dk), 2);
        if (kind === "boxes") { pathB(g, D([q(0, -h / 2), q(0, -h * 0.05)]) + " " + D([q(-w / 2, -h * 0.18), q(w / 2, -h * 0.18)]), null, 0, { stroke: shadeHex(ed, dk), "stroke-width": 1.4 }); if (r() < 0.4) pathB(g, D([q(-w * 0.4, -h / 2), q(-w * 0.15, -h * 0.62), q(w * 0.05, -h / 2)]), shadeHex(tp, dk * 0.95), 1.4); }
        else if (kind === "water") { let d = ""; for (let i = 1; i < 5; i++) d += D([q(-w / 2 + (w * i) / 5, -h / 2 + 2), q(-w / 2 + (w * i) / 5, h / 2 - 2)]) + " "; pathB(g, d, null, 0, { stroke: shadeHex(ed, dk), "stroke-width": 1.2 }); }
        else pathB(g, D([q(-w / 2, -h * 0.1), q(w / 2, -h * 0.1)]), null, 0, { stroke: shadeHex(ed, dk), "stroke-width": 2 });
        return true;
      };
      const top = (x) => -26 - 102 * Math.exp(-((x + 18) * (x + 18)) / (2 * 88 * 88)) - 6 * Math.sin(x * 0.07);
      const kindOf = () => { const v = r(); return v < 0.7 ? "boxes" : v < 0.86 ? "water" : "tins"; };
      // 1) the back layer: darker cartons packed under the hill line (they hide the truck body round the gap)
      for (let y = -10; y > -140; y -= 21) for (let x = -176; x < 196; x += 27) { const xx = x + (r() - 0.5) * 12, yy = y + (r() - 0.5) * 8; if (yy < top(xx) + 8) continue; carton(xx, yy, 30 + r() * 12, 22 + r() * 8, (r() - 0.5) * 0.7, kindOf(), true); }
      // 2) pallet boards poking out of the heap
      for (let i = 0; i < 7; i++) { const x = -160 + r() * 330, y = -10 - r() * 60, a = (r() - 0.5) * 1.4, l = 44 + r() * 36, p0 = [x, y], p1 = [x + Math.cos(a) * l, y + Math.sin(a) * l]; if (hitHole([p0, p1], 6) || p1[1] < top(p1[0])) continue; member([p0, p1], pal.pallet, 6); }
      // 3) the front cartons, tumbled, bigger, sitting on the slope
      for (let i = 0; i < 34; i++) { const x = -180 + r() * 375, t0 = top(x), y = t0 + 14 + r() * Math.max(8, -t0 - 26); carton(x, y, 32 + r() * 18, 24 + r() * 12, (r() - 0.5) * 1.1, kindOf(), false); }
      // 4) bent upright frames (two posts + zig-zag bracing) and single members: straight runs with one kink
      const lp = (S, u) => { const L1 = Math.hypot(S[1][0] - S[0][0], S[1][1] - S[0][1]), L2 = Math.hypot(S[2][0] - S[1][0], S[2][1] - S[1][1]), d = u * (L1 + L2); return d < L1 ? [lerp(S[0][0], S[1][0], d / L1), lerp(S[0][1], S[1][1], d / L1)] : [lerp(S[1][0], S[2][0], (d - L1) / L2), lerp(S[1][1], S[2][1], (d - L1) / L2)]; };
      const frame = (x0, y0, a, L, wd, kink) => {
        const ka = a + kink, km = 0.4 + r() * 0.3, A = [[x0, y0]], Bp = [[x0 - Math.sin(a) * wd, y0 + Math.cos(a) * wd]];
        const K1 = [x0 + Math.cos(a) * L * km, y0 + Math.sin(a) * L * km], E1 = [K1[0] + Math.cos(ka) * L * (1 - km), K1[1] + Math.sin(ka) * L * (1 - km)];
        A.push(K1, E1); const off = (p, an) => [p[0] - Math.sin(an) * wd, p[1] + Math.cos(an) * wd]; Bp.push(off(K1, (a + ka) / 2), off(E1, ka));
        const all = [...A, ...Bp]; if (hitHole(all, 6) || all.some((p) => p[1] < top(p[0]) - 30 || p[1] > 4)) return false;
        let br = ""; for (let j = 0; j < 6; j++) { const u0 = j / 6, u1 = (j + 1) / 6; br += D(j % 2 ? [lp(Bp, u0), lp(A, u1)] : [lp(A, u0), lp(Bp, u1)]) + " "; }
        pathB(g, br, null, 0, { stroke: INK, "stroke-width": 4.6 }); pathB(g, br, null, 0, { stroke: sh(pal.upright, 0.85), "stroke-width": 2.2 });
        member(A, sh(pal.upright, 1), 7); member(Bp, sh(pal.upright, 1), 7); return true;
      };
      let made = 0; for (let i = 0; i < 30 && made < 3; i++) if (frame(-170 + r() * 320, -14 - r() * 80, (r() - 0.5) * 1.3, 110 + r() * 70, 16, (r() - 0.5) * 0.9)) made++;
      let mm = 0; for (let i = 0; i < 40 && mm < 12; i++) {
        const x0 = -175 + r() * 350, y0 = -8 - r() * 100, a = (r() - 0.5) * 2.2 + (x0 < 0 ? -0.25 : 0.25), l = 70 + r() * 90, km = 0.3 + r() * 0.4, kk = (r() - 0.5) * 1.2;
        const K1 = [x0 + Math.cos(a) * l * km, y0 + Math.sin(a) * l * km], E1 = [K1[0] + Math.cos(a + kk) * l * (1 - km), K1[1] + Math.sin(a + kk) * l * (1 - km)], pts = [[x0, y0], K1, E1];
        if (hitHole(pts, 6) || pts.some((p) => p[1] < top(p[0]) - 24 || p[1] > 4)) continue;
        const beam = mm % 3 !== 0; member(pts, beam ? sh(pal.beam, 1) : sh(pal.upright, 1), beam ? 6 : 7); mm++;
      }
      // 5) the steel round the gap: a beam across its top, an upright down its far side; the member bent over the roof guard
      member([[hole.x0 - 34, hole.y0 - 4], [hole.x0 + 10, hole.y0 - 9], [hole.x1 + 40, hole.y0 - 14]], sh(pal.beam, 1), 7);
      member([[hole.x1 + 9, hole.y0 - 26], [hole.x1 + 12, hole.y1 + 14]], sh(pal.upright, 1), 8);
      member([[-128, -108], [-46, -136], [24, -134], [96, -108]], sh(pal.upright, 1), 8);
      // 6) tins rolled out at the foot
      for (let i = 0; i < 10; i++) { const x = -175 + r() * 370, a = r() * 6.3, c = Math.cos(a), s2 = Math.sin(a); const pts = [[-6, -4], [6, -4], [6, 4], [-6, 4]].map(([u, v]) => [x + u * c - v * s2 * 0.6, -4 + u * s2 * 0.3 + v]); if (hitHole(pts)) continue; pathB(g, D(pts, 50) + " Z", shadeHex(pal.tin, 1.22), 1.3); }
      // the gap's dark edge (a lip of crushed carton over its top)
      pathB(g, D([[hole.x0 - 2, hole.y1], [hole.x0 - 4, hole.y0 + 6], [hole.x0 + 8, hole.y0 - 1], [hole.x1 - 6, hole.y0 + 1], [hole.x1 + 3, hole.y0 + 8], [hole.x1 + 3, hole.y1]]), null, 0, { stroke: INK, "stroke-width": 3.4 });
    }
    if (VEH.reach_truck && C31) {
      const R0 = VEH.reach_truck, mk = R0.make, dr = R0.draw;
      R0.make = (V, o) => {
        mk(V, o);
        if (o.heap === "dome" || !V.rtHeap) return;
        while (V.rtHeap.firstChild) V.rtHeap.removeChild(V.rtHeap.firstChild);
        const K = C31.rtCam(o); rtHeap2(V.rtHeap, o, K);
        V.b2Top = el("g", {}, V.rt); V.b2In = pathB(V.b2Top, "M0,0", "#1b1f24", 2); V.b2Seat = pathB(V.b2Top, "M0,0", "#2b2e31", 1.6); V.b2Door = pathB(V.b2Top, "M0,0", shadeHex(o.color || "#f07d1a", 0.94), 2.2); V.b2Dent = pathB(V.b2Top, "M0,0", null, 0, { stroke: INK, "stroke-width": 1.5 });
      };
      R0.draw = (V, o, t, k) => {
        dr(V, o, t, k); if (!V.b2Top) return;
        const bur = o.buried === true || inRanges(Array.isArray(o.buried) ? o.buried : null, t), dv = clamp(kvB(o.door, t, 0), 0, 1);
        V.rt.appendChild(V.b2Top); V.b2Top.setAttribute("opacity", bur && dv > 0.01 ? 1 : 0); if (!bur || dv <= 0.01) return;
        const K = C31.rtCam(o), P = (x, y, z) => C31.rtP(K, x, y, z);
        // the cab through the gap: dark well + the seat back (covers the door face drawn under the heap)
        V.b2In.setAttribute("d", "M" + [[-43, -18], [5, -18], [5, -64], [-43, -64]].map((p) => PTb(P(p[0], p[1], 39))).join(" L") + " Z");
        V.b2Seat.setAttribute("d", "M" + [[-38, -22], [-30, -22], [-30, -56], [-38, -58]].map((p) => PTb(P(p[0], p[1], 20))).join(" L") + " Z");
        // the half door: hinge at its front edge (x 2), turned out toward the camera; a little bigger and lower as it comes near
        const th = dv * 64 * D2R, hx = 2, dw = 40, pt = (u, y) => { const dep = u * Math.sin(th), X = hx - u * Math.cos(th); return P(X, y * (1 + dep * 0.006), 38 + dep * 1.3); };
        V.b2Door.setAttribute("d", "M" + [pt(0, -24), pt(dw, -24), pt(dw, -58), pt(0, -58)].map(PTb).join(" L") + " Z");
        V.b2Dent.setAttribute("d", o.dent ? `M${PTb(pt(dw * 0.8, -50))} L${PTb(pt(dw * 0.55, -40))} L${PTb(pt(dw * 0.72, -32))} M${PTb(pt(dw * 0.35, -54))} L${PTb(pt(dw * 0.2, -44))}` : "M0,0");
      };
    }

    // ================================================================ 3. car door + tyres (vehicle kind car / police_car)
    // { type: "vehicle", kind: "car", …, door?: { side?: "near", at, dur? (0.45), open? (0..1, 1), close?: t } | [[t, 0..1]] (keys),
    //   tyre?: "#hex" (the tyre colour: a dark grey reads behind black legs — default the old near-black) }
    //   The front door's outline + handle are drawn whenever `door` is set. Opening: hinged at its FRONT edge, it swings out toward the
    //   camera (narrower, a little bigger and lower as it comes near), the dark interior and the front window gap show behind it. The
    //   open door is its own layer sorted at the depth of its free edge: a figure standing in the doorway (y between the car's y and
    //   about car y + 0.13 × door width) is drawn over the body and under the door. Riders behind the body still show through the
    //   windows. Point `door` (the floor at the door's handle, on the near side).
    const CARDOOR = { hinge: 71, w: 71, outer: [[0, -21], [70, -21], [72, -58], [66, -63], [44, -86], [0, -86]], win: [[3, -64], [3, -83], [40, -83], [62, -64]], handle: [10, -54] };
    const doorAmt = (o, t) => { const D = o.door; if (Array.isArray(D)) return clamp(keyAt(D, t, 0), 0, 1); if (!D || typeof D !== "object") return 0; const at = D.at ?? 0, dur = D.dur ?? 0.45, v = D.open ?? 1; let u = clamp((t - at) / dur, 0, 1); u = u < 1 ? 1 - Math.pow(1 - u, 2.4) : 1; let a = v * u; if (t > at + dur) { const w = t - at - dur; a += v * 0.06 * Math.exp(-w * 7) * Math.sin(w * 22); } if (D.close != null && t > D.close) a *= 1 - smooth(clamp((t - D.close) / (D.dur ?? 0.45), 0, 1)); return clamp(a, 0, 1.05); };
    const isCarDoor = (o) => (o.kind === "car" || o.kind === "police_car") && o.door != null && (Array.isArray(o.door) || typeof o.door === "object");
    if (OBJ.vehicle) {
      const vm0 = OBJ.vehicle.make, vd0 = OBJ.vehicle.draw;
      OBJ.vehicle.make = (g, o, id) => {
        const V = vm0(g, o, id);
        if (o.tyre && V && V.wheels) V.wheels.forEach((wh) => { const c = wh.w.children && wh.w.children[0]; if (c) c.setAttribute("fill", o.tyre); });
        if (!isCarDoor(o) || !V || !V.body) return V;
        const col = o.color || V.M.color, D = CARDOOR, poly = (pts) => "M" + pts.map(PTb).join(" L") + " Z";
        V.cdIn = pathB(V.body, poly(D.outer), "#1c2126", 0, { opacity: 0 }); // the opening (dark interior) once the door moves
        V.cdSeat = pathB(V.body, "M8,-24 L30,-24 L32,-50 L22,-74 L14,-74 L12,-50 Z", "#2f3439", 1.6, { opacity: 0 });
        V.cdSeam = pathB(V.body, poly(D.outer), null, 0, { stroke: shadeHex(col, 0.62), "stroke-width": 1.8 });
        V.cdHandle = pathB(V.body, `M${D.handle[0]},${D.handle[1]} l12,0 l0,3 l-12,0 Z`, "#2b2f33", 1.2);
        V.cdG = el("g", {}, null); V.cdPanel = pathB(V.cdG, "M0,0", col, 2.6); V.cdEdge = pathB(V.cdG, "M0,0", shadeHex(col, 0.6), 2); V.cdGlass = pathB(V.cdG, "M0,0", V.M.glassFill || "#8fb3c4", 2, { "fill-opacity": 0.45 });
        V.cdH2 = pathB(V.cdG, "M0,0", "#2b2f33", 1.2);
        // the front window travels with the door: the body's glass keeps only the other panes
        const subs = String(V.M.glass || "").split(/(?=M)/).filter((s) => s.trim());
        V.cdGlassRest = subs.filter((s) => { const xs = [...s.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => +m[1]); return !(xs.length && xs.reduce((a, b) => a + b, 0) / xs.length > 0); }).join(" ") || "M0,0";
        return V;
      };
      OBJ.vehicle.draw = (V, o, t, on, S) => {
        vd0(V, o, t, on, S);
        if (!V.cdG) return;
        if (!V.cdLo && S) { V.cdLo = layerB(S, V.cdG, o.y, o.layer !== "back"); if (o.layer === "back") V.g.appendChild(V.cdG); }
        const a = doorAmt(o, t), th = a * 70 * D2R, D = CARDOOR, s = o.s || (S ? scaleAt(S.plate, o.y) : 1);
        V.cdG.setAttribute("opacity", on && a > 0.004 ? 1 : 0);
        [V.cdIn, V.cdSeat].forEach((e) => e.setAttribute("opacity", a > 0.004 ? 1 : 0));
        V.cdSeam.setAttribute("opacity", a > 0.004 ? 0 : 1); V.cdHandle.setAttribute("opacity", a > 0.004 ? 0 : 1);
        if (V.glass) V.glass.setAttribute("d", a > 0.004 ? V.cdGlassRest : V.M.glass);
        if (a <= 0.004) return;
        V.cdG.setAttribute("transform", (V.g.getAttribute("transform") || "") + " " + (V.body.getAttribute("transform") || ""));
        const P = ([x, y]) => { const u = D.hinge - x, dep = u * Math.sin(th); return [D.hinge - u * Math.cos(th), y * (1 + dep * 0.0032) + dep * 0.13]; };
        const poly = (pts) => "M" + pts.map((p) => PTb(P(p))).join(" L") + " Z";
        V.cdPanel.setAttribute("d", poly(D.outer)); V.cdGlass.setAttribute("d", poly(D.win));
        // the door's thickness along its free (rear) edge
        const e0 = P([0, -21]), e1 = P([0, -86]), k = 4 * Math.sin(th); V.cdEdge.setAttribute("d", `M${PTb(e0)} L${PTb(e1)} L${PTb([e1[0] + k, e1[1] + k * 0.4])} L${PTb([e0[0] + k, e0[1] + k * 0.4])} Z`);
        V.cdH2.setAttribute("d", poly([[D.handle[0], D.handle[1]], [D.handle[0] + 12, D.handle[1]], [D.handle[0] + 12, D.handle[1] + 3], [D.handle[0], D.handle[1] + 3]]));
        if (V.cdLo) V.cdLo.z = (o.z ?? o.y) + D.w * Math.sin(th) * 0.13 * s * 0.8 + 0.5;
      };
      const vp0 = OBJ.vehicle.point;
      OBJ.vehicle.point = function (E, o, name, t, S) { if (name === "door" && isCarDoor(o)) { const s = o.s || (S ? scaleAt(S.plate, o.y) : 1), f = o.face || 1, [x, y] = tractorAt(o, t ?? 0); return [x + f * 12 * s, y + 6 * s]; } return vp0 ? vp0.call(this, E, o, name, t, S) : null; };
    }

    // ================================================================ 4. pallet — a shrink-wrapped pallet load, fallen, levered up at one edge
    // { type: "pallet", id, x, y (the PIVOT edge on the floor: the far edge it turns on), s?, face? (1: the unit runs from the pivot to
    //   +x, the lifter stands at +x), w? (m, 1.2: deck length seen side-on), deck? (m, 0.15), h? (m, 0.95: load height), load?: "water" |
    //   "boxes" | "none" (default water), wrap? (true: the film), tilt? (deg, static: + lifts the near edge), lift?: [{ at, angle (deg, to),
    //   dur? (1.1), strain? (s, 0.35: a shaking effort before it moves) }] (eased, heavy; keys carry on), drop?: t (let go: falls back flat
    //   with a thud bounce), spill?: { at, n? (7), dir? (1 = out at the near end, -1 = the pivot end), split? (true: the film tears) },
    //   color? (the deck wood), z?, layer? }
    //   Sorted with the actors at y (z): a figure pinned UNDER it lies at a smaller y. A low load (h 0.3–0.5: one tier of packs) reads as a
    //   slab on a leg; lifting the near edge tips the whole unit back on the pivot edge. Points: `grip` (the near BOTTOM edge — the lifter's
    //   hands under it; at angle a it is w·sin(a) m off the floor: chest height needs ≈ 60°), `near_top`, `pivot`, `under` (the floor under
    //   its middle: the pinned leg). Bottle tiers follow h (one per ≈ 0.42 m).
    const PAL_D = { w: 1.2, deck: 0.15, h: 0.95 };
    function palAngle(o, t) {
      let a = o.tilt ?? 0; const L = (o.lift || []).slice().sort((p, q) => (p.at ?? 0) - (q.at ?? 0));
      let shake = 0;
      for (const k of L) { const at = k.at ?? 0, st = k.strain ?? 0.35, dur = k.dur ?? 1.1, to = k.angle ?? 0; if (t < at - st) break; if (t < at) { shake = Math.sin(t * 46) * 0.7 * smooth((t - (at - st)) / st); break; } const u = clamp((t - at) / dur, 0, 1), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; const a1 = lerp(a, to, e); if (u < 1) { a = a1; shake = Math.sin(t * 38) * 0.45 * (1 - u); break; } a = to; }
      if (o.drop != null && t >= o.drop) { const w = t - o.drop, tf = Math.sqrt(Math.max(0.01, a) / 360) * 0.9 + 0.12; if (w < tf) a = a * (1 - (w / tf) * (w / tf)); else { const w2 = w - tf; a = Math.abs(Math.sin(w2 * 18)) * 3 * Math.exp(-w2 * 9); } }
      return a + shake;
    }
    function palGeo(o, S, t) {
      const s = o.s || (S ? scaleAt(S.plate, o.y, o.x) : 1), f = o.face || 1, L = (o.w ?? PAL_D.w) * UMb, dk = (o.deck ?? PAL_D.deck) * UMb, H = o.load === "none" ? 0 : (o.h ?? PAL_D.h) * UMb;
      const a = palAngle(o, t) * D2R, ca = Math.cos(a), sa = Math.sin(a);
      // local (u along from the pivot, v up) → stage px
      const P = (u, v) => [o.x + f * (u * ca - v * sa) * s, o.y - (u * sa + v * ca) * s];
      return { s, f, L, dk, H, a, P };
    }
    OBJ.pallet = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, wood = o.color || "#a9824f";
        E.shadow = el("ellipse", { fill: "#000", opacity: 0.18 }, E.g);
        E.deck = pathB(E.g, "M0,0", wood, 2.2); E.blocks = pathB(E.g, "M0,0", "#2a2420", 0); E.boards = pathB(E.g, "M0,0", null, 0, { stroke: shadeHex(wood, 0.66), "stroke-width": 1.4 });
        E.load = pathB(E.g, "M0,0", o.load === "boxes" ? "#c9a46c" : "#bcd9e6", 2.4); E.top = pathB(E.g, "M0,0", o.load === "boxes" ? "#dcbd8a" : "#d6e9f1", 1.8);
        E.items = pathB(E.g, "M0,0", o.load === "boxes" ? "none" : "#8fc0d8", 0, o.load === "boxes" ? { stroke: "#8c6a3c", "stroke-width": 1.6 } : { stroke: "#4f7f99", "stroke-width": 1.1 });
        E.caps = pathB(E.g, "M0,0", "#2f6fae", 0);
        E.film = pathB(E.g, "M0,0", "#ffffff", 0, { opacity: o.wrap === false || o.load === "boxes" ? 0 : 0.22 }); E.sheen = pathB(E.g, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": 2, opacity: o.wrap === false || o.load === "boxes" ? 0 : 0.55 });
        E.tear = pathB(E.g, "M0,0", "#1d3240", 0, { opacity: 0 });
        E.bottles = Array.from({ length: o.spill ? o.spill.n ?? 7 : 0 }, () => ({ b: pathB(E.g, "M0,0", "#bfe0ee", 1.3), c: pathB(E.g, "M0,0", "#2f6fae", 0.8) }));
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return; adoptB(E, o, S);
        const G = palGeo(o, S, t), { P, L, dk, H, s } = G, poly = (pts) => "M" + pts.map((q) => PTb(P(q[0], q[1]))).join(" L") + " Z ";
        o._z = o.z ?? o.y;
        const ext = Math.abs(P(L, 0)[0] - o.x); E.shadow.setAttribute("cx", g1(o.x + G.f * ext * 0.5)); E.shadow.setAttribute("cy", g1(o.y + 1)); E.shadow.setAttribute("rx", g1(ext * 0.55 + 6)); E.shadow.setAttribute("ry", g1(3 + 2 * s));
        // deck: top board + bottom board with three blocks (the fork gaps dark)
        E.deck.setAttribute("d", poly([[0, 0], [L, 0], [L, dk], [0, dk]]));
        let bl = ""; for (const [u0, u1] of [[0.1, 0.4], [0.6, 0.9]]) bl += poly([[L * u0, dk * 0.2], [L * u1, dk * 0.2], [L * u1, dk * 0.72], [L * u0, dk * 0.72]]);
        E.blocks.setAttribute("d", bl);
        E.boards.setAttribute("d", `M${PTb(P(0, dk * 0.2))} L${PTb(P(L, dk * 0.2))} M${PTb(P(0, dk * 0.72))} L${PTb(P(L, dk * 0.72))}`);
        if (H > 0) {
          const v0 = dk, v1 = dk + H;
          E.load.setAttribute("d", poly([[L * 0.01, v0], [L * 0.99, v0], [L * 0.99, v1], [L * 0.01, v1]]));
          // top face seen from a camera a little above (shrinks with the tilt)
          const tv = 0.05 * L * Math.max(0, Math.cos(G.a)); E.top.setAttribute("d", tv > 0.5 ? poly([[L * 0.01, v1], [L * 0.99, v1], [L * 0.99 + tv * 0.6, v1 + tv], [L * 0.01 + tv * 0.6, v1 + tv]]) : "M0,0");
          let it = "", cp = "";
          if (o.load === "boxes") { const nx = 3, ny = 2; for (let i = 1; i < nx; i++) it += `M${PTb(P((L * i) / nx, v0))} L${PTb(P((L * i) / nx, v1))} `; for (let j = 1; j < ny; j++) it += `M${PTb(P(0, v0 + (H * j) / ny))} L${PTb(P(L, v0 + (H * j) / ny))} `; }
          else { // two tiers of bottles in shrink-wrapped packs: bodies, necks, caps
            const tiers = Math.max(1, Math.round(H / (0.42 * UMb))), nb = Math.max(6, Math.round(L / (0.085 * UMb))), bw = (L * 0.96) / nb, th = H / tiers;
            for (let k = 0; k < tiers; k++) for (let i = 0; i < nb; i++) { const u0 = L * 0.02 + i * bw, b0 = v0 + k * th + 1, bh = th * 0.74, nw = bw * 0.32;
              it += poly([[u0 + bw * 0.12, b0], [u0 + bw * 0.88, b0], [u0 + bw * 0.88, b0 + bh], [u0 + bw * 0.5 + nw / 2, b0 + bh + th * 0.1], [u0 + bw * 0.5 - nw / 2, b0 + bh + th * 0.1], [u0 + bw * 0.12, b0 + bh]]);
              cp += poly([[u0 + bw * 0.5 - nw * 0.6, b0 + bh + th * 0.1], [u0 + bw * 0.5 + nw * 0.6, b0 + bh + th * 0.1], [u0 + bw * 0.5 + nw * 0.6, b0 + bh + th * 0.19], [u0 + bw * 0.5 - nw * 0.6, b0 + bh + th * 0.19]]); }
          }
          E.items.setAttribute("d", it || "M0,0"); E.caps.setAttribute("d", cp || "M0,0"); E.items.setAttribute("stroke-width", g2(Math.max(0.6, 0.55 * s)));
          E.film.setAttribute("d", poly([[0, v0 - 1], [L, v0 - 1], [L, v1 + 1], [0, v1 + 1]]));
          E.sheen.setAttribute("d", `M${PTb(P(L * 0.08, v1 - H * 0.12))} L${PTb(P(L * 0.34, v1 - H * 0.2))} M${PTb(P(L * 0.55, v0 + H * 0.3))} L${PTb(P(L * 0.86, v0 + H * 0.22))} M${PTb(P(L * 0.97, v0 + H * 0.15))} L${PTb(P(L * 0.97, v1 - H * 0.2))}`);
          E.sheen.setAttribute("stroke-width", g2(Math.max(1, 1.2 * s)));
          // the film splits and bottles spill out, rolling across the floor
          const SP = o.spill;
          if (SP) {
            const t0 = SP.at ?? 0, dir = SP.dir ?? 1, ue = dir > 0 ? L : 0, tear = t >= t0 && SP.split !== false;
            E.tear.setAttribute("opacity", tear ? 1 : 0);
            if (tear) { const ut = dir > 0 ? L * 0.97 : L * 0.03, gw = L * 0.05 * smooth(clamp((t - t0) / 0.25, 0, 1)); E.tear.setAttribute("d", poly([[ut - gw, v0 + H * 0.2], [ut + gw * 0.4, v0 + H * 0.35], [ut + gw, v0 + H * 0.7], [ut - gw * 0.3, v1 - H * 0.1]])); }
            const rr = rng(hash("pal" + (o.id || "") + (o.seed ?? 0)));
            E.bottles.forEach((B, i) => {
              const d0 = t0 + i * (0.07 + rr() * 0.06), w = t - d0, vy = (0.04 + rr() * 0.3) * H, sp = (1.4 + rr() * 2.2) * UMb, dec = 1.6 + rr() * 1.2, ry = (rr() - 0.5) * 18 * s;
              if (w < 0) { B.b.setAttribute("d", "M0,0"); B.c.setAttribute("d", "M0,0"); return; }
              const st = P(ue, v0 + vy), g9 = 9.8 * UMb * s, h0 = o.y - st[1], tf = Math.sqrt(Math.max(0, 2 * h0 / g9));
              const dist = (sp / dec) * (1 - Math.exp(-dec * w)) * s, x = st[0] + G.f * dir * dist, yb = w < tf ? st[1] + 0.5 * g9 * w * w : o.y + Math.min(1, (w - tf) * 3) * ry * 0.4;
              const ang = (dist / (0.035 * UMb * s)) + i, cs = Math.cos(ang * 0.5), r = 0.04 * UMb * s, l = 0.15 * UMb * s, q = (a, b) => [x + a * Math.cos(cs * 3) - b * Math.sin(cs * 3), yb - r + a * Math.sin(cs * 3) + b * Math.cos(cs * 3)];
              B.b.setAttribute("d", "M" + [q(-l / 2, -r), q(l / 2 - r, -r), q(l / 2, -r * 0.4), q(l / 2, r * 0.4), q(l / 2 - r, r), q(-l / 2, r)].map(PTb).join(" L") + " Z");
              B.c.setAttribute("d", "M" + [q(l / 2, -r * 0.4), q(l / 2 + r * 0.5, -r * 0.4), q(l / 2 + r * 0.5, r * 0.4), q(l / 2, r * 0.4)].map(PTb).join(" L") + " Z");
              B.b.setAttribute("stroke-width", g2(Math.max(0.6, 0.7 * s)));
            });
          }
        } else { [E.load, E.top, E.items, E.caps, E.film, E.sheen].forEach((e) => e.setAttribute("d", "M0,0")); }
        E.deck.setAttribute("stroke-width", g2(Math.max(1, 1.1 * s))); E.load.setAttribute("stroke-width", g2(Math.max(1, 1.2 * s)));
      },
      point(E, o, name, t, S) { S = S || o._stage; const G = palGeo(o, S, t ?? 0), n = String(name || "grip"); if (n === "pivot") return [o.x, o.y]; if (n === "near_top") return G.P(G.L, G.dk + G.H); if (n === "under") return [o.x + G.f * G.L * 0.5 * G.s, o.y]; return G.P(G.L, 0); },
    };

    // ================================================================ 5. net_booth `front`: "low" | "open" | "full" (default)
    // front: "low" = the front net only up to `low_h` (m, 1.0: waist height) with a rail along its top (faces inside read; the booth
    //   still reads as netted on the sides, back and the low front), "open" = no front net (the front frame + top bar only; a door is
    //   drawn as an open gap). The back / side panels, hits and presses work as before; front hits bulge the low net.
    if (OBJ.net_booth && C31) {
      const nb0 = OBJ.net_booth, nmk = nb0.make, ndr = nb0.draw;
      nb0.make = (g, o, id) => { const E = nmk(g, o, id); if (E && E.front && (o.front === "low" || o.front === "open")) E.b2Rail = pathB(E.front, "M0,0", null, 0, { stroke: o.frame || "#2b2f33" }); return E; };
      nb0.draw = (E, o, t, on, S) => {
        ndr(E, o, t, on, S);
        if (!E.b2Rail || !on || !S) return;
        const G = C31.nbGeo(o, S), [fl, frr] = G.F, ftl = G.up(fl, G.s), ftr = G.up(frr, G.s), Hm = G.H / UMb, Wm = G.W / UMb;
        const fb = (u, v) => [lerp(lerp(ftl[0], ftr[0], u), lerp(fl[0], frr[0], u), v), lerp(lerp(ftl[1], ftr[1], u), lerp(fl[1], frr[1], u), v)];
        if (o.front === "open") { E.frontNet.setAttribute("d", "M0,0"); E.door.setAttribute("d", "M0,0"); E.doorFr.setAttribute("d", "M0,0"); E.b2Rail.setAttribute("d", "M0,0"); E.frontFr.setAttribute("d", `M${PTb(fl)} L${PTb(ftl)} L${PTb(ftr)} L${PTb(frr)}`); return; }
        const v0 = clamp(1 - (o.low_h ?? 1) / Hm, 0.05, 0.95), gapF = Math.max(3.5, (o.gap ?? 0.14) * UMb * G.s);
        const hitsF = [...(o.hits || []), ...(o.press || [])].filter((b) => (b.side || "front") === "front");
        const disp = hitsF.length ? (u, v) => C31.netBulge(hitsF, t, u, v0 + v * (1 - v0), Wm, Hm, UMb * G.s) : null;
        const Dr = o.door || null, du = Dr ? Dr.u ?? 0.12 : -1, dw = Dr ? ((Dr.w ?? 1) * UMb) / G.W : 0, d0 = du - dw / 2, d1 = du + dw / 2;
        let fd = "";
        if (Dr) fd = C31.netD([fb(0, v0), fb(d0, v0), fb(d0, 1), fb(0, 1)], gapF, disp ? (u, v) => disp(u * d0, v) : null) + C31.netD([fb(d1, v0), fb(1, v0), fb(1, 1), fb(d1, 1)], gapF, disp ? (u, v) => disp(d1 + u * (1 - d1), v) : null);
        else fd = C31.netD([fb(0, v0), fb(1, v0), fb(1, 1), fb(0, 1)], gapF, disp);
        E.frontNet.setAttribute("d", fd);
        let rail = Dr ? `M${PTb(fb(0, v0))} L${PTb(fb(d0, v0))} M${PTb(fb(d1, v0))} L${PTb(fb(1, v0))}` : `M${PTb(fb(0, v0))} L${PTb(fb(1, v0))}`;
        if (Dr) { // a low gate in the gap: same swing as the full door, only the low part netted
          const ov = clamp(kvB(Dr.open, t, 0), 0, 1), ang = ov * 1.75, hingeL = (Dr.hinge || "left") === "left", h0 = hingeL ? d0 : d1, h1 = hingeL ? d1 : d0;
          const H0b = fb(h0, 1), H0t = fb(h0, v0), L = Math.hypot(fb(h1, 1)[0] - H0b[0], fb(h1, 1)[1] - H0b[1]), sg = hingeL ? 1 : -1;
          const ex = sg * L * Math.cos(ang), ey = L * Math.sin(ang) * 0.38, Fb = [H0b[0] + ex, H0b[1] + ey], Ft = [H0t[0] + ex, H0t[1] + ey * 1.05];
          E.door.setAttribute("d", C31.netD(hingeL ? [H0t, Ft, Fb, H0b] : [Ft, H0t, H0b, Fb], gapF));
          E.doorFr.setAttribute("d", `M${PTb(H0t)} L${PTb(Ft)} L${PTb(Fb)} L${PTb(H0b)} Z`);
        }
        E.b2Rail.setAttribute("d", rail); E.b2Rail.setAttribute("stroke-width", g2(Math.max(1.2, 3.2 * G.s)));
      };
    }

    // ================================================================ 6. sight_hud: rifle reticle at cx / cy, both rifle + spyglass follow a `path`
    // style "rifle" now honours cx? / cy? (the circle's centre on the frame, default 960 / 540) and path?: [[t, x, y] | [t, [x, y]], …]
    //   (the circle travels over the frame: a scope sweeping onto a target near the plate edge); style "spyglass" + path too. Sway / beats
    //   / hold / fire still move the camera under it; the rifle's fire flash + reticle jolt are kept. Shots without cx / cy / path draw as
    //   before.
    if (OBJ.sight_hud) {
      const sh = OBJ.sight_hud, smk = sh.make, sdr = sh.draw;
      const mine = (o) => (o.style === "rifle" && (o.cx != null || o.cy != null || o.path)) || (o.style === "spyglass" && o.path);
      sh.make = (g, o, id) => {
        if (!mine(o)) return smk(g, o, id);
        const S = o._stage, host = S && S.cam && S.cam.parentNode, R = o.r ?? (o.style === "rifle" ? 470 : 430);
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const gid = "b2s" + String(id || "s").replace(/[^a-zA-Z0-9_-]/g, ""), rg = el("radialGradient", { id: gid, cx: 0.5, cy: 0.5, r: 0.5 }, el("defs", {}, svg));
        const stops = o.style === "rifle" ? [[0.78, 0], [0.93, 0.55], [1, 0.95]] : [[0.7, 0], [0.88, 0.45], [0.97, 0.9], [1, 1]];
        for (const [of, op] of stops) el("stop", { offset: of, "stop-color": "#000", "stop-opacity": op }, rg);
        const E = { svg, R, b2: true, rifle: o.style === "rifle" };
        if (!E.rifle && o.tint !== false) E.tint = el("circle", { r: R, fill: "#f3e2b8", opacity: 0.07 }, svg);
        E.vg = el("circle", { r: R + 1, fill: `url(#${gid})` }, svg);
        E.mask = el("path", { d: "M0,0", fill: E.rifle ? "#000" : "#050505", "fill-rule": "evenodd" }, svg);
        if (!E.rifle && o.ring !== false) { E.ring1 = el("circle", { r: R + 7, fill: "none", stroke: "#8a6a2c", "stroke-width": 10, opacity: 0.55 }, svg); E.ring2 = el("circle", { r: R + 2, fill: "none", stroke: "#1a1408", "stroke-width": 3 }, svg); }
        if (E.rifle) {
          E.rg = el("g", {}, svg); const col = o.color === "white" ? "#f2f2ee" : "#0a0a0a";
          el("path", { d: `M${-R},0 L${-R * 0.34},0 M${R * 0.34},0 L${R},0 M0,${R} L0,${R * 0.34}`, stroke: col, "stroke-width": 9, fill: "none" }, E.rg);
          el("path", { d: `M${-R * 0.34},0 L${R * 0.34},0 M0,${-R} L0,${R * 0.34}`, stroke: col, "stroke-width": 1.8, fill: "none" }, E.rg);
          let md = ""; for (let i = 1; i <= 4; i++) for (const sg of [-1, 1]) { const d = i * R * 0.075; md += `M${sg * d - 2.6},0 a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z M-2.6,${sg * d} a2.6,2.6 0 1,0 5.2,0 a2.6,2.6 0 1,0 -5.2,0 Z `; }
          el("path", { d: md, fill: col }, E.rg);
          E.flash = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#fffdf0", opacity: 0 }, svg);
        }
        return E;
      };
      sh.draw = (E, o, t, on, S) => {
        if (!E || !E.b2) return sdr(E, o, t, on, S);
        E.svg.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (!on) return;
        const c = pathAtB(o.path, t) || [o.cx ?? 960, o.cy ?? 540], R = E.R, [cx, cy] = c;
        for (const k of ["vg", "tint", "ring1", "ring2"]) if (E[k]) { E[k].setAttribute("cx", g1(cx)); E[k].setAttribute("cy", g1(cy)); }
        E.mask.setAttribute("d", `M-20,-20 L1940,-20 L1940,1100 L-20,1100 Z M${g1(cx - R)},${g1(cy)} A${R},${R} 0 1,0 ${g1(cx + R)},${g1(cy)} A${R},${R} 0 1,0 ${g1(cx - R)},${g1(cy)} Z`);
        if (E.rifle) {
          const f = o.fire, fa = f != null ? t - f : -1;
          E.flash.setAttribute("opacity", fa >= 0 && fa < 0.12 ? g3(0.85 * (1 - fa / 0.12)) : 0);
          const jx = fa >= 0 && fa < 0.5 ? 3 * Math.sin(fa * 70) * (1 - fa / 0.5) : 0, jy = fa >= 0 && fa < 0.5 ? -6 * Math.exp(-8 * fa) : 0;
          E.rg.setAttribute("transform", `translate(${g1(cx + jx)},${g1(cy + jy)})`);
        }
      };
    }

    // ================================================================ 7. crowd behavior "bang" in back view (hook line in drawCrowd)
    // A crowd with view: "back" (or view auto facing away) and behavior: "bang" pounds the wall / gate / shutter IN FRONT of it with its
    // back to the camera: z_back body, both forearms up over the shoulders, fists hammering in turn, a shove of the shoulders on each blow.
    //   On for a crowd with an explicit view: "back" from motion 10 (h2/cast.json → motion ≥ 10, every new episode), or with the crowd's
    //   `bang_back: true` (also members that face away under view "auto"); `bang_back: false` = the old side pose. Episodes below motion 10 keep their old frames (null → the hook falls back to z_bang).
    Object.defineProperty(OBJ, "__bang31", { enumerable: false, value: (tz, m, jerk, C) => {
      const cst = window.H2_DATA && window.H2_DATA.cast, on = C && C.bang_back != null ? !!C.bang_back : !!(cst && cst.motion >= 10 && C && C.view === "back"); if (!on) return null;
      const p = POSE.z_back(), ph = tz * 6.4 + m.ph * 5, a = Math.sin(ph), b = Math.sin(ph + 2.4);
      p._b31 = true; p.ht = 4 + 2 * Math.max(0, a) + 6 * (jerk || 0); p.sway = 1.6 * Math.sin(ph * 0.5 + m.ph);
      p.arms = [{ a: 158 + 16 * a, e: 26 - 24 * Math.max(0, a) }, { a: 150 + 16 * b, e: 30 - 24 * Math.max(0, b) }];
      return p;
    } });

    // ================================================================ 8. batting_cage style "storage": chain-link storage cages (posts + mesh doors)
    // style: "storage" = the wire-mesh storage cages of a stadium service corridor (matched to the painted cages of H2-E031
    //   tunnel_side_dark): pale grey-blue square-tube posts and rails outlined in ink, a mid rail, fine dark chain-link, a pair of mesh
    //   doors in each cage front (mullion + padlock), a kick rail at the floor. Defaults for the style: gap 0.09, color #16232a, alpha 0.6,
    //   frame #6f878e (all still overridable). Everything else (doors / rattle / hits / sorting / points) as the netted cages.
    if (OBJ.batting_cage && C31) {
      const bc0 = OBJ.batting_cage, bmk = bc0.make, bdr = bc0.draw;
      bc0.make = (g, o, id) => {
        if (o.style !== "storage") return bmk(g, o, id);
        const o2 = Object.create(o); o2.gap = o.gap ?? 0.09; o2.color = o.color || "#16232a"; o2.alpha = o.alpha ?? 0.6; o2.frame = o.frame || "#6f878e";
        const E = bmk(g, o2, id); E.o2 = o2;
        if (E.C) E.C.forEach((C) => { C.ink = pathB(C.g, "M0,0", null, 0, { stroke: INK }); C.g.insertBefore(C.ink, C.fr); C.extraInk = pathB(C.g, "M0,0", null, 0, { stroke: INK }); C.extra = pathB(C.g, "M0,0", null, 0, { stroke: o2.frame }); C.lock = pathB(C.g, "M0,0", "#8a7a3a", 1.4); });
        return E;
      };
      bc0.draw = (E, o, t, on, S) => {
        if (!E || !E.o2) return bdr(E, o, t, on, S);
        bdr(E, E.o2, t, on, S);
        if (!on || !S || !E.C) return;
        const G = C31.BC.get(E.o2); if (!G) return;
        E.C.forEach((C, i) => {
          const m0 = i / G.nb, m1 = (i + 1) / G.nb, s = G.sAt((m0 + m1) / 2), w = Math.max(2.2, 4 * s);
          C.ink.setAttribute("d", C.fr.getAttribute("d") || "M0,0"); C.ink.setAttribute("stroke-width", g2(w + Math.max(2, 2.4 * s)));
          const Dr = (E.o2.doors || []).find((d) => d.i === i), mid = Dr ? null : 0.5;
          let d = `M${PTb(G.pr(m0, 0, 0.12 * UMb))} L${PTb(G.pr(m1, 0, 0.12 * UMb))} `; // kick rail
          if (mid != null) { const mu = lerp(m0, m1, mid); d += `M${PTb(G.pr(mu, 0, 0))} L${PTb(G.pr(mu, 0, G.H))} `; }
          d += `M${PTb(G.pr(m0, 0, G.H * 0.97))} L${PTb(G.pr(m1, 0, G.H * 0.97))} `;
          C.extra.setAttribute("d", d); C.extra.setAttribute("stroke-width", g2(w * 0.8)); C.extraInk.setAttribute("d", d); C.extraInk.setAttribute("stroke-width", g2(w * 0.8 + Math.max(2, 2.2 * s)));
          if (mid != null) { const p = G.pr(lerp(m0, m1, mid), 0, G.H * 0.42), r = Math.max(2.5, 0.07 * UMb * s); C.lock.setAttribute("d", `M${g1(p[0] - r)},${g1(p[1])} L${g1(p[0] + r)},${g1(p[1])} L${g1(p[0] + r)},${g1(p[1] + r * 1.4)} L${g1(p[0] - r)},${g1(p[1] + r * 1.4)} Z M${g1(p[0] - r * 0.6)},${g1(p[1])} A${g1(r * 0.6)},${g1(r * 0.7)} 0 0,1 ${g1(p[0] + r * 0.6)},${g1(p[1])}`); }
          else C.lock.setAttribute("d", "M0,0");
        });
      };
    }

    // ================================================================ 9. orange — oranges rolling on the floor (one, or a wave of them)
    // { type: "orange", x, y (on the floor), r? (rig units, 2.4 ≈ 4 cm), s?, color? (#f08a1c), roll?: [[t, x, y] | [t, [x, y]], …] (the
    //   floor path: it rolls along it, spinning by the distance), drop?: px (falls from that height first and bounces twice), wave?: { n
    //   (12), area: [x0, y0, x1, y1] (where they start), to: [dx, dy] (how far they roll, each ±30 %), at? (0), spread? (s, 0.5: start
    //   delays), dur? (s, 1.6: the roll, slowing), drop? (px) }, seed?, z? }
    //   A small orange with a stem dimple + one leaf, a highlight; the leaf turns round with the roll. Each orange sorts with the feet
    //   around it (its own floor y).
    OBJ.orange = {
      make(g, o) {
        const E = { g: el("g", {}, g), O: [] }, n = o.wave ? o.wave.n ?? 12 : 1, rr = rng(hash("orng" + (o.seed ?? 0) + (o.id || "")));
        for (let i = 0; i < n; i++) {
          const og = el("g", {}, E.g), sh = el("ellipse", { fill: "#000", opacity: 0.2 }, og), b = el("g", {}, og);
          el("circle", { r: 10, fill: o.color || "#f08a1c", stroke: INK, "stroke-width": 2.2 }, b);
          el("path", { d: "M-5,-4 a6,5 0 0,1 5,-3", fill: "none", stroke: "#ffd7a0", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0.85 }, b);
          const top = el("g", {}, b); el("circle", { cx: 0, cy: -9, r: 1.6, fill: "#5b3d1e" }, top); el("path", { d: "M0,-10 q5,-7 11,-4 q-4,6 -11,4 Z", fill: "#3f8a3a", stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, top);
          E.O.push({ g: og, sh, b, top, k: [rr(), rr(), rr(), rr(), rr(), rr()] });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S) return;
        if (!E.lo) { E.lo = E.O.map((O) => (o.layer === "back" ? null : layerB(S, O.g, o.y))); }
        const W = o.wave;
        E.O.forEach((O, i) => {
          O.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          let x0, y0, x1, y1, t0, dur, drop;
          if (W) { const A = W.area || [o.x - 60, o.y - 10, o.x + 60, o.y + 10]; x0 = lerp(A[0], A[2], O.k[0]); y0 = lerp(A[1], A[3], O.k[1]); const to = W.to || [300, 40], f = 0.7 + 0.6 * O.k[2]; x1 = x0 + to[0] * f; y1 = y0 + to[1] * f + (O.k[3] - 0.5) * 40; t0 = (W.at ?? 0) + O.k[4] * (W.spread ?? 0.5); dur = (W.dur ?? 1.6) * (0.8 + 0.4 * O.k[5]); drop = W.drop ?? 0; }
          else { x0 = o.x; y0 = o.y; t0 = 0; dur = 0; drop = o.drop ?? 0; }
          const s = o.s || scaleAt(S.plate, y0, x0), r = (o.r ?? 2.4) * s;
          let x = x0, y = y0, dist = 0, hop = 0;
          if (W) { const u = clamp((t - t0) / Math.max(0.05, dur), 0, 1), e = 1 - Math.pow(1 - u, 2.2); x = lerp(x0, x1, e); y = lerp(y0, y1, e); dist = Math.hypot(x1 - x0, y1 - y0) * e; }
          else if (o.roll && o.roll.length) { const p = pathAtB(o.roll, t); x = p[0]; y = p[1]; for (let j = 1; j < o.roll.length; j++) { const a = o.roll[j - 1], b = o.roll[j], pa = Array.isArray(a[1]) ? a[1] : [a[1], a[2]], pb = Array.isArray(b[1]) ? b[1] : [b[1], b[2]]; if (t >= b[0]) dist += Math.hypot(pb[0] - pa[0], pb[1] - pa[1]); else if (t > a[0]) { const u = smooth((t - a[0]) / (b[0] - a[0])); dist += Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) * u; } } }
          if (drop > 0) { const w = t - t0, g9 = 9.8 * UMb * s, tf = Math.sqrt(2 * drop / g9); if (w < 0) hop = drop; else if (w < tf) hop = drop - 0.5 * g9 * w * w; else { let w2 = w - tf, v = g9 * tf * 0.4; for (let bnc = 0; bnc < 2; bnc++) { const tb = 2 * v / g9; if (w2 < tb) { hop = v * w2 - 0.5 * g9 * w2 * w2; break; } w2 -= tb; v *= 0.4; } } }
          const sc = r / 10, rot = (dist / Math.max(1, r)) / D2R * (x1 != null && x1 < x0 ? -1 : 1) + O.k[0] * 360;
          O.sh.setAttribute("cx", g1(x)); O.sh.setAttribute("cy", g1(y)); O.sh.setAttribute("rx", g1(r * 0.95 * (1 - Math.min(0.5, hop / 400)))); O.sh.setAttribute("ry", g1(r * 0.3));
          O.b.setAttribute("transform", `translate(${g1(x)},${g1(y - r - hop)}) scale(${g3(sc)})`); O.top.setAttribute("transform", `rotate(${g1(rot)})`);
          if (E.lo[i]) E.lo[i].z = (o.z ?? y) + 0.3;
        });
      },
    };

    // ================================================================ mount hook
    function mount31B2(S) { for (const ob of [...S.objs]) { if (ob.o.type === "rack_fold" && !ob.o._b2) rfRevealMount(S, ob); } }
    HOOKS.onMount("e031_2b", { post: mount31B2 });
  }
  // ---- H2-E031 engine pass 2B END