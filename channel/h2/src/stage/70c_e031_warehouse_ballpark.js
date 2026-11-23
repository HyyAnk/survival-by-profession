  // ---- H2-E031 engine pass C (warehouse + ballpark, 2026-11-10)
  // Guides: pipeline/h2/guide/set-pieces.md "H2-E031 (baseball, agent C)" (rack_fold, net_booth, speed_sign, batting_cage,
  // floodlight_tower, mown_letters, roller_gate), guide/vehicles.md "H2-E031 (agent C)" (reach_truck). Additive: new object types and a
  // new vehicle kind only; the mount hook is chained on H2_E025.mount and does nothing in shots without a rack_fold.
  {
    const UM = 57; // rig units per metre (a person = 100 u ≈ 1.75 m)
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const PT = (p) => `${q1(p[0])},${q1(p[1])}`;
    const pth31 = (parent, d, fill, w, extra) => el("path", Object.assign({ d, fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, extra || {}), parent);
    const kv31 = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    let UID31 = 0; const uid31 = (p) => `c31${p}${++UID31}`;
    if (!OBJ.__layer31) Object.defineProperty(OBJ, "__layer31", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    // ================================================================ 1. rack_fold — the Day 27 mass kill (a run of 12 m pallet racks folds over the aisle)
    // { type: "rack_fold", id, from: [x, y], to: [x, y] (the run's AISLE-SIDE foot line on the floor, near end → far end), s?: [sFrom, sTo]
    //   (px per rig unit at the two ends; default the plate's ground), bays? (8), bay? (m, 2.7), h? (m, 12), levels? (5), depth? (m, 1.1),
    //   far?: [[x, y], [x, y]] (the opposite run's foot line, matched to from / to: the run falls toward it — a view DOWN the aisle) |
    //   toward?: [dx, dy] (screen px per rig unit at s = 1 for one unit across the aisle; default [0, 0.38] = toward the camera: side-on),
    //   aisle? (m, 3.2), hit?: t (the reach truck strikes the bent upright; nothing before it), strike? (upright index, 0 = the near
    //   end; default 0), lean? (s, 0.8: the creak before a bay goes), per_bay? (s, 0.24: the domino along the run), fall? (s, 1.35),
    //   knee? (0..1 of h, 0.28: where the uprights buckle), taped?: true (the struck upright bent like a knee, wrapped in yellow tape),
    //   bend? (m, 0.2: how far the taped knee sticks out), state?: "down" (the hill of steel: every bay folded, loads scattered — later
    //   shots), load?: "mixed" | "boxes" | "tins" | "water", spill?: false, tins? (per bay, 9), dust?: false, kill?: false, crowds?:
    //   [indexes], falls?: [styles], shake? (px, 7 | false), backfill?: true | "#color" (the dim next aisle behind the run, revealed as
    //   it falls — use it when the plate paints this run; else the plate must not paint it), beam? (#e8742a), upright? (#2f5f9e), seed?,
    //   layer? ("back" = no depth sort) }
    //   Each bay sorts with the actors by the ground its current shape covers: standing, people in front stay in front; falling, it
    //   comes down OVER the dead in the aisle (killed with the kill machinery as the steel passes 1.9 m above them, each its own fall,
    //   then buried). Points: `strike` (the taped knee), `top_near` / `top:<bay>` (on the top beam, for a figure standing on the run),
    //   `foot_near`, `heap:<bay>` (on the fallen heap).
    const RF = new WeakMap();
    const RF_LOADS = ["boxes", "water", "tins", "boxes", "water"];
    function rfGeo(o, S) {
      const c = RF.get(o); if (c && c.S === S) return c;
      const nb = Math.max(1, o.bays ?? 8), bayU = (o.bay ?? 2.7) * UM, H = (o.h ?? 12) * UM, lv = Math.max(1, o.levels ?? 5), dp = (o.depth ?? 1.1) * UM;
      const A = o.from || [400, 900], B = o.to || [900, 700];
      const sA = (o.s && o.s[0]) || scaleAt(S.plate, A[1], A[0]), sB = (o.s && o.s[1]) || scaleAt(S.plate, B[1], B[0]);
      const Lu = nb * bayU, aisle = (o.aisle ?? 3.2) * UM;
      const lineAt = (mu, a0, a1) => { const w0 = (1 - mu) / sA, w1 = mu / sB, W = w0 + w1; return [(a0[0] * w0 + a1[0] * w1) / W, (a0[1] * w0 + a1[1] * w1) / W, 1 / W]; };
      const tw = o.toward || [0, 0.38];
      const G = { S, nb, bayU, H, lv, dp, Lu, aisle, A, B, sA, sB, knee: H * (o.knee ?? 0.28), reach: (o.reach ?? (o.far ? (o.aisle ?? 3.2) + 1.2 : Math.max((o.aisle ?? 3.2) + 1.2, (o.h ?? 12) * 0.5))) * UM, strike: clamp(Math.round(o.strike ?? 0), 0, nb) };
      G.P = (mu) => lineAt(mu, A, B);
      G.C = (mu) => { const p = G.P(mu); if (o.far) { const q = lineAt(mu, o.far[0], o.far[1]); return [(q[0] - p[0]) / aisle, (q[1] - p[1]) / aisle]; } return [tw[0] * p[2], tw[1] * p[2]]; };
      // a local point (mu along the run 0..1, d across: + toward the aisle, h up; rig units) → stage px
      const persp = !o.far && o.persp !== false;
      G.pr = (mu, d, h) => { const p = G.P(mu), c = G.C(mu), gx = p[0] + d * c[0], gy = p[1] + d * c[1]; let sh = p[2]; if (persp && Math.abs(d) > 1e-6) sh = p[2] * scaleAt(S.plate, gy, gx) / Math.max(1e-6, scaleAt(S.plate, p[1], p[0])); return [gx, gy - h * sh]; };
      G.sAt = (mu) => G.P(mu)[2];
      RF.set(o, G); return G;
    }
    const rfR = (d, h, a) => { const c = Math.cos(a), s = Math.sin(a); return [d * c + h * s, -d * s + h * c]; };
    // the bay's pose at t: lower part turned th1 about the foot, upper part turned th2 about the front knee; slew = along-run drift
    // final shape of bay k: the lower part leans th1f into the aisle, the upper part comes down onto the floor at `reach` and crumples
    // (its length shortened to fit: the steel folds up like an accordion — "a hill of steel")
    function rfFinal(o, G, k) {
      const r = rng(hash("rf31" + (o.seed ?? 0) + ":" + k)), th1f = (50 + 14 * r()) * D2R, slew = (r() - 0.5) * 0.16, wob = r() * 6, R = G.reach * (0.88 + 0.24 * r());
      const K = rfR(0, G.knee, th1f), vd = R - K[0], vh = -K[1], Lf = Math.min(G.H - G.knee, Math.hypot(vd, vh));
      return { th1f, th2f: Math.atan2(vd, vh), cf: Lf / (G.H - G.knee), slew, wob, r: r() };
    }
    function rfPose(o, G, k, t) {
      const F = rfFinal(o, G, k);
      if (o.state === "down") return { th1: F.th1f, th2: F.th2f, c: F.cf, slew: F.slew, u: 1, done: true, imp: -1e9, cr: 1 };
      const T = rfTimes(o, G, k), thl = 5 * D2R;
      if (o.hit == null || t < T.l0) return { th1: 0, th2: 0, c: 1, slew: 0, u: 0, imp: T.imp, cr: 0 };
      if (t < T.f0) { const u = EASE.in(clamp((t - T.l0) / (T.f0 - T.l0), 0, 1)), cr = Math.sin((t - T.l0) * 23 + F.wob) * 0.6 * D2R * u; return { th1: thl * u * 0.7 + cr, th2: thl * u + cr, c: 1, slew: 0, u: 0, imp: T.imp, cr: 0 }; }
      const u = clamp((t - T.f0) / (T.imp - T.f0), 0, 1), u1 = Math.pow(u, 2.3), u2 = Math.pow(u, 1.9);
      let th1 = thl * 0.7 + (F.th1f - thl * 0.7) * u1, th2 = thl + (F.th2f - thl) * u2;
      if (t > T.imp) { const w = t - T.imp, b = Math.exp(-w * 5.5) * Math.sin(w * 17); th2 -= 3 * D2R * b; th1 -= 1.4 * D2R * b; }
      // once the top would go through the floor, the upper part crumples to keep its end on the floor
      const Kh = G.knee * Math.cos(th1), ch = Math.cos(th2) < -1e-3 ? Kh / -Math.cos(th2) / (G.H - G.knee) : 1;
      const c = clamp(Math.min(1, ch), F.cf, 1);
      return { th1, th2, c, slew: F.slew * u2, u, imp: T.imp, cr: clamp((1 - c) / Math.max(1e-3, 1 - F.cf), 0, 1) };
    }
    function rfTimes(o, G, k) {
      const lean = o.lean ?? 0.8, per = o.per_bay ?? 0.24, fall = o.fall ?? 1.35, dist = Math.max(0, Math.abs(k + 0.5 - G.strike) - 0.5);
      const f0 = (o.hit ?? 0) + lean + dist * per;
      return { l0: dist === 0 ? (o.hit ?? 0) + 0.05 : f0 - lean * 0.75, f0, imp: f0 + fall };
    }
    // a local bay point (along-bay a 0..1, d, h) through the bay pose → stage px (+ its ground shadow y for depth sorting)
    // zig = fold index for a post sample (the crumpled upper part zig-zags; beams / loads ride the straight compressed line + a jitter)
        function rfMap(G, k, P, a, d, h, zig, jit) {
      const mu = clamp((k + a) / G.nb + P.slew * (h / G.H) / G.nb, -0.2, 1.2);
      let dd, hh;
      if (h <= G.knee) [dd, hh] = rfR(d, h, P.th1);
      else {
        const K = rfR(0, G.knee, P.th1), c = P.c ?? 1, q = rfR(d, (h - G.knee) * c, P.th2); dd = K[0] + q[0]; hh = K[1] + q[1];
        if (c < 0.999 && (zig != null || jit != null)) { // crumpled steel: a few random kinks across the member (never a regular zig-zag)
          const cr = clamp((1 - c) / 0.6, 0, 1), A = 0.42 * UM * cr, px = Math.cos(P.th2), py = -Math.sin(P.th2);
          const off = zig != null ? (zig === 0 ? 0 : ((((Math.sin(zig * 12.9898 + k * 78.233 + a * 37.719 + d * 0.0131) * 43758.5453) % 1) + 1) % 1 - 0.5) * 2 * A) : (jit - 0.5) * 2 * A * 0.8;
          dd += px * off; hh += py * off * 0.6;
        }
      }
      return { p: G.pr(mu, dd, Math.max(0, hh)), mu, d: dd, h: Math.max(0, hh) };
    }
    function rfLoadsOf(o, G, k) {
      const r = rng(hash("rfL31" + (o.seed ?? 0) + ":" + k)), out = [], lvH = G.H / G.lv;
      for (let i = 0; i < G.lv; i++) for (let j = 0; j < 2; j++) {
        if (r() < 0.12) continue; // an empty slot here and there
        const kind = o.load && o.load !== "mixed" ? o.load : RF_LOADS[Math.floor(r() * RF_LOADS.length)];
        const h0 = i * lvH + (i ? 0.16 * UM : 0.1 * UM), hL = Math.min(lvH - 0.45 * UM, (1.1 + 0.5 * r()) * UM);
        out.push({ i, j, kind, a0: j ? 0.53 : 0.07, a1: j ? 0.93 : 0.47, h0, h1: h0 + 0.14 * UM + hL, rel: r() < (o.spill_frac ?? 0.4) ? (34 + 22 * r()) * D2R : 9, jit: r(), spin: (r() - 0.5) * 7, vx: r(), ph: r() });
      }
      return out;
    }
    // the falling loads: released from the bay when its upper part passes `rel`, ballistic under gravity, sliding to rest
    function rfSpill(o, G, k, L) {
      if (L._sp !== undefined) return L._sp;
      if (o.spill === false || L.h0 < G.knee) return (L._sp = null);
      let tr = null; const T = rfTimes(o, G, k);
      for (let t = T.f0; t <= T.imp; t += 1 / 120) if (rfPose(o, G, k, t).th2 >= L.rel) { tr = t; break; }
      if (tr == null) return (L._sp = null);
      const am = (L.a0 + L.a1) / 2, hm = (L.h0 + L.h1) / 2, dm = -G.dp * 0.5, P0 = rfPose(o, G, k, tr), P1 = rfPose(o, G, k, tr + 1 / 60);
      const m0 = rfMap(G, k, P0, am, dm, hm), m1 = rfMap(G, k, P1, am, dm, hm);
      const vd = (m1.d - m0.d) * 60 * 0.8, vh = (m1.h - m0.h) * 60 * 0.8, vm = (m1.mu - m0.mu) * 60 * 0.8 + (L.vx - 0.5) * 0.02;
      const g = 9.8 * UM, tl = (vh + Math.sqrt(vh * vh + 2 * g * m0.h)) / g;
      let vd2 = vd; const dEnd = m0.d + vd * tl * 1.35, dMax = G.reach + 0.6 * UM; if (dEnd > dMax) vd2 = (dMax - m0.d) / (tl * 1.35); if (m0.d + vd2 * tl < 0.3 * UM) vd2 = (0.3 * UM - m0.d) / tl;
      return (L._sp = { tr, mu0: m0.mu, d0: m0.d, h0: m0.h, vd: vd2, vh, vm, g, tl, a0: P0.th2 });
    }
    function rfSpillAt(SP, L, t) { // → { mu, d, h, rot (rad) }
      const w = t - SP.tr; if (w < 0) return null;
      if (w < SP.tl) return { mu: SP.mu0 + SP.vm * w, d: SP.d0 + SP.vd * w, h: SP.h0 + SP.vh * w - 0.5 * SP.g * w * w, rot: SP.a0 + L.spin * w, fly: true };
      const w2 = w - SP.tl, sl = (1 - Math.exp(-w2 * 4)) / 4, rest = SP.a0 + L.spin * SP.tl, flat = Math.round(rest / (Math.PI / 2)) * (Math.PI / 2) + (L.ph - 0.5) * 0.5;
      return { mu: SP.mu0 + SP.vm * SP.tl + SP.vm * 0.35 * sl, d: SP.d0 + SP.vd * SP.tl + SP.vd * 0.35 * sl, h: 0, rot: lerp(rest, flat, smooth(clamp(w2 / 0.35, 0, 1))), fly: false };
    }
    function rfMake(g, o) {
      const S = o._stage, E = { g: el("g", {}, g), bays: [], mounted: false }, defs = el("defs", {}, E.g);
      E.dustId = uid31("rfd"); const rg = el("radialGradient", { id: E.dustId }, defs);
      for (const [of, op] of [[0, 0.85], [0.55, 0.5], [1, 0]]) el("stop", { offset: of, "stop-color": o.dust_color || "#bdb5a6", "stop-opacity": op }, rg);
      E.back = el("g", {}, E.g);
      if (!S) return E;
      const G = rfGeo(o, S), nb = G.nb;
      if (o.backfill) { // the dim next aisle: a dark wall of racks seen through the gap the run leaves
        const col = typeof o.backfill === "string" ? o.backfill : "#3a434c", bh = (o.backfill_h ?? o.h ?? 12) * UM, top = [], bot = [];
        for (let i = 0; i <= 12; i++) { const mu = i / 12; bot.push(G.pr(mu, -G.dp * 1.2, 0)); top.push(G.pr(mu, -G.dp * 1.2, bh)); }
        pth31(E.back, polyD([...bot, ...top.reverse()]), col, 0, { opacity: 0.96 });
        let dl = ""; for (let i = 0; i <= nb; i++) { const mu = i / nb; dl += `M${PT(G.pr(mu, -G.dp * 2.4, 0))} L${PT(G.pr(mu, -G.dp * 2.4, bh))} `; }
        for (let l = 1; l <= G.lv; l++) if ((l * G.H) / G.lv <= bh) dl += `M${PT(G.pr(0, -G.dp * 2.4, (l * G.H) / G.lv))} L${PT(G.pr(1, -G.dp * 2.4, (l * G.H) / G.lv))} `;
        let bx = ""; const rb = rng(hash("rfB31" + (o.seed ?? 0)));
        for (let i = 0; i < nb; i++) for (let l = 0; l < G.lv; l++) for (const [a0, a1] of [[0.08, 0.46], [0.54, 0.92]]) { if (rb() < 0.25 || (l * G.H) / G.lv + 1.5 * UM > bh) continue; const h0 = (l * G.H) / G.lv + 0.15 * UM, h1 = h0 + (0.9 + 0.5 * rb()) * UM, dd = -G.dp * 2.4; bx += polyD([G.pr((i + a0) / nb, dd, h0), G.pr((i + a1) / nb, dd, h0), G.pr((i + a1) / nb, dd, h1), G.pr((i + a0) / nb, dd, h1)]); }
        pth31(E.back, bx, shadeHex(col, 1.18), 0, { opacity: 0.55 });
        pth31(E.back, dl, null, 0, { stroke: shadeHex(col, 0.7), "stroke-width": q2(Math.max(1, 5 * G.sAt(0.5))), opacity: 0.85 });
      }
      for (let k = 0; k < nb; k++) {
        const B = { g: el("g", {}, E.g), loads: rfLoadsOf(o, G, k) };
        B.backIn = pth31(B.g, "M0,0", null, 0, { stroke: INK }); B.backC = pth31(B.g, "M0,0", null, 0, { stroke: shadeHex(o.upright || "#2f5f9e", 0.62) });
        B.brace = pth31(B.g, "M0,0", null, 0, { stroke: shadeHex(o.upright || "#2f5f9e", 0.7), opacity: 0.85 });
        B.bbIn = pth31(B.g, "M0,0", null, 0, { stroke: INK }); B.bb = pth31(B.g, "M0,0", null, 0, { stroke: shadeHex(o.beam || "#e8742a", 0.7) });
        B.L = B.loads.map((L) => ({ pal: pth31(B.g, "M0,0", "#a07848", 1.2), face: pth31(B.g, "M0,0", L.kind === "boxes" ? "#c9a46c" : L.kind === "water" ? "#cfe0ea" : "#9aa3aa", 1.4), top: pth31(B.g, "M0,0", L.kind === "boxes" ? "#dcbd8a" : L.kind === "water" ? "#e4eff5" : "#b9c0c5", 1.2), det: pth31(B.g, "M0,0", null, 0, { stroke: L.kind === "tins" ? "#b8322a" : L.kind === "water" ? "#7fa7c2" : "#8c6a3c" }) }));
        B.fbIn = pth31(B.g, "M0,0", null, 0, { stroke: INK }); B.fb = pth31(B.g, "M0,0", null, 0, { stroke: o.beam || "#e8742a" });
        B.frIn = pth31(B.g, "M0,0", null, 0, { stroke: INK }); B.fr = pth31(B.g, "M0,0", null, 0, { stroke: o.upright || "#2f5f9e" });
        B.tape = pth31(B.g, "M0,0", null, 0, { stroke: "#f2c81e" });
        B.tins = Array.from({ length: o.spill === false || o.state === "down" ? 0 : o.tins ?? 9 }, () => ({ b: pth31(B.g, "M0,0", "#a9b1b7", 0.9), l: pth31(B.g, "M0,0", "#b8322a", 0) }));
        B.dust = Array.from({ length: o.dust === false || o.state === "down" ? 0 : 7 }, () => el("ellipse", { fill: `url(#${E.dustId})`, opacity: 0 }, B.g));
        E.bays.push(B);
      }
      E.flash = pth31(E.g, "M0,0", "#ffffff", 1.4, { opacity: 0 });
      return E;
    }
    function rfLayers(E, o, S) {
      if (E.mounted) return; E.mounted = true;
      E.bays.forEach((B) => { if (o.layer === "back") return; const lo = { type: "__layer31", z: 0 }, lg = el("g", {}, null); S.objs.push({ o: lo, g: lg, E: {}, sortable: true }); lg.appendChild(B.g); B.lo = lo; });
      if (o.layer !== "back") { const lo = { type: "__layer31", z: 0 }, lg = el("g", {}, null); S.objs.push({ o: lo, g: lg, E: {}, sortable: true }); lg.appendChild(E.flash); E.flo = lo; }
    }
    function rfDraw(E, o, t, on, S) {
      E.g.setAttribute("opacity", on ? 1 : 0);
      if (!S || !E.bays.length) return;
      rfLayers(E, o, S);
      const G = rfGeo(o, S), up = o.upright || "#2f5f9e";
      E.bays.forEach((B, k) => {
        B.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const P = rfPose(o, G, k, t), s = G.sAt((k + 0.5) / G.nb), lw = Math.max(0.8, 1.6 * s);
        // the struck upright: bent like a knee, snapping further at the hit
        const kneeU = (u) => { if (!(o.taped || o.strike != null) || u !== G.strike) return 0; const b0 = (o.bend ?? 0.2) * UM, hitU = o.hit != null && o.state !== "down" ? smooth(clamp((t - o.hit) / 0.16, 0, 1)) : o.state === "down" ? 1 : 0; return b0 + hitU * 0.55 * UM; };
        const post = (a, d) => { const ui = Math.round(k + a), kb = d === 0 ? kneeU(ui) : kneeU(ui) * 0.6, pts = [], lz = (G.H - G.knee) / 8;
          for (const h of [0, 0.7 * UM, 1.25 * UM, 2.1 * UM, G.knee]) { const bend = kb ? kb * Math.max(0, 1 - Math.abs(h - 1.25 * UM) / (0.95 * UM)) : 0; pts.push(rfMap(G, k, P, a, d + bend, h).p); }
          for (let i = 1; i <= 8; i++) pts.push(rfMap(G, k, P, a, d, G.knee + i * lz, i === 8 ? 0 : i + (a + (d ? 1 : 0)) % 2).p);
          return pts; };
        const poly = (pts) => "M" + pts.map(PT).join(" L") + " ";
        let bk = "", fr = "", br = "", fb = "", bb = "", zmax = -1e9;
        for (const a of [0, 1]) {
          const pf = post(a, 0), pb = post(a, -G.dp); fr += poly(pf); bk += poly(pb);
          // the upright frame's bracing (zig-zag between the front and back posts)
          const n = 7; for (let i = 0; i < n; i++) { const h0 = (i / n) * G.H, h1 = ((i + 1) / n) * G.H; br += `M${PT(rfMap(G, k, P, a, i % 2 ? 0 : -G.dp, h0).p)} L${PT(rfMap(G, k, P, a, i % 2 ? -G.dp : 0, h1).p)} `; }
          br += `M${PT(rfMap(G, k, P, a, 0, 0.12 * UM).p)} L${PT(rfMap(G, k, P, a, -G.dp, 0.12 * UM).p)} M${PT(rfMap(G, k, P, a, 0, G.H).p)} L${PT(rfMap(G, k, P, a, -G.dp, G.H).p)} `;
        }
        const jr = rng(hash("rfJ31" + k + ":" + (o.seed ?? 0))); for (let l = 1; l <= G.lv; l++) { const h = (l * G.H) / G.lv, j1 = jr(), j2 = jr(), j3 = jr(), j4 = jr(); fb += `M${PT(rfMap(G, k, P, 0, 0, h, null, j1).p)} L${PT(rfMap(G, k, P, 1, 0, h, null, j2).p)} `; bb += `M${PT(rfMap(G, k, P, 0, -G.dp, h, null, j3).p)} L${PT(rfMap(G, k, P, 1, -G.dp, h, null, j4).p)} `; }
        { const h = 0.12 * UM; fb += `M${PT(rfMap(G, k, P, 0, 0, h).p)} L${PT(rfMap(G, k, P, 1, 0, h).p)} `; }
        // depth sort: the ground this shape covers (the furthest point toward the aisle, dropped to the floor)
        for (const a of [0, 1]) for (const h of [0, G.knee, G.H]) { const m = rfMap(G, k, P, a, 0, h), gy = G.pr(m.mu, Math.max(0, m.d), 0)[1]; if (gy > zmax) zmax = gy; }
        const W = (e, d, w) => { e.setAttribute("d", d || "M0,0"); e.setAttribute("stroke-width", q2(w)); };
        W(B.backIn, bk, lw * 4.2); W(B.backC, bk, lw * 2.4); W(B.brace, br, lw * 0.75);
        W(B.bbIn, bb, lw * 3.4); W(B.bb, bb, lw * 2);
        W(B.fbIn, fb, lw * 4.4); W(B.fb, fb, lw * 2.8); W(B.frIn, fr, lw * 5); W(B.fr, fr, lw * 3.2);
        // tape round the knee of the struck upright
        let tp = "";
        for (const a of [0, 1]) { const ui = Math.round(k + a); if (o.taped && ui === G.strike) for (let i = 0; i < 5; i++) { const h = (0.55 + i * 0.3) * UM, bend = kneeU(ui) * Math.max(0, 1 - Math.abs(h - 1.25 * UM) / (0.95 * UM)); tp += `M${PT(rfMap(G, k, P, a, bend - 0.07 * UM, h - 0.08 * UM).p)} L${PT(rfMap(G, k, P, a, bend + 0.07 * UM, h + 0.08 * UM).p)} `; } }
        W(B.tape, tp, lw * 3.2);
        // the loads (on the rack, or flying / lying once released)
        B.loads.forEach((L, i) => {
          const R = B.L[i], SP = rfSpill(o, G, k, L), fl = SP ? rfSpillAt(SP, L, o.state === "down" ? 99 : t) : null;
          let face, top, pal, det = "";
          if (fl) { // free body: its front face as a turned box at its place, the pallet under it
            const sc = G.sAt(clamp(fl.mu, 0, 1)), c = G.pr(clamp(fl.mu, -0.2, 1.2), fl.d, fl.h + (L.h1 - L.h0) * 0.5 * (fl.fly ? 1 : 0.6)), pA = G.P(k / G.nb), pB = G.P(Math.min(1, (k + 1) / G.nb)), w = (L.a1 - L.a0) * Math.hypot(pB[0] - pA[0], pB[1] - pA[1]), hh = (L.h1 - L.h0) * sc * (fl.fly ? 1 : 0.6);
            const ww = Math.max(w, (L.a1 - L.a0) * G.bayU * sc * 0.35), cs = Math.cos(fl.rot), sn = Math.sin(fl.rot), pt = (x, y) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs];
            face = polyD([pt(-ww / 2, -hh / 2), pt(ww / 2, -hh / 2), pt(ww / 2, hh / 2), pt(-ww / 2, hh / 2)]);
            top = "M0,0"; pal = fl.fly ? "M0,0" : polyD([pt(-ww / 2, hh / 2), pt(ww / 2, hh / 2), pt(ww / 2, hh / 2 + 0.12 * UM * sc), pt(-ww / 2, hh / 2 + 0.12 * UM * sc)]);
            if (L.kind === "boxes") det = `M${PT(pt(0, -hh / 2))} L${PT(pt(0, hh / 2))} M${PT(pt(-ww / 2, -hh * 0.1))} L${PT(pt(ww / 2, -hh * 0.1))}`;
            else if (L.kind === "tins") det = `M${PT(pt(-ww / 2, -hh * 0.15))} L${PT(pt(ww / 2, -hh * 0.15))} M${PT(pt(-ww / 2, hh * 0.25))} L${PT(pt(ww / 2, hh * 0.25))}`;
            else det = [-0.3, 0, 0.3].map((x) => `M${PT(pt(x * ww, -hh / 2))} L${PT(pt(x * ww, hh / 2))}`).join(" ");
          } else {
            const q = (a, d, h) => rfMap(G, k, P, a, d, h, null, L.jit).p, d0 = -0.04 * UM, d1 = -G.dp * 0.94, hp = L.h0 + 0.14 * UM;
            pal = polyD([q(L.a0, d0, L.h0), q(L.a1, d0, L.h0), q(L.a1, d0, hp), q(L.a0, d0, hp)]);
            const f = [q(L.a0, d0, hp), q(L.a1, d0, hp), q(L.a1, d0, L.h1), q(L.a0, d0, L.h1)], tq = [q(L.a0, d0, L.h1), q(L.a1, d0, L.h1), q(L.a1, d1, L.h1), q(L.a0, d1, L.h1)];
            if (P.cr > 0.01) { const cx = (f[0][0] + f[2][0]) / 2, cy = (f[0][1] + f[2][1]) / 2, an = (L.jit - 0.5) * 1.3 * P.cr, cs = Math.cos(an), sn = Math.sin(an), rot = (q0) => [cx + (q0[0] - cx) * cs - (q0[1] - cy) * sn, cy + (q0[0] - cx) * sn + (q0[1] - cy) * cs]; for (let m = 0; m < 4; m++) f[m] = rot(f[m]); }
            face = polyD(f);
            const ar = (Q) => { let s2 = 0; for (let m = 0; m < 4; m++) { const a2 = Q[m], b2 = Q[(m + 1) % 4]; s2 += a2[0] * b2[1] - b2[0] * a2[1]; } return s2; };
            top = ar(tq) * ar(f) > 0 ? polyD(tq) : "M0,0";
            const mid = (a, h) => q(lerp(L.a0, L.a1, a), d0, lerp(hp, L.h1, h));
            if (L.kind === "boxes") det = `M${PT(mid(0.5, 0))} L${PT(mid(0.5, 1))} M${PT(mid(0, 0.5))} L${PT(mid(1, 0.5))}`;
            else if (L.kind === "tins") det = [0.22, 0.55, 0.88].map((h) => `M${PT(mid(0, h))} L${PT(mid(1, h))}`).join(" ");
            else det = [0.2, 0.4, 0.6, 0.8].map((a) => `M${PT(mid(a, 0.04))} L${PT(mid(a, 0.96))}`).join(" ");
          }
          R.pal.setAttribute("d", pal); R.face.setAttribute("d", face); R.top.setAttribute("d", top); R.det.setAttribute("d", det || "M0,0");
          R.det.setAttribute("stroke-width", q2(L.kind === "tins" ? lw * 1.6 : lw * 0.9)); R.face.setAttribute("stroke-width", q2(Math.max(0.6, lw * 0.9))); R.top.setAttribute("stroke-width", q2(Math.max(0.5, lw * 0.7))); R.pal.setAttribute("stroke-width", q2(Math.max(0.5, lw * 0.6)));
        });
        // tins bursting out at the impact: bounce and roll along the aisle floor
        const imp = P.imp, rr = rng(hash("rfT31" + (o.seed ?? 0) + ":" + k));
        B.tins.forEach((T, i) => {
          const a = rr(), dd = (0.25 + rr() * 0.85) * G.reach, vm = (rr() - 0.5) * 0.9, vd = (rr() - 0.5) * 1.6 * UM, vh = (1.2 + rr() * 2.6) * UM, dt = rr() * 0.25, ph = rr() * 6;
          const w = t - imp - dt; if (o.hit == null || w < 0) { T.b.setAttribute("d", "M0,0"); T.l.setAttribute("d", "M0,0"); return; }
          const g = 9.8 * UM; let h = 0.5 * UM + vh * w - 0.5 * g * w * w, ww = w; const tl = (vh + Math.sqrt(vh * vh + UM * g)) / g;
          if (w > tl) { const w2 = w - tl, vb = vh * 0.35, tb = (2 * vb) / g; h = w2 < tb ? vb * w2 - 0.5 * g * w2 * w2 : 0; ww = tl + (1 - Math.exp(-(w2) * 2.2)) / 2.2; }
          const mu = clamp((k + a) / G.nb + (vm * ww * UM) / G.Lu, 0, 1), d = dd + vd * ww, sc = G.sAt(mu), c = G.pr(mu, d, Math.max(0, h)), r = 0.075 * UM * sc, hgt = 0.11 * UM * sc, ang = ph + w * 9 * Math.exp(-w * 0.8);
          const cs = Math.cos(ang), sn = Math.sin(ang), pt = (x, y) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs];
          T.b.setAttribute("d", polyD([pt(-r, -hgt / 2), pt(r, -hgt / 2), pt(r, hgt / 2), pt(-r, hgt / 2)])); T.l.setAttribute("d", polyD([pt(-r, -hgt * 0.15), pt(r, -hgt * 0.15), pt(r, hgt * 0.22), pt(-r, hgt * 0.22)]));
          T.b.setAttribute("stroke-width", q2(Math.max(0.5, 0.7 * s)));
        });
        // the dust rolling out of each bay as it lands, drifting along the run
        const dir = k + 0.5 >= G.strike ? 1 : -1;
        B.dust.forEach((D, i) => {
          const w = t - imp + 0.15 - i * 0.06; if (o.hit == null || w < 0 || w > 5.5) { D.setAttribute("opacity", 0); return; }
          const a = (i + 0.5) / B.dust.length, mu = clamp((k + a) / G.nb + (dir * w * 0.5 * UM) / G.Lu, -0.1, 1.1), d = ((i * 0.37) % 1) * G.reach + w * 0.3 * UM, sc = G.sAt(clamp(mu, 0, 1));
          const c = G.pr(mu, d, (0.6 + 1.4 * EASE.out(Math.min(1, w / 2.5))) * UM), r = (1 + 2.6 * EASE.out(Math.min(1, w / 2.2))) * UM * sc;
          D.setAttribute("cx", q1(c[0])); D.setAttribute("cy", q1(c[1])); D.setAttribute("rx", q1(r * 1.25)); D.setAttribute("ry", q1(r * 0.8));
          D.setAttribute("opacity", q3((o.dust_alpha ?? 0.62) * Math.min(1, w / 0.25) * (1 - smooth(clamp((w - 0.8) / 3.6, 0, 1)))));
        });
        if (B.lo) { const dusty = imp != null && t > imp - 0.2 && t < imp + 5.5 && B.dust.length; B.lo.z = (o.z ?? zmax) + (dusty ? 0.5 : 0); }
      });
      // the hit: a white star + sparks at the knee
      if (o.hit != null && o.state !== "down" && on) {
        const u = t - o.hit, sp = OBJ.rack_fold.point(E, o, "strike", t, S), s = G.sAt(clamp(G.strike / G.nb, 0, 1));
        if (sp && u >= 0 && u < 0.3) { let d = ""; const n = 9; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + 0.3, r = (i % 2 ? 0.25 : 0.9) * UM * s * (1 + u * 3); d += `${i ? "L" : "M"}${q1(sp[0] + Math.cos(a) * r)},${q1(sp[1] + Math.sin(a) * r)} `; } E.flash.setAttribute("d", d + "Z"); E.flash.setAttribute("opacity", q3(1 - u / 0.3)); E.flash.setAttribute("stroke-width", q2(Math.max(0.6, 1.2 * s))); }
        else E.flash.setAttribute("opacity", 0);
        if (E.flo && sp) E.flo.z = sp[1] + 400;
      } else E.flash.setAttribute("opacity", 0);
    }
    // mount: the crowd members under the fall get kill events (timed when the steel passes ~1.9 m over them), shakes per bay
    function rfMount(S, ob) {
      const o = ob.o; if (!o.from || !o.to) return;
      if (ob.E) rfLayers(ob.E, o, S);
      if (o.state === "down" || o.hit == null) return;
      const G = rfGeo(o, S), st = S.shot.stage;
      if (o.shake !== false) { st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; for (let k = 0; k < G.nb; k++) { const T = rfTimes(o, G, k); if (!st.fx.shake.some((q) => q._rf31 && q[0] === T.imp)) { const amp = (typeof o.shake === "number" ? o.shake : 7) * (k === 0 || k === G.nb - 1 ? 1 : 0.7), sh = [T.imp, 0.42, amp]; sh._rf31 = true; st.fx.shake.push(sh); } } }
      if (o.kill === false) return;
      const STY = Array.isArray(o.falls) && o.falls.length ? o.falls : ["crumple", "fwd", "knees", "back", "fold"];
      S.crowds.forEach((cw, ci) => {
        const C = cw.C; if (C.kind === "animal" || (Array.isArray(o.crowds) && !o.crowds.includes(ci))) return;
        if (!C.kill) C.kill = [];
        const K = crowdKills(C, cw.m); let n = 0;
        cw.m.forEach((m, i) => {
          const t0 = o.hit + (o.lean ?? 0.8);
          const loc = (t) => { const tz = crowdClock(C, t), q = crowdState(C, m, tz); return rfLocal(G, [q.x, q.y]); };
          let L = loc(t0); if (!L) return;
          const k = clamp(Math.floor(L.mu * G.nb), 0, G.nb - 1), T = rfTimes(o, G, k);
          let tk = null;
          for (let t = T.l0; t <= T.imp + 0.3; t += 1 / 60) { L = loc(t); if (!L || L.mu < 0 || L.mu > 1 || L.d < -0.3 * UM) { L = null; break; } const hh = rfHeightOver(o, G, k, t, L.d); if (hh != null && hh < 1.9 * UM) { tk = t; break; } }
          if (tk == null) return;
          const tz = crowdClock(C, tk); if (K[i] && K[i].t <= tz) return;
          K[i] = { t: tz, style: STY[(i * 7 + n++ * 3 + ci) % STY.length], fx: true, dur: 0.55 + ((m.ph * 97) % 1) * 0.25, _rf31: true };
        });
        C._kills = K;
      });
    }
    // stage point → the run's local (mu along, d across) by a few Newton steps
    function rfLocal(G, q) {
      let mu = 0.5;
      for (let it = 0; it < 6; it++) {
        const p = G.P(mu), c = G.C(mu), p2 = G.P(Math.min(1.3, mu + 1e-3)), R = [(p2[0] - p[0]) / 1e-3, (p2[1] - p[1]) / 1e-3], dx = q[0] - p[0], dy = q[1] - p[1];
        const det = R[0] * c[1] - R[1] * c[0]; if (Math.abs(det) < 1e-9) return null;
        const dm = (dx * c[1] - dy * c[0]) / det, d = (R[0] * dy - R[1] * dx) / det;
        mu = clamp(mu + dm, -0.5, 1.5); if (it === 5) return { mu, d };
      }
      return null;
    }
    // height of the falling bay's front plane over a floor point d across (null = not over it)
    function rfHeightOver(o, G, k, t, d) {
      const P = rfPose(o, G, k, t), K = rfR(0, G.knee, P.th1), T = [K[0] + rfR(0, G.H - G.knee, P.th2)[0], K[1] + rfR(0, G.H - G.knee, P.th2)[1]];
      let best = null;
      for (const [a, b] of [[[0, 0], K], [K, T]]) { const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); if (d < lo || d > hi || hi - lo < 1e-6) continue; const h = lerp(a[1], b[1], (d - a[0]) / (b[0] - a[0])); if (best == null || h < best) best = h; }
      return best;
    }
    OBJ.rack_fold = {
      make: (g, o) => rfMake(g, o),
      draw: (E, o, t, on, S) => rfDraw(E, o, t, on, S),
      point(E, o, name, t, S) {
        S = S || o._stage; if (!S) return null; const G = rfGeo(o, S), nm = String(name || "strike");
        const bayOf = (m) => clamp(m ? +m : 0, 0, G.nb - 1);
        if (nm === "strike") { const k = clamp(G.strike - (G.strike >= G.nb ? 1 : 0), 0, G.nb - 1), a = G.strike - k, P = rfPose(o, G, k, t ?? 0); return rfMap(G, k, P, a, (o.bend ?? 0.2) * UM, 1.25 * UM).p; }
        if (nm === "foot_near") return G.pr(0, 0, 0);
        let m = /^top(?::(\d+))?$/.exec(nm === "top_near" ? "top:0" : nm);
        if (m) { const k = bayOf(m[1]); return rfMap(G, k, rfPose(o, G, k, t ?? 0), 0.5, -G.dp * 0.5, G.H).p; }
        m = /^heap(?::(\d+))?$/.exec(nm);
        if (m) { const k = bayOf(m[1]), F = rfFinal(o, G, k); return rfMap(G, k, { th1: F.th1f, th2: F.th2f, c: F.cf, slew: 0 }, 0.5, 0, G.knee).p; }
        return G.pr(0, 0, 0);
      },
    };
    // ================================================================ 2. reach_truck — Tess's orange warehouse reach truck (a tiny box-and-extrusion 3D: side + 3/4)
    // { type: "vehicle", kind: "reach_truck", id, x, y (wheels on the floor), s?, face? (1 = forks to the right), color? (#f07d1a),
    //   view?: "side" (default) | "3q" (front three-quarter: the forks / mast toward the camera) | "rear3q" | yaw?: deg (0 side, + nose toward
    //   the camera), lift?: [[t, 0..1]] (the forks up the telescopic mast: the mast stages extend as needed; 1 = max_lift), max_lift? (m, 10.5),
    //   reach?: [[t, 0..1]] (the mast slides forward along the straddle legs), load?: true | [[t0, t1]] (a pallet of boxes on the forks),
    //   beacon?: [[t0, t1]] (the amber light flashing), moves, run, hazard, lights, ram?: t (drives INTO something: a hard jolt — the nose
    //   dips, the body kicks back, the mast whips; pair with `moves` ending at t and the hit object), buried?: true | [[t0, t1]] (the cab under
    //   a hill of steel: only the bent roof guard and the dented door show), dent?: true (the door dented, the guard bent), door?: [[t, 0..1]]
    //   (the near half door wrenched open) }
    //   ≈ 2.7 m long + 1.6 m straddle legs, 2.3 m to the roof guard, mast 4.2 m lowered. Seat `driver` (seated sideways in the open cab;
    //   seen above the half door). Plain orange, no text or stripes.
    const RT = { len: 230 };
    const rtYaw = (o) => (typeof o.yaw === "number" ? o.yaw : o.view === "3q" ? 34 : o.view === "rear3q" ? -34 : 0) * D2R;
    function rtCam(o) { const a = rtYaw(o), c = Math.cos(a), s = Math.sin(a), T = o.view && o.view !== "side" ? 0.26 : 0.1; return { c, s, T, v: [s, -T, c] }; }
    const rtP = (K, x, y, z) => [x * K.c - z * K.s, y + (x * K.s + z * K.c) * K.T];
    const rtDepth = (K, x, y, z) => x * K.s + z * K.c - y * 0.001;
    // faces of a box / an extruded profile, culled and depth-sorted, drawn into a pool of paths
    function rtBox(F, K, x0, x1, y0, y1, z0, z1, col, opt) {
      const P = (x, y, z) => [x, y, z], q = [[P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), [1, 0, 0]], [P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), P(x0, y0, z0), [-1, 0, 0]],
        [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), [0, -1, 0]], [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), [0, 1, 0]],
        [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), [0, 0, 1]], [P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), [0, 0, -1]]];
      for (const f of q) rtFace(F, K, f.slice(0, 4), f[4], col, opt);
    }
    function rtExtrude(F, K, prof, z0, z1, col, opt) { // prof: [[x, y]…] clockwise on screen (y down)
      rtFace(F, K, prof.map(([x, y]) => [x, y, z1]), [0, 0, 1], col, opt); rtFace(F, K, prof.map(([x, y]) => [x, y, z0]).reverse(), [0, 0, -1], col, opt);
      for (let i = 0; i < prof.length; i++) { const a = prof[i], b = prof[(i + 1) % prof.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1; rtFace(F, K, [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], [ey / l, -ex / l, 0], col, opt); }
    }
    function rtFace(F, K, pts, n, col, opt) {
      const dot = n[0] * K.v[0] + n[1] * K.v[1] + n[2] * K.v[2]; if (dot <= 0.002 && !(opt && opt.both)) return;
      const lit = n[1] < -0.5 ? 1.12 : n[2] > 0.5 ? 1 : n[0] !== 0 ? 0.86 : 0.78;
      let dz = 0; for (const p of pts) dz += rtDepth(K, p[0], p[1], p[2]); dz /= pts.length;
      F.push({ d: polyD(pts.map((p) => rtP(K, p[0], p[1], p[2]))), fill: col === "none" ? "none" : shadeHex(col, lit), z: dz + ((opt && opt.bias) || 0), w: (opt && opt.w) ?? 1.6 });
    }
    function rtParts(o, t, K) {
      const F = [], col = o.color || "#f07d1a", dk = "#34383d", steel = "#5c636a";
      // chassis: counterweight + operator well + battery hood (the mast stands on its nose)
      rtExtrude(F, K, [[-100, -6], [-106, -30], [-102, -62], [-92, -74], [-44, -74], [-40, -62], [-40, -22], [4, -22], [6, -60], [26, -60], [30, -6]], -36, 36, col);
      rtBox(F, K, -104, 30, -6, 0, -37, 37, dk); // dark skirt
      // the half door on the near side (open: turns out about its front hinge)
      const dv = clamp(kv31(o.door, t, 0), 0, 1), da = dv * 1.9, hx = 2, dw = 40, dx = -Math.cos(da) * dw, dzz = Math.sin(da) * dw;
      const dp = [[hx, -24, 38], [hx + dx, -24, 38 + dzz], [hx + dx, -58, 38 + dzz], [hx, -58, 38]];
      rtFace(F, K, dp, [0, 0, 1], o.dent ? shadeHex(col, 0.92) : shadeHex(col, 0.96), { both: true, bias: 2 });
      if (o.dent) F.push({ d: `M${PT(rtP(K, hx - 32 + dx * 0, -50, 39))} L${PT(rtP(K, hx - 20, -40, 39))} L${PT(rtP(K, hx - 28, -32, 39))} M${PT(rtP(K, hx - 14, -54, 39))} L${PT(rtP(K, hx - 8, -44, 39))}`, fill: "none", z: rtDepth(K, -15, -40, 40) + 3, w: 1.4, line: true });
      // seat (inside the well)
      rtBox(F, K, -36, -18, -48, -22, -20, 20, "#2b2e31"); rtBox(F, K, -38, -32, -78, -46, -20, 20, "#2b2e31");
      // overhead guard: four posts + a grid roof
      const bend = o.dent ? 6 : 0;
      for (const [px, py0] of [[-48, -74], [0, -60]]) for (const pz of [-32, 32]) rtBox(F, K, px - 3, px + 3, -134 + (pz > 0 ? bend : 0), py0, pz - 3, pz + 3, dk);
      rtBox(F, K, -52, 6, -138 + bend * 0.5, -132 + bend * 0.5, -35, 35, "none", { w: 0 });
      for (const bz of [-34, -12, 12, 34]) rtBox(F, K, -52, 6, -138 + (bz > 0 ? bend : 0), -133 + (bz > 0 ? bend : 0), bz - 2.5, bz + 2.5, dk);
      for (const bx of [-50, 4]) rtBox(F, K, bx - 2.5, bx + 2.5, -139, -133, -35, 35, dk);
      // straddle legs + load wheels
      for (const lz of [-38, 38]) { rtBox(F, K, 26, 114, -15, -3, lz - 6, lz + 6, col); rtBox(F, K, 108, 116, -15, -2, lz - 6, lz + 6, dk); }
      // the mast (triplex), carriage and forks — they reach forward and the stages extend for high lifts (under the heap when buried)
      if (o.buried === true || inRanges(Array.isArray(o.buried) ? o.buried : null, t)) return { F, mastX: 0, hf: 0 };
      const rx = clamp(kv31(o.reach, t, 0), 0, 1) * 44, Hm = 240, maxL = (o.max_lift ?? 10.5) * UM, hf = clamp(kv31(o.lift, t, kv31(o.mast, t, 0)), 0, 1) * maxL, e = Math.max(0, hf + 56 - Hm);
      const whip = o.ram != null ? Math.exp(-Math.max(0, t - o.ram) * 4) * Math.sin(Math.max(0, t - o.ram) * 13) * (t >= o.ram ? 1 : 0) : 0;
      const W = (y) => whip * 9 * (-y / 600); // the mast top whips forward after a ram
      const stage = (x0, zi, zo, y0, y1, c) => { for (const sz of [-1, 1]) rtExtrude(F, K, [[x0 + W(y1), y1], [x0 + 9 + W(y1), y1], [x0 + 9 + W(y0), y0], [x0 + W(y0), y0]].map(([a, b]) => [a + rx, b]), sz > 0 ? zi : -zo, sz > 0 ? zo : -zi, c, { w: 1.4 }); };
      stage(34, 22, 30, -4, -Hm, dk); stage(37, 15, 22, -4 - e / 2, -Hm - e / 2, steel); stage(40, 8, 15, -4 - e, -Hm - e, "#6d747b");
      for (const yy of [-Hm, -Hm - e / 2, -Hm - e]) rtBox(F, K, 34 + rx + W(yy), 50 + rx + W(yy), yy, yy + 7, -30, 30, dk);
      const cy = -hf, cx = 50 + rx + W(cy);
      rtBox(F, K, cx, cx + 6, cy - 52, cy + 2, -30, 30, "#40454a");
      for (const fz of [-17, 17]) { rtBox(F, K, cx + 6, cx + 11, cy - 40, cy, fz - 3.5, fz + 3.5, "#2b2e31"); rtBox(F, K, cx + 6, cx + 84, cy - 5, cy, fz - 3.5, fz + 3.5, "#2b2e31"); }
      if (o.load === true || inRanges(Array.isArray(o.load) ? o.load : null, t)) { rtBox(F, K, cx + 10, cx + 86, cy - 13, cy - 5, -38, 38, "#a07848"); rtBox(F, K, cx + 12, cx + 84, cy - 74, cy - 13, -36, 36, "#c9a46c"); }
      // drive wheel (rear) + caster: dark discs on the near side
      return { F, mastX: cx, hf };
    }
    VEH.reach_truck = { L: RT.len, color: "#f07d1a", wheels: [], seats: { driver: [-24, -48] }, seatPose: { driver: "sit_chair" },
      body: "M0,0", glass: "M0,0", glassAlpha: 0, light: [28, -44], exhaust: [-100, -10], vib: 0.5,
      seatFor(o, sk) { const K = rtCam(o), p = rtP(K, -26, -48, 0); return [p[0], p[1]]; },
      rock(o, t) { if (o.ram == null || t < o.ram) return 0; const w = t - o.ram; return 4.2 * Math.exp(-w * 5.5) * Math.sin(w * 15 + 0.4); },
      pivotFor(o, t) { return o.ram != null && t >= o.ram ? [110, 0] : null; },
      posAt(o, t, x, y) { if (o.ram == null || t < o.ram) return [x, y]; const w = t - o.ram, s = o.s || (CUR ? scaleAt(CUR.plate, y) : 1); return [x - (o.face || 1) * 7 * s * Math.exp(-w * 6) * Math.sin(w * 12), y]; },
      make(V, o) {
        V.rt = el("g", {}, V.body); V.rtPool = []; V.rtShadow = el("ellipse", { cx: 0, cy: 1, rx: 130, ry: 6, fill: "#000", opacity: 0.22 }, V.rt);
        V.rtFaces = el("g", {}, V.rt);
        V.rtWheels = el("g", {}, V.rt);
        const K = rtCam(o);
        for (const [wx, r, wz] of [[-70, 14, 20], [-92, 8, -24]]) { const c = rtP(K, wx, -r, wz); el("ellipse", { cx: q1(c[0]), cy: q1(c[1]), rx: q1(r * Math.max(0.35, Math.abs(K.c))), ry: r, fill: "#1e2023", stroke: INK, "stroke-width": 2 }, V.rtWheels); el("ellipse", { cx: q1(c[0]), cy: q1(c[1]), rx: q1(r * 0.45 * Math.max(0.35, Math.abs(K.c))), ry: q1(r * 0.45), fill: "#8b9399", stroke: INK, "stroke-width": 1.2 }, V.rtWheels); }
        for (const lz of [-38, 38]) { const c = rtP(K, 112, -7, lz + 7); el("ellipse", { cx: q1(c[0]), cy: q1(c[1]), rx: q1(7 * Math.max(0.35, Math.abs(K.c))), ry: 7, fill: "#1e2023", stroke: INK, "stroke-width": 1.6 }, V.rtWheels); }
        const bc = rtP(K, -22, -142, 0); V.rtBeacon = el("path", { d: `M${q1(bc[0] - 7)},${q1(bc[1] + 4)} L${q1(bc[0] - 5)},${q1(bc[1] - 6)} L${q1(bc[0] + 5)},${q1(bc[1] - 6)} L${q1(bc[0] + 7)},${q1(bc[1] + 4)} Z`, fill: "#b8742a", stroke: INK, "stroke-width": 1.5 }, V.rt);
        V.rtHalo = el("circle", { cx: q1(bc[0]), cy: q1(bc[1] - 2), r: 22, fill: "#ffb12a", opacity: 0 }, V.rt);
        V.rtHeap = el("g", {}, V.rt); rtHeap(V.rtHeap, o, K);
      },
      draw(V, o, t, k) {
        const K = rtCam(o), { F } = rtParts(o, t, K);
        F.sort((a, b) => a.z - b.z);
        while (V.rtPool.length < F.length) V.rtPool.push(el("path", { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, V.rtFaces));
        V.rtPool.forEach((p, i) => { const f = F[i]; if (!f) { p.setAttribute("d", "M0,0"); return; } p.setAttribute("d", f.d); p.setAttribute("fill", f.fill || "none"); p.setAttribute("stroke-width", f.w); });
        V.rt.appendChild(V.rtWheels);
        const bon = inRanges(o.beacon, t) && Math.sin(t * 12) > 0; V.rtBeacon.setAttribute("fill", bon ? "#ffb12a" : "#b8742a"); V.rtHalo.setAttribute("opacity", bon ? 0.5 : 0);
        const bur = o.buried === true || inRanges(Array.isArray(o.buried) ? o.buried : null, t); V.rtHeap.setAttribute("opacity", bur ? 1 : 0); V.rt.appendChild(V.rtHeap);
        V.light.setAttribute("opacity", 0); V.glow.setAttribute("opacity", 0);
      },
    };
    // the hill of steel over a buried truck: bent blue uprights, orange beams, crushed boxes over the cab to its roof; a hole where the
    // near half door is (the door shows through it, and the cab behind it once the door is wrenched open)
    function rtHeap(g, o, K) {
      const r = rng(hash("rtheap" + (o.id || "") + (o.seed ?? 0))), P = (x, y) => rtP(K, x, y, 40);
      const tube = (pts, c, w) => { const d = "M" + pts.map(PT).join(" L"); el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); };
      const box = (x, y, w, h, a, c) => { const cs = Math.cos(a), sn = Math.sin(a), pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => P(x + u * cs - v * sn, y + u * sn + v * cs)); el("path", { d: polyD(pts), fill: c, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, g); };
      const inDoor = (x, y) => x > -44 && x < 6 && y > -64 && y < -18;
      // the mound: wreckage silhouette to just under the roof guard, the door left open in it (evenodd)
      const mound = [[-165, 2], [-160, -40], [-140, -92], [-104, -118], [-60, -128], [-10, -126], [30, -122], [80, -118], [130, -92], [168, -40], [182, 2]].map(([x, y]) => P(x, y));
      const hole = [[-42, -20], [4, -20], [4, -62], [-42, -62]].map(([x, y]) => P(x, y));
      el("path", { d: polyD(mound) + polyD(hole), fill: "#39424b", "fill-rule": "evenodd", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, g);
      // crushed boxes in the mound
      for (let i = 0; i < 14; i++) { const x = -150 + r() * 320, y = -8 - r() * 100; if (inDoor(x, y) || Math.abs(x + 20) < 40 && y > -70) continue; box(x, y, 18 + r() * 22, 14 + r() * 14, (r() - 0.5) * 1.6, ["#c9a46c", "#cfe0ea", "#9aa3aa", "#b8322a"][i % 4]); }
      // bent members lying every way across the mound (never across the door hole)
      for (let i = 0; i < 16; i++) {
        const x0 = -160 + r() * 330, y0 = -6 - r() * 110, a = (r() - 0.5) * 2.4 + (x0 < 0 ? -0.35 : 0.35), l = 60 + r() * 110, kx = (r() - 0.5) * 0.9, n = 4, pts = [];
        for (let j = 0; j <= n; j++) { const u = j / n, ang = a + kx * Math.sin(u * 3); pts.push([x0 + Math.cos(ang) * l * u, y0 + Math.sin(ang) * l * u]); }
        if (pts.some(([x, y]) => inDoor(x, y) || y < -132 || y > 4)) continue;
        tube(pts.map(([x, y]) => P(x, y)), i % 3 === 2 ? (o.beam || "#e8742a") : (o.upright || "#2f5f9e"), i % 3 === 2 ? 6 : 7.5);
      }
      // the member that came down on the roof guard (bending it)
      tube([P(-120, -110), P(-40, -136), P(20, -134), P(90, -112)], o.upright || "#2f5f9e", 8);
      // the door frame edge round the hole
      el("path", { d: polyD(hole), fill: "none", stroke: INK, "stroke-width": 3 }, g);
    }
    // ================================================================ 3. floodlight_tower — a ballpark light tower (lattice mast, lamp bank, outside ladder)
    // { type: "floodlight_tower", id, x, y (the foot on the ground), s? (px per rig unit; default the plate's ground at y), h? (m, 40),
    //   base? (m, 3.2: width at the foot), top? (m, 1.3), bank?: { w? (m, 9), rows? (4), cols? (8), tilt? (deg, 12) }, facing?: "camera"
    //   (default: the lamp faces) | "away" (the dark backs, light spilling past the edges), ladder?: "right" (default) | "left" | false,
    //   hoops?: true, lit?: true | false, keys?: [[t, 0|1]] (switch on: the lamps strike row by row with a pop, then blaze; off: they die),
    //   cone?: true | { aim: [x, y], len?, spread? (deg, 38) } (the light thrown down toward the field), flare? (1: the bloom + star),
    //   steel? (#5a6168), sky?: true (a far tower against the sky: thinner lines), z?, layer? }
    //   Drawn behind the actors; the front halves of the ladder hoops sort with the actors at the foot (a climber stays INSIDE the cage).
    //   Points: `ladder_foot`, `ladder_top`, `ladder:<0..1>` (a point up the ladder rails' middle), `bank` (the lamp bank's middle),
    //   `platform` (the walkway under the bank: where a climber stands at the top). Climb = an actor with a fixed `s` = the tower's s,
    //   `offWalk`, `go` gait `climb_back` from `ladder_foot` to `ladder_top`.
    const FT = new WeakMap();
    function ftGeo(o, S) {
      const c = FT.get(o); if (c && c.S === S) return c;
      const s = o.s || scaleAt(S.plate, o.y, o.x), H = (o.h ?? 40) * UM, bw = (o.base ?? 3.2) * UM, tw = (o.top ?? 1.3) * UM, B = o.bank || {}, side = o.ladder === "left" ? -1 : 1;
      const legX = (yU, sd) => sd * lerp(bw / 2, tw / 2, -yU / H); // yU ≤ 0 (rig units up)
      const P = (xU, yU) => [o.x + xU * s, o.y + yU * s];
      const lad = (u) => { const yU = -u * (H - 0.4 * UM); return P(side * (legX(yU, 1) + 0.55 * UM), yU); };
      const G = { S, s, H, bw, tw, side, legX, P, lad, bankW: (B.w ?? 9) * UM, rows: B.rows ?? 4, cols: B.cols ?? 8, tilt: (B.tilt ?? 12) * D2R };
      G.bankC = P(0, -H - 0.42 * G.bankW * 0.62); G.platform = P(side * (tw / 2 + 0.3 * UM), -H);
      FT.set(o, G); return G;
    }
    function ftLit(o, t) { if (o.keys) return kv31(o.keys, t, 0) > 0.5 ? 1 : 0; return o.lit === false ? 0 : 1; }
    function ftOnAt(o, t) { // the last switch-on time before t (or null)
      if (!o.keys) return null; let on = null, prev = 0; for (const [kt, v] of o.keys) { if (kt > t) break; if (v > 0.5 && prev <= 0.5) on = kt; prev = v; } return on;
    }
    OBJ.floodlight_tower = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g), L: [] }; if (!S) return E;
        const G = ftGeo(o, S), s = G.s, st = o.steel || "#5a6168", lwI = Math.max(0.9, (o.sky ? 1.4 : 2.2) * s * 3), lwC = Math.max(0.5, (o.sky ? 0.8 : 1.3) * s * 3);
        const defs = el("defs", {}, E.g), col = o.color || "#fff7e0";
        const gid = uid31("ftg"), rg = el("radialGradient", { id: gid }, defs); for (const [of, op] of [[0, 0.95], [0.25, 0.55], [1, 0]]) el("stop", { offset: of, "stop-color": col, "stop-opacity": op }, rg);
        // the light thrown down (under the mast drawing)
        E.cone = el("path", { fill: "none", opacity: 0 }, E.g);
        if (o.cone) { const C = o.cone === true ? {} : o.cone, aim = C.aim || [o.x - G.side * 600 * Math.max(0.3, s * 3), o.y + 80], [bx, by] = G.bankC, a = Math.atan2(aim[1] - by, aim[0] - bx), L = C.len || Math.hypot(aim[0] - bx, aim[1] - by), sp = ((C.spread ?? 38) / 2) * D2R;
          const lg = el("linearGradient", { id: gid + "c", gradientUnits: "userSpaceOnUse", x1: q1(bx), y1: q1(by), x2: q1(bx + Math.cos(a) * L), y2: q1(by + Math.sin(a) * L) }, defs);
          for (const [of, op] of [[0, 0.5], [0.55, 0.16], [1, 0]]) el("stop", { offset: of, "stop-color": col, "stop-opacity": op }, lg);
          const hw = G.bankW * s * 0.5, n0 = [-Math.sin(a) * hw, Math.cos(a) * hw], p1 = [bx + Math.cos(a - sp) * L, by + Math.sin(a - sp) * L], p2 = [bx + Math.cos(a + sp) * L, by + Math.sin(a + sp) * L];
          E.cone.setAttribute("d", `M${PT([bx - n0[0], by - n0[1]])} L${PT(p1)} Q${PT([bx + Math.cos(a) * L * 1.05, by + Math.sin(a) * L * 1.05])} ${PT(p2)} L${PT([bx + n0[0], by + n0[1]])} Z`); E.cone.setAttribute("fill", `url(#${gid}c)`);
        }
        // the lattice mast: two legs, horizontal struts, X bracing
        const H = G.H, P = G.P; let legs = "", lat = "";
        for (const sd of [-1, 1]) legs += `M${PT(P(G.legX(0, sd), 0))} L${PT(P(G.legX(-H, sd), -H))} `;
        const nSeg = Math.max(6, Math.round(H / (2.6 * UM)));
        for (let i = 0; i <= nSeg; i++) { const y0 = -(i / nSeg) * H, y1 = -((i + 1) / nSeg) * H; lat += `M${PT(P(G.legX(y0, -1), y0))} L${PT(P(G.legX(y0, 1), y0))} `; if (i < nSeg) lat += `M${PT(P(G.legX(y0, -1), y0))} L${PT(P(G.legX(y1, 1), y1))} M${PT(P(G.legX(y0, 1), y0))} L${PT(P(G.legX(y1, -1), y1))} `; }
        pth31(E.g, lat, null, 0, { stroke: INK, "stroke-width": q2(lwC + 1.4) }); pth31(E.g, lat, null, 0, { stroke: st, "stroke-width": q2(lwC) });
        pth31(E.g, legs, null, 0, { stroke: INK, "stroke-width": q2(lwI + 2) }); pth31(E.g, legs, null, 0, { stroke: st, "stroke-width": q2(lwI) });
        // concrete footing
        for (const sd of [-1, 1]) { const fx = sd * G.bw / 2; pth31(E.g, polyD([P(fx - 0.45 * UM, 0), P(fx + 0.45 * UM, 0), P(fx + 0.38 * UM, -0.6 * UM), P(fx - 0.38 * UM, -0.6 * UM)]), "#9d9a92", Math.max(0.8, lwC)); }
        // the outside ladder: two rails, rungs, the back halves of the safety hoops
        E.hoopF = null;
        if (o.ladder !== false) {
          const rw = 0.22 * UM, A = (u, dx) => { const p = G.lad(u); return [p[0] + dx * s, p[1]]; }; let rails = "", rungs = "", hb = "", hf = "";
          rails += `M${PT(A(0, -rw))} L${PT(A(1, -rw))} M${PT(A(0, rw))} L${PT(A(1, rw))} `;
          const rs = 0.32 * UM * s, nR = Math.round((H - 0.4 * UM) / (0.32 * UM));
          if (rs >= 2.2) for (let i = 1; i < nR; i++) { const u = i / nR; rungs += `M${PT(A(u, -rw))} L${PT(A(u, rw))} `; }
          // stand-offs to the leg
          for (let u = 0.04; u < 1; u += 0.08) { const yU = -u * (H - 0.4 * UM); rungs += `M${PT(P(G.side * G.legX(yU, 1), yU))} L${PT(A(u, -G.side * rw))} `; }
          if (o.hoops !== false) for (let yU = -3 * UM; yU > -(H - 0.6 * UM); yU -= 1.4 * UM) { const u = -yU / (H - 0.4 * UM), c = A(u, G.side * 0.42 * UM), r = 0.45 * UM * s; hb += `M${PT([c[0] - r, c[1]])} A${q1(r)},${q1(r * 0.42)} 0 0,1 ${PT([c[0] + r, c[1]])} `; hf += `M${PT([c[0] - r, c[1]])} A${q1(r)},${q1(r * 0.42)} 0 0,0 ${PT([c[0] + r, c[1]])} `; }
          const lwL = Math.max(0.6, 1.1 * s * 3);
          pth31(E.g, hb, null, 0, { stroke: INK, "stroke-width": q2(lwL * 0.9), opacity: 0.8 });
          pth31(E.g, rails + rungs, null, 0, { stroke: INK, "stroke-width": q2(lwL + 1) }); pth31(E.g, rails, null, 0, { stroke: "#3c4146", "stroke-width": q2(lwL) });
          if (hf) { E.hoopF = el("g", {}, null); pth31(E.hoopF, hf, null, 0, { stroke: INK, "stroke-width": q2(lwL + 0.9) }); pth31(E.hoopF, hf, null, 0, { stroke: "#3c4146", "stroke-width": q2(lwL * 0.8) }); }
        }
        // the walkway + rail under the bank
        const pw = G.bankW * 0.55, py = -H;
        pth31(E.g, polyD([P(-pw, py), P(pw, py), P(pw, py + 0.25 * UM), P(-pw, py + 0.25 * UM)]), "#4a5056", Math.max(0.7, lwC));
        pth31(E.g, `M${PT(P(-pw, py - 1.05 * UM))} L${PT(P(pw, py - 1.05 * UM))} M${PT(P(-pw, py))} L${PT(P(-pw, py - 1.05 * UM))} M${PT(P(pw, py))} L${PT(P(pw, py - 1.05 * UM))} M${PT(P(-pw * 0.4, py))} L${PT(P(-pw * 0.4, py - 1.05 * UM))} M${PT(P(pw * 0.4, py))} L${PT(P(pw * 0.4, py - 1.05 * UM))}`, null, 0, { stroke: INK, "stroke-width": q2(Math.max(0.6, lwC * 0.8)) });
        // the lamp bank: a frame of rows × cols lamps, tilted toward the field
        const bw2 = G.bankW, bh = bw2 * 0.62, cx = o.x, cy = G.bankC[1], fs = Math.cos(G.tilt), away = o.facing === "away";
        const BP = (u, v) => [cx + (u - 0.5) * bw2 * s, cy + (v - 0.5) * bh * s * fs];
        pth31(E.g, `M${PT(P(-G.tw / 2, -H))} L${PT(BP(0.2, 1))} M${PT(P(G.tw / 2, -H))} L${PT(BP(0.8, 1))}`, null, 0, { stroke: INK, "stroke-width": q2(lwI * 0.8) });
        pth31(E.g, polyD([BP(-0.02, -0.04), BP(1.02, -0.04), BP(1.02, 1.04), BP(-0.02, 1.04)]), away ? "#2c3136" : "#3a4046", Math.max(0.8, lwI * 0.7));
        E.glow = el("ellipse", { cx: q1(cx), cy: q1(cy), rx: q1(bw2 * s * 1.6), ry: q1(bh * s * 1.9), fill: `url(#${gid})`, opacity: 0 }, null);
        const lr = Math.min(bw2 / G.cols, bh / G.rows) * 0.36 * s;
        for (let i = 0; i < G.rows; i++) for (let j = 0; j < G.cols; j++) {
          const c = BP((j + 0.5) / G.cols, (i + 0.5) / G.rows);
          if (away) { pth31(E.g, polyD([[c[0] - lr, c[1] - lr * 0.8], [c[0] + lr, c[1] - lr * 0.8], [c[0] + lr, c[1] + lr * 0.8], [c[0] - lr, c[1] + lr * 0.8]]), "#24282c", Math.max(0.4, lr * 0.15)); E.L.push({ i, j, face: null }); continue; }
          const face = el("ellipse", { cx: q1(c[0]), cy: q1(c[1]), rx: q1(lr), ry: q1(lr * fs), fill: "#59636c", stroke: INK, "stroke-width": q2(Math.max(0.4, lr * 0.16)) }, E.g);
          E.L.push({ i, j, face, c });
        }
        E.spill = el("path", { fill: col, opacity: 0, d: away ? polyD([BP(-0.08, -0.12), BP(1.08, -0.12), BP(1.02, -0.02), BP(-0.02, -0.02)]) + polyD([BP(-0.06, 1.02), BP(1.06, 1.02), BP(1.12, 1.16), BP(-0.12, 1.16)]) : "M0,0" }, E.g);
        E.star = el("path", { fill: "#ffffff", opacity: 0 }, null);
        E.top = el("g", {}, null); E.top.appendChild(E.glow); E.top.appendChild(E.star);
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S) return;
        if (!E.mounted) { E.mounted = true; if (E.hoopF) { const lo = { type: "__layer31", z: (o.z ?? o.y) + 0.5 }; S.objs.push({ o: lo, g: E.hoopF, E: {}, sortable: o.layer !== "back" }); if (o.layer === "back") E.g.appendChild(E.hoopF); } if (S.front && o.layer !== "back") S.front.appendChild(E.top); else E.g.appendChild(E.top); }
        if (E.hoopF) E.hoopF.setAttribute("opacity", on ? 1 : 0); E.top.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = ftGeo(o, S), lit = ftLit(o, t), t0 = ftOnAt(o, t), fl = o.flare ?? 1;
        let k = lit;
        E.L.forEach((L) => {
          if (!L.face) return;
          let v = lit; if (lit && t0 != null) { const ts = t0 + L.i * 0.09 + ((L.j * 7 + L.i * 3) % 5) * 0.025, w = t - ts; v = w < 0 ? 0 : w < 0.06 ? 1 : 0.75 + 0.25 * Math.min(1, w / 0.6); }
          L.face.setAttribute("fill", v > 0.5 ? "#fffdf3" : "#59636c");
        });
        if (t0 != null && lit) k = clamp((t - t0) / 0.5, 0, 1);
        const pop = t0 != null && lit ? Math.max(0, 1 - (t - t0 - G.rows * 0.09) / 0.35) : 0;
        E.glow.setAttribute("opacity", q3(k * 0.85 * fl * (1 + 0.2 * pop)));
        E.cone.setAttribute("opacity", q3(k * 0.9));
        E.spill.setAttribute("opacity", q3(k * 0.7));
        if (k > 0.05 && fl > 0) { const [bx, by] = G.bankC, R = G.bankW * G.s * (0.9 + 0.5 * pop) * fl, r0 = R * 0.06; let d = ""; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? r0 : R; d += `${i ? "L" : "M"}${q1(bx + Math.cos(a) * rr)},${q1(by + Math.sin(a) * rr * 0.9)} `; } E.star.setAttribute("d", d + "Z"); E.star.setAttribute("opacity", q3(0.55 * k)); }
        else E.star.setAttribute("opacity", 0);
      },
      point(E, o, name, t, S) {
        S = S || o._stage; if (!S) return null; const G = ftGeo(o, S), nm = String(name || "ladder_foot");
        if (nm === "ladder_foot") return G.lad(0); if (nm === "ladder_top") return G.lad(1); if (nm === "bank") return G.bankC; if (nm === "platform") return G.platform;
        const m = /^ladder:([\d.]+)$/.exec(nm); if (m) return G.lad(clamp(+m[1], 0, 1));
        return [o.x, o.y];
      },
    };

    // ================================================================ 4. mown_letters — words mown into a grass field (read only from high above)
    // { type: "mown_letters", quad: [tl, tr, br, bl] (the grass area on the plate, in stage px; the field is drawn into it with perspective),
    //   text: "SORRY DAD" (\n = a second line), size? (0.62: letter height ÷ field depth), font? (League Gothic), stripes? (12: mown bands
    //   across the field), angle? (deg, 0: the bands' direction in the field; the letters are mown at angle + 90), light?: "moon" (default:
    //   cool blue-green night) | "day" | "dusk", colors?: [pale, dark], contrast? (1), reveal?: [[t, 0..1]] (0 = only stripes, 1 = the
    //   letters read — "from up here, they're letters"), grass?: true (draw the grass base; false = only the letters over a painted
    //   field), edge?: true (a soft dark rim round the quad), slices? (28: perspective slices), seed? }
    //   Code-drawn so the words are exact (the plate never carries text). The pale / dark of a band swap inside a letter — the same two
    //   greens, only the mowing direction changes — so it stays subtle and reads as words from the tower.
    function warpSlices(g, o, Q, W, H, art, n) { // draw `art` (field coords 0..W × 0..H) into the quad Q by n strips, each an affine map
      const defs = el("defs", {}, g), id = uid31("mw"); art.setAttribute("id", id); defs.appendChild(art);
      const bil = (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
      // perspective along the depth: strips spaced by the ratio of the near / far widths (far edge = tl-tr)
      const wf = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), wn = Math.hypot(Q[2][0] - Q[3][0], Q[2][1] - Q[3][1]), kk = wf / Math.max(1e-6, wn);
      const vOf = (fv) => { if (Math.abs(kk - 1) < 1e-3) return fv; const a = kk; return (fv * a) / (1 + fv * (a - 1)); }; // field depth → screen fraction (homography along v)
      for (let i = 0; i < n; i++) {
        const f0 = i / n, f1 = (i + 1) / n, v0 = vOf(f0), v1 = vOf(f1);
        const A = bil(0, v0), B = bil(1, v0), C = bil(0, v1);
        const a = (B[0] - A[0]) / W, b = (B[1] - A[1]) / W, c = (C[0] - A[0]) / ((f1 - f0) * H), d = (C[1] - A[1]) / ((f1 - f0) * H);
        const e = A[0] - c * f0 * H, f = A[1] - d * f0 * H;
        const cid = uid31("mwc"), cp = el("clipPath", { id: cid }, defs); el("rect", { x: -2, y: q2(f0 * H - 0.6), width: W + 4, height: q2((f1 - f0) * H + 1.2) }, cp);
        const G = el("g", { transform: `matrix(${q3(a)},${q3(b)},${q3(c)},${q3(d)},${q2(e)},${q2(f)})` }, g);
        el("use", { href: `#${id}`, "clip-path": `url(#${cid})` }, G);
      }
    }
    const MW_LIGHT = { moon: ["#6f8f86", "#4f6c66"], day: ["#8fc069", "#6fa04f"], dusk: ["#7f9a62", "#5f7a4a"] };
    OBJ.mown_letters = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, Q = o.quad || [[600, 500], [1300, 500], [1500, 900], [400, 900]], W = 1000, H = 640;
        const [pale0, dark0] = o.colors || MW_LIGHT[o.light || "moon"] || MW_LIGHT.moon, ct = o.contrast ?? 1, mix = (a, b, k) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), ch = (sh) => Math.round(lerp((A >> sh) & 255, (B >> sh) & 255, k)); return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`; };
        const mid = mix(pale0, dark0, 0.5), pale = mix(mid, pale0, ct), dark = mix(mid, dark0, ct);
        const art = el("g", {}, null), defs = el("defs", {}, art), n = o.stripes ?? 12, sw = W / n, ang = o.angle ?? 0;
        const pat = (ida, a2, w, c1, c2) => { const p = el("pattern", { id: ida, patternUnits: "userSpaceOnUse", width: q2(w * 2), height: 40, patternTransform: `rotate(${a2})` }, defs); el("rect", { x: 0, y: 0, width: q2(w), height: 40, fill: c1 }, p); el("rect", { x: q2(w), y: 0, width: q2(w), height: 40, fill: c2 }, p); el("rect", { x: q2(w - 1.2), y: 0, width: 2.4, height: 40, fill: shadeHex(c2, 0.9), opacity: 0.5 }, p); return `url(#${ida})`; };
        // inside the letters: the blades laid the other way — narrower passes and a lighter sheen (it reads as words only from high up)
        const paleL = mix(pale, "#ffffff", 0.1 * ct), darkL = mix(dark, pale, 0.5), swL = sw / (o.letter_passes ?? 2.6);
        const idA = uid31("mwa"), idB = uid31("mwb");
        if (o.grass !== false) el("rect", { x: 0, y: 0, width: W, height: H, fill: pat(idA, ang, sw, pale, dark) }, art);
        const lines = String(o.text ?? "SORRY DAD").split("\n"), mc = Math.max(...lines.map((l) => l.length)), fsz = Math.min((H * (o.size ?? 0.62)) / lines.length / 0.74, (W * 0.9) / Math.max(1, mc * 0.46));
        E.txt = el("g", { opacity: 1 }, art);
        lines.forEach((ln, i) => { const tx = el("text", { x: W / 2, y: q1(H / 2 + (i - (lines.length - 1) / 2) * fsz * 0.86 + fsz * 0.37), "text-anchor": "middle", "font-family": o.font || "League Gothic, Impact, sans-serif", "font-size": q1(fsz), "letter-spacing": q1(fsz * 0.04), fill: pat(idB, ang + 90, swL, paleL, darkL) }, E.txt); tx.textContent = ln; });
        // mower tracks: faint wheel lines along the bands
        const tr = el("g", { opacity: 0.18 }, art); for (let i = 0; i <= n; i++) el("rect", { x: q1(i * sw - 1), y: 0, width: 2, height: H, fill: "#1d2a26" }, tr); tr.setAttribute("transform", `rotate(${ang},${W / 2},${H / 2})`);
        warpSlices(E.g, o, Q, W, H, art, o.slices ?? 28);
        if (o.edge !== false && o.grass !== false) pth31(E.g, polyD(Q), null, 0, { stroke: "#1d2a26", "stroke-width": 6, opacity: 0.35 });
        // the <use> copies all point at the same text group: fade it by the reveal
        E.art = art;
        return E;
      },
      draw(E, o, t, on) { E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return; E.txt.setAttribute("opacity", q3(clamp(kv31(o.reveal, t, 1), 0, 1))); },
    };
    // ---------------------------------------------------------------- veg_rows: vegetable rows dug across a field (left field)
    // { type: "veg_rows", quad: [tl, tr, br, bl], rows? (14), angle? (deg, 0 = rows across the quad's width), light?: "day" | "moon" | "dusk",
    //   sprouts? (true: small green plants on the ridges), slices? (20) } — dark soil furrows and pale ridges with rows of plants, drawn
    //   into the quad with perspective (same warp as mown_letters). Behind the actors (people with hoes stand on it).
    OBJ.veg_rows = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, Q = o.quad || [[600, 500], [1300, 500], [1500, 900], [400, 900]], W = 1000, H = 640, n = o.rows ?? 14, rh = H / n;
        const night = (o.light || "day") !== "day", soil = night ? "#3f3b36" : "#7a5a3c", ridge = night ? "#56514a" : "#9a7650", leaf = night ? "#4e6a4e" : "#5f9a3e";
        const art = el("g", {}, null);
        el("rect", { x: 0, y: 0, width: W, height: H, fill: soil }, art);
        const rr = rng(hash("veg" + (o.seed ?? 0)));
        for (let i = 0; i < n; i++) {
          el("rect", { x: 0, y: q1(i * rh + rh * 0.18), width: W, height: q1(rh * 0.46), fill: ridge }, art);
          if (o.sprouts !== false) { let d = ""; for (let x = 8 + rr() * 10; x < W; x += 16 + rr() * 10) { const y = i * rh + rh * 0.4, r = rh * (0.14 + rr() * 0.08); d += circ(x, y, r); } el("path", { d, fill: leaf, stroke: "#203018", "stroke-width": 0.8 }, art); }
        }
        if (o.angle) art.setAttribute("transform", `rotate(${o.angle},${W / 2},${H / 2})`);
        const wrap = el("g", {}, null); wrap.appendChild(art);
        warpSlices(E.g, o, Q, W, H, wrap, o.slices ?? 20);
        return E;
      },
      draw(E, o, t, on) { E.g.setAttribute("opacity", on ? 1 : 0); },
    };
    // ================================================================ 5. nets: net_booth (the pitch booth), batting_cage (cages along a tunnel wall), speed_sign
    // a diamond net drawn into a quad [tl, tr, br, bl] (screen px) as explicit lines so it can bulge / rattle: disp(u, v) → [dx, dy] px
    function netD(Q, gap, disp) {
      const bil = (u, v) => { const x = lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), y = lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v); if (!disp) return [x, y]; const d = disp(u, v); return [x + d[0], y + d[1]]; };
      const W = Math.max(Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), Math.hypot(Q[2][0] - Q[3][0], Q[2][1] - Q[3][1])), H = Math.max(Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]));
      const nu = Math.max(2, Math.round(W / gap)), nv = Math.max(2, Math.round(H / gap)), ns = 10; let d = "";
      // two families of diagonals: u − v·(nv/nu) = const and u + …
      for (const sg of [1, -1]) for (let i = -nv; i <= nu; i++) {
        const pts = []; for (let k = 0; k <= ns; k++) { const v = k / ns, u = (i + (sg > 0 ? v * nv : (1 - v) * nv)) / nu; if (u < -1e-6 || u > 1 + 1e-6) continue; pts.push(bil(u, v)); }
        if (pts.length > 1) d += "M" + pts.map(PT).join(" L") + " ";
      }
      return d || "M0,0";
    }
    // a soft bump: hits / presses on a panel → displacement (toward the camera = down the screen and outward)
    function netBulge(list, t, u, v, Wm, Hm, pxm) {
      let dx = 0, dy = 0;
      for (const b of list || []) {
        const t0 = b.t ?? b.at ?? 0, hold = b.hold ?? 0.35, w = t - t0; if (w < 0 && b.until == null) continue;
        let a; if (b.until != null) { if (t < t0) continue; a = t < b.until ? Math.min(1, w / 0.12) * (0.85 + 0.15 * Math.sin(t * 7 + (b.u ?? 0.5) * 9)) : Math.exp(-(t - b.until) * 5) * Math.cos((t - b.until) * 16); }
        else a = w < 0.08 ? w / 0.08 : w < 0.08 + hold ? 1 : Math.exp(-(w - 0.08 - hold) * 5) * Math.cos((w - 0.08 - hold) * 16);
        const du = (u - (b.u ?? 0.5)) * Wm, dv = (v - (b.v ?? 0.5)) * Hm, r = b.r ?? 0.8, f = Math.exp(-(du * du + dv * dv) / (r * r)), push = (b.push ?? 0.45) * a * f * pxm;
        dx += push * 0.25 * Math.sign(du) * Math.min(1, Math.abs(du) / r); dy += push * 0.55;
      }
      return [dx, dy];
    }
    const NET_INK = "#1c2421";

    // ---------------------------------------------------------------- net_booth
    // { type: "net_booth", id, x, y (the FRONT edge's middle on the floor), s?, w? (m, 6), d? (m, 3: depth into the picture), h? (m, 3),
    //   persp?: [vx, oy] (vanishing x for the back edge, default 960; oy 0.38 = how far a metre of depth climbs the screen per metre up),
    //   door?: { u? (0.12: its middle along the front), w? (m, 1), open?: [[t, 0..1]] (swings out toward the camera), hinge?: "left" |
    //   "right" }, mat?: true (the green pitcher's mat on the floor, a white rubber), hits?: [{ t, u, v?, push? (m, 0.45), r? (m, 0.8), hold?
    //   (s, 0.35), side?: "front" | "back" }] (bodies crash into the net: it bulges and springs back), press?: [{ t, until, u, v?, push?,
    //   side? }] (fans pressed against it, the net held bowed, quivering), gap? (m, 0.14: the mesh), color? (net ink), frame? (#2b2f33),
    //   alpha? (0.7), sign?: { value, side?: "back" } (a speed_sign hung on the back frame) }
    //   The back + side panels sort behind people inside (z = the back edge), the front panel in front of them (z = the front edge):
    //   people inside stand between the two y's; the fans pressed outside stand in front (y > front) or behind (y < back).
    //   Points: `door` (the door's floor middle), `inside` (the middle of the floor), `back_mid`.
    function nbGeo(o, S) {
      const s = o.s || scaleAt(S.plate, o.y, o.x), W = (o.w ?? 6) * UM, D = (o.d ?? 3) * UM, H = (o.h ?? 3) * UM, vx = (o.persp && o.persp[0]) ?? 960, oy = (o.persp && o.persp[1]) ?? 0.38;
      const yb = o.y - D * s * oy, sb = o.s ? o.s * (1 - 0.18 * (D / UM) / 3) : scaleAt(S.plate, yb, o.x), kb = sb / s;
      const F = [[o.x - (W / 2) * s, o.y], [o.x + (W / 2) * s, o.y]], B = F.map(([x]) => [vx + (x - vx) * kb, yb]);
      return { s, sb, W, D, H, F, B, up: (p, sc) => [p[0], p[1] - H * sc] };
    }
    OBJ.net_booth = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g) }; if (!S) return E;
        const G = nbGeo(o, S), col = o.color || NET_INK, fr = o.frame || "#2b2f33", a = o.alpha ?? 0.7;
        if (o.mat !== false) { const m = (u, v) => [lerp(lerp(G.F[0][0], G.F[1][0], u), lerp(G.B[0][0], G.B[1][0], u), v), lerp(G.F[0][1], G.B[0][1], v)]; pth31(E.g, polyD([m(0.18, 0.15), m(0.86, 0.15), m(0.86, 0.85), m(0.18, 0.85)]), "#3f7a45", Math.max(0.8, 1.6 * G.s)); pth31(E.g, polyD([m(0.7, 0.45), m(0.74, 0.45), m(0.74, 0.55), m(0.7, 0.55)]), "#f4f2ea", Math.max(0.5, 1 * G.s)); }
        E.backNet = pth31(E.g, "M0,0", null, 0, { stroke: col, opacity: a, "stroke-width": q2(Math.max(0.5, 0.9 * G.sb)) });
        E.backFr = pth31(E.g, "M0,0", null, 0, { stroke: fr, "stroke-width": q2(Math.max(1, 3.2 * G.sb)) });
        E.front = el("g", {}, null);
        E.frontNet = pth31(E.front, "M0,0", null, 0, { stroke: col, opacity: a, "stroke-width": q2(Math.max(0.9, 1.1 * G.s)) });
        E.door = pth31(E.front, "M0,0", null, 0, { stroke: col, opacity: a, "stroke-width": q2(Math.max(0.5, 1 * G.s)) });
        E.doorFr = pth31(E.front, "M0,0", null, 0, { stroke: fr, "stroke-width": q2(Math.max(1, 3 * G.s)) });
        E.frontFr = pth31(E.front, "M0,0", null, 0, { stroke: fr, "stroke-width": q2(Math.max(1.2, 4 * G.s)) });
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S || !E.front) return;
        if (!E.mounted) { E.mounted = true; E.lo = { type: "__layer31", z: o.y }; S.objs.push({ o: E.lo, g: E.front, E: {}, sortable: o.layer !== "back" }); if (o.layer === "back") E.g.appendChild(E.front); else adopt31(E, o, S); }
        E.front.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = nbGeo(o, S); o._z = (o.z ?? G.B[0][1]) - 0.5; E.lo.z = (o.z ?? o.y) + 0.5;
        const gapF = Math.max(3.5, (o.gap ?? 0.14) * UM * G.s), gapB = Math.max(3.5, (o.gap ?? 0.14) * UM * G.sb), Wm = G.W / UM, Hm = G.H / UM;
        const side = (b, sd) => (b.side || "front") === sd;
        const hitsF = [...(o.hits || []).filter((b) => side(b, "front")), ...(o.press || []).filter((b) => side(b, "front"))], hitsB = [...(o.hits || []).filter((b) => side(b, "back")), ...(o.press || []).filter((b) => side(b, "back"))];
        const [fl, frr] = G.F, [bl, brr] = G.B, ftl = G.up(fl, G.s), ftr = G.up(frr, G.s), btl = G.up(bl, G.sb), btr = G.up(brr, G.sb);
        // back + the two sides (behind the people inside)
        let bd = netD([btl, btr, brr, bl], gapB, hitsB.length ? (u, v) => { const q = netBulge(hitsB, t, u, v, Wm, Hm, UM * G.sb); return [q[0], -q[1] * 0.6]; } : null);
        bd += netD([btl, ftl, fl, bl], (gapB + gapF) / 2) + netD([ftr, btr, brr, frr], (gapB + gapF) / 2);
        E.backNet.setAttribute("d", bd);
        E.backFr.setAttribute("d", `M${PT(bl)} L${PT(btl)} L${PT(btr)} L${PT(brr)} M${PT(btl)} L${PT(ftl)} M${PT(btr)} L${PT(ftr)}`);
        // the front, with its door
        const Dr = o.door || null, du = Dr ? (Dr.u ?? 0.12) : -1, dw = Dr ? ((Dr.w ?? 1) * UM) / G.W : 0, d0 = du - dw / 2, d1 = du + dw / 2;
        const fb = (u, v) => [lerp(lerp(ftl[0], ftr[0], u), lerp(fl[0], frr[0], u), v), lerp(lerp(ftl[1], ftr[1], u), lerp(fl[1], frr[1], u), v)];
        const dispF = hitsF.length ? (u, v) => netBulge(hitsF, t, u, v, Wm, Hm, UM * G.s) : null;
        let fd = "";
        if (Dr) { fd += netD([fb(0, 0), fb(d0, 0), fb(d0, 1), fb(0, 1)], gapF, dispF ? (u, v) => dispF(u * d0, v) : null) + netD([fb(d1, 0), fb(1, 0), fb(1, 1), fb(d1, 1)], gapF, dispF ? (u, v) => dispF(d1 + u * (1 - d1), v) : null); }
        else fd = netD([ftl, ftr, frr, fl], gapF, dispF);
        E.frontNet.setAttribute("d", fd);
        let ff = `M${PT(fl)} L${PT(ftl)} L${PT(ftr)} L${PT(frr)}`;
        if (Dr) {
          const ov = clamp(kv31(Dr.open, t, 0), 0, 1), ang = ov * 1.75, hingeL = (Dr.hinge || "left") === "left", h0 = hingeL ? d0 : d1, h1 = hingeL ? d1 : d0;
          const H0b = fb(h0, 1), H0t = fb(h0, 0), L = Math.hypot(fb(h1, 1)[0] - H0b[0], fb(h1, 1)[1] - H0b[1]), sg = hingeL ? 1 : -1;
          const ex = sg * L * Math.cos(ang), ey = L * Math.sin(ang) * 0.38, Fb = [H0b[0] + ex, H0b[1] + ey], Ft = [H0t[0] + ex, H0t[1] + ey * 1.05];
          E.door.setAttribute("d", netD(hingeL ? [H0t, Ft, Fb, H0b] : [Ft, H0t, H0b, Fb], gapF));
          E.doorFr.setAttribute("d", `M${PT(H0t)} L${PT(Ft)} L${PT(Fb)} L${PT(H0b)} Z`);
          ff += ` M${PT(fb(d0, 0))} L${PT(fb(d0, 1))} M${PT(fb(d1, 0))} L${PT(fb(d1, 1))}`;
        }
        ff += ` M${PT(frr)} L${PT(ftr)}`;
        E.frontFr.setAttribute("d", ff);
      },
      point(E, o, name, t, S) { S = S || o._stage; if (!S) return null; const G = nbGeo(o, S), nm = String(name || "inside"); if (nm === "door") { const u = (o.door && o.door.u) ?? 0.12; return [lerp(G.F[0][0], G.F[1][0], u), o.y]; } if (nm === "back_mid") return [(G.B[0][0] + G.B[1][0]) / 2, G.B[0][1]]; return [o.x, (o.y + G.B[0][1]) / 2]; },
    };
    function adopt31(E, o, S) { if (E._ad || !S || o.layer === "back") return; E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }

    // ---------------------------------------------------------------- batting_cage: a row of netted cages along a wall (the batting tunnel)
    // { type: "batting_cage", id, from: [x, y], to: [x, y] (the cages' FRONT foot line on the floor, near → far), wall?: [[x, y], [x, y]] (the
    //   wall's foot line, matched to from / to: the cages run back to it) | toward?: [dx, dy], s?: [sFrom, sTo], n? (4 cages), len? (m, 3.5
    //   per cage), h? (m, 3.2), depth? (m, 3.5: front → wall), doors?: [{ i (cage), open: [[t, 0..1]], loose?: true (it swings past and
    //   wobbles), u? (0.18: the door along the cage front) }], rattle?: [[t0, t1]] | [[t0, t1, cage]] (the dead shoving: that cage's net
    //   shakes), hits?: [{ t, i, u?, v?, push? }] (a body slams the front net), gap? (m, 0.14), color?, frame? (#2b2f33), alpha? (0.7),
    //   lamps?: false (a caged work lamp over each cage, dead) }
    //   Each cage's front + partition sorts with the actors at its near foot: the dead shut inside (a crowd / actors in the cage) stay
    //   behind the net until the door opens and they come out. Points `door:<i>` (the floor at cage i's door), `cage:<i>` (inside cage i).
    function bcGeo(o, S) { return rfGeo({ from: o.from, to: o.to, far: o.wall, toward: o.toward || [-0.9, 0.12], s: o.s, bays: o.n ?? 4, bay: o.len ?? 3.5, h: o.h ?? 3.2, aisle: o.depth ?? 3.5, persp: o.persp, _key: o }, S); }
    const BC = new WeakMap();
    OBJ.batting_cage = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g), C: [] }; if (!S) return E;
        const G = bcGeo(o, S); BC.set(o, G);
        for (let i = 0; i < G.nb; i++) { const lg = el("g", {}, null); E.C.push({ g: lg, back: pth31(E.g, "M0,0", null, 0, { stroke: o.color || NET_INK, opacity: (o.alpha ?? 0.7) * 0.8 }), net: pth31(lg, "M0,0", null, 0, { stroke: o.color || NET_INK, opacity: o.alpha ?? 0.7 }), door: pth31(lg, "M0,0", null, 0, { stroke: o.color || NET_INK, opacity: o.alpha ?? 0.7 }), fr: pth31(lg, "M0,0", null, 0, { stroke: o.frame || "#2b2f33" }), dfr: pth31(lg, "M0,0", null, 0, { stroke: o.frame || "#2b2f33" }) }); }
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S || !E.C.length) return;
        const G = BC.get(o) || bcGeo(o, S);
        if (!E.mounted) { E.mounted = true; E.C.forEach((C) => { C.lo = { type: "__layer31", z: 0 }; S.objs.push({ o: C.lo, g: C.g, E: {}, sortable: o.layer !== "back" }); if (o.layer === "back") E.g.appendChild(C.g); }); }
        const Dm = G.aisle, gapM = (o.gap ?? 0.14) * UM;
        E.C.forEach((C, i) => {
          C.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          const m0 = i / G.nb, m1 = (i + 1) / G.nb, s = G.sAt((m0 + m1) / 2), lw = Math.max(0.9, 1.1 * s), gp = Math.max(3.5, gapM * s);
          const f0 = G.pr(m0, 0, 0), f1 = G.pr(m1, 0, 0), t0 = G.pr(m0, 0, G.H), t1 = G.pr(m1, 0, G.H), w1 = G.pr(m1, Dm, 0), wt1 = G.pr(m1, Dm, G.H), w0 = G.pr(m0, Dm, 0), wt0 = G.pr(m0, Dm, G.H);
          let rat = 0; for (const r of o.rattle || []) if (t >= r[0] && t < r[1] && (r[2] == null || r[2] === i)) rat = 1;
          const hitsI = (o.hits || []).filter((h) => h.i === i);
          const disp = (u, v) => { let dx = 0, dy = 0; if (rat) { dx += Math.sin(t * 41 + u * 13 + i) * 2.2 * s * Math.sin(Math.PI * v); dy += Math.cos(t * 37 + v * 9) * 1.2 * s * Math.sin(Math.PI * u); } if (hitsI.length) { const q = netBulge(hitsI, t, u, v, G.bayU / UM, G.H / UM, UM * s); dx -= q[1] * 0.9; dy += q[1] * 0.15; } return [dx, dy]; };
          // the door in the front net
          const Dr = (o.doors || []).find((d) => d.i === i), du = Dr ? Dr.u ?? 0.18 : -1, dwu = Dr ? (1.0 * UM) / G.bayU : 0;
          const fq = (u, v) => [lerp(lerp(t0[0], t1[0], u), lerp(f0[0], f1[0], u), v), lerp(lerp(t0[1], t1[1], u), lerp(f0[1], f1[1], u), v)];
          let nd = "";
          if (Dr) { const a = du - dwu / 2, b = du + dwu / 2; nd += netD([fq(0, 0), fq(a, 0), fq(a, 1), fq(0, 1)], gp, (u, v) => disp(u * a, v)) + netD([fq(b, 0), fq(1, 0), fq(1, 1), fq(b, 1)], gp, (u, v) => disp(b + u * (1 - b), v));
            let ov = clamp(kv31(Dr.open, t, 0), 0, 1); if (Dr.loose && Dr.open) { const tk = (Dr.open.find((k) => k[1] > 0.5) || [null])[0]; if (tk != null && t > tk) { const w = t - tk; ov = clamp(ov + 0.18 * Math.exp(-w * 2.5) * Math.sin(w * 7), 0, 1.15); } }
            const H0b = fq(a, 1), H0t = fq(a, 0), B1 = fq(b, 1), L = Math.hypot(B1[0] - H0b[0], B1[1] - H0b[1]), ang = ov * 1.6, ax = (B1[0] - H0b[0]) / (L || 1), ay = (B1[1] - H0b[1]) / (L || 1);
            const ex = ax * L * Math.cos(ang) + L * Math.sin(ang) * 0.85, ey = ay * L * Math.cos(ang) + L * Math.sin(ang) * 0.12, Fb = [H0b[0] + ex, H0b[1] + ey], Ft = [H0t[0] + ex, H0t[1] + ey];
            C.door.setAttribute("d", netD([H0t, Ft, Fb, H0b], gp)); C.door.setAttribute("stroke-width", q2(lw)); C.dfr.setAttribute("d", `M${PT(H0t)} L${PT(Ft)} L${PT(Fb)} L${PT(H0b)} Z M${PT(fq(b, 0))} L${PT(fq(b, 1))}`); C.dfr.setAttribute("stroke-width", q2(Math.max(2, 3.4 * s)));
          } else { nd = netD([t0, t1, f1, f0], gp, disp); C.door.setAttribute("d", "M0,0"); C.dfr.setAttribute("d", "M0,0"); }
          C.net.setAttribute("d", nd); C.net.setAttribute("stroke-width", q2(lw));
          // partition (cage i's far side) + the top: behind the dead inside, the front in front
          C.back.setAttribute("d", netD([t1, wt1, w1, f1], gp) + netD([wt0, wt1, t1, t0], gp)); C.back.setAttribute("stroke-width", q2(lw * 0.9));
          C.fr.setAttribute("d", `M${PT(f0)} L${PT(t0)} L${PT(t1)} L${PT(f1)} M${PT(t1)} L${PT(wt1)} L${PT(w1)} M${PT(t0)} L${PT(wt0)} M${PT(f0)} L${PT(f1)} M${PT(G.pr(m0, 0, G.H * 0.5))} L${PT(G.pr(m1, 0, G.H * 0.5))}`); C.fr.setAttribute("stroke-width", q2(Math.max(2.2, 4 * s)));
          C.lo.z = (o.z ?? Math.max(f0[1], f1[1])) + 0.5;
        });
      },
      point(E, o, name, t, S) { S = S || o._stage; if (!S) return null; const G = BC.get(o) || bcGeo(o, S), m = /^(door|cage):(\d+)$/.exec(String(name || "cage:0")); const i = m ? clamp(+m[2], 0, G.nb - 1) : 0; if (m && m[1] === "door") { const Dr = (o.doors || []).find((d) => d.i === i), u = Dr ? Dr.u ?? 0.18 : 0.18; return G.pr((i + u) / G.nb, -0.3 * UM, 0); } return G.pr((i + 0.5) / G.nb, G.aisle * 0.5, 0); },
    };

    // ---------------------------------------------------------------- speed_sign: a radar speed sign (red LED digits)
    // { type: "speed_sign", x, y (the box's middle), w? (px, 160), value?: 94 | [[t, value]] (the number shown; null = blank), count?: { from,
    //   to, at, dur? (0.35) } (the digits roll up to the reading: a pitch clocked), unit? ("MPH"; "" = none), color? (#ff3b2f), flash?: [[t0,
    //   t1]] (the reading blinks), pole?: y (a pole down to that y) | false, front?: false } — a black box with a dark bezel, two or three
    //   seven-segment digits (the unlit segments faintly visible), the unit underneath, a glow. Screens may show digits (house rule).
    const SEG7 = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcfgd" };
    OBJ.speed_sign = {
      make(g, o) {
        const E = { g: el("g", {}, g) }, w = o.w ?? 160, h = w * 0.62, x0 = o.x - w / 2, y0 = o.y - h / 2, col = o.color || "#ff3b2f", lw = Math.max(1, w / 60);
        if (o.pole !== false && o.pole != null) { pth31(E.g, `M${q1(o.x)},${q1(y0 + h)} L${q1(o.x)},${q1(o.pole)}`, null, 0, { stroke: INK, "stroke-width": q2(w * 0.07 + 2) }); pth31(E.g, `M${q1(o.x)},${q1(y0 + h)} L${q1(o.x)},${q1(o.pole)}`, null, 0, { stroke: "#7c858c", "stroke-width": q2(w * 0.07) }); }
        E.glow = el("ellipse", { cx: q1(o.x), cy: q1(o.y - h * 0.05), rx: q1(w * 0.75), ry: q1(h * 0.65), fill: col, opacity: 0 }, E.g);
        pth31(E.g, rrect(x0, y0, x0 + w, y0 + h, w * 0.06), "#1b1d20", lw * 1.6);
        pth31(E.g, rrect(x0 + w * 0.05, y0 + h * 0.07, x0 + w * 0.95, y0 + h * 0.8, w * 0.03), "#0b0c0d", lw * 0.8);
        const nd = 2, dW = w * 0.34, dH = h * 0.6, gx = o.x - (nd * dW + (nd - 1) * w * 0.06) / 2, gy = y0 + h * 0.12, sw = dW * 0.17;
        E.D = [];
        for (let k = 0; k < nd; k++) {
          const X = gx + k * (dW + w * 0.06), seg = {}, P = (d) => el("path", { d, fill: col, opacity: 0.12 }, E.g), hs = (yy) => `M${q1(X + sw * 0.6)},${q1(yy)} L${q1(X + dW - sw * 0.6)},${q1(yy)} L${q1(X + dW - sw * 1.1)},${q1(yy + sw * 0.5)} L${q1(X + sw * 1.1)},${q1(yy + sw * 0.5)} L${q1(X + sw * 0.6)},${q1(yy)} L${q1(X + sw * 1.1)},${q1(yy - sw * 0.5)} L${q1(X + dW - sw * 1.1)},${q1(yy - sw * 0.5)} Z`, vs = (xx, ya, yb) => `M${q1(xx)},${q1(ya + sw * 0.3)} L${q1(xx + sw * 0.5)},${q1(ya + sw * 0.8)} L${q1(xx + sw * 0.5)},${q1(yb - sw * 0.8)} L${q1(xx)},${q1(yb - sw * 0.3)} L${q1(xx - sw * 0.5)},${q1(yb - sw * 0.8)} L${q1(xx - sw * 0.5)},${q1(ya + sw * 0.8)} Z`;
          seg.a = P(hs(gy + sw * 0.5)); seg.g = P(hs(gy + dH / 2)); seg.d = P(hs(gy + dH - sw * 0.5));
          seg.f = P(vs(X + sw * 0.5, gy + sw * 0.5, gy + dH / 2)); seg.b = P(vs(X + dW - sw * 0.5, gy + sw * 0.5, gy + dH / 2)); seg.e = P(vs(X + sw * 0.5, gy + dH / 2, gy + dH - sw * 0.5)); seg.c = P(vs(X + dW - sw * 0.5, gy + dH / 2, gy + dH - sw * 0.5));
          E.D.push(seg);
        }
        if (o.unit !== "") { const tx = el("text", { x: q1(o.x), y: q1(y0 + h * 0.93), "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": q1(h * 0.13), fill: "#d8dcdf" }, E.g); tx.textContent = o.unit ?? "MPH"; }
        el("path", { d: `M${q1(x0 + w * 0.1)},${q1(y0 + h * 0.1)} L${q1(x0 + w * 0.3)},${q1(y0 + h * 0.1)} L${q1(x0 + w * 0.12)},${q1(y0 + h * 0.5)} Z`, fill: "#ffffff", opacity: 0.08 }, E.g);
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!E.ad && S && o.front !== false && S.front) { E.ad = true; S.front.appendChild(E.g); }
        let v = Array.isArray(o.value) ? null : o.value ?? null;
        if (Array.isArray(o.value)) for (const [kt, kvv] of o.value) if (t >= kt) v = kvv;
        if (o.count) { const C = o.count, u = clamp((t - (C.at ?? 0)) / (C.dur ?? 0.35), 0, 1); if (t >= (C.at ?? 0)) v = Math.round(lerp(C.from ?? 0, C.to, u)); else v = null; }
        const blink = inRanges(o.flash, t) && (t * 3) % 1 < 0.4, str = v == null || blink ? "" : String(Math.max(0, Math.min(99, Math.round(v)))).padStart(2, " ");
        E.D.forEach((seg, k) => { const ch = str[k], lit = ch && ch !== " " ? SEG7[ch] || "" : ""; for (const s2 of "abcdefg") seg[s2].setAttribute("opacity", lit.includes(s2) ? 1 : 0.1); });
        E.glow.setAttribute("opacity", str.trim() ? 0.16 : 0);
      },
    };
    // ================================================================ 6. roller_gate — a steel roller gate / fire shutter with the moves the story needs
    // { type: "roller_gate", id, quad: [tl, tr, br, bl] | door: "<plates_meta door>" | x, y, w, h (the opening; y + h = the floor), color?,
    //   open?: [[t, 0..1]] (as `shutter`: 1 up, 0 down), stuck?: m (default 1: the gate jammed this far off the floor — overrides `open`
    //   until `drop`), drop?: t (the chain is hauled: the last metre falls under gravity, slams, bounces, a dust burst along the floor and a
    //   shake), grind?: { at, dur? (4), from? (1), to? (0) } (a fire shutter grinding down: stuttering descent, the curtain juddering,
    //   grit trickling from the hood), hands?: { n? (5), at?, until? (≤ drop), color? } (grey arms reaching UNDER the gap from the far
    //   side, clawing and slamming the slats), hammer?: [[t0, t1]] (fists on the far side: jolts, bulge, bang marks — from `shutter`),
    //   hood?, panel?: false (default no glass panel), behind?, shake?, z? }
    //   Draws the `shutter` curtain (slats, guides, drum box, bottom rail) and sorts with the actors at the floor line, so a hero sliding
    //   under the gap passes in front of the dead behind it. Pair the chain with a `chain_winch` beside the opening (`wind` on the haul).
    //   Points `bottom` (the curtain's bottom edge middle), `gap` (the floor under the gap's middle), `switch`.
    function rgQuad(o, S) { if (o.quad) return o.quad; const d = o.door && (plateMeta(S.plate).doors || {})[o.door]; if (d && d.quad) return d.quad; return [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]]; }
    function rgOpen(o, S, t) {
      const Q = rgQuad(o, S), Hpx = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), s = o.s || scaleAt(S.plate, Math.max(Q[2][1], Q[3][1]), (Q[2][0] + Q[3][0]) / 2), Hm = Hpx / (UM * s);
      if (o.grind) { const G = o.grind, a = G.at ?? 0, d = G.dur ?? 4, u = clamp((t - a) / d, 0, 1), st = u > 0 && u < 1 ? 0.012 * Math.sin(t * 31) + 0.008 * Math.sin(t * 13.7) : 0; return clamp(lerp(G.from ?? 1, G.to ?? 0, u) + st, 0, 1); }
      const stuckV = o.stuck === false ? null : clamp((o.stuck ?? (o.open != null ? null : 1)) / Math.max(0.1, Hm), 0, 1);
      if (stuckV == null) return clamp(kv31(o.open, t, 0), 0, 1);
      if (o.drop == null || t < o.drop) return o.open != null && o.stuck == null ? clamp(kv31(o.open, t, 0), 0, 1) : stuckV;
      const w = t - o.drop, T = 0.34; if (w < T) return stuckV * (1 - (w / T) * (w / T));
      return Math.max(0, stuckV * 0.05 * Math.exp(-(w - T) * 9) * Math.abs(Math.sin((w - T) * 18)));
    }
    OBJ.roller_gate = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g) }; if (!S) return E;
        const Q = rgQuad(o, S); E.so = { ...o, type: "shutter", quad: Q, panel: o.panel ?? false, open: 1, _stage: S };
        if (o.grind) E.so.shake = [...(o.shake || []), [o.grind.at ?? 0, o.grind.dur ?? 4, 1.3]];
        E.sh = OBJ.shutter.make(E.g, E.so);
        E.hands = el("g", {}, E.g); E.H = [];
        const n = o.hands ? o.hands.n ?? 5 : 0, r = rng(hash("rg31" + (o.id || "") + (o.seed ?? 0)));
        for (let i = 0; i < n; i++) E.H.push({ u: (i + 0.5 + (r() - 0.5) * 0.6) / n, ph: r() * 6, sp: 0.8 + r() * 0.6, arm: pth31(E.hands, "M0,0", null, 0, { stroke: INK }), armC: pth31(E.hands, "M0,0", null, 0, { stroke: (o.hands && o.hands.color) || "#9fb09c" }), hand: pth31(E.hands, "M0,0", (o.hands && o.hands.color) || "#9fb09c", 1.6) });
        if (o.drop != null) { const gid = uid31("rgd"), rg = el("radialGradient", { id: gid }, el("defs", {}, E.g)); for (const [of, op] of [[0, 0.9], [0.6, 0.45], [1, 0]]) el("stop", { offset: of, "stop-color": "#cbc4b4", "stop-opacity": op }, rg); E.dustFill = `url(#${gid})`; }
        E.dust = Array.from({ length: o.drop != null ? 7 : 0 }, () => el("ellipse", { fill: E.dustFill, opacity: 0 }, E.g));
        E.grit = Array.from({ length: o.grind ? 14 : 0 }, () => el("circle", { fill: "#8d877c", opacity: 0 }, E.g));
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!S || !E.sh) return; adopt31(E, o, S); if (!on) return;
        const Q = E.so.quad, v = rgOpen(o, S, t), c = 1 - v; E.so.open = v;
        OBJ.shutter.draw(E.sh, E.so, t, on, S); o._z = o.z ?? E.so._z;
        const L = (u) => [lerp(Q[0][0], Q[3][0], u), lerp(Q[0][1], Q[3][1], u)], R = (u) => [lerp(Q[1][0], Q[2][0], u), lerp(Q[1][1], Q[2][1], u)];
        const bl = L(c), br = R(c), fl = Q[3], fr = Q[2], s = o.s || scaleAt(S.plate, Math.max(fl[1], fr[1]), (fl[0] + fr[0]) / 2), gapPx = Math.hypot(fl[0] - bl[0], fl[1] - bl[1]);
        // arms under the gap
        const Hd = o.hands || {}, hu = Math.min(Hd.until ?? 1e9, o.drop ?? 1e9);
        E.H.forEach((h) => {
          const live = t >= (Hd.at ?? 0) && t < hu && gapPx > 6 * s;
          if (!live) { h.arm.setAttribute("d", "M0,0"); h.armC.setAttribute("d", "M0,0"); h.hand.setAttribute("d", "M0,0"); return; }
          const b = [lerp(bl[0], br[0], h.u), lerp(bl[1], br[1], h.u)], f = [lerp(fl[0], fr[0], h.u), lerp(fl[1], fr[1], h.u)];
          const reach = (0.35 + 0.25 * Math.max(0, Math.sin(t * 5 * h.sp + h.ph))) * UM * s, slam = Math.max(0, Math.sin(t * 7 * h.sp + h.ph * 2));
          const root = [lerp(b[0], f[0], 0.55), lerp(b[1], f[1], 0.55) + 2 * s], tip = [root[0] + Math.sin(h.ph + t * 1.3) * 0.14 * UM * s, f[1] + reach * 0.55 - (1 - slam) * 0.12 * UM * s], elb = [(root[0] + tip[0]) / 2 + 0.05 * UM * s, (root[1] + tip[1]) / 2 - 0.02 * UM * s];
          const d = `M${PT(root)} Q${PT(elb)} ${PT(tip)}`, w = Math.max(1.2, 0.07 * UM * s);
          h.arm.setAttribute("d", d); h.arm.setAttribute("stroke-width", q2(w + 2.4)); h.armC.setAttribute("d", d); h.armC.setAttribute("stroke-width", q2(w));
          const hr = Math.max(1.6, 0.06 * UM * s); let hd = circ(tip[0], tip[1], hr); for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + (k - 1) * 0.5; hd += `M${PT([tip[0] + Math.cos(a) * hr, tip[1] + Math.sin(a) * hr])} L${PT([tip[0] + Math.cos(a) * hr * 2, tip[1] + Math.sin(a) * hr * 2])} `; }
          h.hand.setAttribute("d", hd); h.hand.setAttribute("stroke-width", q2(Math.max(0.8, hr * 0.4)));
        });
        // the slam: dust along the floor line
        E.dust.forEach((D, i) => { const w = t - (o.drop ?? 0) - 0.34; if (o.drop == null || w < 0 || w > 1.8) { D.setAttribute("opacity", 0); return; } const u = (i + 0.5) / E.dust.length, p = [lerp(fl[0], fr[0], u), lerp(fl[1], fr[1], u)], r = (0.25 + 0.9 * EASE.out(Math.min(1, w / 1.2))) * UM * s, side = (u - 0.5) * 2; const rr2 = r * (0.7 + ((i * 0.37) % 1) * 0.6); D.setAttribute("cx", q1(p[0] + side * w * 0.7 * UM * s)); D.setAttribute("cy", q1(p[1] - rr2 * 0.3 - w * 0.2 * UM * s)); D.setAttribute("rx", q1(rr2 * 1.2)); D.setAttribute("ry", q1(rr2 * 0.7)); D.setAttribute("opacity", q3(0.85 * Math.min(1, w / 0.12) * (1 - w / 1.8))); });
        // grinding: grit trickling from the hood
        E.grit.forEach((G, i) => { const gd = o.grind, a = gd.at ?? 0, d = gd.dur ?? 4; if (t < a || t > a + d + 0.6) { G.setAttribute("opacity", 0); return; } const per = 0.7, ph = ((t - a) / per + i / E.grit.length) % 1, u = ((i * 0.618) % 1), top = [lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)], y = top[1] + ph * ph * 0.9 * UM * s * 2; G.setAttribute("cx", q1(top[0])); G.setAttribute("cy", q1(y)); G.setAttribute("r", q2(Math.max(0.8, 0.03 * UM * s))); G.setAttribute("opacity", q3(0.8 * (1 - ph))); });
      },
      point(E, o, name, t, S) { S = S || o._stage; if (!S) return null; const Q = rgQuad(o, S), c = 1 - rgOpen(o, S, t ?? 0); if (name === "gap") return [(Q[2][0] + Q[3][0]) / 2, (Q[2][1] + Q[3][1]) / 2]; if (name === "switch") return [Q[1][0] + (Q[1][0] - Q[0][0]) * 0.12, (Q[1][1] + Q[2][1]) / 2]; return [lerp((Q[0][0] + Q[1][0]) / 2, (Q[3][0] + Q[2][0]) / 2, c), lerp((Q[0][1] + Q[1][1]) / 2, (Q[3][1] + Q[2][1]) / 2, c)]; },
    };
    // ================================================================ 7. padlock_snap — a padlock on a gate chain, hit until it springs
    // { type: "padlock_snap", x, y (the lock's body on the gate), s? (px per rig unit; default the plate's ground at `ground` or y + 60 px),
    //   ground?: y (the floor under the gate: sizes the lock and is where it lands), size? (1), hits?: [t…] (bat blows: the lock jumps on
    //   its chain, sparks, a ring), springs?: t (the shackle pops open, the lock drops and bounces on the floor, the chain slithers loose),
    //   chain?: true (a short chain loop through the gate bars), color? (brass #d9a93a), front?: true } — "you swing the bat into the gate's
    //   padlock, once, twice, and it springs": hits [t1, t2] + springs t2 (+ the bat_chop_mid strike on the same beats).
    OBJ.padlock_snap = {
      make(g, o) {
        const E = { g: el("g", {}, g) };
        E.chain = pth31(E.g, "M0,0", null, 0, { stroke: INK }); E.chainC = pth31(E.g, "M0,0", null, 0, { stroke: "#8e969c" });
        E.lock = el("g", {}, E.g); E.shackle = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.lock); E.shackleC = el("path", { fill: "none", stroke: "#c3c9ce", "stroke-linecap": "round" }, E.lock);
        E.body = el("rect", { x: -4.5, y: -4, width: 9, height: 7.5, rx: 1.4, fill: o.color || "#d9a93a", stroke: INK, "stroke-width": 0.9 }, E.lock); el("path", { d: "M0,-1.4 a1.1,1.1 0 1,0 0.01,0 Z M-0.45,-0.6 L-0.9,1.8 L0.9,1.8 L0.45,-0.6 Z", fill: "#2a2216" }, E.lock); el("path", { d: "M-3.4,-3.2 L-3.4,2.4", stroke: "#f3d27a", "stroke-width": 0.8, "stroke-linecap": "round" }, E.lock);
        E.spark = pth31(E.g, "M0,0", null, 0, { stroke: "#ffe28a", opacity: 0 }); E.star = pth31(E.g, "M0,0", "#ffffff", 0.8, { opacity: 0 });
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        if (!E.ad && o.front !== false && S.front) { E.ad = true; S.front.appendChild(E.g); }
        const gy = o.ground ?? o.y + 60, s = (o.s || scaleAt(S.plate, gy, o.x)) * 1.8 * (o.size ?? 1), sp = o.springs;
        let jx = 0, jy = 0, rot = 0, sk = 0;
        for (const h of o.hits || []) { const w = t - h; if (w >= 0 && w < 0.6) { const k = Math.exp(-w * 7); jx += Math.sin(w * 38) * 3 * k; jy += -4 * k * Math.abs(Math.sin(w * 20)); rot += Math.sin(w * 30) * 25 * k; } if (w >= 0 && w < 0.16) sk = Math.max(sk, 1 - w / 0.16); }
        let x = o.x, y = o.y, open = 0;
        if (sp != null && t >= sp) { const w = t - sp, fallH = gy - o.y, T = Math.sqrt((2 * fallH) / (9.8 * UM * s * 0.55)); open = Math.min(1, w / 0.08); if (w < T) { y = o.y + 0.5 * 9.8 * UM * s * 0.55 * w * w; x = o.x + w * 30 * s; rot += w * 540; } else { const w2 = w - T, b = Math.exp(-w2 * 6) * Math.abs(Math.sin(w2 * 14)); y = gy - b * 6 * s - 2.5 * s; x = o.x + T * 30 * s + Math.min(w2, 0.4) * 22 * s; rot = 90 + 15 * Math.exp(-w2 * 5) * Math.sin(w2 * 20); } }
        E.lock.setAttribute("transform", `translate(${q1(x + jx * s * 0.3)},${q1(y + jy * s * 0.3)}) rotate(${q1(rot)}) scale(${q3(s)})`);
        const sh = open ? "M-2.8,-3.6 L-2.8,-6 C-2.8,-10.6 3.8,-10.6 3.8,-6 L3.8,-8.6" : "M-2.8,-3.6 L-2.8,-6 C-2.8,-10.6 3.8,-10.6 3.8,-6 L3.8,-3.6";
        E.shackle.setAttribute("d", sh); E.shackle.setAttribute("stroke-width", 3); E.shackleC.setAttribute("d", sh); E.shackleC.setAttribute("stroke-width", 1.6);
        if (o.chain !== false) { const loose = sp != null && t >= sp ? Math.min(1, (t - sp) / 0.5) : 0, cx = o.x, cy = o.y - 7 * s; let d = ""; for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI * 2, rx = 9 * s, ry = 5 * s + loose * 10 * s, px = cx + Math.cos(a) * rx * (1 - 0.3 * loose), py = cy + Math.sin(a) * ry + loose * 12 * s; d += circ(px, py, 1.6 * s); } E.chain.setAttribute("d", d); E.chain.setAttribute("stroke-width", q2(1.4 * s + 1.6)); E.chainC.setAttribute("d", d); E.chainC.setAttribute("stroke-width", q2(1.4 * s)); }
        if (sk > 0) { let d = "", ds = ""; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.4, r0 = 3 * s, r1 = (7 + 9 * (1 - sk)) * s; d += `${i ? "L" : "M"}${q1(o.x + Math.cos(a) * (i % 2 ? r0 : r1))},${q1(o.y + Math.sin(a) * (i % 2 ? r0 : r1))} `; ds += `M${q1(o.x + Math.cos(a) * r1)},${q1(o.y + Math.sin(a) * r1)} L${q1(o.x + Math.cos(a) * (r1 + 6 * s))},${q1(o.y + Math.sin(a) * (r1 + 6 * s) + 3 * s)} `; } E.star.setAttribute("d", d + "Z"); E.star.setAttribute("opacity", q3(sk)); E.spark.setAttribute("d", ds); E.spark.setAttribute("stroke-width", q2(Math.max(0.8, 0.8 * s))); E.spark.setAttribute("opacity", q3(sk)); }
        else { E.star.setAttribute("opacity", 0); E.spark.setAttribute("opacity", 0); }
      },
    };
    // ---------------------------------------------------------------- mount (no-op without these types)
    function mount31C(S) {
      for (const ob of [...S.objs]) {
        const o = ob.o;
        if (o.type === "rack_fold") rfMount(S, ob);
        if (o.type === "roller_gate" && o.drop != null && o.shake !== false) { const st = S.shot.stage; st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; if (!st.fx.shake.some((q) => q._rg31 && q[0] === o.drop + 0.34)) { const sh = [o.drop + 0.34, 0.28, typeof o.slam_shake === "number" ? o.slam_shake : 4]; sh._rg31 = true; st.fx.shake.push(sh); } }
      }
    }
    HOOKS.onMount("e031_ballpark", { post: mount31C });
    Object.defineProperty(OBJ, "__c31", { value: { UM, netD, netBulge, nbGeo, bcGeo, BC, NET_INK, rfGeo, rfPose, rfTimes, rfMap, rfFinal, rtCam, rtP }, enumerable: false }); // H2-E031 pass 2B reads these (one-line export)
  }
  // ---- H2-E031 engine pass C END