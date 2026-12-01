  // ================================================================ H2-E041 ENGINE PASS C · THE PAINTED JET THAT MOVES (stage, 2026-12-01)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items (pass C)". No motion level. New OPT-IN keys on the H2-E039 `plate_piece` (the
  // painted thing cut out of a plate — so build / preview / smoke already ship its `plate` + `cover`): a piece that names none of them
  // draws exactly as before (the old `from` / `drop` / `squash` keys are not combined with these).
  //   place  { x, y, s?, rot? }                — the cut-out drawn on ANOTHER plate: its `pin` (default the outline's bottom middle) at
  //                                              stage [x, y], scaled / turned about it (the far white jet over the hillside)
  //   path   [{ at, dur, by?: [dx, dy] | to?: [x, y], s?, rot?, ease? }] — it travels (pushed back; a far fall)
  //   tow    "<tug id>"                         — it follows that vehicle's own travel (move only the tug) until its bar snaps
  //   tip    { wheel: [x, y], edge: [x, y], … } — it goes over an edge: sag, a held groan, then it tips and slides away
  //   lights { rows, doors, on, off, heads, … } — window rows that light up like a lantern, fill with heads, and go dark
  //   anchors { name: [x, y] }                  — named points that ride it (`{ obj: "<id>", pt: "<name>" }`: the cable's socket, the nose gear)
  //   carry  ["<object id>", …]                 — other objects that ride it (slides hanging from its doors)
  //   breakup { at, n?, … }                     — it breaks into painted chunks that tumble on and lie still in dry dust (no fire)
  //   haze   { from: y, to: y }                 — it is lost in the fog as it sinks from y to y
  {
    const PP0 = OBJ.plate_piece; if (!PP0) throw new Error("H2 stage: E041 pass C needs plate_piece (99s_e039_passC.js)");
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const rnd = (s) => (hash(String(s)) % 100003) / 100003;
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const INKC = "#141414";
    const has = (o) => !!(o && (o.place || o.path || o.tip || o.lights || o.tow || o.anchors || o.carry || o.breakup || o.haze));
    const matS = (m) => `matrix(${m.map((v) => (Number.isFinite(v) ? Math.round(v * 10000) / 10000 : 0)).join(",")})`;
    const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
    const ap = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
    const Tm = (x, y) => [1, 0, 0, 1, x, y];
    const Rm = (deg, c) => { const a = deg * D2R, ca = Math.cos(a), sa = Math.sin(a); return [ca, sa, -sa, ca, c[0] - ca * c[0] + sa * c[1], c[1] - sa * c[0] - ca * c[1]]; };
    const Sm = (s, c) => [s, 0, 0, s, c[0] - s * c[0], c[1] - s * c[1]];
    const defs = (S) => S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg));
    const urlP = (id) => (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", id);
    const circ = (c, rx, ry) => `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(-2 * rx)},0 Z`;
    const P = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const pool = (E, key, g, list) => { const A = E[key] || (E[key] = []); for (let i = 0; i < list.length; i++) { const q = list[i], e = A[i] || (A[i] = P(g, {})); e.setAttribute("d", q.d); e.setAttribute("fill", q.fill || "none"); e.setAttribute("stroke", q.stroke || "none"); e.setAttribute("stroke-width", f1(q.sw ?? 0)); e.setAttribute("opacity", f3(q.op ?? 1)); } for (let i = list.length; i < A.length; i++) A[i].setAttribute("opacity", 0); };
    const blurG = (S, g, sd, id) => { try { const f = el("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs(S)); el("feGaussianBlur", { stdDeviation: sd }, f); g.setAttribute("filter", `url(#${id})`); } catch (e) { /* validator */ } };
    const box = (o) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of o.poly || []) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; };
    const pinOf = (o) => { if (o.pin) return o.pin; const B = box(o); return [(B[0] + B[2]) / 2, B[3]]; };
    const front = (S, g) => { if (S && S.front && g.parentNode !== S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ } };

    // ---- where it is before any tip: the placement + the path keys + the tug's travel, at stage time t
    function baseAt(o, S, t) {
      const pin = pinOf(o), pl = o.place; let x = pl ? pl.x : pin[0], y = pl ? pl.y : pin[1], s = pl ? pl.s ?? 1 : 1, rot = pl ? pl.rot ?? 0 : 0;
      for (const m of o.path || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))), tx = m.to ? m.to[0] : x + (m.by ? m.by[0] : 0), ty = m.to ? m.to[1] : y + (m.by ? m.by[1] : 0); x = lerp(x, tx, u); y = lerp(y, ty, u); if (m.s != null) s = lerp(s, m.s, u); if (m.rot != null) rot = lerp(rot, m.rot, u); if (u < 1) break; }
      if (o.tow && S) { const ob = S.objs.find((q) => q.o.id === o.tow); if (ob) { const prev = CUR; CUR = S; try { const a = tractorAt(ob.o, 0), b = tractorAt(ob.o, t); x += b[0] - a[0]; y += b[1] - a[1]; } finally { CUR = prev; } } }
      return mul(Tm(x, y), mul(Rm(rot, [0, 0]), mul(Sm(s, [0, 0]), Tm(-pin[0], -pin[1]))));
    }
    // ---- the tip's timing: t0 (the wheels go over), tSnap (a tow bar breaks), tGo (it starts to go), tGone
    function tipT(o, S) {
      if (o._tip41 && o._tip41.S === S) return o._tip41; const T = o.tip; if (!T) return hid(o, "_tip41", { S, t0: null });
      const dir = T.dir ?? (T.edge[0] <= T.wheel[0] ? -1 : 1), dur = S.shotDur || 30; let t0 = T.at ?? null;
      if (t0 == null) for (let t = 0; t <= dur + 1e-6; t += 1 / 60) { const w = ap(baseAt(o, S, t), T.wheel); if (dir * (w[0] - T.edge[0]) >= 0) { t0 = Math.round(t * 60) / 60; break; } }
      const sagDur = T.sagDur ?? 0.5, hold = T.hold ?? 0.9, go = T.dur ?? 2.4;
      return hid(o, "_tip41", t0 == null ? { S, t0: null } : { S, t0, dir, sagDur, hold, go, tSnap: t0 + (T.snap ?? 0.2), tGo: t0 + sagDur + hold, tGone: t0 + sagDur + hold + go * 1.5 });
    }
    function stateAt(o, S, t) { // → { M, gone, tip: 0..1, th }
      const T = tipT(o, S); if (T.t0 == null || t < T.t0) return { M: baseAt(o, S, t), th: 0, T };
      const C = o.tip, B = box(o), W = B[2] - B[0], M0 = baseAt(o, S, Math.min(t, T.tSnap)), sag = C.sag ?? 6, ang = C.angle ?? 40, drop = C.drop ?? W * 0.035, u = t - T.t0;
      const e = 1 - Math.pow(1 - clamp(u / T.sagDur, 0, 1), 2), bnc = u < T.sagDur ? 0.14 * Math.sin((u / T.sagDur) * Math.PI * 2) * (1 - u / T.sagDur) : 0;
      let th = sag * (e + bnc), d = 0;
      if (u > T.sagDur) { const h = clamp((u - T.sagDur) / T.hold, 0, 1); th = sag * (1 + 0.3 * h * h) + 0.45 * Math.sin((u - T.sagDur) * 9) * (1 - h * 0.5) * Math.min(1, (u - T.sagDur) * 4); d = (C.creep ?? W * 0.012) * h * h; }
      if (t > T.tGo) { const w = (t - T.tGo) / T.go, th0 = sag * 1.3; th = th0 + (ang - th0) * sm(Math.min(1, w * 1.1)); d = (C.creep ?? W * 0.012) + (C.slide ?? W * 1.25) * w * w; }
      const a = th * D2R, sl = [T.dir * Math.cos(a) * d, Math.sin(a) * d];
      const M = mul(Tm(sl[0], sl[1]), mul(Rm(T.dir * th, C.edge), mul(Tm(0, drop * e), M0)));
      return { M, th, T, d, gone: t >= T.tGone, going: t > T.tGo ? (t - T.tGo) / T.go : 0 };
    }
    const E41 = typeof E041C !== "undefined" ? E041C : {};
    E41.tipTimes = (S, id) => { const ob = S && S.objs.find((x) => x.o.type === "plate_piece" && x.o.id === id); return ob ? tipT(ob.o, S) : null; };
    E41.snapAt = (S, tug) => { const b = tug && tug.barSnap; if (b == null) return null; if (typeof b === "number") return b; if (b && b.piece && S) { const T = E41.tipTimes(S, b.piece); return T && T.t0 != null ? T.t0 + (b.after ?? 0.2) : null; } return null; };
    E41.pieceM = (S, id, t) => { const ob = S && S.objs.find((x) => x.o.type === "plate_piece" && x.o.id === id); return ob ? stateAt(ob.o, S, t).M : null; };

    // ---- lights: when the rows are lit (0..1), which windows, how full
    function lightAt(o, S, t) {
      const L = o.lights; if (!L) return null;
      let on = L.on == null ? 1 : typeof L.on === "number" ? (t >= L.on ? 1 : 0) : keyAt(L.on, t, 0), t1 = typeof L.on === "number" ? L.on : Array.isArray(L.on) && L.on.length ? L.on[0][0] : -1e9;
      let off = L.off == null ? null : typeof L.off === "number" ? L.off : L.off.cart && E41.tearAt ? E41.tearAt(S, L.off.cart) : null;
      if (off != null && t >= off) { const u = t - off; on = u > 0.1 && u < 0.17 ? on * 0.35 : 0; } // dead at once, one last flicker
      return { k: clamp(on, 0, 1), t1, off };
    }
    function headFill(o, S, t) {
      const H = o.lights && o.lights.heads; if (!H) return 0; const F = H.fill;
      if (Array.isArray(F)) return clamp(keyAt(F, t, 0), 0, 1);
      if (F && F.stream && E41.boarded) { const ids = [].concat(F.stream); let c = 0, n = 0; for (const id of ids) { c += E41.boarded(S, id, t); const ob = E41.byId(S, id); n += ob ? ob.o.n ?? 40 : 0; } return clamp(c / Math.max(1, F.seats ?? n), 0, 1); }
      return typeof F === "number" ? F : 0;
    }
    const winList = (o) => { if (o._win41) return o._win41; const out = []; (o.lights.rows || []).forEach((R, ri) => { const n = Math.max(1, R.n || 1); for (let i = 0; i < n; i++) { if (R.skip && R.skip.includes(i)) continue; const u = n === 1 ? 0.5 : i / (n - 1); out.push({ c: [lerp(R.a[0], R.b[0], u), lerp(R.a[1], R.b[1], u)], w: R.w ?? 9, h: R.h ?? 12, u, i, ri, r: rnd("w" + ri + ":" + i) }); } }); return hid(o, "_win41", out); };

    OBJ.plate_piece = {
      ...PP0,
      draw(E, o, t, on, S) {
        PP0.draw.call(this, E, o, t, on, S);
        if (!has(o)) return;
        S = S || o._stage; const B = box(o), st = stateAt(o, S, t), M = st.M, hz = o.haze, pin = pinOf(o), W = B[2] - B[0];
        let op = on ? 1 : 0; if (st.gone) op = 0;
        if (hz && on) { const c = ap(M, [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2]); op *= 1 - sm((c[1] - hz.from) / Math.max(1, hz.to - hz.from)); }
        const bk = o.breakup, broken = bk && t >= bk.at;
        if (E.img) { E.img.setAttribute("transform", matS(M)); E.img.setAttribute("opacity", broken ? 0 : 1); }
        E.pg.setAttribute("opacity", f3(op));
        const moved = Math.abs(M[4]) + Math.abs(M[5]) + Math.abs(M[0] - 1) + Math.abs(M[1]) > 1e-3;
        E.cov.setAttribute("opacity", on && moved && !o.place ? 1 : 0);
        { const bot = ap(M, pin); E.L.z = o.z ?? (o.place ? bot[1] : B[3]); }
        // ---- riders
        if (o.carry) for (const id of [].concat(o.carry)) { const ob = S.objs.find((x) => x.o.id === id); if (!ob) continue; const tr = moved ? matS(M) : ""; for (const g of [ob.g, ob.E && ob.E.back, ...(((ob.E && ob.E.layers) || []).map((l) => l.g))]) if (g && g.setAttribute) g.setAttribute("transform", tr); }
        // ---- lights
        if (o.lights && E.img) {
          const L = o.lights, K = lightAt(o, S, t), col = L.color || "#ffd98a", wins = winList(o);
          if (!E.lt41) {
            E.lt41 = el("g", {}, E.img); E.uid41 = String(E.uid || "pp") + "L";
            E.halo41 = el("g", {}, E.lt41); blurG(S, E.halo41, L.haloBlur ?? 26, E.uid41 + "h"); E.haloP = P(E.halo41, { fill: col });
            E.spill41 = el("g", {}, E.lt41); blurG(S, E.spill41, L.spillBlur ?? 14, E.uid41 + "s"); E.spillP = P(E.spill41, { fill: col });
            E.glow41 = el("g", {}, E.lt41); blurG(S, E.glow41, 3.2, E.uid41 + "g"); E.glowP = P(E.glow41, { fill: col });
            E.winP = P(E.lt41, { fill: col }); E.hotP = P(E.lt41, { fill: "#fff6dc" }); E.headP = P(E.lt41, { fill: L.heads && L.heads.color ? L.heads.color : "#2c352d" });
          }
          const nb = Math.max(1, Math.ceil(wins.length / (L.bank ?? 6))), sweep = L.sweep ?? 1.2, fill = headFill(o, S, t), fromA = !(L.heads && (L.heads.from === "b" || L.heads.from === -1));
          let wd = "", hot = "", hd = "", n = 0, cx = 0, cy = 0;
          wins.forEach((w, k) => {
            const bank = Math.floor(k / (L.bank ?? 6)), lit = K.k > 0 && t >= K.t1 + (sweep * bank) / nb - 1e-6 && (t >= K.t1 + sweep || ((t - K.t1) * 9 + w.r * 3) % 1 > 0.25 || t - K.t1 - (sweep * bank) / nb > 0.3);
            const x = w.c[0] - w.w / 2, y = w.c[1] - w.h / 2, rr = Math.min(w.w, w.h) * 0.32;
            if (lit) { wd += `M${f1(x + rr)},${f1(y)} h${f1(w.w - 2 * rr)} q${f1(rr)},0 ${f1(rr)},${f1(rr)} v${f1(w.h - 2 * rr)} q0,${f1(rr)} ${f1(-rr)},${f1(rr)} h${f1(-(w.w - 2 * rr))} q${f1(-rr)},0 ${f1(-rr)},${f1(-rr)} v${f1(-(w.h - 2 * rr))} q0,${f1(-rr)} ${f1(rr)},${f1(-rr)} Z `; hot += `M${f1(x + w.w * 0.25)},${f1(y + w.h * 0.2)} h${f1(w.w * 0.5)} v${f1(w.h * 0.3)} h${f1(-w.w * 0.5)} Z `; n++; cx += w.c[0]; cy += w.c[1]; }
            // a head in the window once the cabin has filled this far (from one end), swaying
            const ord = fromA ? w.u : 1 - w.u, here = fill > 0 && ord * 0.94 + w.r * 0.06 <= fill;
            if (here) { const sw = Math.sin(t * (1.1 + w.r) + w.r * 20) * w.w * 0.12, hr = Math.min(w.w * 0.36, w.h * 0.3), hx = w.c[0] + sw + (w.r - 0.5) * w.w * 0.2, hy = w.c[1] + w.h * 0.08 + Math.sin(t * 0.7 + w.r * 9) * w.h * 0.04; hd += circ([hx, hy], hr) + ` M${f1(hx - hr * 1.5)},${f1(y + w.h)} Q${f1(hx)},${f1(hy + hr * 0.5)} ${f1(hx + hr * 1.5)},${f1(y + w.h)} Z `; }
          });
          for (const d of L.doors || []) if (K.k > 0 && t >= K.t1) { wd += `M${f1(d[0])},${f1(d[1])} h${f1(d[2])} v${f1(d[3])} h${f1(-d[2])} Z `; n++; cx += d[0] + d[2] / 2; cy += d[1] + d[3] / 2; }
          E.winP.setAttribute("d", wd || "M0,0"); E.winP.setAttribute("opacity", f3(K.k)); E.glowP.setAttribute("d", wd || "M0,0"); E.glowP.setAttribute("opacity", f3(0.85 * K.k * (L.glow ?? 1)));
          E.hotP.setAttribute("d", hot || "M0,0"); E.hotP.setAttribute("opacity", f3(0.55 * K.k));
          E.headP.setAttribute("d", hd || "M0,0"); E.headP.setAttribute("opacity", f3(K.k > 0.05 ? 0.92 : 0.3));
          // the lantern: a soft halo round every row + the light spilled on the ground under the hull
          let hp = "", sp = ""; const share = n / Math.max(1, wins.length + (L.doors || []).length);
          for (const R of L.rows || []) { const hh = (R.h ?? 12) * (L.haloSize ?? 3.2), a = R.a, b = R.b; hp += `M${f1(a[0])},${f1(a[1] - hh)} L${f1(b[0])},${f1(b[1] - hh)} L${f1(b[0])},${f1(b[1] + hh)} L${f1(a[0])},${f1(a[1] + hh)} Z `; if (L.spill) { const gy = L.spill.y, rx = Math.abs(b[0] - a[0]) * 0.52, c = [(a[0] + b[0]) / 2, gy]; sp += circ(c, rx, L.spill.ry ?? Math.max(10, rx * 0.06)) + " "; } }
          E.haloP.setAttribute("d", hp || "M0,0"); E.haloP.setAttribute("opacity", f3(0.42 * K.k * share * (L.halo ?? 1)));
          E.spillP.setAttribute("d", sp || "M0,0"); E.spillP.setAttribute("opacity", f3(0.3 * K.k * share * ((L.spill && L.spill.k) ?? 1)));
          hid(o, "_lit41", n ? { k: K.k * share, c: ap(M, [cx / n, cy / n]), col, r: (L.reach ?? W * 0.42) * Math.hypot(M[0], M[1]) } : null);
        }
        // ---- the edge: turf torn, dust as it sags and goes
        if (o.tip && st.T.t0 != null) {
          if (!E.d41) { E.d41 = el("g", {}, null); front(S, E.d41); E.d41b = el("g", {}, E.d41); blurG(S, E.d41b, 9, String(E.uid || "pp") + "d41"); E.d41c = el("g", {}, E.d41); }
          front(S, E.d41); const C = o.tip, T = st.T, ed = C.edge, dl = [], cl = [], dc = C.dustColor || "#a89c84", k = W / 1000;
          if (on && t >= T.t0 && C.dust !== false) {
            const u = t - T.t0, burst = (t0, amp, nn, tag) => { const v = t - t0; if (v < 0 || v > 5) return; for (let i = 0; i < nn; i++) { const r1 = rnd(tag + i), r2 = rnd(tag + "b" + i), gr = 1 - Math.exp(-v * (1.1 + r2)), life = clamp(v / 0.15, 0, 1) * clamp(1 - (v - 1.4) / 3.2, 0, 1); const x = ed[0] + (r1 - 0.5) * 240 * k * amp + (r1 - 0.5) * 300 * k * gr, y = ed[1] - (10 + 150 * r2 * gr) * k * amp; dl.push({ d: circ([x, y], (26 + 70 * r2 + 60 * gr) * k * amp, (20 + 50 * r2 + 44 * gr) * k * amp), fill: i % 3 ? dc : shadeHex(dc, 1.12), op: 0.3 * life * (0.5 + 0.5 * r1) }); } };
            burst(T.t0, 0.8, 10, "sag"); if (t > T.tGo) { burst(T.tGo + 0.1, 1.25, 14, "go"); burst(T.tGo + T.go * 0.5, 1.5, 14, "go2"); }
            // clods of turf thrown up at the lip
            for (let i = 0; i < 16; i++) { const r1 = rnd("cl" + i), r2 = rnd("cm" + i), t0 = i < 6 ? T.t0 : T.tGo + r1 * T.go * 0.7, v = t - t0; if (v < 0 || v > 1.4) continue; const vx = (r2 - 0.5) * 520 * k, vy = -(300 + 420 * r1) * k, x = ed[0] + (r1 - 0.5) * 120 * k + vx * v, y = ed[1] + vy * v + 0.5 * 1500 * k * v * v, r = (4 + 7 * r2) * k; if (y > ed[1] + 6) continue; cl.push({ d: `M${f1(x - r)},${f1(y)} L${f1(x)},${f1(y - r * 0.8)} L${f1(x + r)},${f1(y + r * 0.2)} L${f1(x + r * 0.2)},${f1(y + r)} Z`, fill: i % 2 ? "#4a3d2c" : "#4d5a36", stroke: INKC, sw: 0.6 }); }
            // the gouge the gear leaves in the grass at the lip
            const g = clamp(u / 0.3, 0, 1); cl.push({ d: `M${f1(ed[0] - 26 * k * g)},${f1(ed[1] - 1)} Q${f1(ed[0] + 14 * k)},${f1(ed[1] + 9 * k * g)} ${f1(ed[0] + 70 * k * g)},${f1(ed[1])}`, stroke: "#3a2e20", sw: 5 * k * g + 0.5, op: 0.85 });
          }
          pool(E, "pd41", E.d41b, dl); pool(E, "pc41", E.d41c, cl);
        }
        // ---- breakup: the painted chunks
        if (bk) {
          if (!E.ch41) {
            E.ch41 = []; E.chG = el("g", {}, E.pg);
            const n = bk.n ?? 5, cuts = bk.cuts || Array.from({ length: n - 1 }, (_, i) => B[0] + (W * (i + 1)) / n + (rnd("cut" + i) - 0.5) * W * 0.06), xs = [B[0] - 4, ...cuts, B[2] + 4];
            const zig = (x, tag) => { const q = []; for (let j = 0; j <= 6; j++) q.push([x + (j % 2 ? 1 : -1) * (4 + 9 * rnd(tag + j)), lerp(B[1] - 4, B[3] + 4, j / 6)]); return q; };
            const edges = xs.map((x, i) => (i === 0 || i === xs.length - 1 ? [[x, B[1] - 4], [x, B[3] + 4]] : zig(x, "z" + i)));
            for (let i = 0; i < xs.length - 1; i++) {
              const poly = edges[i].concat(edges[i + 1].slice().reverse()), id = String(E.uid || "pp") + "ck" + i, cp = el("clipPath", { id, clipPathUnits: "userSpaceOnUse" }, defs(S)); el("path", { d: "M" + poly.map(pt).join("L") + "Z" }, cp);
              const g = el("g", { opacity: 0 }, E.chG), g1 = el("g", { "clip-path": `url(#${id})` }, g), g2 = el("g", { "clip-path": E.clip }, g1); el("image", { href: urlP(o.plate || S.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, g2);
              E.ch41.push({ g, c: [(xs[i] + xs[i + 1]) / 2, (B[1] + B[3]) / 2], i });
            }
            E.bd41 = el("g", {}, null); front(S, E.bd41); E.bd41b = el("g", {}, E.bd41); blurG(S, E.bd41b, bk.dustBlur ?? 7, String(E.uid || "pp") + "bd"); E.bd41c = el("g", {}, E.bd41);
          }
          front(S, E.bd41); const Mb = stateAt(o, S, bk.at).M, sc = Math.hypot(Mb[0], Mb[1]), u = t - bk.at, nC = E.ch41.length, dn = bk.down || [-60, 150], kk = bk.stop ? 2.2 / bk.stop : 1.3, dl = [], cl = [];
          for (const C of E.ch41) {
            if (!broken) { C.g.setAttribute("opacity", 0); continue; }
            const r1 = rnd("bv" + C.i), r2 = rnd("bw" + C.i), q = (1 - Math.exp(-kk * u)) / kk, mid = (nC - 1) / 2, ax = [Mb[0] / sc, Mb[1] / sc];
            const vx = dn[0] * (0.6 + 0.9 * r1) + ax[0] * (C.i - mid) * (bk.spread ?? 46) * sc * 6, vy = dn[1] * (0.5 + 0.9 * r2) + ax[1] * (C.i - mid) * (bk.spread ?? 46) * sc * 6;
            const hop = -Math.abs(Math.sin(Math.min(u, 1.2) * (5 + 3 * r1))) * Math.exp(-u * 3.2) * (bk.hop ?? 60) * sc, c = ap(Mb, C.c);
            const Mi = mul(Tm(vx * q, vy * q + hop), mul(Rm((r1 - 0.5) * 2 * (bk.spin ?? 70) * q, c), Mb));
            C.g.setAttribute("transform", matS(Mi)); C.g.setAttribute("opacity", 1);
          }
          if (on && broken && bk.dust !== false) {
            const c0 = ap(Mb, [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2]), Wd = W * sc, dc = bk.dustColor || "#b3a68e", dur = bk.dustFor ?? 7;
            for (let i = 0; i < 30; i++) { const r1 = rnd("bd" + i), r2 = rnd("be" + i), gr = 1 - Math.exp(-u * (0.7 + 0.9 * r2)), life = clamp(u / 0.12, 0, 1) * clamp(1 - (u - dur * 0.35) / (dur * 0.65), 0, 1); const x = c0[0] + (r1 - 0.5) * Wd * (0.5 + 1.5 * gr) + dn[0] * gr * 0.5, y = c0[1] - Wd * (0.04 + 0.42 * r2) * gr + dn[1] * gr * 0.35 * r1, R = Wd * (0.09 + 0.1 * r2 + 0.16 * gr); dl.push({ d: circ([x, y], R, R * 0.8), fill: i % 3 === 0 ? shadeHex(dc, 1.1) : i % 3 === 1 ? dc : shadeHex(dc, 0.88), op: 0.34 * life * (0.55 + 0.45 * r1) }); }
            for (let i = 0; i < 22; i++) { const r1 = rnd("bg" + i), r2 = rnd("bh" + i); if (u > 1.6 + r1) continue; const vx = (r1 - 0.5) * Wd * 2.2 + dn[0], vy = -Wd * (0.5 + 1.3 * r2), x = c0[0] + (r2 - 0.5) * Wd * 0.6 + vx * u, y = c0[1] + vy * u + 0.5 * Wd * 3.4 * u * u, r = Math.max(1.2, Wd * (0.008 + 0.014 * r2)); cl.push({ d: `M${f1(x - r)},${f1(y)} L${f1(x + r * 0.3)},${f1(y - r)} L${f1(x + r)},${f1(y + r * 0.4)} Z`, fill: i % 3 ? "#e9e6df" : "#5a5f66", stroke: INKC, sw: 0.5, op: clamp(1.8 - u, 0, 1) }); }
          }
          pool(E, "pbd", E.bd41b, dl); pool(E, "pbc", E.bd41c, cl);
        }
      },
      point(E, o, name, t, S) {
        if (!has(o)) return PP0.point.call(this, E, o, name, t, S);
        S = S || o._stage; const M = stateAt(o, S, t ?? 0).M, B = box(o), a = o.anchors && o.anchors[name];
        return ap(M, a || (name === "top" ? [(B[0] + B[2]) / 2, B[1]] : name === "pin" ? pinOf(o) : [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2]));
      },
      light29(o, t, S) { const L = o._lit41; if (!o.lights || o.lights.cast === false || !L || L.k < 0.02) return null; return [{ x: L.c[0], y: L.c[1], c: L.col, r: L.r, k: Math.min(1.1, 0.95 * L.k) }]; },
    };

    // mount: fresh caches, the shakes of a tip / a far impact (collapses only — never blows)
    HOOKS.onMount("e041c_tipjet", { pre(S) {
      const st = S.shot.stage || (S.shot.stage = {}), shake = (t, d, a) => { st.fx = st.fx || {}; st.fx.shake = st.fx.shake || []; if (!st.fx.shake.some((q) => Math.abs(q[0] - t) < 0.05)) st.fx.shake.push([t, d, a]); };
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "plate_piece" || !has(o)) continue; for (const k of ["_tip41", "_win41", "_lit41"]) if (o[k] !== undefined) hid(o, k, undefined);
        if (o.tip && o.tip.shake !== false) { const T = tipT(o, S); if (T.t0 != null) { shake(T.t0, 0.45, o.tip.shake ?? 5); shake(T.tGo, T.go * 0.9, (o.tip.shake ?? 5) * 0.7); } }
        if (o.breakup && o.breakup.shake !== false) shake(o.breakup.at, 0.7, o.breakup.shake ?? 4);
      }
    } });
  }
