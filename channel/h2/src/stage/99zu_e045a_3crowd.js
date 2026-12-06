  // ================================================================ H2-E045 ENGINE PASS A · 3. candles, wheelchairs, pews + straps, the barrier heave (stage, 2026-12-05)
  // guide/set-pieces.md "H2-E045 pass A — procession candles, wheelchairs" + guide/barricades.md "H2-E045 pass A — pews and straps" +
  // guide/crowd-push.md "H2-E045 pass A — barrier heave". No motion level: new keys / types only; shots without them draw as before.
  //   crowd_sea key `candles: true | { color? ("#ffcf5a"), shield? (true: a paper cone), glow? (0.22), share? (1), drop?: { at, share? (0.6),
  //     spread? (s, 1.2: front rows first) } }` — every member holds a small flame at chin height (in a raised hand when it panics); `drop` = as the
  //     panic spreads the candles fall to the flags and gutter out over ≈ 4 s.
  //   crowd key `hold: "candle" | "phone" | <prop> | { type, share? (1), drop?: t | true (true = at the crowd's first panic / run phase) }` —
  //     each member (the share of them) carries that prop in its hand; dropped ones lie lit on the ground and gutter out.
  //   OBJ `candle_field { quad: [farL, farR, nearR, nearL], rows? (16), per? (60 at the near edge), size?: [far px, near px] (candle height;
  //     default 0.09 of a figure there), lit?: true | false | [[t0, t1]] (false = burnt out), burnt?: true (white stubs in grey paper shields,
  //     many lying over), shields? (true), seed? }` — a carpet of candles / stubs / dropped shields on the ground.
  //   OBJ `wheelchair { id, x, y, face? (1), rider?: "<actor>" (seated in it: the actor rides it, pose sit_chair), by?: "<actor>" (the pusher:
  //     snapped behind it, hands on the handles, walks every move), moves: [{ at, dur, to: [x, y], ease? ("none" with a pusher, else "inOut") }],
  //     jam?: [[t0, t1]] (judders in the crush), grab?: { at, by?: "<actor>", pull? (px, 26), dur? (0.5) } (yanked back: a dead one's hands on it),
  //     tip?: { at, dir? (1 forward | -1 back), dur? (0.5) } (an EMPTY chair tips over), scale?, color? }`.
  //   furniture `kind: "pew"` (oak, 220 × 45 × 50 units: seat, back, book ledge, two end panels; on end = `lay: "side"`; every furniture key)
  //     + `pair_carry { load: "pew" }`.
  //   OBJ `strap_lace { through: [[x, y] | "<furniture id>" | { obj, dx?, dy? } …], color? ("#2a3f6a"), w? (units, 1.4), grow?: { at, dur, by? }
  //     (laced on along its length; `by`'s hand follows the end), creak?: [t…] (tightened: a jolt + a creak), snap?: t (tears in the middle, the
  //     ends whip and drop), sag? (0.05) }` — luggage straps threaded through pews and the gate bars.
  //   crowd_barrier key `heave: { at, by?: "<actor>", end?: "L" | "R" (R), h? (units, 9: a hand's width), dur? (0.6), drop?: t }` — the barrier
  //     lying on someone: one end lifted (about the far foot), the heaver's hands on it (pose heave45); the pinned actor crawls out (its own
  //     steps) while it is up; at `drop` it falls back.
  {
    const hidC = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const fC = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const fC2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const fC3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const PC = (p) => `${fC(p[0])},${fC(p[1])}`;
    const smC = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const inWc = (L, t) => Array.isArray(L) && L.some((w) => Array.isArray(w) && t >= w[0] && t < (w[1] ?? 1e9));
    const rndC = (a) => { const x = Math.sin(a * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const byT = (a, b) => (a.t ?? 0) - (b.t ?? 0);
    const INKC = H.INK || "#111";
    const PA = (g, a) => el("path", Object.assign({ "stroke-linecap": "round", "stroke-linejoin": "round" }, a || {}), g);
    const L2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const hsOf = (A, st) => (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1);
    const ik2 = (A, T, l1, l2) => {
      const dx = T[0] - A[0], dy = T[1] - A[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
      const base = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
      const c1 = [A[0] + l1 * Math.cos(base + al), A[1] + l1 * Math.sin(base + al)], c2 = [A[0] + l1 * Math.cos(base - al), A[1] + l1 * Math.sin(base - al)];
      const mid = c1[1] > c2[1] ? c1 : c2, end = dist > l1 + l2 ? [A[0] + (dx / dist) * (l1 + l2 - 0.01), A[1] + (dy / dist) * (l1 + l2 - 0.01)] : T;
      return [mid, end];
    };
    const armTo = (J, O, i, T, w) => { if (!(w > 0)) return; const l1 = Math.hypot(J.elbow[i][0] - J.sh[0], J.elbow[i][1] - J.sh[1]) || 15, l2 = Math.hypot(J.hand[i][0] - J.elbow[i][0], J.hand[i][1] - J.elbow[i][1]) || 14; const [e, h] = ik2(J.sh, L2(J.hand[i], T, w), l1, l2); O.elbow[i] = e; O.hand[i] = h; };
    const circ = (x, y, r) => `M${fC(x - r)},${fC(y)}a${fC(r)},${fC(r)} 0 1,0 ${fC(2 * r)},0a${fC(r)},${fC(r)} 0 1,0 ${fC(-2 * r)},0`;
    const flameD = (x, y, h, w) => `M${fC(x - w)},${fC(y)}C${fC(x - w)},${fC(y - h * 0.5)} ${fC(x - w * 0.15)},${fC(y - h * 0.65)} ${fC(x)},${fC(y - h)}C${fC(x + w * 0.15)},${fC(y - h * 0.65)} ${fC(x + w)},${fC(y - h * 0.5)} ${fC(x + w)},${fC(y)}Z`;
    const ev = (S) => S._e45ev || hidC(S, "_e45ev", []);
    for (const k of ["candle_field", "wheelchair", "strap_lace"]) if (OBJ[k]) throw new Error("H2 stage: E045A object name taken: " + k);

    // ================================================================ 1. crowd_sea candles
    // one candle drawing shared by the sea's layers: glow (one path), paper shield, flame, core
    const candleLayer = (g, o) => {
      const C = o.candles === true ? {} : o.candles;
      return { g: el("g", {}, g), glow: PA(g, { fill: C.color || "#ffb347", stroke: "none", opacity: C.glow ?? 0.22 }), sh: PA(g, { fill: "#f3e7c8", stroke: "#8a7a5a" }), fl: PA(g, { fill: C.color || "#ffcf5a", stroke: "none" }), co: PA(g, { fill: "#fff6d8", stroke: "none" }), ly: PA(g, { fill: "#f4f0e4", stroke: "#8a8478" }) };
    };
    const seaDead = (o, P, t) => { // the sea's dead rule (as in the sea itself): [dead, down 0..1]
      const D = o.dead; if (!D || t < D.at) return [false, 0];
      const R = o.rows ?? 24, reach = D.from === "near" ? 1 - P.v : Array.isArray(D.from) ? Math.hypot(P.x - D.from[0], P.y - D.from[1]) / 400 : P.v, rows = (t - D.at) * (D.speed ?? 1.5) / R;
      if (reach > rows) return [false, 0];
      const since = (rows - reach) * R / (D.speed ?? 1.5);
      if (P.w < (D.share ?? 0.3)) return [true, 0];
      if (P.w < (D.share ?? 0.3) + (D.down ?? 0.25)) return [false, clamp(since / 0.6, 0, 1)];
      return [false, 0];
    };
    const seaPos = (o, P, t) => { // a member's feet (surge + bob) at t
      let x = P.x, y = P.y; const s = P.sz, su = o.surge, pan = clamp(seaKv(o.panic, t, 0.25), 0, 1);
      if (su) { const lag = (1 - P.v) * 0.9 + P.w * 0.3, u = smooth(clamp((t - su.at - lag) / (su.dur ?? 2.5), 0, 1)), dx = su.to[0] - x, dy = su.to[1] - y, L = Math.hypot(dx, dy) || 1, d = (su.dist ?? 60) * (s / 60) * u; x += (dx / L) * d; y += (dy / L) * d * 0.5; }
      const bob = Math.sin(t * (3 + P.w * 2) + P.k) * s * 0.025 * (o.bob ?? 1) * (1 + pan);
      return [x, y + bob, pan];
    };
    const seaKv = (v, t, d) => { if (v == null) return d; if (typeof v === "number") return v; if (!Array.isArray(v) || !v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t < v[i][0]) { const a = v[i - 1], b = v[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } return v[v.length - 1][1]; };
    const dropT = (o, P) => { const C = o.candles === true ? {} : o.candles, Dr = C.drop; if (!Dr) return null; if (rndC(P.q * 37.7 + 3) >= (Dr.share ?? 0.6)) return null; return Dr.at + (1 - P.v) * (Dr.spread ?? 1.2) + rndC(P.q * 11.3) * 0.5; };
    function drawCandles(o, L, list, t, m17) {
      const C = o.candles === true ? {} : o.candles, share = C.share ?? 1, shield = C.shield !== false;
      let gl = "", sh = "", fl = "", co = "", ly = "", swMax = 0;
      for (const P of list) {
        if (rndC(P.q * 53.1 + 1) >= share) continue;
        const [dead, down] = seaDead(o, P, t); if (dead || down >= 1) continue;
        const s = P.sz, td = dropT(o, P), fk = 1 + 0.16 * Math.sin(t * 17 + P.k * 1.7) + 0.08 * Math.sin(t * 29 + P.k);
        if (td != null && t >= td) { // dropped: it falls to the feet and lies there, guttering out
          const [x0, y0] = seaPos(o, P, td), a = t - td, u = smC(a / 0.25), out = clamp((a - 1.2) / (2.5 + rndC(P.q * 7) * 2), 0, 1);
          const hx = x0 + (P.side || 1) * 0.07 * s, hy = (m17 ? y0 - s + 0.27 * s : y0 - s * 0.78 + 0.2 * s), gy = y0 + 0.02 * s, cx = lerp(hx, hx + (P.side || 1) * 0.08 * s, u), cy = lerp(hy, gy, u * u);
          if (s >= 7) ly += `M${fC(cx - 0.05 * s)},${fC(cy)}L${fC(cx + 0.05 * s)},${fC(cy - 0.012 * s)}L${fC(cx + 0.05 * s)},${fC(cy + 0.012 * s)}L${fC(cx - 0.05 * s)},${fC(cy + 0.024 * s)}Z`;
          if (out < 1) { const fh = 0.07 * s * (1 - out) * fk; fl += flameD(cx + 0.05 * s, cy, fh, 0.018 * s * (1 - out * 0.5)); gl += circ(cx + 0.05 * s, cy - fh * 0.4, 0.1 * s * (1 - out)); }
          continue;
        }
        const [x, yy, pan] = seaPos(o, P, t), y = yy + down * s * 0.6, top = m17 ? y - s : y - s * 0.78, up = P.q < pan;
        const hx = up ? x + (P.side || 1) * 0.16 * s : x + (P.side || 1) * 0.07 * s, hy = up ? top + 0.02 * s : top + (m17 ? 0.27 : 0.2) * s;
        const fh = 0.1 * s * fk, fw = 0.028 * s;
        if (s < 7) { fl += circ(hx, hy - 0.03 * s, Math.max(0.5, 0.035 * s)); gl += circ(hx, hy - 0.03 * s, Math.max(1.6, 0.13 * s)); continue; }
        if (shield) sh += `M${fC(hx - 0.04 * s)},${fC(hy)}L${fC(hx - 0.055 * s)},${fC(hy - 0.09 * s)}L${fC(hx + 0.055 * s)},${fC(hy - 0.09 * s)}L${fC(hx + 0.04 * s)},${fC(hy)}Z`;
        fl += flameD(hx, hy - 0.03 * s, fh, fw); co += flameD(hx, hy - 0.035 * s, fh * 0.45, fw * 0.45); gl += circ(hx, hy - 0.07 * s, 0.22 * s);
        swMax = Math.max(swMax, s);
      }
      L.glow.setAttribute("d", gl); L.sh.setAttribute("d", sh); L.fl.setAttribute("d", fl); L.co.setAttribute("d", co); L.ly.setAttribute("d", ly);
      const w = fC2(Math.max(0.3, swMax * 0.008)); L.sh.setAttribute("stroke-width", w); L.ly.setAttribute("stroke-width", w);
    }
    if (OBJ.crowd_sea) {
      const cs0 = OBJ.crowd_sea;
      OBJ.crowd_sea = Object.assign({}, cs0, {
        make(g, o, id) {
          const E = cs0.make(g, o, id);
          if (o && o.candles) {
            if (E.m17 && Array.isArray(E.L)) { for (const Ly of E.L) Ly.c45 = candleLayer(Ly.G, o); }
            else E.c45 = candleLayer(E.G, o);
          }
          return E;
        },
        draw(E, o, t, on, ...rest) {
          cs0.draw(E, o, t, on, ...rest);
          if (!o || !o.candles || !on) return;
          if (E.m17 && Array.isArray(E.L)) { for (const Ly of E.L) if (Ly.c45) drawCandles(o, Ly.c45, Ly.rows.flat(), t, true); }
          else if (E.c45 && E.P) drawCandles(o, E.c45, E.P, t, false);
        },
      });
    }
    // ================================================================ 2. crowd `hold` (a prop in every member's hand) + the dropped ones
    function holdCfg(C) { const h = C.hold, o = typeof h === "string" ? { type: h } : h && typeof h === "object" ? { ...h } : null; if (o && o.type === "candle" && !o.plain) o.type = "procession_candle"; return o; }
    function holdDropT(C, m, mi) {
      const h = holdCfg(C); if (!h || h.drop == null || h.drop === false) return null;
      if (typeof h.drop === "number") return h.drop + rndC(mi * 3.1 + 7) * 0.6;
      const ph = crowdPhases(C).find((p, i) => i > 0 && (p.panic || p.behavior === "panic" || (p.behavior === "move" && /run|sprint/.test((p.go || {}).gait || ""))));
      return ph ? ph.at + (m.delay || 0) + rndC(mi * 3.1 + 7) * 0.4 : null;
    }
    function postHold(S) {
      for (const cw of S.crowds || []) {
        const C = cw.C, h = holdCfg(C); if (!h || !h.type || !H.PROPS[h.type]) continue;
        const share = h.share ?? 1, P = { type: h.type, ...(h.scale ? { scale: h.scale } : {}) };
        const drops = [];
        cw.m.forEach((m, i) => { if (rndC(i * 1.37 + 0.5) >= share || !m.F) return; try { H.setProp(m.F, { ...P }); hidC(m, "_h45", { on: true, td: holdDropT(C, m, i) }); if (m._h45.td != null) drops.push({ m, mi: i, td: m._h45.td }); } catch (e) { /* */ } });
        const prev = C._wx;
        hidC(C, "_wx", (C2, m, tz, x, y, face, pose) => {
          const R = m._h45;
          if (R) { const want = !(R.td != null && tz >= R.td); if (want !== R.on) { try { H.setProp(m.F, want ? { ...P } : null); } catch (e) { /* */ } R.on = want; } }
          return prev ? prev(C2, m, tz, x, y, face, pose) : null;
        });
        if (drops.length) { const o = { type: "__hold45", _stage: S }; hidC(o, "_D", { C, drops, type: h.type }); const g = el("g", {}, S.back); S.objs.push({ o, g, E: OBJ.__hold45.make(g, o), sortable: false }); }
        if (drops.length) { const ts = drops.map((d) => d.td).sort((a, b) => a - b); for (let i = 0; i < Math.min(4, ts.length); i++) ev(S).push({ T: ts[Math.floor((i * ts.length) / Math.min(4, ts.length))], g: "e45-candle-drop", vol: 0.35, why: "dropped " + h.type }); }
      }
    }
    OBJ.__hold45 = {
      make: (g) => ({ G: g, ly: PA(g, { fill: "#f4f0e4", stroke: INKC }), fl: PA(g, { fill: "#ffcf5a", stroke: "none" }), gl: PA(g, { fill: "#ffb347", stroke: "none", opacity: 0.25 }), ph: PA(g, { fill: "#1d2024", stroke: INKC }), sc: PA(g, { fill: "#9fd3ff", stroke: "none" }) }),
      draw(E, o, t, on, S) {
        S = S || o._stage; const D = o._D; if (!S || !D) return;
        let ly = "", fl = "", gl = "", ph = "", sc = "", sw = 1;
        for (const d of D.drops) {
          if (t < d.td) continue;
          if (!d.p) { const cs = crowdState(D.C, d.m, d.td); d.p = [cs.x + (d.mi % 2 ? 6 : -6), cs.y + 2]; d.s = scaleAt(S.plate, cs.y, cs.x, D.C.ground) * (D.C.scale || 1); }
          const s = d.s, [x, y] = d.p, a = t - d.td, k = smC(a / 0.25), yy = lerp(y - 40 * s, y, k * k); sw = Math.max(sw, 0.6 * s);
          if (D.type === "phone") { ph += `M${fC(x - 3.4 * s)},${fC(yy - 1)}L${fC(x + 3.4 * s)},${fC(yy - 1.4 * s)}L${fC(x + 3.4 * s)},${fC(yy)}L${fC(x - 3.4 * s)},${fC(yy + 0.4 * s)}Z`; if (a < 6) sc += `M${fC(x - 2.8 * s)},${fC(yy - 0.8)}L${fC(x + 2.8 * s)},${fC(yy - 1.2 * s)}L${fC(x + 2.8 * s)},${fC(yy - 0.4 * s)}L${fC(x - 2.8 * s)},${fC(yy)}Z`; continue; }
          ly += `M${fC(x - 4 * s)},${fC(yy)}L${fC(x + 4 * s)},${fC(yy - 0.8 * s)}L${fC(x + 4 * s)},${fC(yy + 0.8 * s)}L${fC(x - 4 * s)},${fC(yy + 1.6 * s)}Z`;
          const out = clamp((a - 1) / 3.5, 0, 1); if (out < 1) { const fh = 5 * s * (1 - out) * (1 + 0.15 * Math.sin(t * 17 + d.mi)); fl += flameD(x + 4.4 * s, yy, fh, 1.3 * s); gl += circ(x + 4.4 * s, yy - fh * 0.4, 7 * s * (1 - out)); }
        }
        E.ly.setAttribute("d", ly); E.fl.setAttribute("d", fl); E.gl.setAttribute("d", gl); E.ph.setAttribute("d", ph); E.sc.setAttribute("d", sc);
        E.ly.setAttribute("stroke-width", fC2(sw * 0.5)); E.ph.setAttribute("stroke-width", fC2(sw * 0.5));
      },
    };
    // ================================================================ 3. candle_field
    OBJ.candle_field = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), P: [] }, S = o._stage, [fL, fR, nR, nL] = o.quad || [[0, 0], [1, 0], [1, 1], [0, 1]], rows = o.rows ?? 16, per = o.per ?? 60, sd = String(id) + ":" + (o.seed ?? 0);
        let seed = 0; for (let i = 0; i < sd.length; i++) seed = (seed * 31 + sd.charCodeAt(i)) % 100003;
        const szAt = (p) => (S ? 0.09 * 100 * scaleAt(S.plate, p[1], p[0]) : 8);
        const sz0 = o.size ? o.size[0] : szAt(L2(fL, fR, 0.5)), sz1 = o.size ? o.size[1] : szAt(L2(nL, nR, 0.5));
        for (let r = 0; r < rows; r++) {
          const v = rows > 1 ? Math.pow(r / (rows - 1), 1.5) : 1, A = L2(fL, nL, v), B = L2(fR, nR, v), s = lerp(sz0, sz1, v), n = Math.max(3, Math.round(per * (0.35 + 0.65 * v)));
          for (let i = 0; i < n; i++) { const q = rndC(seed + r * 131.7 + i * 7.31), u = (i + 0.5 + (q - 0.5) * 0.9) / n; if (u < 0 || u > 1) continue; const p = L2(A, B, u); E.P.push({ x: p[0], y: p[1] + (rndC(q * 91) - 0.5) * s * 0.5, s, q, k: E.P.length }); }
        }
        E.P.sort((a, b) => a.y - b.y);
        // H2-E045 pass E: a burnt-out field (burnt / lit false) = low warm wax stubs on pale puddles and paper shields lying flat, soft
        // low-contrast edges — the standing grey shield round a white stub read as hundreds of tiny white boxes (look2 10:11)
        E.burnt45 = !!o.burnt || o.lit === false;
        E.pu = E.burnt45 ? PA(E.G, { fill: "#d6ccb6", stroke: "none", opacity: 0.55 }) : null;
        E.sh = PA(E.G, E.burnt45 ? { fill: "#bdb6a6", stroke: "#968d7c", opacity: 0.8 } : { fill: o.burnt ? "#b9b4aa" : "#f3e7c8", stroke: "#6f6a60" });
        E.st = PA(E.G, E.burnt45 ? { fill: "#e6dcc4", stroke: "#8d8270" } : { fill: "#f4f1e8", stroke: "#77736a" });
        E.wk = PA(E.G, { fill: "none", stroke: "#2a2622" });
        E.gl = PA(E.G, { fill: "#ffb347", stroke: "none", opacity: 0.2 });
        E.fl = PA(E.G, { fill: "#ffcf5a", stroke: "none" });
        // H2-E045 pass F (look3 10:11, motion ≥ 55): the cream wax stubs / white lying candles still read as tiny white boxes on the pale stone,
        // next to the plate's own painted remains (dark glass votive rings). A burnt field at m55 draws SOOTED VOTIVES in that style: squat
        // dark glass cups with a dark rim ellipse, toppled ones lying dark, the dropped paper shields muted and edge-less; no white anywhere.
        if (E.burnt45 && S && S.m55) {
          E.soot = true; E.pu.setAttribute("fill", "#2e2924"); E.pu.setAttribute("opacity", 0.14);
          E.sh.setAttribute("fill", "#a49a88"); E.sh.setAttribute("stroke", "none"); E.sh.setAttribute("opacity", 0.42);
          E.st.setAttribute("fill", "#40372f"); E.st.setAttribute("stroke", "#1d1916");
          E.wk.setAttribute("fill", "#6a6055"); E.wk.setAttribute("stroke", "#1d1916");
        }
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const burnt = !!o.burnt || o.lit === false, lit = !burnt && (o.lit == null || o.lit === true || inWc(o.lit, t));
        let sh = "", st = "", wk = "", gl = "", fl = "", pu = "", sw = 0.4;
        for (const P of E.P) {
          const s = P.s, x = P.x, y = P.y, lying = burnt && P.q < 0.45, hh = (burnt ? 0.35 : 0.8) * s, w = 0.12 * s; sw = Math.max(sw, s * 0.03);
          if (s < 3) { if (lit) fl += circ(x, y - hh, Math.max(0.4, 0.12 * s)); else st += circ(x, y, Math.max(0.3, 0.1 * s)); continue; }
          if (E.soot) { // m55 burnt: a sooted votive cup (standing) or a toppled one (lying); a muted dropped shield now and then
            const cw = w * 1.25, ch = hh * (0.6 + 0.45 * P.q);
            pu += `M${fC(x - 0.3 * s)},${fC(y)}a${fC(0.3 * s)},${fC(0.08 * s)} 0 1,0 ${fC(0.6 * s)},0a${fC(0.3 * s)},${fC(0.08 * s)} 0 1,0 ${fC(-0.6 * s)},0Z`;
            if (lying) { const a = (P.q * 7 % 1 - 0.5) * 0.8, ca = Math.cos(a), sa = Math.sin(a), L = ch * 1.1; st += `M${fC(x - sa * cw * 0.5)},${fC(y + ca * cw * 0.5 - cw)}L${fC(x + ca * L - sa * cw * 0.5)},${fC(y + sa * L + ca * cw * 0.5 - cw)}L${fC(x + ca * L + sa * cw * 0.5)},${fC(y + sa * L - ca * cw * 0.5 - cw)}L${fC(x + sa * cw * 0.5)},${fC(y - ca * cw * 0.5 - cw)}Z`; }
            else { st += `M${fC(x - cw * 1.05)},${fC(y)}L${fC(x - cw)},${fC(y - ch)}L${fC(x + cw)},${fC(y - ch)}L${fC(x + cw * 1.05)},${fC(y)}Z`; wk += `M${fC(x - cw)},${fC(y - ch)}a${fC(cw)},${fC(cw * 0.38)} 0 1,0 ${fC(2 * cw)},0a${fC(cw)},${fC(cw * 0.38)} 0 1,0 ${fC(-2 * cw)},0Z`; }
            if (o.shields !== false && P.q > 0.82) { const d = (P.q * 13 % 1 - 0.5) * s; sh += `M${fC(x + d - 0.3 * s)},${fC(y + 0.06 * s)}L${fC(x + d + 0.25 * s)},${fC(y - 0.02 * s)}L${fC(x + d + 0.32 * s)},${fC(y + 0.1 * s)}L${fC(x + d - 0.2 * s)},${fC(y + 0.15 * s)}Z`; }
            continue;
          }
          if (lying) { const a = (P.q * 7 % 1 - 0.5) * 0.8, ca = Math.cos(a), sa = Math.sin(a); st += `M${fC(x)},${fC(y)}L${fC(x + ca * hh * 1.6)},${fC(y + sa * hh * 1.6)}L${fC(x + ca * hh * 1.6 - sa * w)},${fC(y + sa * hh * 1.6 + ca * w)}L${fC(x - sa * w)},${fC(y + ca * w)}Z`; if (o.shields !== false && P.q < 0.25) sh += `M${fC(x - 0.4 * s)},${fC(y + 0.1 * s)}L${fC(x + 0.5 * s)},${fC(y - 0.05 * s)}L${fC(x + 0.45 * s)},${fC(y + 0.2 * s)}Z`; continue; }
          if (E.burnt45) { // a melted stub: short, rounded top, on its puddle; a shield (if any) lies crumpled flat beside it
            const h2 = hh * (0.55 + 0.5 * P.q); pu += `M${fC(x - 0.34 * s)},${fC(y)}a${fC(0.34 * s)},${fC(0.09 * s)} 0 1,0 ${fC(0.68 * s)},0a${fC(0.34 * s)},${fC(0.09 * s)} 0 1,0 ${fC(-0.68 * s)},0Z`;
            st += `M${fC(x - w * 1.15)},${fC(y)}L${fC(x - w)},${fC(y - h2)}Q${fC(x)},${fC(y - h2 - w * 0.9)} ${fC(x + w)},${fC(y - h2)}L${fC(x + w * 1.15)},${fC(y)}Z`;
            if (o.shields !== false && P.q > 0.7) { const d = (P.q * 13 % 1 - 0.5) * s; sh += `M${fC(x + d - 0.3 * s)},${fC(y + 0.06 * s)}L${fC(x + d + 0.25 * s)},${fC(y - 0.02 * s)}L${fC(x + d + 0.32 * s)},${fC(y + 0.1 * s)}L${fC(x + d - 0.2 * s)},${fC(y + 0.15 * s)}Z`; }
            continue;
          }
          st += `M${fC(x - w)},${fC(y)}L${fC(x - w)},${fC(y - hh)}L${fC(x + w)},${fC(y - hh)}L${fC(x + w)},${fC(y)}Z`;
          if (o.shields !== false && P.q > 0.4) sh += `M${fC(x - 0.32 * s)},${fC(y - 0.1 * s)}L${fC(x - 0.4 * s)},${fC(y - hh - 0.25 * s)}L${fC(x + 0.4 * s)},${fC(y - hh - 0.25 * s)}L${fC(x + 0.32 * s)},${fC(y - 0.1 * s)}Z`;
          if (lit) { const out = Array.isArray(o.lit) ? (() => { const w0 = o.lit.find((w) => t >= w[0] && t < (w[1] ?? 1e9)); return w0 && w0[1] != null ? clamp((t - (w0[1] - 3 * P.q - 0.5)) / 0.4, 0, 1) : 0; })() : 0; if (out < 1) { const fh = 0.45 * s * (1 + 0.18 * Math.sin(t * 15 + P.k * 1.3)) * (1 - out); fl += flameD(x, y - hh, fh, 0.11 * s); gl += circ(x, y - hh - fh * 0.4, 0.9 * s); } }
          else wk += `M${fC(x)},${fC(y - hh)}l${fC(0.04 * s)},${fC(-0.18 * s)}`;
        }
        if (E.pu) E.pu.setAttribute("d", pu);
        E.sh.setAttribute("d", sh); E.st.setAttribute("d", st); E.wk.setAttribute("d", wk); E.gl.setAttribute("d", gl); E.fl.setAttribute("d", fl);
        const w = fC2(Math.max(0.3, sw) * (E.burnt45 ? 0.6 : 1)); E.sh.setAttribute("stroke-width", w); E.st.setAttribute("stroke-width", w); E.wk.setAttribute("stroke-width", w);
      },
    };

    // ================================================================ 4. the wheelchair (rider seat, pusher, jam, grab, tip)
    const wcScale = (o, S, p) => scaleAt(S.plate, p[1], p[0]) * (o.scale || 1);
    function wcPos(o, t) {
      let x = o.x, y = o.y, dist = 0;
      for (const m of o.moves || []) {
        if (!Array.isArray(m.to) || t < m.at) break;
        const ez = EASE[m.ease || (o.by ? "none" : "inOut")] || EASE.inOut, u = ez(clamp((t - m.at) / Math.max(0.05, m.dur ?? 1.5), 0, 1));
        const nx = lerp(x, m.to[0], u), ny = lerp(y, m.to[1], u); dist += Math.hypot(nx - x, ny - y); x = nx; y = ny;
        if (u < 1) break;
      }
      let dx = 0, dy = 0, tilt = 0;
      if (inWc(o.jam, t)) { dx += Math.sin(t * 41) * 2.2; dy += Math.cos(t * 33) * 0.8; tilt += Math.sin(t * 27) * 2; }
      const G = o.grab; if (G && t >= G.at) { const u = smC((t - G.at) / (G.dur ?? 0.5) * 2), dir = G._dir || -(o.face === -1 ? -1 : 1); dx += dir * (G.pull ?? 26) * u; tilt += -8 * u * (1 - smC((t - G.at - 0.6) / 0.5)) * 0.6 + -4 * u; }
      let tip = 0; const T = o.tip; if (T && t >= T.at) { const u = clamp((t - T.at) / (T.dur ?? 0.5), 0, 1); tip = 82 * u * u; if (u >= 1) { const b = t - T.at - (T.dur ?? 0.5); tip = 82 - 5 * Math.exp(-b * 9) * Math.abs(Math.sin(b * 20)); } tip *= T.dir === -1 ? -1 : 1; }
      return { x: x + dx, y: y + dy, dist, tilt, tip };
    }
    OBJ.wheelchair = {
      make(g, o) {
        const E = { G: el("g", {}, g) };
        E.in = el("g", {}, E.G);
        E.ch = el("g", {}, E.in); if (H.PROPS.wheelchair) H.PROPS.wheelchair(E.ch, o);
        E.sp = PA(E.in, { fill: "none", stroke: "#c7ced4" });
        return E;
      },
      seat(o, name, t, S) {
        S = S || o._stage; const p = wcPos(o, t), f = o.face === -1 ? -1 : 1, s = wcScale(o, S, [p.x, p.y]);
        return { x: p.x + f * -1 * s, y: p.y, face: f, s, z: p.y + 0.6, pose: "sit_chair" };
      },
      handle(o, t, S) { S = S || o._stage; const p = wcPos(o, t), f = o.face === -1 ? -1 : 1, s = wcScale(o, S, [p.x, p.y]); return [p.x + f * -19 * s, p.y - 48 * s]; },
      gripPt(o, t, S) { return OBJ.wheelchair.handle(o, t, S); },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        if (S && !E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const p = wcPos(o, t), f = o.face === -1 ? -1 : 1, s = wcScale(o, S, [p.x, p.y]);
        const piv = o.tip && o.tip.dir === -1 ? [-6, 0] : [12.6, 0];
        E.in.setAttribute("transform", `translate(${PC([p.x, p.y])}) scale(${fC3(f * s)},${fC3(s)}) rotate(${fC(p.tip + p.tilt)},${piv[0]},${piv[1]})`);
        const a = p.dist / (11 * s), r = 8.6, c = [-6, -11]; let d = ""; for (let i = 0; i < 3; i++) { const an = a + (i * Math.PI) / 3; d += `M${fC2(c[0] - Math.cos(an) * r)},${fC2(c[1] - Math.sin(an) * r)}L${fC2(c[0] + Math.cos(an) * r)},${fC2(c[1] + Math.sin(an) * r)}`; }
        E.sp.setAttribute("d", d); E.sp.setAttribute("stroke-width", 0.6);
        o._z = o.z ?? p.y + 0.2;
      },
    };
    function preWheel(S) {
      for (const ob of S.objs || []) {
        const o = ob.o; if (o.type !== "wheelchair") continue;
        const f = o.face === -1 ? -1 : 1;
        if (o.rider && S.actors[o.rider] && !S.actors[o.rider].ride && o.id) { const R = S.actors[o.rider]; R.ride = o.id; R.seat = R.seat || "in"; }
        if (o.grab && o.grab.by && S.actors[o.grab.by]) { const B = S.actors[o.grab.by], pb = posBefore(B, o.grab.at); hidC(o.grab, "_dir", Math.sign(pb[0] - wcPos({ ...o, grab: null }, o.grab.at).x) || -f); hidC(B, "_wcg45", { o, t0: o.grab.at - 0.15, t1: o.grab.at + (o.grab.hold ?? 1.2) }); }
        const pusher = o.by && S.actors[o.by]; if (!pusher) continue;
        const spot = (p) => { const s = wcScale(o, S, p); return [Math.round(p[0] - f * 35 * s), Math.round(p[1])]; };
        const s0 = spot([o.x, o.y]); pusher.x = s0[0]; pusher.y = s0[1];
        const add = [{ t: 0, face: f }]; let from = [o.x, o.y];
        for (const m of o.moves || []) { if (!Array.isArray(m.to)) continue; add.push({ t: m.at, go: { to: spot(m.to), dur: m.dur ?? 1.5, gait: o.gait || "walk", face: f } }); from = m.to; }
        pusher.do = [...(pusher.do || []), ...add].sort(byT);
        hidC(pusher, "_wcp45", { o, t0: 0, t1: o.release ?? 1e9 });
        for (const m of o.moves || []) if (Array.isArray(m.to)) ev(S).push({ T: m.at + 0.05, g: "cart-roll", vol: 0.35, why: "wheelchair rolled", x: o.x });
        for (const w of o.jam || []) if (Array.isArray(w)) ev(S).push({ T: w[0], g: "cart-rattle", vol: 0.45, why: "wheelchair jammed", x: o.x });
      }
    }

    // ================================================================ 5. pews (furniture kind) + pair_carry load
    const B46 = window.H2Stage && window.H2Stage.B46, FURp = B46 && B46.FUR;
    if (FURp && !FURp.pew) {
      const W = 220, D = 45;
      FURp.pew = { W, D, H: 50, body: "#8a5a32", top: "#9c6a3e", dark: "#5a3a20", parts: [
        { c: [0, 22, -4], s: [W - 8, 3, 32], col: "top" }, // the seat
        { c: [0, 25, 13.5], s: [W - 8, 25, 3], col: "body" }, // the back
        { c: [0, 4, 11], s: [W - 8, 18, 2], col: "dark" }, // the panel under the seat
        { c: [0, 36, 18.5], s: [W - 8, 2, 6], col: "top" }, // the book ledge behind
        { c: [-(W / 2 - 2), 0, 0], s: [4, 52, D - 4], col: "body" }, { c: W / 2 - 2 > 0 ? [W / 2 - 2, 0, 0] : [0, 0, 0], s: [4, 52, D - 4], col: "body" }, // the two ends
      ] };
    }
    if (PC25 && PC25.LOAD && !PC25.LOAD.pew) {
      PC25.LOAD.pew = { kind: "box", span: 200, over: 8, w: 40, h: 46, color: "#8a5a32", draw: (X) => {
        const { P3, face, p0, p1, u, sd, up, v3, shade } = X, hw = 20, h = 46, kb = -h * 0.62, kt = h * 0.38;
        const box = (f0, f1, j0, j1, k0, k1, col) => {
          const a0 = v3.lerp(p0, p1, f0), a1 = v3.lerp(p0, p1, f1), C = (a, j, k) => P3(a ? a1 : a0, j, k);
          face([C(0, j0, k1), C(1, j0, k1), C(1, j1, k1), C(0, j1, k1)], up, shade(col, 0.18));
          face([C(0, j0, k0), C(0, j1, k0), C(1, j1, k0), C(1, j0, k0)], v3.mul(up, -1), shade(col, -0.35));
          face([C(0, j1, k0), C(0, j1, k1), C(1, j1, k1), C(1, j1, k0)], sd, col);
          face([C(0, j0, k0), C(1, j0, k0), C(1, j0, k1), C(0, j0, k1)], v3.mul(sd, -1), shade(col, -0.08));
          face([C(0, j0, k0), C(0, j0, k1), C(0, j1, k1), C(0, j1, k0)], v3.mul(u, -1), shade(col, -0.2));
          face([C(1, j0, k0), C(1, j1, k0), C(1, j1, k1), C(1, j0, k1)], u, shade(col, -0.2));
        };
        box(0.02, 0.98, -hw, hw * 0.45, kb + 0.44 * h, kb + 0.5 * h, "#9c6a3e");
        box(0.02, 0.98, hw * 0.45, hw * 0.6, kb + 0.5 * h, kt, "#8a5a32");
        box(0.02, 0.98, hw * 0.38, hw * 0.46, kb + 0.08 * h, kb + 0.44 * h, "#5a3a20");
        box(0, 0.025, -hw, hw * 0.75, kb, kt + 2, "#8a5a32"); box(0.975, 1, -hw, hw * 0.75, kb, kt + 2, "#8a5a32");
      } };
    }

    // ================================================================ 6. strap_lace
    function lacePts(o, t, S) {
      const out = [];
      for (const q of o.through || []) {
        if (Array.isArray(q)) { out.push(q); continue; }
        const id = typeof q === "string" ? q : q && q.obj, ob = id && S.objs.find((x) => x.o.id === id); if (!ob) continue;
        const T = OBJ[ob.o.type]; let p = T && T.gripPt ? T.gripPt(ob.o, t, S) : [ob.o.x, ob.o.y];
        if (!p) continue; p = [p[0] + ((q && q.dx) || 0), p[1] + ((q && q.dy) || 0)]; out.push(p);
      }
      return out;
    }
    OBJ.strap_lace = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.i = PA(E.G, { fill: "none", stroke: INKC }); E.c = PA(E.G, { fill: "none", stroke: o.color || "#2a3f6a" }); E.b = PA(E.G, { fill: "#b9c0c6", stroke: INKC }); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        if (S && !E._ad) { E._ad = true; if (o.layer === "actors") { const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; } }
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        let pts = lacePts(o, t, S); if (pts.length < 2) { E.i.setAttribute("d", ""); E.c.setAttribute("d", ""); E.b.setAttribute("d", ""); return; }
        const s = scaleAt(S.plate, pts[0][1], pts[0][0]), lw = Math.max(1, (o.w ?? 1.4) * s), sag = o.sag ?? 0.05;
        let jo = 0; for (const c of o.creak || []) { const a = t - c; if (a >= 0 && a < 0.35) jo += Math.sin(a * 60) * 2.2 * (1 - a / 0.35); }
        // total length + the grown share
        const segs = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(L); tot += L; }
        const G = o.grow, grown = G ? clamp((t - G.at) / Math.max(0.1, G.dur ?? 2), 0, 1) * tot : tot;
        const snap = o.snap != null && t >= o.snap ? t - o.snap : -1;
        let d = "", acc = 0;
        const half = tot / 2;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], L = segs[i - 1]; if (acc >= grown) break;
          const u1 = Math.min(1, (grown - acc) / L);
          for (let k = 0; k <= 8; k++) {
            const u = (k / 8) * u1, p = L2(a, b, u), sg = Math.sin(Math.PI * u) * sag * L, along = acc + u * L;
            let x = p[0] + jo * 0.3, y = p[1] + sg + jo;
            if (snap >= 0) { const side = along < half ? -1 : 1, dd = Math.abs(along - half), fall = Math.min(1, snap / 0.6); y += fall * fall * 0.6 * dd + Math.sin(snap * 22) * 8 * Math.exp(-snap * 5) * (dd / Math.max(1, half)); x += side * 6 * fall; if (dd < 6) continue; }
            d += (k === 0 ? "M" : "L") + PC([x, y]);
          }
          acc += L;
        }
        E.i.setAttribute("d", d); E.i.setAttribute("stroke-width", fC(lw + 1.6)); E.c.setAttribute("d", d); E.c.setAttribute("stroke-width", fC(lw));
        const bp = L2(pts[0], pts[1], 0.5), bw = 2.2 * s; E.b.setAttribute("d", grown > segs[0] * 0.5 && snap < 0 ? `M${fC(bp[0] - bw)},${fC(bp[1] - bw * 0.7)}L${fC(bp[0] + bw)},${fC(bp[1] - bw * 0.7)}L${fC(bp[0] + bw)},${fC(bp[1] + bw * 0.7)}L${fC(bp[0] - bw)},${fC(bp[1] + bw * 0.7)}Z` : "");
        E.b.setAttribute("stroke-width", fC2(Math.max(0.4, 0.4 * s)));
        o._z = o.z ?? Math.max(...pts.map((p) => p[1])) + 1;
        if (G && G.by) { const tip = (() => { let a2 = 0; for (let i = 1; i < pts.length; i++) { if (a2 + segs[i - 1] >= grown) return L2(pts[i - 1], pts[i], (grown - a2) / segs[i - 1]); a2 += segs[i - 1]; } return pts[pts.length - 1]; })(); hidC(o, "_tip45", tip); }
      },
    };
    function preStrap(S) {
      for (const ob of S.objs || []) {
        const o = ob.o; if (o.type !== "strap_lace") continue;
        if (o.grow && o.grow.by && S.actors[o.grow.by]) hidC(S.actors[o.grow.by], "_sl45", { o, t0: o.grow.at, t1: o.grow.at + (o.grow.dur ?? 2) });
        if (o.grow) ev(S).push({ T: o.grow.at + 0.1, g: "rope-tie", vol: 0.4, why: "strap laced" });
        for (const c of o.creak || []) ev(S).push({ T: c, g: "rs-rope-creak", vol: 0.5, why: "strap creaks" });
        if (o.snap != null) ev(S).push({ T: o.snap, g: "cable-whip-snap", vol: 0.7, why: "strap snaps" });
      }
    }

    // ================================================================ 7. crowd_barrier heave
    function heaveGeom(o, t, S) {
      const R = o._cp48, Hv = o.heave; if (!R || !R.it || !Hv || !B46) return null;
      const it = R.it, d = (R.fall && R.fall.d) || R.dirW || [0, 1], G0 = B46.g3(S, it.x, it.y), c3 = [G0[0] + d[0] * it.H / 2, G0[1], G0[2] + d[1] * it.H / 2];
      const u3 = it.u3 || [1, 0], hw = it.W / 2, A = B46.pj(S, [c3[0] - u3[0] * hw, c3[1], c3[2] - u3[1] * hw]), B = B46.pj(S, [c3[0] + u3[0] * hw, c3[1], c3[2] + u3[1] * hw]);
      const R0 = A[0] > B[0] ? A : B, L0 = A[0] > B[0] ? B : A, lift = Hv.end === "L" ? L0 : R0, piv = Hv.end === "L" ? R0 : L0;
      const up = smC((t - Hv.at) / (Hv.dur ?? 0.6)) * (1 - (Hv.drop != null ? smC((t - Hv.drop) / 0.25) : 0));
      const s = scaleAt(S.plate, lift[1], lift[0]), dist = Math.hypot(lift[0] - piv[0], lift[1] - piv[1]) || 1, ang = (Math.atan2((Hv.h ?? 9) * s * up, dist) / D2R) * (lift[0] > piv[0] ? -1 : 1);
      const a = ang * D2R, ca = Math.cos(a), sa = Math.sin(a), lp = [piv[0] + (lift[0] - piv[0]) * ca - (lift[1] - piv[1]) * sa, piv[1] + (lift[0] - piv[0]) * sa + (lift[1] - piv[1]) * ca - (Hv.grip ?? 10) * s];
      return { ang, piv, lift, lp, up };
    }
    if (OBJ.crowd_barrier) {
      const cb0 = OBJ.crowd_barrier;
      OBJ.crowd_barrier = Object.assign({}, cb0, {
        draw(E, o, t, on, S) {
          cb0.draw(E, o, t, on, S);
          if (!o || !o.heave) return;
          const Gm = heaveGeom(o, t, S || o._stage);
          if (E && E.G) E.G.setAttribute("transform", Gm && Gm.ang ? `rotate(${fC2(Gm.ang)},${fC(Gm.piv[0])},${fC(Gm.piv[1])})` : "");
        },
      });
      OBJ.crowd_barrier.heaveGeom = heaveGeom;
    }
    function preHeave(S) {
      for (const ob of S.objs || []) {
        const o = ob.o; if (o.type !== "crowd_barrier" || !o.heave) continue;
        const Hv = o.heave, B = Hv.by && S.actors[Hv.by];
        if (B) { const back = poseBefore(B, Hv.at) || "stand"; B.do = [...(B.do || []), { t: +Math.max(0, Hv.at - 0.3).toFixed(3), pose: "heave45", blend: 0.3 }, ...(Hv.drop != null ? [{ t: +(Hv.drop + 0.3).toFixed(3), pose: back, blend: 0.4 }] : [])].sort(byT); hidC(B, "_hv45", { o, t0: Hv.at - 0.3, t1: Hv.drop != null ? Hv.drop + 0.3 : 1e9 }); }
        ev(S).push({ T: Hv.at, g: "cp-scrape-metal", vol: 0.5, why: "barrier heaved up" }); if (Hv.drop != null) ev(S).push({ T: Hv.drop + 0.2, g: "cp-scrape-metal", vol: 0.6, why: "barrier dropped" });
      }
    }

    // ================================================================ joints: pusher / grabber hands on the chair, the lacer's hand, the heaver's hands
    HOOKS.onJoints("e045a_crowd", (A, st, t, depth, J) => {
      if (!A || !st || !J || !J.hand || !CUR || (!A._wcp45 && !A._wcg45 && !A._sl45 && !A._hv45)) return J;
      try {
        const hs = hsOf(A, st), f = st.face || 1, toL = (p) => [(p[0] - st.x) / (f * hs), (p[1] - st.y) / hs], X = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
        const both = (p, w, dy) => { const l = toL(p); armTo(J, X, 1, [l[0], l[1]], w); armTo(J, X, 0, [l[0] - 1.5, l[1] + (dy ?? 1.5)], w); return X; };
        if (A._wcp45 && t >= A._wcp45.t0 && t < A._wcp45.t1) { const R = A._wcp45; return both(OBJ.wheelchair.handle(R.o, t, CUR), 1); }
        if (A._wcg45) { const R = A._wcg45; if (t >= R.t0 && t < R.t1) { const w = smC((t - R.t0) / 0.15) * (1 - smC((t - R.t1 + 0.2) / 0.2)); return both(OBJ.wheelchair.handle(R.o, t, CUR), w, 4); } }
        if (A._sl45) { const R = A._sl45; if (t >= R.t0 && t < R.t1 + 0.2 && R.o._tip45) { const w = smC((t - R.t0) / 0.2) * (1 - smC((t - R.t1) / 0.2)); armTo(J, X, 1, toL(R.o._tip45), w); return X; } }
        if (A._hv45) { const R = A._hv45; if (t >= R.t0 && t < R.t1) { const Gm = heaveGeom(R.o, Math.max(t, R.o.heave.at), CUR); if (Gm) { const w = smC((t - R.t0) / 0.3) * (1 - smC((t - R.t1 + 0.3) / 0.3)); return both(Gm.lp, w, 0.5); } } }
      } catch (e) { /* keep the frame */ }
      return J;
    });
    for (const k of ["__hold45"]) { const v = OBJ[k]; delete OBJ[k]; Object.defineProperty(OBJ, k, { value: v, enumerable: false, configurable: true, writable: true }); } // internal: not plannable
    HOOKS.onMount("e045a_crowd", { pre: (S) => { try { preWheel(S); preStrap(S); preHeave(S); } catch (e) { /* keep safe */ } }, post: (S) => { try { postHold(S); } catch (e) { /* keep safe */ } } });
    const E45 = (window.H2Stage.__E45A = window.H2Stage.__E45A || { fns: [] });
    E45.fns.push((S) => {
      const out = (S._e45ev || []).slice();
      for (const ob of S.objs || []) if (ob.o.type === "crowd_sea" && ob.o.candles && ob.o.candles.drop) out.push({ T: ob.o.candles.drop.at + 0.3, g: "e45-candle-drop", vol: 0.35, why: "candles dropped in the panic" });
      return out;
    });
  }
