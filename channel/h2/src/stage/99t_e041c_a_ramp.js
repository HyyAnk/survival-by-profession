  // ================================================================ H2-E041 ENGINE PASS C · THE RAMP (stage, 2026-12-01) — Carrick Hill's ground kit
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items (pass C)". No motion level: new object types, new step names, one new key on the old
  // tug (`barSnap`). A shot that names none of them draws exactly as before.
  //   OBJ mobile_stairs (free-standing passenger stairs, a bent tread, a stage ground for the feet) · step `stairs` (up / down it, `test`:
  //   every tread tried with the weight first, the bent one stepped over) · OBJ board_stream (the dead by the hundred walking a path, up
  //   the stairs / clawing up a soft slide, in through a door and gone) · OBJ gpu_cart (the diesel ground power unit + its cable that
  //   pulls taut and tears out) · VEH tug `barSnap` (the tow bar breaks) · step `marshal` (the wand signals: stop / come / push / wave).
  const E041C = {};
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const rnd = (s) => (hash(String(s)) % 100003) / 100003;
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const lp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], mul2 = (a, k) => [a[0] * k, a[1] * k];
    const INKC = "#141414";
    const P = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const guard = (k) => { if (OBJ[k]) throw new Error("H2 stage: E041 pass C object name taken: " + k); };
    const obOf = (S, o) => (S && S.objs ? S.objs.find((x) => x.o === o) : null);
    const byId = (S, id) => (S && S.objs ? S.objs.find((x) => x.o.id === id) : null);
    const sortOn = (S, o) => { const ob = obOf(S, o); if (!ob || ob._e41c) return ob; ob._e41c = true; ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* */ } return ob; };
    const front = (S, g) => { if (S && S.front && g.parentNode !== S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ } };
    const defs = (S) => S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg));
    const blur = (S, g, sd, id) => { try { const f = el("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs(S)); el("feGaussianBlur", { stdDeviation: sd }, f); g.setAttribute("filter", `url(#${id})`); } catch (e) { /* validator */ } };
    const uid = (id, tag) => String(id || tag).replace(/[^a-zA-Z0-9_-]/g, "") + tag;
    const pool = (E, key, g, list) => { // a pool of paths: list = [{ d, fill?, stroke?, sw?, op? }]
      const A = E[key] || (E[key] = []);
      for (let i = 0; i < list.length; i++) { const q = list[i], e = A[i] || (A[i] = P(g, {})); e.setAttribute("d", q.d); e.setAttribute("fill", q.fill || "none"); e.setAttribute("stroke", q.stroke || "none"); e.setAttribute("stroke-width", f1(q.sw ?? 0)); e.setAttribute("opacity", f3(q.op ?? 1)); }
      for (let i = list.length; i < A.length; i++) A[i].setAttribute("opacity", 0);
    };
    const circ = (c, rx, ry) => `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(-2 * rx)},0 Z`;
    const quad = (a, b, c, d) => `M${pt(a)} L${pt(b)} L${pt(c)} L${pt(d)} Z`;
    const movesAt = (o, t) => { let x = o.x, y = o.y; for (const m of o.moves || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; } return [x, y]; };
    // a point another object exposes: { obj: "<id>", pt: "<name>" } → stage px at t (a plate_piece anchor, a mobile_stairs / gpu_cart point)
    const refPt = (S, ref, t) => {
      if (Array.isArray(ref)) return ref; if (!ref || !ref.obj) return null;
      const ob = byId(S, ref.obj); if (!ob) return null; const F = OBJ[ob.o.type];
      try { if (F && F.point) { const p = F.point(ob.E, ob.o, ref.pt, t, S); if (p && Number.isFinite(p[0])) return p; } } catch (e) { /* */ }
      return ob.o.x != null ? [ob.o.x, ob.o.y] : null;
    };
    Object.assign(E041C, { refPt, byId });

    // ---------------------------------------------------------------- 1. mobile_stairs — free-standing passenger stairs
    // { type: "mobile_stairs", id, x, y (the FOOT: the middle of the first riser, on the ground), top: [x, y] (the platform's door edge = the
    //   sill), s? (figure scale at the foot; default the plate's ground there), sTop? (figure scale at the top = the scale of the ground under
    //   the door; default s — a flight that comes TOWARD the camera from a side-on hull is bigger at its foot), base? (y of the ground under
    //   the platform: where its legs stand; default y), w? (m, 1.5: the treads' width), wdir? ([dx, dy]: the screen direction of that width;
    //   default: across a flight seen in profile = a little depth offset, level for a flight coming at the camera), platform? (m, 1.3),
    //   steps? (n; default the rise / 0.19 m), bent?: k | [k…] (0-based from the bottom: that tread hangs bent), color? ("#e7e4dc"), trim?
    //   ("#d9772b"), frame? ("#4a4f55"), rail? ("#c9ced2"), moves?: [{ at, dur, to: [x, y] }] (rolled along: the whole thing shifts), z? }
    // The feet: the mount registers a stage ground `<id>` (the flight: `line` + `steps`, so motion-6 feet stand on the treads) and
    // `<id>:top` (the platform). Points: `foot`, `top`, `head` (the top of the flight), `tread:<k>`.
    guard("mobile_stairs");
    function msGeo(o, S, t) {
      const pl = S ? S.plate : null, p0 = movesAt(o, t ?? 0), sh = [p0[0] - o.x, p0[1] - o.y];
      const F = [o.x + sh[0], o.y + sh[1]], T = [o.top[0] + sh[0], o.top[1] + sh[1]], dir = T[0] >= F[0] ? 1 : -1;
      const s0 = o.s || scaleAt(pl, o.y, o.x), s1 = o.sTop || s0, U0 = (s0 * 100) / 1.8, U1 = (s1 * 100) / 1.8, base = (o.base ?? o.y) + sh[1];
      const side = Math.abs(T[0] - F[0]) > 0.6 * Math.abs(T[1] - F[1]); // seen in profile
      const Lp = (o.platform ?? 1.3) * U1, vx = T[0] - F[0], vy = T[1] - F[1], L = Math.hypot(vx, vy) || 1;
      // the platform runs on toward the door: level in profile, along the flight's screen direction (shortened) when it comes at the camera
      const H = side ? [T[0] - dir * Lp, T[1]] : [T[0] - (vx / L) * Lp * 0.5, T[1] - (vy / L) * Lp * 0.5 + 0.0001];
      let wd = o.wdir || (side ? [0.5, -0.3] : [1, 0]); { const l = Math.hypot(wd[0], wd[1]) || 1; wd = [wd[0] / l, wd[1] / l]; }
      const wm = (o.w ?? 1.5) * (side && !o.wdir ? 0.42 : 1), W0 = mul2(wd, wm * U0), W1 = mul2(wd, wm * U1);
      const riseM = side ? (F[1] - H[1]) / U0 : (o.h ?? Math.max(1, (base - T[1]) / U1));
      const n = Math.max(3, Math.round(o.steps ?? riseM / 0.19));
      const bent = o.bent == null ? [] : Array.isArray(o.bent) ? o.bent : [o.bent];
      const cen = (u) => lp(F, H, u), Wat = (u) => lp(W0, W1, u), sAt = (u) => lerp(s0, s1, u), Uat = (u) => lerp(U0, U1, u);
      const tread = (k) => { const a = cen(k / n), b = cen((k + 1) / n); return [(a[0] + b[0]) / 2, b[1]]; };
      return { F, T, H, dir, s0, s1, U0, U1, base, side, n, bent, cen, Wat, sAt, Uat, tread, wd };
    }
    OBJ.mobile_stairs = {
      make(g, o, id) { const E = { uid: uid(id || o.id, "ms"), G: el("g", {}, g), back: null, layers: [] }; E.sh = el("g", {}, E.G); E.bk = el("g", {}, E.G); E.fr = el("g", {}, null); E.L = { g: E.fr, z: 0 }; E.layers.push(E.L); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; sortOn(S, o); const G = msGeo(o, S, t), n = G.n;
        E.G.setAttribute("opacity", on ? 1 : 0); E.fr.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        hid(o, "_z", o.z ?? Math.max(G.base, G.side ? G.F[1] : G.base) - 1 + (G.side ? 0 : 1)); E.L.z = (o.z ?? G.F[1]) + 1.5;
        const col = o.color || "#e7e4dc", trim = o.trim || "#d9772b", fr = o.frame || "#4a4f55", rl = o.rail || "#c9ced2";
        const lw = Math.max(1.1, 2.2 * G.s0), bk = [], fw = [];
        const A = (u) => add2(G.cen(u), mul2(G.Wat(u), -0.5)), B = (u) => add2(G.cen(u), mul2(G.Wat(u), 0.5)); // the two stringers (A = near in profile)
        const nearA = G.wd[1] < -0.05 || (G.side && !o.wdir); // in profile side A (offset down) is the near one
        const Wt = G.Wat(1), TA = add2(G.T, mul2(Wt, -0.5)), TB = add2(G.T, mul2(Wt, 0.5)), HA = A(1), HB = B(1);
        const presses = o._press41 || [];
        const sagOf = (k) => { let s = G.bent.includes(k) ? 1 : 0; for (const q of presses) if (q.k === k && t >= q.t) { const u = t - q.t; s += q.amp * Math.sin(Math.min(1, u / q.dur) * Math.PI) + (q.spring ? 0.25 * q.amp * Math.sin(u * 26) * Math.exp(-u * 5) : 0); } return s; };
        // --- the truck under it: a soft ground shadow, the far side first (lighter, thinner), then the near side
        const near = nearA ? fw : bk, gA = [HA[0], G.base + (HA[1] - G.H[1])], gB = [HB[0], G.base + (HB[1] - G.H[1])], gTA = [TA[0], G.base + (TA[1] - G.T[1])], gTB = [TB[0], G.base + (TB[1] - G.T[1])];
        const fA = A(0), fB = B(0), U0 = G.U0, U1 = G.U1, up = (p, m, U) => [p[0], p[1] - m * U];
        const tube = (list, a, b, w, c, hi) => { const d = `M${pt(a)} L${pt(b)}`; list.push({ d, stroke: INKC, sw: w + lw * 1.5 }, { d, stroke: c, sw: w }); if (hi !== false) list.push({ d: `M${pt([a[0] - w * 0.2, a[1] - w * 0.2])} L${pt([b[0] - w * 0.2, b[1] - w * 0.2])}`, stroke: shadeHex(c, 1.5), sw: Math.max(0.6, w * 0.22), op: 0.55 }); };
        { const c = lp(lp(fA, gTA, 0.5), lp(fB, gTB, 0.5), 0.5), rx = Math.hypot(gTA[0] - fA[0], gTA[1] - fA[1]) * 0.56 + 0.5 * U0, ry = Math.max(0.16 * U0, Math.abs(fB[1] - fA[1]) * 0.8 + 0.14 * U0); if (!E.shB) { E.shB = true; blur(S, E.sh, 7 * G.s0, E.uid + "sh"); } pool(E, "ps", E.sh, [{ d: circ([c[0], G.side ? Math.max(fA[1], gA[1], gTA[1]) + 0.03 * U0 : (fA[1] + gA[1]) / 2], G.side ? rx : Math.abs(fB[0] - fA[0]) * 0.62, G.side ? ry : Math.abs(fA[1] - gA[1]) * 0.5 + 0.1 * U0), fill: "#0b0d10", op: 0.22 }]); }
        const frF = shadeHex(fr, 1.25), chs = o.chassis || "#2f343a";
        // far side: its legs, its chassis rail, its wheels
        tube(bk, HB, up(gB, 0.3, U1), 0.07 * U1, frF, false); tube(bk, TB, up(gTB, 0.3, U1), 0.07 * U1, frF, false);
        tube(bk, up(fB, 0.3, U0), up(gB, 0.3, U1), 0.2 * U1, shadeHex(chs, 1.25), false); tube(bk, up(gB, 0.3, U1), up(gTB, 0.3, U1), 0.2 * U1, shadeHex(chs, 1.25), false);
        for (const u of [0.2, 0.9]) { const c = lp(fB, gB, u), r = 0.26 * G.Uat(u * 0.4); bk.push({ d: circ([c[0], c[1] - r], r * (G.side ? 1 : 0.55), r), fill: "#131416", stroke: INKC, sw: lw * 0.8 }); }
        // near side: legs + cross brace under the platform, the long strut under the flight, the chassis beam, the wheels
        const cA0 = up(lp(fA, gA, 0.08), 0.3, U0), cA1 = up(gA, 0.3, U1), cA2 = up(gTA, 0.3, U1), midA = A(0.5), midB = [midA[0], midA[1] + 0.3 * U0];
        tube(near, HA, cA1, 0.085 * U1, fr); tube(near, TA, cA2, 0.085 * U1, fr);
        if (G.side) { tube(near, [HA[0], HA[1] + 0.25 * U1], cA2, 0.05 * U1, fr, false); tube(near, [TA[0], TA[1] + 0.25 * U1], cA1, 0.05 * U1, fr, false); }
        tube(near, midB, lp(cA0, cA1, 0.42), 0.06 * U0, fr, false); tube(near, midB, cA1, 0.06 * U0, fr, false);
        tube(near, cA0, cA1, 0.24 * U0, chs); tube(near, cA1, cA2, 0.24 * U1, chs);
        for (const u of [0.2, 0.9]) { const c = lp(fA, gA, u), r = 0.29 * G.Uat(u * 0.4), cc = [c[0], c[1] - r], k = G.side ? 1 : 0.55; near.push({ d: circ(cc, r * k, r), fill: "#1c1e20", stroke: INKC, sw: lw }, { d: circ(cc, r * 0.5 * k, r * 0.5), fill: "#8d949a", stroke: INKC, sw: lw * 0.5 }, { d: circ(cc, r * 0.14 * k, r * 0.14), fill: "#2b2f33" }); }
        if (G.side) tube(near, cA0, [cA0[0] - G.dir * 0.7 * U0, fA[1] - 0.06 * U0], 0.06 * U0, "#c8322a", false); // the tow bar, dropped
        // --- the flight: risers + treads between the stringers, the bent one hanging
        const bentP = [];
        for (let k = 0; k < n; k++) {
          const u0 = k / n, u1 = (k + 1) / n, a0 = A(u0), b0 = B(u0), a1 = A(u1), b1 = B(u1), sg = sagOf(k), dy = sg * 0.11 * G.Uat(u0);
          const ta0 = [a0[0], a1[1]], tb0 = [b0[0], b1[1]]; // riser top = the tread's height at the riser
          if (G.side && sg > 0.3) { bk.push({ d: quad(a0, b0, tb0, ta0), fill: shadeHex(col, 0.66), stroke: INKC, sw: lw * 0.6 }); const tA1 = [a1[0], a1[1]], tB1 = [b1[0], b1[1]]; bk.push({ d: quad(ta0, tb0, tB1, tA1), fill: "#15181c", op: 0.85 }); const an = (26 + 18 * (sg - 1)) * D2R, L2 = Math.abs(a1[0] - a0[0]), e = [ta0[0] + G.dir * Math.cos(an) * L2, ta0[1] + Math.sin(an) * L2], off = G.Wat(u0); bentP.push({ d: quad(ta0, add2(ta0, off), add2(e, off), e), fill: "#767c81", stroke: INKC, sw: lw * 0.9 }, { d: `M${pt(lp(ta0, e, 0.35))} L${pt(add2(lp(ta0, e, 0.5), mul2(off, 0.7)))}`, stroke: "#2b2f33", sw: lw * 0.6 }); }
          else if (G.side) { // profile: riser up at x(u0), tread forward to x(u1)
            bk.push({ d: quad(a0, b0, tb0, ta0), fill: shadeHex(col, 0.66), stroke: INKC, sw: lw * 0.6 });
            const tA1 = [a1[0], a1[1] + dy * 1.7], tB1 = [b1[0], b1[1] + dy * 0.5], tA0 = [ta0[0], ta0[1] + dy * 0.9], tB0 = [tb0[0], tb0[1] + dy * 0.2];
            bk.push({ d: quad(tA0, tB0, tB1, tA1), fill: sg > 0.3 ? shadeHex(col, 0.78) : shadeHex(col, 1.04), stroke: INKC, sw: lw * 0.7 });
          } else { // coming at the camera: each tread = a band across, its riser's face under it
            const yT = a1[1], rA = [a0[0], yT], rB = [b0[0], yT], sagM = [(a0[0] + b0[0]) / 2 + (rnd(o.id + "b" + k) - 0.5) * 6, a0[1] + dy * 2.2];
            const face = sg > 0.3 ? `M${pt(rA)} L${pt(rB)} L${pt(b0)} Q${pt(sagM)} ${pt(a0)} Z` : quad(rA, rB, b0, a0);
            bk.push({ d: face, fill: shadeHex(col, sg > 0.3 ? 0.56 : 0.7 + 0.08 * (k % 2)), stroke: INKC, sw: lw * 0.7 });
            bk.push({ d: quad(rA, rB, b1, a1), fill: shadeHex(col, 1.04), stroke: INKC, sw: lw * 0.6 });
            if (sg > 0.3) bk.push({ d: `M${pt(a0)} Q${pt(sagM)} ${pt(b0)}`, stroke: INKC, sw: lw * 1.1 }, { d: `M${pt(lp(rA, rB, 0.3))} L${pt(lp(a0, sagM, 0.6))}`, stroke: INKC, sw: lw * 0.5, op: 0.7 });
          }
        }
        // --- the stringers: a deep painted band under the treads' ends with the trim stripe, a shadow edge, a little dirt
        const strg = (a, b, list, k, U, dirt) => { const th = 0.42 * U0, th1 = th * (G.s1 / G.s0), a2 = [a[0], a[1] + th], b2 = [b[0], b[1] + th1];
          const cut = (f) => { const p0 = lp(a, a2, f), p1 = lp(b, b2, f), den = p0[1] - p1[1]; return den > 1 && p0[1] > a[1] ? lp(p0, p1, clamp((p0[1] - a[1]) / den, 0, 1)) : p0; }; // the foot is cut off level with the ground
          list.push({ d: quad(a, b, b2, cut(1)), fill: shadeHex(col, k), stroke: INKC, sw: lw }, { d: `M${pt(cut(0.42))} L${pt(lp(b, b2, 0.42))}`, stroke: trim, sw: th * 0.2 }, { d: `M${pt(cut(0.86))} L${pt(lp(b, b2, 0.86))}`, stroke: shadeHex(col, k * 0.72), sw: th * 0.14 });
          if (dirt) for (let i = 0; i < 7; i++) { const u = 0.06 + 0.88 * rnd(o.id + "dr" + i), p = lp(a, b, u), h = th * (0.4 + 0.6 * rnd(o.id + "dh" + i)) * lerp(1, G.s1 / G.s0, u); list.push({ d: `M${pt([p[0], p[1] + th * 0.1])} L${pt([p[0] - 1, p[1] + h])}`, stroke: "#5b5348", sw: lw * (0.6 + rnd(o.id + "dw" + i)), op: 0.22 }); } };
        strg(B(0), HB, bk, 0.8); for (const q of bentP) bk.push(q); strg(A(0), HA, near, 1, U0, true);
        // --- the platform + its skirt
        bk.push({ d: quad(HA, HB, TB, TA), fill: shadeHex(col, 0.95), stroke: INKC, sw: lw });
        { const th = 0.3 * U1; near.push({ d: quad(HA, TA, [TA[0], TA[1] + th], [HA[0], HA[1] + th]), fill: shadeHex(col, 0.84), stroke: INKC, sw: lw * 0.8 }, { d: `M${pt([HA[0], HA[1] + th * 0.5])} L${pt([TA[0], TA[1] + th * 0.5])}`, stroke: trim, sw: th * 0.22 }); }
        // --- the rails: the far one only a top rail on a few posts (pale), the near one posts + top + knee rail
        const railOn = (edge, tEnd, list, far) => {
          let posts = "", top = "", mid = ""; const N = Math.max(3, Math.round((Math.hypot(G.H[0] - G.F[0], G.H[1] - G.F[1]) / U0) / (far ? 1.5 : 1.1))), c = far ? shadeHex(rl, 0.8) : rl;
          for (let i = 0; i <= N; i++) { const u = i / N, p = edge(u), h = 1.02 * G.Uat(u), q = [p[0], p[1] - h], m = [p[0], p[1] - h * 0.5]; posts += `M${pt(p)} L${pt(q)} `; top += (i ? "L" : "M") + pt(q) + " "; mid += (i ? "L" : "M") + pt(m) + " "; }
          const h1 = 1.02 * U1; posts += `M${pt(tEnd)} L${pt([tEnd[0], tEnd[1] - h1])} `; top += `L${pt([tEnd[0], tEnd[1] - h1])} `; mid += `L${pt([tEnd[0], tEnd[1] - h1 * 0.5])} `;
          const w = (far ? 0.8 : 1.25) * lw;
          list.push({ d: posts, stroke: INKC, sw: w * 1.7 }, { d: posts, stroke: c, sw: w * 0.8 }, { d: top, stroke: INKC, sw: w * 2.3 }, { d: top, stroke: c, sw: w * 1.2 });
          if (!far) list.push({ d: mid, stroke: INKC, sw: w * 1.5 }, { d: mid, stroke: shadeHex(c, 0.92), sw: w * 0.7 });
        };
        railOn(B, TB, bk, G.side); railOn(A, TA, near, false);
        pool(E, "pb", E.bk, bk); pool(E, "pf", E.fr, fw);
      },
      point(E, o, name, t, S) { const G = msGeo(o, S || o._stage, t ?? 0); if (name === "top") return G.T; if (name === "head") return G.H; const m = /^tread:(\d+)$/.exec(String(name || "")); return m ? G.tread(+m[1]) : G.F; },
      geo: msGeo,
    };

    // ---------------------------------------------------------------- 2. board_stream — the dead walk a path in single file and are gone
    // { type: "board_stream", id, path: [ [x, y] | [x, y, s] | { stairs: "<mobile_stairs id>" } | { ramp: [[x, y, s?], [x, y, s?]] (a soft
    //   slide / a bank they claw up on all fours, some slipping back) } … ] (ground points in walking order; the scale between two points
    //   blends; a point without `s` takes the plate's ground scale there), into?: false (default true: the last point is a doorway — they
    //   go in and are gone), n? (how many set off in all, 40), at? (the first sets off, 0), gap? (s between them, 0.9), jitter? (0.35),
    //   speed? (m/s on the flat, 1.0), stairSpeed? (0.6), rampSpeed? (0.4), slip? (0..1, 0.5: how many slide back on a ramp), spread?
    //   (px at scale 1: sideways scatter on the flat, 14), mix? ("street") | who?: ["<variant>" …], seed?, max? (figures on screen at
    //   once, 60), spacing? (m between two bodies on the stairs / the ramp, 0.8 — the rest queue at its foot, shuffling up; or  s), until?: t (nobody sets off after it) }
    // Members are drawn like crowd members (W01 dead, shamble) and sorted with the actors by their feet. `H2Stage.E041C.boarded(S, id, t)`
    // = how many are in by t (the windows of a `plate_piece` fill by it: lights.heads.stream).
    guard("board_stream");
    function bsPlan(o, S) {
      if (o._bs41 && o._bs41.S === S) return o._bs41;
      const pl = S.plate, segs = [], U = (s) => (s * 100) / 1.8; let prev = null;
      const push = (a, b, kind, extra) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.5) return; const sAvg = (a[2] + b[2]) / 2, v = (kind === "stair" ? o.stairSpeed ?? 0.6 : kind === "ramp" ? o.rampSpeed ?? 0.4 : o.speed ?? 1.0) * U(sAvg) * (kind === "flat" ? 1 : Math.max(0.35, len / Math.max(1, (extra && extra.runPx) || len))); segs.push({ a, b, kind, len, dur: len / Math.max(1, v), ...(extra || {}) }); };
      const P3 = (p) => [p[0], p[1], p[2] ?? scaleAt(pl, p[1], p[0])];
      for (const q of o.path || []) {
        if (Array.isArray(q)) { const p = P3(q); if (prev) push(prev, p, "flat"); prev = p; continue; }
        if (q && q.stairs) { const ob = byId(S, q.stairs); if (!ob || ob.o.type !== "mobile_stairs") continue; const G = msGeo(ob.o, S, 0), a = [G.F[0], G.F[1], G.s0], h = [G.H[0], G.H[1], G.s1], tp = [G.T[0], G.T[1], G.s1];
          if (prev) push(prev, a, "flat"); push(a, h, "stair", { n: G.n, bent: G.bent, runPx: G.n * 0.3 * G.U0, zMin: (ob.o.z ?? G.F[1]) + 0.5 }); push(h, tp, "flat", { zMin: (ob.o.z ?? G.F[1]) + 0.5 }); prev = tp; continue; }
        if (q && q.ramp) { const a = P3(q.ramp[0]), b = P3(q.ramp[1]); if (prev) push(prev, a, "flat"); push(a, b, "ramp", { zMin: Math.max(a[1], b[1]) + 0.5 }); prev = b; continue; }
      }
      let T = 0; for (const s of segs) { s.t0 = T; T += s.dur; }
      const gap = o.gap ?? 0.9, n = o.n ?? 40, K = Math.min(o.max ?? 60, n);
      // the bottleneck: the first stair / ramp takes one body every `headway` s; whoever gets there sooner waits in a queue at its foot
      const bi = segs.findIndex((q) => q.kind !== "flat"), Tb = bi < 0 ? null : segs[bi].t0, bs = bi < 0 ? null : segs[bi];
      const hw = bs ? o.headway ?? (o.spacing ?? 0.8) / Math.max(0.05, (bs.len / bs.dur) / (((bs.a[2] + bs.b[2]) / 2) * 100 / 1.8)) : 0;
      const t0 = [], dep = []; for (let i = 0; i < n; i++) { let a = (o.at ?? 0) + i * gap + (rnd((o.seed ?? 0) + ":j" + i) - 0.5) * gap * (o.jitter ?? 0.35); if (i && a < t0[i - 1] + 0.05) a = t0[i - 1] + 0.05; t0.push(a); dep.push(bs ? Math.max(a + Tb, i ? dep[i - 1] + hw : -1e9) : a); }
      let stop = null; if (o.into === false) { const per = (o.pack ?? 0.55) / Math.max(0.05, o.speed ?? 1.0); stop = []; for (let i = 0; i < n; i++) stop.push(Math.max(Math.min(T, 0.6), T - i * per)); }
      return hid(o, "_bs41", { S, segs, T, gap, K: o.into === false ? Math.max(K, Math.min(n, o.max ?? 400)) : K, Tb, t0, dep, n, q: o.queue ?? 0.5, stop });
    }
    // member i at stage time t → its time along the path (null = not there), and whether it stands waiting
    // `into: false` (a cabin aisle filling): nobody leaves the path's end — member i stops `pack` m (0.55) short of the one before it,
    // the k-th to arrive k × pack back from the end (the aisle packs from the far end toward the way in) and stands there swaying
    const bsTau = (Pn, i, t) => { const r = bsTau0(Pn, i, t, !!Pn.stop); if (!Pn.stop || !r) return r; return r.tau >= Pn.stop[i] ? { tau: Pn.stop[i], wait: true, packed: true } : r; };
    const bsTau0 = (Pn, i, t, keep) => { const T = keep ? Infinity : Pn.T, a = Pn.t0[i]; if (t < a) return null; if (Pn.Tb == null) return t - a >= T ? null : { tau: t - a, wait: false }; const d = Pn.dep[i]; if (t >= d) { const tau = Pn.Tb + (t - d); return tau >= T ? null : { tau, wait: false }; } const free = t - a, held = Pn.Tb - (d - t) * Pn.q; return held < free ? { tau: Math.max(0, held), wait: true } : { tau: free, wait: false }; };
    const bsEnd = (Pn, i) => (Pn.Tb == null ? Pn.t0[i] + Pn.T : Pn.dep[i] + Pn.T - Pn.Tb);
    E041C.boarded = (S, id, t) => { const ob = byId(S, id); if (!ob || ob.o.type !== "board_stream") return 0; const o = ob.o, Pn = bsPlan(o, S); let c = 0; for (let i = 0; i < Pn.n; i++) { if (o.until != null && Pn.t0[i] > o.until) break; if (t >= bsEnd(Pn, i)) c++; else break; } return c; };
    OBJ.board_stream = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), layers: [], figs: null, id }; return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; sortOn(S, o); const Pn = bsPlan(o, S), n = o.n ?? 40;
        if (!E.figs) {
          const world = data().world || {}, cast = data().cast, mix = o.who || (world.crowd_mix && world.crowd_mix[o.mix || "street"]) || Object.keys(world.variants || {});
          E.figs = []; for (let k = 0; k < Pn.K; k++) { const v = mix[Math.floor(rnd((o.seed ?? 0) + ":v" + k) * mix.length) % mix.length]; let F = null; try { F = figure(null, resolve(cast, v, world, 4100 + (o.seed ?? 0) * 100 + k), { tag: `:bs:${E.id}:${k}` }); } catch (e) { F = null; } if (!F) continue; const L = { g: F.g, z: 0 }; E.layers.push(L); E.figs.push({ F, L }); }
        }
        const K = E.figs.length; if (!K) return; const used = new Array(K).fill(false);
        hid(o, "_z", -1e6 + 3);
        if (on) for (let i = 0; i < n; i++) {
          if (o.until != null && Pn.t0[i] > o.until) break; if (t < Pn.t0[i]) break; const TT = bsTau(Pn, i, t); if (!TT) continue; const tau = TT.tau;
          const slot = i % K; if (used[slot]) continue; used[slot] = true;
          const sg = Pn.segs.find((s) => tau < s.t0 + s.dur) || Pn.segs[Pn.segs.length - 1], ph = rnd((o.seed ?? 0) + ":p" + i) * 6;
          let u = clamp((tau - sg.t0) / sg.dur, 0, 1), x, y, pose, lean = 0;
          const sc = lerp(sg.a[2], sg.b[2], u), face = sg.b[0] >= sg.a[0] ? 1 : -1;
          if (sg.kind === "stair") {
            const nn = sg.n, w = u * nn, k = Math.min(nn - 1, Math.floor(w)), fr = w - k, over = sg.bent.includes(k); // a member drags a foot through the bent tread: a stumble
            y = sg.a[1] + ((sg.b[1] - sg.a[1]) * (k + sm((fr - 0.3) / 0.7))) / nn; x = sg.a[0] + (sg.b[0] - sg.a[0]) * u;
            pose = CYCLE.z_stair(w / 2 + ph); if (over) pose = { ...pose, lean: (pose.lean || 0) + 14 * Math.sin(fr * Math.PI), ht: (pose.ht || 0) + 10 * Math.sin(fr * Math.PI) };
            if (Math.abs(sg.b[0] - sg.a[0]) < 0.6 * Math.abs(sg.b[1] - sg.a[1])) pose = { ...POSE.z_back(), bob: 3 * Math.abs(Math.sin(w * Math.PI)), sway: 5 * Math.sin(w * Math.PI + ph), arms: [{ a: 30 + 8 * Math.sin(w * Math.PI), e: -14 }, { a: 30 - 8 * Math.sin(w * Math.PI), e: -14 }] }; // going up into the picture: from behind
          } else if (sg.kind === "ramp") {
            const slips = rnd((o.seed ?? 0) + ":s" + i) < (o.slip ?? 0.5), om = 1.3 + rnd((o.seed ?? 0) + ":o" + i);
            if (slips) u = clamp(u - 0.16 * Math.pow(Math.max(0, Math.sin(tau * om + ph)), 6) * (1 - u), 0, 1); // a slip back, less near the top
            x = lerp(sg.a[0], sg.b[0], u); y = lerp(sg.a[1], sg.b[1], u);
            const sl = Math.atan2(sg.a[1] - sg.b[1], Math.abs(sg.b[0] - sg.a[0])) / D2R, c = Math.sin(tau * 5.2 + ph), c2 = Math.cos(tau * 5.2 + ph);
            pose = { lean: clamp(88 - sl, 30, 70), bob: 8, ht: -clamp(60 - sl, 0, 50), legs: [{ a: 50 + 24 * c, k: 70 + 26 * c }, { a: 50 - 24 * c, k: 70 - 26 * c }], arms: [{ a: 118 + 22 * c2, e: -10 - 10 * c2 }, { a: 118 - 22 * c2, e: -10 + 10 * c2 }] };
          } else {
            x = lerp(sg.a[0], sg.b[0], u); y = lerp(sg.a[1], sg.b[1], u);
            const off = (rnd((o.seed ?? 0) + ":y" + i) - 0.5) * (o.spread ?? 14) * sc * (sg.zMin != null ? 0 : 1); y += off; x += off * 0.6;
            const depthy = Math.abs(sg.b[1] - sg.a[1]) > 1.5 * Math.abs(sg.b[0] - sg.a[0]) && Math.abs(sg.b[1] - sg.a[1]) > 30;
            pose = depthy && sg.b[1] < sg.a[1] ? { ...POSE.z_back(), sway: 4 * Math.sin(tau * 3 + ph), bob: 1.5 * Math.abs(Math.sin(tau * 3 + ph)) } : TT.wait ? (() => { const q = POSE.z_stand(), w = Math.sin(t * 1.7 + ph * 3); return { ...q, sway: 2.6 * w, ht: 7 + 3 * Math.sin(t * 0.9 + ph), arms: [{ a: 74 + 6 * w, e: -8 }, { a: 68 - 6 * w, e: -12 }] }; })() : CYCLE.shamble((sg.t0 + u * sg.dur) * 0.9 + ph);
          }
          const R = E.figs[slot], last = Pn.T - tau, alpha = o.into === false ? 1 : clamp(last / 0.3, 0, 1) * clamp(tau / 0.25, 0, 1);
          try { draw(R.F, { x, y, s: sc, face, joints: joints(pose), expr: "zombie", t: t + i * 0.37, alpha, noShadow: sg.kind !== "flat" || sg.zMin != null }); } catch (e) { /* */ }
          R.F.g.setAttribute("opacity", f3(alpha)); R.L.z = Math.max(y, sg.zMin ?? -1e9) + i * 1e-4; R.L.px = x; R.L.py = y;
        }
        for (let k = 0; k < K; k++) if (!used[k]) { E.figs[k].F.g.setAttribute("opacity", 0); E.figs[k].L.z = -1e6; }
      },
    };

    // ---------------------------------------------------------------- 3. gpu_cart — the diesel ground power unit + its cable
    // { type: "gpu_cart", id, x, y (the ground under its middle), s? (figure scale there), face? (1: the tow bar on the +x end), color?
    //   ("#f2c230"), run?: true | [[t0, t1]] (the diesel: a shake, exhaust puffs off the stack, the panel lamp green), moves?: [{ at, dur, to:
    //   [x, y], ease? }] (dragged / towed: the wheels turn), bar?: [[t, 0..1]] (the tow bar: 0 dropped on the ground, 1 held up — when an
    //   actor drags it: `grip: { obj: "<id>" }` puts his hand on its end), cable?: { to: [x, y] | { obj: "<plate_piece id>", pt: "<anchor>" }
    //   (the socket), plug?: t (plugged in from t — default from the start; before it the cable lies coiled on the cart), len? (m, 9: how
    //   much cable there is), tear?: t | false (default: by itself, the moment the socket is further away than `len`), color? ("#1b1c1e") } }
    // — a small yellow cart on four little wheels: louvred engine cover, a control panel with a lamp, an exhaust stack, a cable hook.
    // The cable sags to the ground while there is slack, lifts and straightens as the socket moves off, quivers taut, and TEARS OUT: the
    // plug whips back in an arc with a spark at the socket and falls on the grass. `H2Stage.E041C.tearAt(S, "<id>")` = that moment
    // (a `plate_piece` `lights.off: { cart: "<id>" }` goes dark on it).
    guard("gpu_cart");
    const gcS = (o, S, y) => o.s || scaleAt(S ? S.plate : null, y ?? o.y, o.x);
    function gcPort(o, S, t) { const p = movesAt(o, t), s = gcS(o, S, p[1]), f = o.face === -1 ? -1 : 1; return [p[0] - f * 52 * s, p[1] - 30 * s]; }
    function gcTear(o, S) {
      if (o._tear41 !== undefined && o._tearS === S) return o._tear41;
      hid(o, "_tearS", S); const C = o.cable; if (!C) return hid(o, "_tear41", null);
      if (typeof C.tear === "number") return hid(o, "_tear41", C.tear); if (C.tear === false) return hid(o, "_tear41", null);
      const U = (gcS(o, S) * 100) / 1.8, len = (C.len ?? 9) * U, dur = S.shotDur || 30; hid(o, "_tear41", null);
      for (let t = Math.max(0, C.plug ?? 0); t <= dur + 1e-6; t += 1 / 30) { const a = gcPort(o, S, t), b = refPt(S, C.to, t); if (b && Math.hypot(b[0] - a[0], b[1] - a[1]) > len) return hid(o, "_tear41", Math.round(t * 30) / 30); }
      return null;
    }
    E041C.tearAt = (S, id) => { const ob = byId(S, id); return ob && ob.o.type === "gpu_cart" ? gcTear(ob.o, S) : null; };
    OBJ.gpu_cart = {
      make(g, o, id) { const E = { uid: uid(id || o.id, "gc"), G: el("g", {}, g), layers: [] }; E.cb = el("g", {}, null); E.L = { g: E.cb, z: 0 }; E.layers.push(E.L); E.body = el("g", {}, E.G); E.fx = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; sortOn(S, o); E.G.setAttribute("opacity", on ? 1 : 0); E.cb.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const p = movesAt(o, t), s = gcS(o, S, p[1]), f = o.face === -1 ? -1 : 1, run = o.run === true || (Array.isArray(o.run) && o.run.some(([a, b]) => t >= a && t < (b ?? 1e9)));
        const vib = run ? 0.6 * s * Math.sin(t * 61) : 0, col = o.color || "#f2c230", lw = Math.max(1, 2.1 * s);
        hid(o, "_z", o.z ?? p[1]); E.L.z = (o.z ?? p[1]) + 0.6;
        const X = (x, y) => [p[0] + f * x * s, p[1] + y * s + vib], L = [];
        const pp = (pts) => "M" + pts.map((q) => pt(X(q[0], q[1]))).join("L") + "Z";
        // travel → the wheels turn
        const p0 = movesAt(o, 0), roll = (Math.hypot(p[0] - p0[0], p[1] - p0[1]) / Math.max(1, 9 * s)) * (p[0] >= p0[0] ? 1 : -1);
        // far side wheels (a hint of depth), the chassis, the body
        for (const wx of [-34, 38]) L.push({ d: circ(X(wx + 5, -11), 9.5 * s), fill: "#131416", stroke: INKC, sw: lw * 0.8 });
        L.push({ d: pp([[-60, -17], [62, -17], [62, -11], [-60, -11]]), fill: "#2b2f33", stroke: INKC, sw: lw });
        L.push({ d: pp([[-56, -17], [-56, -60], [-50, -66], [40, -66], [58, -52], [58, -17]]), fill: col, stroke: INKC, sw: lw * 1.15 });
        L.push({ d: pp([[-56, -60], [-50, -66], [40, -66], [58, -52], [50, -52], [36, -61], [-49, -61], [-52, -57]]), fill: shadeHex(col, 1.12) }); // the top's light edge
        L.push({ d: pp([[-56, -17], [-56, -30], [58, -30], [58, -17]]), fill: shadeHex(col, 0.82) }); // a darker skirt
        L.push({ d: pp([[-56, -30], [58, -30], [58, -27], [-56, -27]]), fill: "#1d1e20", op: 0.85 }); // the black band
        // louvres (the engine cover), the control panel with its lamp, the cable hook + the coiled cable
        let lv = ""; for (let i = 0; i < 6; i++) { const y = -57 + i * 4.4; lv += `M${pt(X(-48, y))} L${pt(X(-12, y))} `; }
        L.push({ d: pp([[-51, -60], [-9, -60], [-9, -33], [-51, -33]]), fill: shadeHex(col, 0.9), stroke: INKC, sw: lw * 0.6 }, { d: lv, stroke: INKC, sw: lw * 0.7 });
        L.push({ d: pp([[-3, -59], [30, -59], [30, -37], [-3, -37]]), fill: "#30343a", stroke: INKC, sw: lw * 0.7 });
        L.push({ d: circ(X(4, -52), 2.6 * s), fill: run ? "#7dff8e" : "#3d5a41", stroke: INKC, sw: lw * 0.4 }, { d: circ(X(12, -52), 2.2 * s), fill: "#c8322a", stroke: INKC, sw: lw * 0.4 });
        L.push({ d: pp([[2, -46], [26, -46], [26, -41], [2, -41]]), fill: "#9aa3a8", stroke: INKC, sw: lw * 0.4 }, { d: `M${pt(X(6, -43.5))} L${pt(X(10 + (run ? 9 + 2 * Math.sin(t * 9) : 0), -43.5))}`, stroke: "#c8322a", sw: lw * 0.7 });
        if (run) L.push({ d: circ(X(4, -52), 7 * s), fill: "#7dff8e", op: 0.22 });
        // the exhaust stack + its flap
        L.push({ d: pp([[-40, -66], [-40, -84], [-33, -84], [-33, -66]]), fill: "#4a4f55", stroke: INKC, sw: lw * 0.8 }, { d: `M${pt(X(-41, -84))} L${pt(X(-30, -84 - (run ? 5 + 2 * Math.sin(t * 23) : 0)))}`, stroke: INKC, sw: lw * 1.1 });
        // near wheels (they turn)
        for (const wx of [-34, 38]) { const c = X(wx, -9), r = 10.5 * s, a = roll + wx; L.push({ d: circ(c, r), fill: "#1c1e20", stroke: INKC, sw: lw }, { d: circ(c, r * 0.48), fill: "#8d949a", stroke: INKC, sw: lw * 0.5 }, { d: `M${pt([c[0] + Math.cos(a) * r * 0.45, c[1] + Math.sin(a) * r * 0.45])} L${pt([c[0] - Math.cos(a) * r * 0.45, c[1] - Math.sin(a) * r * 0.45])}`, stroke: INKC, sw: lw * 0.5 }); }
        // the tow bar: hinged at the front axle, dropped on the ground or held up
        { const up = clamp(kv(o.bar, t, 0), 0, 1), a = lerp(8, -34, up) * D2R, hx = 60, hy = -14, tx = hx + 46 * Math.cos(a), ty = hy + 46 * Math.sin(a);
          L.push({ d: `M${pt(X(hx, hy))} L${pt(X(tx, ty))}`, stroke: INKC, sw: lw * 2.4 }, { d: `M${pt(X(hx, hy))} L${pt(X(tx, ty))}`, stroke: "#c8322a", sw: lw * 1.2 }, { d: circ(X(tx + 3, ty), 3.4 * s), stroke: INKC, sw: lw * 1.1 }); hid(o, "_grip41", X(tx + 3, ty)); }
        pool(E, "pb", E.body, L);
        // exhaust puffs
        const FX = [];
        if (run) for (let i = 0; i < 6; i++) { const per = 0.9, u = (((t + i * per / 6) % per) + per) % per / per, c = X(-36 - 10 * u * f, -88 - 46 * u), r = (4 + 13 * u) * s; FX.push({ d: circ([c[0] + 5 * s * Math.sin(t * 2 + i), c[1]], r), fill: "#3d4146", op: 0.34 * (1 - u) }); }
        pool(E, "px", E.fx, FX);
        // the cable
        const C = o.cable, CB = [];
        if (C) {
          const port = gcPort(o, S, t), U = (s * 100) / 1.8, len = (C.len ?? 9) * U, ground = p[1] + 1.5 * s, tear = gcTear(o, S), plugAt = C.plug ?? -1e9, ccol = C.color || "#1b1c1e", th = Math.max(1.6, 4.2 * s);
          const sock = refPt(S, C.to, t), draw2 = (d) => CB.push({ d, stroke: INKC, sw: th + lw * 0.9 }, { d, stroke: ccol, sw: th * 0.72 }, { d, stroke: "#5a5f66", sw: th * 0.18, op: 0.7 });
          const hang = (a, b, slackPx, wob) => { // a hanging line a → b with `slackPx` spare length: its belly drops (to the ground at most)
            const d = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = Math.sqrt(Math.max(0, Math.pow((d + slackPx) / 2, 2) - Math.pow(d / 2, 2))) * 0.9, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag;
            if (my > ground) { // lies on the ground: down from each end, a run along the grass with a lazy wave
              const k = clamp((ground - a[1]) / Math.max(1, sag * 1.4), 0.12, 0.45), x1 = lerp(a[0], b[0], k), x2 = lerp(b[0], a[0], k * 0.8), wv = 3 * s;
              return `M${pt(a)} C${pt([a[0], ground - 6 * s])} ${pt([x1 - 6 * s, ground])} ${pt([x1, ground])} Q${pt([(x1 + x2) / 2, ground + wv])} ${pt([x2, ground - wv * 0.4])} C${pt([x2 + (b[0] - x2) * 0.5, ground])} ${pt([b[0], ground - 4 * s])} ${pt(b)}`;
            }
            return `M${pt(a)} Q${pt([mx + (wob || 0), my * 2 - (a[1] + b[1]) / 2])} ${pt(b)}`;
          };
          if (t < plugAt || !sock) { // coiled on its hook
            const c = X(-22, -24); let d = ""; for (let i = 0; i < 3; i++) d += circ([c[0] + i * 1.5 * s, c[1] + i * 1.2 * s], (9 - i * 1.2) * s, (11 - i * 1.2) * s) + " "; CB.push({ d, stroke: INKC, sw: th * 0.9 }, { d, stroke: ccol, sw: th * 0.5 });
          } else if (tear != null && t >= tear) { // torn out: the plug whips back in an arc and lies on the grass
            const s0 = refPt(S, C.to, tear) || sock, u = t - tear, back = [lerp(s0[0], port[0], 0.42), ground], k = 1 - Math.exp(-u * 3.4), arc = Math.sin(Math.min(1, u / 0.7) * Math.PI) * 60 * s;
            const end = [lerp(s0[0], back[0], k), lerp(s0[1], back[1], Math.min(1, u * 2.4) ** 2) - arc * (1 - k)];
            draw2(hang(port, end, len * 0.25 * k + 4, 14 * s * Math.sin(u * 16) * Math.exp(-u * 3)));
            CB.push({ d: quad([end[0] - 5 * s, end[1] - 3 * s], [end[0] + 5 * s, end[1] - 3 * s], [end[0] + 5 * s, end[1] + 3 * s], [end[0] - 5 * s, end[1] + 3 * s]), fill: "#d9772b", stroke: INKC, sw: lw * 0.7 });
            if (u < 0.5) { let sp = ""; for (let i = 0; i < 9; i++) { const a = rnd(o.id + "sp" + i) * 6.283, r0 = 6 * s + 90 * s * u * (0.5 + rnd(o.id + "sr" + i)), r1 = r0 + 16 * s * (1 - u * 2); sp += `M${pt([s0[0] + Math.cos(a) * r0, s0[1] + Math.sin(a) * r0 * 0.8 + 120 * s * u * u])} L${pt([s0[0] + Math.cos(a) * r1, s0[1] + Math.sin(a) * r1 * 0.8 + 120 * s * u * u])} `; }
              CB.push({ d: sp, stroke: "#fff3c4", sw: lw * 0.9, op: 1 - u * 2 }, { d: circ(s0, (5 + 14 * u) * s), fill: "#dff2ff", op: 0.7 * (1 - u * 2) }); }
          } else { // plugged in: slack → taut
            const d = Math.hypot(sock[0] - port[0], sock[1] - port[1]), slack = len - d, taut = clamp(1 - slack / (len * 0.12), 0, 1), q = tear != null ? clamp((t - (tear - 0.5)) / 0.5, 0, 1) : 0;
            draw2(hang(port, sock, Math.max(1, slack), taut * q * 5 * s * Math.sin(t * 58)));
            CB.push({ d: quad([sock[0] - 5 * s, sock[1] - 3.2 * s], [sock[0] + 5 * s, sock[1] - 3.2 * s], [sock[0] + 5 * s, sock[1] + 3.2 * s], [sock[0] - 5 * s, sock[1] + 3.2 * s]), fill: "#d9772b", stroke: INKC, sw: lw * 0.7 });
          }
        }
        pool(E, "pc", E.cb, CB);
      },
      gripPt(o, t, S) { return o._grip41 || [o.x, o.y]; },
      point(E, o, name, t, S) { return name === "port" ? gcPort(o, S || o._stage, t ?? 0) : movesAt(o, t ?? 0); },
      light29(o, t, S) { const run = o.run === true || (Array.isArray(o.run) && o.run.some(([a, b]) => t >= a && t < (b ?? 1e9))); if (!run) return null; const p = movesAt(o, t), s = gcS(o, S, p[1]); return [{ x: p[0], y: p[1] - 50 * s, c: "#9dffb0", r: 150 * s, k: 0.5 }]; },
    };
    function kv(k, t, d0) { return k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0; }

    // ---------------------------------------------------------------- 4. the tug's tow bar snaps
    // VEH tug { …, bar: true, barSnap: t | { piece: "<plate_piece id>" } (the moment the piece's wheels go over the edge + 0.2 s) } — at
    // that frame the bar breaks at its middle: the tug's half drops and drags on the ground, the far half whips up, spins and is gone.
    {
      const T = VEH.tug, mk0 = T.make, dr0 = T.draw;
      T.make = function (V, o) {
        mk0.call(this, V, o);
        if (o.barSnap == null) return;
        const B = V.body, mk = (d) => { const g = el("g", { opacity: 0 }, B); el("path", { d, stroke: INK, "stroke-width": 7, "stroke-linecap": "round", fill: "none" }, g); el("path", { d, stroke: "#e9c23a", "stroke-width": 3.6, "stroke-linecap": "round", fill: "none" }, g); return g; };
        V.bar41a = mk("M-86,-24 L-172,-19 L-166,-23 M-172,-19 L-164,-15"); V.bar41b = mk("M-176,-19 L-262,-14"); el("circle", { cx: -268, cy: -14, r: 6, fill: "none", stroke: INK, "stroke-width": 3 }, V.bar41b);
      };
      T.draw = function (V, o, t, k) {
        if (dr0) dr0.call(this, V, o, t, k);
        if (!V.bar41a) return;
        const ts = E041C.snapAt ? E041C.snapAt(CUR, o) : typeof o.barSnap === "number" ? o.barSnap : null, sn = ts != null && t >= ts, u = sn ? t - ts : 0;
        V.bar.setAttribute("opacity", o.bar && !sn ? 1 : 0); V.bar41a.setAttribute("opacity", sn ? 1 : 0);
        if (!sn) { V.bar41b.setAttribute("opacity", 0); return; }
        const drop = Math.min(1, u / 0.22), rot = -(20 * drop * drop) + 6 * Math.sin(u * 30) * Math.exp(-u * 6);
        V.bar41a.setAttribute("transform", `rotate(${f1(rot)},-86,-24)`);
        const g = 900, vx = -150, vy = -420; V.bar41b.setAttribute("opacity", f3(clamp(1 - (u - 0.9) / 0.5, 0, 1)));
        V.bar41b.setAttribute("transform", `translate(${f1(vx * u)},${f1(vy * u + 0.5 * g * u * u)}) rotate(${f1(-520 * u)},-220,-16)`);
      };
    }

    // ---------------------------------------------------------------- 5. the steps: `stairs` (a mobile_stairs), `marshal` (the wands)
    // step `stairs: "<id>" | { id, dir?: "up" | "down", test?: true (try every tread with the weight before trusting it; the bent one sags
    //   under the foot, he takes it back and steps OVER it), pace? (s per tread: 0.36; 0.8 with test), gait? }` — from where he stands he
    //   walks to the foot (the platform for `down`), takes the flight tread by tread (motion-6 feet on the treads) and stands on the
    //   platform (`ground: "<id>:top"`); his depth is held in front of the stairs' back and behind their near rail. The step's own length
    //   is written back on it as `_dur` (validate prints nothing; plan the next step ≥ that much later, or let `then` do it).
    // step `marshal: "stop" | "come" | "push" | "wave" | "down" | { signal, dur?, rate?, view?: "front" | "side", wands?: false }` — the
    //   ramp agent's signals with two lit wands (taken out by the step unless he holds them / `wands: false`): stop = crossed over the head;
    //   come = both pointing down at one side, then beckoning; push = the push-back sweep; wave = one wand overhead; down = wands lowered.
    const WAND = { type: "marshal_wand" };
    function preRamp(S) {
      const st = S.shot.stage || (S.shot.stage = {});
      // the stairs' grounds (once per shot data: ids are stable)
      for (const ob of S.objs) {
        const o = ob.o; if (o.type === "board_stream") hid(o, "_bs41", null); if (o.type === "gpu_cart") { hid(o, "_tear41", undefined); hid(o, "_tearS", null); }
        if (o.type !== "mobile_stairs" || !o.id) continue; hid(o, "_press41", []);
        const G = msGeo(o, S, 0), have = (st.grounds || []).some((q) => q.id === o.id);
        if (!have) {
          const g0 = { id: o.id, only: true, line: [[Math.round(G.F[0]), Math.round(G.F[1])], [Math.round(G.H[0]), Math.round(G.H[1])]], steps: G.n, ground: G.s0 === G.s1 ? [[0, Math.round(100 * G.s0)], [2000, Math.round(100 * G.s0)]] : [[Math.round(G.H[1]), Math.round(100 * G.s1)], [Math.round(G.F[1]), Math.round(100 * G.s0)]] };
          const g1 = { id: o.id + ":top", only: true, ground: [[0, Math.round(100 * G.s1)], [2000, Math.round(100 * G.s1)]] };
          st.grounds = (st.grounds || []).concat([g0, g1]); STAGE_GROUNDS = st.grounds;
        }
      }
      for (const A of S.list) {
        const L = A.do || []; if (!L.some((q) => q && (q.stairs || q.marshal))) continue;
        const out = []; let hasW = !!(A.prop && (A.prop === "marshal_wand" || A.prop.type === "marshal_wand"));
        for (const q of [...L].sort((a, b) => (a.t ?? 0) - (b.t ?? 0))) {
          if (q.prop !== undefined) hasW = !!(q.prop && (q.prop === "marshal_wand" || q.prop.type === "marshal_wand"));
          if (q.marshal) {
            const M = typeof q.marshal === "string" ? { signal: q.marshal } : q.marshal, { marshal, ...rest } = q, sig = M.signal || "stop", view = M.view || (sig === "push" ? "side" : "front"), t0 = q.t ?? 0;
            if (!hasW && M.wands !== false && sig !== "down") { out.push({ t: t0, prop: { ...WAND }, prop2: { ...WAND } }); hasW = true; }
            if (sig === "stop") out.push({ ...rest, t: t0, pose: view === "side" ? "marshal_stop_side" : "marshal_stop", blend: M.blend ?? 0.3 });
            else if (sig === "come") { out.push({ ...rest, t: t0, pose: view === "side" ? "marshal_come_side" : "marshal_come", blend: M.blend ?? 0.35 }); if (M.beckon) out.push({ t: t0 + (M.hold ?? 1.2), cycle: { name: "marshal_come", rate: M.rate ?? 0.9, view, dur: M.dur } }); }
            else if (sig === "push") out.push({ ...rest, t: t0, cycle: { name: "marshal_push", rate: M.rate ?? 0.8, view, dur: M.dur } });
            else if (sig === "wave") out.push({ ...rest, t: t0, cycle: { name: "marshal_wave", rate: M.rate ?? 1.1, dur: M.dur } });
            else out.push({ ...rest, t: t0, pose: M.pose || "stand", blend: 0.35 });
            if (M.dur != null && sig !== "down") out.push({ t: t0 + M.dur, pose: M.then || "stand", blend: 0.35 });
            continue;
          }
          if (q.stairs) {
            const M = typeof q.stairs === "string" ? { id: q.stairs } : q.stairs, ob = byId(S, M.id || M.obj), { stairs, ...rest } = q; if (!ob || ob.o.type !== "mobile_stairs") { out.push(rest); (S._warn41 || (S._warn41 = [])).push(`${A.key}: stairs: no mobile_stairs "${M.id || M.obj}"`); continue; }
            const o = ob.o, G = msGeo(o, S, q.t ?? 0), n = G.n, down = M.dir === "down", test = !!M.test && !down, pace = M.pace ?? (test ? 0.8 : 0.36), zc = (o.z ?? G.F[1]) + 0.7, gait = M.gait || "walk";
            let t = q.t ?? 0; const pmid = lp(G.H, G.T, 0.55);
            if (Object.keys(rest).length > 1) out.push({ ...rest, t });
            if (down) {
              out.push({ t, ground: o.id + ":top", z: zc }, { t, go: { to: G.H, dur: 0.5, gait, ground: o.id + ":top" } }); t += 0.5;
              out.push({ t, go: { to: [G.F[0], G.F[1]], dur: n * pace, gait, ground: o.id, ease: "none" } }); t += n * pace;
              out.push({ t, ground: null, z: null });
            } else {
              out.push({ t, z: zc });
              if (!test) {
                out.push({ t, go: { to: G.H, dur: n * pace, gait, ground: o.id, ease: "none" } }); t += n * pace;
              } else {
                let from = -1; // the tread he stands on (−1 = the ground)
                for (let k = 0; k < n; k++) {
                  const bent = G.bent.includes(k), at = (j) => (j < 0 ? [G.F[0] - G.dir * 0.12 * G.U0, G.F[1]] : j >= n - 1 ? G.H : lp(G.F, G.H, (j + 1) / n));
                  if (bent) { // a foot on it: it gives — back off, then a long stride over to the next
                    out.push({ t, pose: "step_test", blend: 0.22 }); o._press41.push({ t: t + 0.2, k, amp: 1.3, dur: 0.5, spring: true }); t += 0.62;
                    out.push({ t, pose: "quail", blend: 0.16 }); t += 0.34; continue;
                  }
                  out.push({ t, pose: "step_test", blend: 0.2 }); o._press41.push({ t: t + 0.16, k, amp: 0.18, dur: pace * 0.5 }); t += pace * 0.52;
                  const long = k - from > 1, d = pace * (long ? 0.7 : 0.48); out.push({ t, go: { to: at(k), dur: d, gait, ground: o.id, ...(long ? { arc: 0.16 * G.U0 } : {}) } }); t += d; from = k;
                }
              }
              out.push({ t, ground: o.id + ":top" }, { t, go: { to: pmid, dur: 0.6, gait, ground: o.id + ":top" } }); t += 0.6;
            }
            hid(q, "_dur", t - (q.t ?? 0));
            for (const th of M.then ? [].concat(M.then) : []) out.push({ ...th, t: t + (th.t ?? 0) });
            continue;
          }
          out.push(q);
        }
        A.do = out.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
    }
    HOOKS.onMount("e041c_ramp", { pre: preRamp });
    E041C.msGeo = msGeo;
  }
