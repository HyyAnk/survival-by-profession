  // ================================================================ SMALL FIRE / COOKING PASS 2026-11-24 — stage side (rig: src/rig/99t_smallfire.js)
  // Guide: pipeline/h2/guide/small-fires.md. NO motion level: new object types / steps / keys only (a shot that names none of them draws
  // exactly as before). The flames are the motion-17 F17 units (F17.layers / unit / drawU — one burning mass, one outline), the light on the
  // figures is the motion-29 light list (each object's `light29`), the smoke puffs / sparks are drawn here. Opt-in names:
  //   OBJ campfire (grows: laid → smoke → flame → blaze, dies: embers → out; ring of stones, teepee / log / pile wood, glow pool, heat shimmer,
  //       signal smoke), stove (camp_gas / wood_stove / hob), candle, lantern, pot / kettle / pan / can (on a fire or a stove: still → simmer →
  //       boil, steam, lid rattle, spout jet, sizzle; taken off by the handle, poured), roast_stick, burn_item (paper / letter / photo / map /
  //       rag / book / cloth: a flame front eats it), rag torch flames (`__torch_sf`), the lit match / lighter flame / ferro sparks in a hand.
  //   steps gather_wood, lay_fire, strike, light, blow, fan, add_wood, poke, douse, blow_out, stir, take_pot, put_pot, pour_hot.
  //   actor key `lamp: [[t, "lit" | "dim" | "out"]]` (a held lantern).
  //   H2Stage.SF: events (foley), warn (validate / fire-check), endState / startState (carry.mjs + fire-check: the fires' state across cuts).
  {
    const SFW = window.H2 || {}, SFR = SFW.SF || {};
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const frS = (v) => v - Math.floor(v);
    const rfS = (k) => (hash(String(k)) % 100003) / 100003;
    const hidS = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const opS = (e, v) => e.setAttribute("opacity", !(v > 0.004) ? 0 : q3(Math.min(1, v)));
    const setDS = (e, d) => { const v = d || "M0,0"; if (e.getAttribute("d") !== v) e.setAttribute("d", v); };
    const sidS = (id) => String(id).replace(/[^a-zA-Z0-9_-]/g, "");
    const smS = (u) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
    const lerpS = (a, b, u) => a + (b - a) * u;
    const flkS = (t, s) => 0.86 + 0.09 * Math.sin(t * 9.3 + s * 1.7) * Math.sin(t * 3.9 + s) + 0.05 * Math.sin(t * 17.3 + s * 3.1);
    const dayS = (S) => { const st = (S && S.shot && S.shot.stage) || {}; if (st.light) return st.light === "day"; return !/(night|dusk|dawn|dark|_off\b|evening)/.test(String((S && S.plate) || "")); };
    const circS = (c, r) => `M${q1(c[0] - r)},${q1(c[1])} a${q1(r)},${q1(r)} 0 1,0 ${q1(2 * r)},0 a${q1(r)},${q1(r)} 0 1,0 ${q1(-2 * r)},0 Z`;
    const ellS = (cx, cy, rx, ry) => `M${q1(cx - rx)},${q1(cy)} a${q1(rx)},${q1(ry)} 0 1,0 ${q1(2 * rx)},0 a${q1(rx)},${q1(ry)} 0 1,0 ${q1(-2 * rx)},0 Z`;
    const winS = (w, t) => (w === true ? true : w === false || w == null ? false : Array.isArray(w) ? w.some((p) => Array.isArray(p) ? t >= p[0] && (p[1] == null || t < p[1]) : t >= p) : typeof w === "number" ? t >= w : false);
    // a signal fire's strength at t: number t0 (from then on), [[t0, t1]] windows (1.2 s to build, 3 s to thin out after t1), true
    const sigLv = (w, t) => { if (w === true) return 1; if (typeof w === "number") return smS((t - w) / 1.2); if (!Array.isArray(w)) return 0; let v = 0; for (const p of w) { const a = Array.isArray(p) ? p[0] : p, b = Array.isArray(p) ? p[1] : null; if (t < a) continue; v = Math.max(v, smS((t - a) / 1.2) * (b == null ? 1 : 1 - smS((t - b) / 3))); } return v; };
    // a closed smooth outline through points (quadratic curves through the mid points)
    const smoothClosed = (P) => { const n = P.length; if (n < 3) return "M0,0"; const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let s = m(P[n - 1], P[0]), d = `M${q1(s[0])},${q1(s[1])}`; for (let i = 0; i < n; i++) { const e = m(P[i], P[(i + 1) % n]); d += ` Q${q1(P[i][0])},${q1(P[i][1])} ${q1(e[0])},${q1(e[1])}`; } return d + " Z"; };
    const guardS = (k) => { if (OBJ[k]) throw new Error("H2 stage: small-fire object name taken: " + k); };
    const sOf = (S, o) => (o.s ?? scaleAt(S ? S.plate : null, o.y, o.x)) * (o.scale ?? 1); // px per figure unit at the object's foot
    const putS = (A, ...q) => { A.do = [...(A.do || []), ...q].sort((a, b) => a.t - b.t); };
    const tFix = (v) => +(+v).toFixed(4);
    // a puff of smoke / steam: one closed lumpy outline (n lobes)
    function puffD(cx, cy, r, t, s, n) {
      n = n || 5; let d = "";
      for (let k = 0; k <= n; k++) { const a = (k / n) * 2 * Math.PI + s * 6, rr = r * (0.82 + 0.18 * Math.sin(t * 1.7 + s * 9 + k * 2.1)), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.86;
        if (!k) d = `M${q1(x)},${q1(y)}`; else { const am = a - Math.PI / n, rb = rr * 1.32; d += ` Q${q1(cx + Math.cos(am) * rb)},${q1(cy + Math.sin(am) * rb * 0.86)} ${q1(x)},${q1(y)}`; } }
      return d + " Z";
    }
    // a thin rising wisp
    const wispS = (x, y, h, t, s, wind) => { const a = Math.sin(t * 1.3 + s * 9) * h * 0.12, b = Math.sin(t * 0.9 + s * 5) * h * 0.18, dr = (wind || 0) * h * 0.004; return `M${q1(x)},${q1(y)} C${q1(x + a)},${q1(y - h * 0.3)} ${q1(x - b + dr * 0.5)},${q1(y - h * 0.6)} ${q1(x + b * 0.6 + dr)},${q1(y - h)}`; };
    const addObjS = (S, o, layer, sortable) => { o._stage = S; const g = el("g", {}, layer === "front" ? S.front : layer === "back" ? S.back : null); const ob = { o, g, E: OBJ[o.type].make(g, o, `${sidS((S.shot && S.shot.id) || "x")}sf_${S.objs.length}`), sortable: !!sortable }; S.objs.push(ob); return ob; };
    const sortS = (ob, z) => { if (!ob) return; if (!ob.sortable) { ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* validator */ } } hidS(ob.o, "_z", z); };
    const warnS = (S, code, msg) => { (S._sfwarn || hidS(S, "_sfwarn", [])).push({ code, msg }); };
    const evS = (S, e) => { (S._sfev || hidS(S, "_sfev", [])).push(e); };

    // ================================================================ 1. the fire's level over time (campfire)
    // state → { f flame 0..1, e embers glow, s smoke, a ash, w wood left }
    const ST = { laid: { f: 0, e: 0, s: 0, a: 0, w: 1 }, smoke: { f: 0.06, e: 0.3, s: 0.75, a: 0, w: 1 }, flame: { f: 0.42, e: 0.4, s: 0.4, a: 0, w: 0.96 },
      blaze: { f: 1, e: 0.8, s: 0.32, a: 0.1, w: 0.82 }, embers: { f: 0.03, e: 1, s: 0.28, a: 0.5, w: 0.36 }, out: { f: 0, e: 0, s: 0.1, a: 1, w: 0.16 } };
    const RAMP = { laid: 0.3, smoke: 0.7, flame: 1.0, blaze: 3.2, embers: 5, out: 3.5 };
    const STATES = Object.keys(ST);
    const mixL = (A, B, u) => ({ f: lerpS(A.f, B.f, u), e: lerpS(A.e, B.e, u), s: lerpS(A.s, B.s, u), a: lerpS(A.a, B.a, u), w: lerpS(A.w, B.w, u) });
    // size presets in figure units (100 = a person): w = the fire's width, h = its flames at blaze
    const SIZE = { tiny: { w: 14, h: 10, n: 2, light: 170 }, small: { w: 28, h: 21, n: 3, light: 300 }, camp: { w: 44, h: 34, n: 5, light: 460 } };
    function fireKeys(o) {
      if (o._sf && o._sf.keys) return o._sf.keys;
      let K = [];
      const st = o.state ?? o.stage;
      if (Array.isArray(st)) K = st.filter((k) => Array.isArray(k) && Number.isFinite(k[0]) && ST[k[1]]).map((k) => ({ t: +k[0], s: k[1], r: k[2] }));
      else if (typeof st === "string" && ST[st]) K = [{ t: 0, s: st }];
      if (!K.length) K = [{ t: 0, s: o.lit === false ? "laid" : "blaze" }];
      return K.sort((a, b) => a.t - b.t);
    }
    function levelAt(o, t) {
      const sf = o._sf || {}, K = sf.keys || fireKeys(o);
      let from = ST[K[0].s], target = from, tk = -1e9, ramp = 0.001;
      for (let i = 0; i < K.length; i++) { const k = K[i]; if (k.t > t) break; from = i === 0 && k.t <= 0 ? ST[k.s] : mixL(from, target, smS((k.t - tk) / ramp)); target = ST[k.s]; tk = k.t; ramp = Math.max(0.05, k.r ?? RAMP[k.s]); }
      const L = mixL(from, target, smS((t - tk) / ramp));
      let boost = 0; for (const b of sf.boosts || []) { const u = t - b.t; if (u > 0) boost += b.k * (u < 0.18 ? u / 0.18 : Math.exp(-(u - 0.18) / (b.d ?? 0.9))); }
      const live = Math.max(L.e, L.f * 1.5); L.f = Math.min(1.18, L.f + boost * Math.min(1, live * 1.6)); if (boost > 0) L.e = Math.min(1, L.e + boost * 0.3 * live);
      for (const w of sf.wood || []) if (t >= w.t) L.w = Math.min(1, L.w + w.k * smS((t - w.t) / 0.4));
      for (const h of sf.stomps || []) if (t >= h - 0.06) { const u = t - h, k = u < 0 ? 1 - (-u / 0.06) * 0.5 : Math.exp(-u / 0.22); L.f *= 1 - 0.75 * k; L.e *= 1 - 0.3 * k; } // a stamp squashes the flames flat for a moment
      if (sf.lay) L.w *= t >= sf.lay[0] ? smS((t - sf.lay[0]) / Math.max(0.2, sf.lay[1] - sf.lay[0])) : 0;
      return L;
    }
    // the state's name at t (for the gate / carry): the nearest state to the level
    function stateAt(o, t) { const L = levelAt(o, t); let best = "out", bd = 1e9; for (const k of STATES) { if (k === "laid" && L.a > 0.4) continue; const P = ST[k], d = Math.abs(P.f - L.f) * 2 + Math.abs(P.e - L.e) + Math.abs(P.a - L.a) * 0.6; if (d < bd) { bd = d; best = k; } } return best; }

    // ================================================================ 2. OBJ campfire
    // { type: "campfire", id?, x, y (the fire's middle on the ground), size?: "tiny" | "small" | "camp" (small), w? / h? (units: override),
    //   state?: "blaze" | [[t, state, ramp?]] (laid | smoke | flame | blaze | embers | out; default blaze, `lit: false` = laid), ring?: "stones" | false
    //   (stones; tiny: false), wood?: "teepee" | "log" | "pile" | false (teepee), wind? (px/s, 18: smoke / sparks drift), smoke?: false,
    //   signal?: t | [[t0, t1]] (green leaves on it: a thick white smoke column rising high), glow?: false, shimmer?: true | false (auto at camp),
    //   grill?: true (a wire grill over it: pots sit on it), seed?, z? } — sorted with the figures at its ground line; the light pool on the ground
    //   behind everyone; at motion 29 it lights the figures (rim + glow by its size and level).
    guardS("campfire");
    OBJ.campfire = {
      make(g, o, id) {
        const S = o._stage, sid = sidS(id), sz = SIZE[o.size] || SIZE.small, r = rng(hash("cf" + (o.seed ?? 0) + sid)), E = { G: el("g", {}, g), sz };
        const defs = el("defs", {}, E.G);
        const gr = el("radialGradient", { id: sid + "bed" }, defs); [[0, "#fff0a0", 1], [0.35, "#ff9a2a", 0.95], [1, "#b8320f", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
        E.ash = el("path", { fill: "#55504a", stroke: "#3a3632", "stroke-width": 1 }, E.G);
        E.back = el("g", {}, E.G); E.bed = el("path", { fill: `url(#${sid}bed)`, opacity: 0 }, E.G);
        E.coals = Array.from({ length: 7 }, () => ({ e: el("path", { fill: "#ff7a2a", stroke: "#5a1a08", "stroke-width": 0.8, opacity: 0 }, E.G), a: r() * 2 * Math.PI, d: 0.2 + 0.6 * r(), s: r() }));
        E.wood = el("g", {}, E.G); E.sticks = [];
        E.K = F13.kit(defs, sid + "k"); E.L = F17.layers(el("g", {}, E.G), E.K);
        const n = o.n ?? sz.n; E.U = Array.from({ length: n }, (_, i) => ({ U: F17.unit(E.L, E.K), s: r(), hv: i === 0 ? 1 : i < 3 ? 0.62 + 0.2 * r() : 0.42 + 0.18 * r(), dx: n === 1 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) / Math.ceil((n - 1) / 2 || 1), thr: i === 0 ? 0 : i < 3 ? 0.3 : 0.6 }));
        E.front = el("g", {}, E.G);
        E.spk = Array.from({ length: 26 }, (_, i) => ({ e: el("circle", { fill: i % 3 ? "#ffd36a" : "#ff8a2a", opacity: 0 }, E.G), s: r(), s2: r() }));
        E.sh = Array.from({ length: 4 }, () => el("path", { fill: "none", stroke: "#fff1c8", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, E.G));
        E.wisp = Array.from({ length: 3 }, (_, i) => ({ e: el("path", { fill: "none", stroke: "#9a958e", "stroke-width": 2, "stroke-linecap": "round", opacity: 0 }, E.G), s: r() + i }));
        if (o.signal != null) { // the signal column: ONE body of white smoke (fill + edge fade to nothing up high), billows riding up its edges
          const gF = el("linearGradient", { id: sid + "scf", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: -100 }, defs), gS = el("linearGradient", { id: sid + "scs", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: -100 }, defs);
          [[0, 0.96], [0.5, 0.88], [0.82, 0.45], [1, 0]].forEach(([of, a]) => { el("stop", { offset: of, "stop-color": "#f2f0ea", "stop-opacity": a }, gF); el("stop", { offset: of, "stop-color": "#9d988f", "stop-opacity": a * 0.8 }, gS); });
          E.colGr = [gF, gS]; E.col = el("path", { fill: `url(#${sid}scf)`, stroke: `url(#${sid}scs)`, "stroke-width": 1.4, "stroke-linejoin": "round", opacity: 0 }, E.G);
          E.colSh = el("path", { fill: `url(#${sid}scs)`, opacity: 0 }, E.G);
        }
        E.puff = Array.from({ length: o.signal != null ? 14 : 12 }, (_, i) => ({ e: el("path", { fill: "#8d8882", stroke: "#5e5a55", "stroke-width": 1, "stroke-opacity": 0.4, opacity: 0 }, E.G), i, s: r() }));
        E.steam = Array.from({ length: 10 }, (_, i) => ({ e: el("path", { fill: "#eef1f2", stroke: "#b9c0c4", "stroke-width": 1, opacity: 0 }, E.G), i, s: r() }));
        E.dirt = Array.from({ length: 14 }, () => ({ e: el("circle", { fill: "#6b5236", opacity: 0 }, E.G), s: r(), s2: r() }));
        E.blk = el("path", { fill: o.blanketColor || "#7a4a3a", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, E.G);
        if (S && S.back) { const gg = el("g", {}, S.back), d2 = el("defs", {}, gg), g2 = el("radialGradient", { id: sid + "gl" }, d2); el("stop", { offset: 0, "stop-color": "#ffb04a", "stop-opacity": 1 }, g2); el("stop", { offset: 1, "stop-color": "#ff7a1a", "stop-opacity": 0 }, g2); E.glow = el("ellipse", { fill: `url(#${sid}gl)`, opacity: 0, style: "mix-blend-mode: screen" }, gg); E.glowG = gg; }
        // the stones of the ring: back half drawn behind the bed, front half in front of the flames
        const ring = o.ring ?? (o.size === "tiny" ? false : "stones");
        E.stones = [];
        if (ring) { const ns = o.size === "camp" ? 11 : 9; for (let k = 0; k < ns; k++) { const a = (k / ns) * 2 * Math.PI + r() * 0.3, sw = 0.75 + 0.5 * r(), c = ["#7d7a74", "#8e8a82", "#6c6964", "#9a958c"][k % 4]; E.stones.push({ a, sw, e: el("path", { fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, Math.sin(a) < 0 ? E.back : E.front), s: r() }); } }
        // the wood: sticks (a teepee leaning together, crossed logs, a low pile)
        const wk = o.wood ?? "teepee";
        if (wk) { const nw = wk === "teepee" ? 6 : wk === "log" ? 3 : 5; for (let k = 0; k < nw; k++) E.sticks.push({ k, a: (k / nw) * 2 * Math.PI + r() * 0.4, s: r(), e: el("path", { fill: "#6a4c30", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, E.wood), gl: el("path", { fill: "none", stroke: "#ff8a2a", "stroke-width": 1.2, "stroke-linecap": "round", opacity: 0 }, E.wood) }); }
        E.wk = wk;
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const vis = on !== false;
        E.G.setAttribute("opacity", vis ? 1 : 0); if (E.glowG) E.glowG.setAttribute("opacity", vis ? 1 : 0);
        if (!vis) { E.U.forEach((u) => F17.hideU(u.U)); return; }
        const s = sOf(S, o), sz = E.sz, W = (o.w ?? sz.w) * s, H = (o.h ?? sz.h) * s, x = o.x, y = o.y, L = levelAt(o, t), wind = o.wind ?? 18, seed = rfS(o.x + "," + o.y);
        const rx = W * 0.62, ry = rx * 0.32;
        // ash bed
        setDS(E.ash, ellS(x, y, W * 0.48 * (0.55 + 0.45 * Math.max(L.a, 1 - L.w)), W * 0.13 * (0.55 + 0.45 * Math.max(L.a, 1 - L.w)))); opS(E.ash, Math.max(L.a, (1 - L.w) * 0.8, L.e * 0.6));
        // stones
        for (const St of E.stones) { const cx = x + Math.cos(St.a) * rx, cy = y + Math.sin(St.a) * ry, sw = W * 0.13 * St.sw, sh = sw * 0.62; setDS(St.e, `M${q1(cx - sw)},${q1(cy)} C${q1(cx - sw)},${q1(cy - sh * 1.1)} ${q1(cx + sw * 0.2)},${q1(cy - sh * 1.25)} ${q1(cx + sw)},${q1(cy - sh * 0.4)} C${q1(cx + sw * 1.1)},${q1(cy + sh * 0.2)} ${q1(cx + sw * 0.6)},${q1(cy + sh * 0.35)} ${q1(cx)},${q1(cy + sh * 0.35)} C${q1(cx - sw * 0.6)},${q1(cy + sh * 0.35)} ${q1(cx - sw * 1.05)},${q1(cy + sh * 0.2)} ${q1(cx - sw)},${q1(cy)} Z`); }
        // ember bed + coals
        setDS(E.bed, ellS(x, y - H * 0.03, W * 0.42, W * 0.13)); opS(E.bed, L.e * (0.75 + 0.25 * flkS(t, seed * 7)));
        E.coals.forEach((C, i) => { const cx = x + Math.cos(C.a) * W * 0.33 * C.d, cy = y + Math.sin(C.a) * W * 0.09 * C.d - H * 0.02, cr = W * (0.045 + 0.03 * C.s); setDS(C.e, ellS(cx, cy, cr, cr * 0.6)); const gl = clamp(L.e * (0.55 + 0.45 * Math.sin(t * (1.3 + C.s) + C.s * 20)), 0, 1); C.e.setAttribute("fill", gl > 0.5 ? "#ffb24a" : gl > 0.2 ? "#e85a1c" : "#3a2a22"); opS(C.e, Math.max(L.e, (1 - L.w) * 0.7, L.a * 0.6)); });
        // wood: sticks lean in to an apex that sinks as they burn; charred with the burn, a glowing edge while it glows
        const ww = Math.max(0, L.w), ap = H * (E.wk === "teepee" ? 0.62 : 0.18) * (0.3 + 0.7 * ww), char = clamp(1 - ww + L.f * 0.25 + (L.a > 0.5 ? 0.4 : 0), 0, 1);
        E.sticks.forEach((K) => {
          if (ww < 0.02) { opS(K.e, 0); opS(K.gl, 0); return; }
          const show = smS((ww - K.k * 0.05) * 6); let p0, p1, th = W * 0.045;
          if (E.wk === "teepee") { p0 = [x + Math.cos(K.a) * W * 0.36, y + Math.sin(K.a) * W * 0.1]; p1 = [x + Math.cos(K.a) * W * 0.04, y - ap]; }
          else if (E.wk === "log") { const sg = K.k % 2 ? 1 : -1; p0 = [x - W * 0.42, y + sg * W * 0.03 - K.k * th * 1.2]; p1 = [x + W * 0.42, y - sg * W * 0.03 - K.k * th * 1.2]; th = W * 0.07; }
          else { p0 = [x + Math.cos(K.a) * W * 0.35, y + Math.sin(K.a) * W * 0.09]; p1 = [x - Math.cos(K.a) * W * 0.1, y - Math.sin(K.a) * W * 0.03 - ap * 0.5]; }
          const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * th, ny = (dx / l) * th;
          setDS(K.e, `M${q1(p0[0] + nx)},${q1(p0[1] + ny)} L${q1(p1[0] + nx * 0.7)},${q1(p1[1] + ny * 0.7)} L${q1(p1[0] - nx * 0.7)},${q1(p1[1] - ny * 0.7)} L${q1(p0[0] - nx)},${q1(p0[1] - ny)} Z`);
          K.e.setAttribute("fill", char > 0.7 ? "#2a211c" : char > 0.35 ? "#4a3626" : K.s < 0.5 ? "#6a4c30" : "#7b5a38"); opS(K.e, show);
          setDS(K.gl, `M${q1(p0[0] + nx)},${q1(p0[1] + ny)} L${q1(lerpS(p0[0], p1[0], 0.6) + nx)},${q1(lerpS(p0[1], p1[1], 0.6) + ny)}`); opS(K.gl, show * L.e * char * (0.6 + 0.4 * Math.sin(t * 2 + K.s * 9)));
        });
        // flames (F17 units: one burning mass, one outline)
        const n = E.U.length;
        E.U.forEach((Q, i) => {
          if (L.f < 0.015 || L.f < Q.thr * 0.6) return F17.hideU(Q.U);
          const k = clamp((L.f - Q.thr * 0.6) / Math.max(0.2, 1 - Q.thr * 0.6), 0, 1.3), hh = H * Math.min(1.18, L.f) * Q.hv * (0.92 + 0.08 * Math.sin(t * 2.3 + Q.s * 9)) * (i ? Math.min(1, k * 1.2) : 1);
          const cx = x + Q.dx * W * 0.19, bw = clamp(hh * 0.3, W * 0.07, W * 0.18);
          F17.drawU(Q.U, cx, y - H * 0.02, bw, hh, t + i * 0.41, Q.s, clamp(wind / 120, -0.5, 0.5), 1);
        });
        // heat shimmer over a camp-size fire
        const shim = o.shimmer ?? o.size === "camp";
        E.sh.forEach((P, j) => { if (!shim || L.f < 0.4) return opS(P, 0); const ph = frS(t * 0.5 + j / E.sh.length), yy = y - H * (1.05 + ph * 0.6), x0 = x - W * 0.25, x1 = x + W * 0.25; let d = ""; for (let q = 0; q <= 8; q++) d += (q ? " L" : "M") + q1(lerpS(x0, x1, q / 8)) + "," + q1(yy + Math.sin(q * 1.4 + t * 7 + j) * H * 0.03); setDS(P, d); opS(P, 0.18 * L.f * Math.sin(ph * Math.PI)); });
        // sparks: a few rising off the flames + bursts (poke, a log dropped, a stomp)
        const bursts = (o._sf && o._sf.sparks) || [];
        E.spk.forEach((P, i) => {
          let px = null, py, pr = W * 0.022, pa = 0;
          const B = bursts.filter((b) => t >= b.t && t < b.t + 1.4).pop();
          if (B && i < 18) { const u = t - B.t, vx = (P.s2 - 0.5) * W * 1.6, vy = H * (1.2 + P.s * 1.4); px = x + vx * u + wind * u * 0.6; py = y - H * 0.25 - vy * u + 0.45 * vy * u * u; pa = (1 - u / 1.4) * (B.k ?? 1); }
          else if (L.f > 0.25 && i >= 18) { const life = 1.6 + P.s, age = frS(t / life + P.s); px = x + (P.s2 - 0.5) * W * 0.4 + wind * age * life * 0.6 + Math.sin(t * 3 + P.s * 30) * W * 0.04; py = y - H * (0.6 + age * (1.5 + P.s)); pa = L.f * (1 - age); pr *= 0.8; }
          if (px == null) return opS(P.e, 0);
          P.e.setAttribute("cx", q1(px)); P.e.setAttribute("cy", q1(py)); P.e.setAttribute("r", q2(Math.max(0.6, pr))); opS(P.e, pa * (0.6 + 0.4 * Math.sin(t * 19 + P.s * 40)));
        });
        // smoke: thin wisps while it smokes / smoulders, soft puffs off a blaze; a signal fire = a thick white column
        const sgl = o.signal != null ? sigLv(o.signal, t) * smS((L.f - 0.1) / 0.2) : 0, sig = sgl > 0.02;
        E.wisp.forEach((P, j) => { const k = L.s * (L.f < 0.5 || L.e > 0.5 ? 1 : 0.4) * (1 - sgl); if (k < 0.02) return opS(P.e, 0); setDS(P.e, wispS(x + (j - 1) * W * 0.1, y - H * (0.1 + L.f * 0.6), H * (1.6 + j * 0.5), t, P.s, wind)); P.e.setAttribute("stroke-width", q2(Math.max(1, W * 0.04))); opS(P.e, k * 0.55 * (0.7 + 0.3 * Math.sin(t * 0.8 + j))); });
        // the signal column: a centre line that bends downwind and sways, a width that opens out as it climbs, lobes that travel up its edges
        let colC = null;
        if (E.col) {
          if (!sig) { opS(E.col, 0); opS(E.colSh, 0); }
          else {
            const rise = H * 15 * (0.3 + 0.7 * sgl), y0 = y - H * 0.75, N = 26, Lp = [], Rp = [], Sp = [];
            colC = (u) => [x + wind * 6.5 * Math.pow(u, 1.5) + Math.sin(u * 4.2 - t * 0.7 + seed * 9) * W * 0.32 * u, y0 - rise * u];
            const hwAt = (u) => W * (0.16 + 1.25 * Math.pow(u, 0.85));
            for (let i = 0; i <= N; i++) { const u = i / N, c = colC(u), hw = hwAt(u), lb = (ph) => 1 + 0.17 * Math.sin(u * 15 - t * 1.5 + ph) + 0.07 * Math.sin(u * 33 - t * 2.4 + ph * 2), dn = colC(Math.min(1, u + 0.02)), tx = dn[0] - c[0], ty = dn[1] - c[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
              Lp.push([c[0] - nx * hw * lb(1.3), c[1] - ny * hw * lb(1.3)]); Rp.push([c[0] + nx * hw * lb(4.1), c[1] + ny * hw * lb(4.1)]); Sp.push([c[0] + nx * hw * (0.25 + 0.12 * Math.sin(u * 11 - t * 1.2)), c[1] + ny * hw * 0.25]); }
            const top = colC(1), cap = hwAt(1);
            setDS(E.col, smoothClosed([...Lp, [top[0] - cap * 0.4, top[1] - cap * 0.5], [top[0] + cap * 0.4, top[1] - cap * 0.45], ...Rp.slice().reverse()]));
            setDS(E.colSh, smoothClosed([...Sp, ...Rp.slice().reverse()]));
            for (const G of E.colGr) { G.setAttribute("x1", q1(x)); G.setAttribute("y1", q1(y0)); G.setAttribute("x2", q1(top[0])); G.setAttribute("y2", q1(top[1] - cap * 0.5)); }
            E.col.setAttribute("stroke-width", q2(Math.max(1, W * 0.03))); opS(E.col, sgl); opS(E.colSh, sgl * 0.32);
          }
        }
        E.puff.forEach((P) => {
          const big = sig, life = big ? 7 : 3.6, age = frS(t / life + P.i / E.puff.length), base = big ? sgl : L.f > 0.5 && o.smoke !== false ? 0.55 * L.s : 0;
          if (base < 0.02 || (!big && P.i > 6)) return opS(P.e, 0);
          let cx, cy, rr;
          if (big && colC) { const c = colC(age), side = P.i % 2 ? 1 : -1; cx = c[0] + side * W * (0.16 + 1.25 * Math.pow(age, 0.85)) * (0.55 + 0.25 * P.s); cy = c[1]; rr = W * (0.22 + 0.75 * age) * (0.8 + 0.4 * P.s); } // billows on the column's edges
          else { const rise = H * 4.5; cx = x + wind * age * life * 0.8 + Math.sin(t * 0.4 + P.s * 9) * W * 0.15 * age; cy = y - H * 0.9 - rise * age; rr = W * (0.15 + 0.5 * age); }
          setDS(P.e, puffD(cx, cy, rr, t * 0.5, P.s, 5)); P.e.setAttribute("fill", big ? (P.i % 3 ? "#f1efe9" : "#e2ded6") : "#8d8882"); P.e.setAttribute("stroke", big ? "#aaa59c" : "#5e5a55");
          opS(P.e, base * (big ? 0.85 : 0.34) * Math.min(1, age * 6) * (1 - age * (big ? 0.9 : 1)));
        });
        // douses: steam burst (water), dirt landing (dirt), a blanket pressed on (blanket)
        const dz = ((o._sf && o._sf.douse) || []);
        E.steam.forEach((P) => { const D = dz.filter((q) => q.with === "water" && t >= q.t && t < q.t + 3.2).pop() || dz.filter((q) => q.with !== "water" && q.with !== "blanket" && t >= q.t && t < q.t + 2).pop(); if (!D) return opS(P.e, 0); const u = t - D.t - P.i * 0.07; if (u < 0) return opS(P.e, 0); const wet = D.with === "water", life = wet ? 2.4 : 1.6, a = u / life; if (a > 1) return opS(P.e, 0); const cx = x + (P.s - 0.5) * W * 0.8 + wind * u * 0.5, cy = y - H * 0.2 - H * (wet ? 3.2 : 1.6) * (1 - Math.pow(1 - a, 2)), rr = W * (0.12 + (wet ? 0.45 : 0.3) * a); setDS(P.e, puffD(cx, cy, rr, t, P.s, 5)); P.e.setAttribute("fill", wet ? "#eef1f2" : "#b8ad9a"); opS(P.e, (wet ? 0.85 : 0.6) * (1 - a)); });
        E.dirt.forEach((P) => { const D = dz.filter((q) => q.with === "dirt" && t >= q.t - 0.3 && t < q.t + 0.6).pop(); if (!D || !D.from) return opS(P.e, 0); const u = clamp((t - (D.t - 0.3) - P.s * 0.15) / 0.45, 0, 1); if (u <= 0 || u >= 1) return opS(P.e, 0); const px = lerpS(D.from[0], x + (P.s2 - 0.5) * W * 0.7, u), py = lerpS(D.from[1], y - H * 0.05, u) - Math.sin(u * Math.PI) * H * 0.6; P.e.setAttribute("cx", q1(px)); P.e.setAttribute("cy", q1(py)); P.e.setAttribute("r", q2(W * 0.02 * (0.7 + P.s))); opS(P.e, 1); });
        { const D = dz.filter((q) => q.with === "blanket" && t >= q.t).pop(); if (D) { const u = smS((t - D.t) / 0.35), bw = W * 0.75, bh = H * 0.35 * (1 - 0.6 * u); setDS(E.blk, `M${q1(x - bw)},${q1(y + W * 0.06)} C${q1(x - bw * 0.7)},${q1(y - bh)} ${q1(x + bw * 0.6)},${q1(y - bh * 1.2)} ${q1(x + bw)},${q1(y + W * 0.05)} C${q1(x + bw * 0.4)},${q1(y + W * 0.14)} ${q1(x - bw * 0.4)},${q1(y + W * 0.14)} ${q1(x - bw)},${q1(y + W * 0.06)} Z`); opS(E.blk, u); } else opS(E.blk, 0); }
        // the light pool on the ground (behind the figures)
        if (E.glow && o.glow !== false) { const R = W * (o.size === "camp" ? 3.2 : 2.6), lv = Math.min(1.2, L.f * 0.85 + L.e * 0.3); E.glow.setAttribute("cx", q1(x)); E.glow.setAttribute("cy", q1(y - H * 0.05)); E.glow.setAttribute("rx", q1(R)); E.glow.setAttribute("ry", q1(R * 0.36)); opS(E.glow, lv * (dayS(S) ? 0.18 : 0.42) * flkS(t, seed * 5)); }
        else if (E.glow) opS(E.glow, 0);
        hidS(o, "_L", L);
      },
      light29(o, t, S) {
        const L = levelAt(o, t), sz = SIZE[o.size] || SIZE.small, s = sOf(S, o), lv = L.f + L.e * 0.25; if (lv < 0.03) return null;
        return [{ x: o.x, y: o.y - (o.h ?? sz.h) * s * 0.35, c: L.f > 0.2 ? "#ff9a4a" : "#ff6a2a", r: sz.light * (0.45 + 0.55 * Math.min(1, lv)), k: Math.min(1.2, (0.3 + 0.8 * Math.min(1, L.f) + 0.2 * L.e)) * flkS(t, o.x % 97) * (dayS(S) ? 0.6 : 1) }];
      },
    };

    // ================================================================ 3. OBJ stove (camp_gas / wood_stove / hob)
    // { type: "stove", id?, kind?: "camp_gas" | "wood_stove" | "hob" (camp_gas), x, y (its foot / the hob's middle), lit?: true | false |
    //   [[t0, t1]] (true), door?: [[t, 0..1]] (wood_stove: the door open), pipe? (units, 60: the wood stove's flue), color?, s? } — the gas ring:
    //   a ring of small blue tongues; the wood stove: a cast-iron box, glowing window, flames inside when the door is open, smoke off the flue.
    //   Pots / kettles / pans `on` it sit on its top (OBJ.stove.top).
    guardS("stove");
    const STOVE = { camp_gas: { w: 9, top: 11 }, hob: { w: 12, top: 1.2 }, wood_stove: { w: 30, top: 30 } };
    // small cooking things are drawn a little bigger than life so they read in a full / wide frame (`read: 1` = true size): camp stove,
    // hob, pots, kettles, pans, cans ×1.25 (owner standard: phones / screens / props must read)
    const READ = 1.25, rdS = (o) => (o.kind === "wood_stove" ? 1 : o.read ?? READ);
    const stoveLit = (o, t) => { const v = o._sf && o._sf.lit != null ? o._sf.lit : o.lit ?? true; return v === true ? 1 : v === false ? 0 : Array.isArray(v) && Array.isArray(v[0]) ? (v.some(([a, b]) => t >= a && (b == null || t < b)) ? smS(Math.min(...v.filter(([a, b]) => t >= a && (b == null || t < b)).map(([a]) => (t - a) / 0.25))) : 0) : winS(v, t) ? 1 : 0; };
    OBJ.stove = {
      make(g, o, id) {
        const sid = sidS(id), E = { G: el("g", {}, g), kind: o.kind || "camp_gas" }, k = E.kind;
        E.body = el("g", {}, E.G); E.fl = el("g", {}, E.G); E.top = el("g", {}, E.G);
        if (k === "camp_gas") {
          el("path", { d: "M-6,0 L6,0 L6,-7 C6,-9 -6,-9 -6,-7 Z", fill: o.color || "#c8322a", stroke: INK, "stroke-width": 0.8 }, E.body);
          el("path", { d: "M-6,-3.6 L6,-3.6", stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.7 }, E.body);
          el("path", { d: "M-1.6,-8.4 L1.6,-8.4 L1.4,-10 L-1.4,-10 Z", fill: "#8b949a", stroke: INK, "stroke-width": 0.6 }, E.body);
          el("path", { d: "M-3.4,-10 L3.4,-10 L2.6,-11 L-2.6,-11 Z", fill: "#5a6268", stroke: INK, "stroke-width": 0.6 }, E.body);
          el("path", { d: "M-5.6,-11.2 L-4,-11.2 L-1.8,-10.4 M5.6,-11.2 L4,-11.2 L1.8,-10.4 M0,-11.4 L0,-10.6", fill: "none", stroke: INK, "stroke-width": 0.9, "stroke-linecap": "round" }, E.top);
        } else if (k === "hob") {
          el("path", { d: ellS(0, 0, 6.4, 1.9), fill: "#2b2f33", stroke: INK, "stroke-width": 0.7 }, E.body);
          el("path", { d: ellS(0, -0.3, 2.8, 0.8), fill: "#5a6268", stroke: INK, "stroke-width": 0.5 }, E.body);
          el("path", { d: "M-6.6,-1 L6.6,-1 M0,-2.4 L0,0.6 M-4.6,-2 L4.6,0.2 M4.6,-2 L-4.6,0.2", fill: "none", stroke: "#1c1f22", "stroke-width": 0.9, "stroke-linecap": "round" }, E.top);
        } else {
          const pipe = o.pipe ?? 60;
          el("path", { d: `M8,-30 L8,${-30 - pipe} L13,${-30 - pipe} L13,-30 Z`, fill: "#2f3236", stroke: INK, "stroke-width": 1 }, E.body);
          el("path", { d: "M-13,-2 L-11,0 M13,-2 L11,0", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round" }, E.body);
          el("path", { d: "M-15,-2 L15,-2 L15,-30 L-15,-30 Z", fill: o.color || "#33373b", stroke: INK, "stroke-width": 1.2 }, E.body);
          el("path", { d: "M-16,-30 L16,-30 L16,-32 L-16,-32 Z", fill: "#2a2d30", stroke: INK, "stroke-width": 1 }, E.body);
          E.win = el("path", { d: "M-9,-8 L5,-8 L5,-22 L-9,-22 Z", fill: "#2a1a12", stroke: INK, "stroke-width": 0.9 }, E.body);
          const gd = el("defs", {}, E.G), gg = el("radialGradient", { id: sid + "sw" }, gd); [[0, "#ffe08a", 1], [0.6, "#ff8a2a", 0.9], [1, "#8f2410", 0.6]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gg));
          E.glowWin = el("path", { d: "M-8.4,-8.6 L4.4,-8.6 L4.4,-21.4 L-8.4,-21.4 Z", fill: `url(#${sid}sw)`, opacity: 0 }, E.body);
          E.door = el("path", { fill: "#2a2d30", stroke: INK, "stroke-width": 1 }, E.top);
          E.K = F13.kit(gd, sid + "k"); E.L = F17.layers(E.fl, E.K); E.U = [0, 1, 2].map((i) => ({ U: F17.unit(E.L, E.K), s: rfS(sid + i) }));
          E.smk = Array.from({ length: 6 }, (_, i) => ({ e: el("path", { fill: "#7d7974", opacity: 0 }, E.G), i }));
        }
        if (k !== "wood_stove") { E.ring = Array.from({ length: 12 }, (_, i) => ({ o: el("path", { fill: "#3a7bff", stroke: "#1a3c8f", "stroke-width": 0.25, opacity: 0 }, E.fl), c: el("path", { fill: "#bfe4ff", opacity: 0 }, E.fl), a: (i / 12) * 2 * Math.PI, s: rfS(sid + "r" + i) })); }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) { if (E.U) E.U.forEach((u) => F17.hideU(u.U)); return; }
        const s = sOf(S, o) * rdS(o), lit = stoveLit(o, t), tr = `translate(${q1(o.x)},${q1(o.y)}) scale(${q3(s)})`;
        E.body.setAttribute("transform", tr); E.top.setAttribute("transform", tr);
        if (E.ring) { const top = E.kind === "camp_gas" ? -10.8 : -0.4, rx = E.kind === "camp_gas" ? 2.4 : 3, ry = rx * 0.3; E.fl.setAttribute("transform", tr);
          E.ring.forEach((R) => { const px = Math.cos(R.a) * rx, py = top + Math.sin(R.a) * ry, h = (1.3 + 0.35 * Math.sin(t * 23 + R.s * 30)) * lit, w = 0.42; if (h < 0.05) { opS(R.o, 0); opS(R.c, 0); return; }
            setDS(R.o, `M${q2(px - w)},${q2(py)} Q${q2(px - w * 0.6)},${q2(py - h * 0.7)} ${q2(px + Math.sin(t * 11 + R.s * 9) * 0.15)},${q2(py - h)} Q${q2(px + w * 0.6)},${q2(py - h * 0.7)} ${q2(px + w)},${q2(py)} Z`); setDS(R.c, `M${q2(px - w * 0.45)},${q2(py)} Q${q2(px)},${q2(py - h * 0.55)} ${q2(px + w * 0.45)},${q2(py)} Z`);
            opS(R.o, 0.95 * (Math.sin(R.a) > 0 ? 1 : 0.7)); opS(R.c, 0.9); }); }
        if (E.kind === "wood_stove") {
          const dk = clamp(typeof o.door === "number" ? o.door : Array.isArray(o.door) ? (o.door.length && Array.isArray(o.door[0]) ? o.door.reduce((v, [a, b]) => (t >= a ? b : v), 0) : 0) : 0, 0, 1);
          const dw = 14 * (1 - dk * 0.85); setDS(E.door, dk > 0.02 ? `M-9,-8 L${q2(-9 - dw * 0.15)},-6 L${q2(-9 - dw * 0.15)},-24 L-9,-22 Z` : "M-9.6,-7.4 L5.6,-7.4 L5.6,-22.6 L-9.6,-22.6 Z M-8.4,-8.6 L4.4,-8.6 L4.4,-21.4 L-8.4,-21.4 Z");
          E.door.setAttribute("fill-rule", "evenodd"); opS(E.glowWin, lit * (0.55 + 0.35 * flkS(t, 3)) * (dk > 0.02 ? 1 : 0.8));
          E.U.forEach((Q, i) => { if (lit < 0.05 || dk < 0.05) return F17.hideU(Q.U); F17.drawU(Q.U, o.x + (-2 + (i - 1) * 3.6) * s, o.y - 9 * s, 2 * s, (8 + 2 * i % 3) * s * lit, t + i * 0.4, Q.s, 0.05, dk); });
          E.smk.forEach((P) => { const life = 4, age = frS(t / life + P.i / 6); if (lit < 0.05) return opS(P.e, 0); const pipe = o.pipe ?? 60; setDS(P.e, puffD(o.x + 10.5 * s + age * 30 * s, o.y - (32 + pipe) * s - age * 80 * s, (2 + 7 * age) * s, t * 0.5, P.i * 0.37, 5)); opS(P.e, 0.45 * lit * (1 - age) * Math.min(1, age * 5)); });
        }
      },
      top(o, S) { const s = sOf(S, o) * rdS(o); return [o.x, o.y - (STOVE[o.kind || "camp_gas"] || STOVE.camp_gas).top * s]; },
      light29(o, t, S) { const lit = stoveLit(o, t); if (lit < 0.05) return null; if ((o.kind || "camp_gas") !== "wood_stove") return [{ x: o.x, y: OBJ.stove.top(o, S)[1], c: "#9fc8ff", r: 130, k: 0.35 * lit }]; return [{ x: o.x, y: o.y - 16 * sOf(S, o), c: "#ff8a3a", r: 240, k: 0.6 * lit * flkS(t, 5) }]; },
    };

    // ================================================================ 4. OBJ candle + OBJ lantern (+ a held lantern's `lamp` key)
    // candle { x, y (its foot / the holder's foot), h? (units, 7: the wax), lit?: true | false | t | [[t0, t1]] (true), blown?: t (blown out:
    //   the flame bends away and goes, a smoke curl, the wick glows a moment), holder?: "tin" | "saucer" | "bottle" | false, color?, s? }
    guardS("candle");
    const candleLit = (o, t) => { const v = o._sf && o._sf.lit != null ? o._sf.lit : o.lit ?? true, b = o._sf && o._sf.blown != null ? o._sf.blown : o.blown; if (b != null && t >= b + 0.18) return 0; return v === true ? 1 : winS(v, t) ? 1 : 0; };
    OBJ.candle = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, sid = sidS(id), gd = el("defs", {}, E.G), gr = el("radialGradient", { id: sid + "cg" }, gd);
        [[0, "#fff2b0", 0.9], [0.5, "#ffc25a", 0.35], [1, "#ff8a2a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
        E.halo = el("ellipse", { fill: `url(#${sid}cg)`, opacity: 0 }, E.G);
        E.B = el("g", {}, E.G); const h = o.h ?? 7, hk = o.holder ?? "tin";
        if (hk === "tin") el("path", { d: "M-3.4,0 L3.4,0 L3.1,-1.6 L-3.1,-1.6 Z", fill: "#9aa2a8", stroke: INK, "stroke-width": 0.6 }, E.B);
        else if (hk === "saucer") el("path", { d: ellS(0, -0.4, 4.2, 1), fill: "#efe9dc", stroke: INK, "stroke-width": 0.6 }, E.B);
        else if (hk === "bottle") el("path", { d: "M-2.4,0 L2.4,0 L2.4,-8 C2.4,-9.6 1,-10 0.9,-11.4 L-0.9,-11.4 C-1,-10 -2.4,-9.6 -2.4,-8 Z", fill: "#4f7a4a", opacity: 0.9, stroke: INK, "stroke-width": 0.6 }, E.B);
        const y0 = hk === "bottle" ? -11.4 : hk ? -1.4 : 0; E.y0 = y0 - h;
        el("path", { d: `M-1.2,${y0} L-1.2,${q2(y0 - h)} C-1.2,${q2(y0 - h - 0.5)} 1.2,${q2(y0 - h - 0.5)} 1.2,${q2(y0 - h)} L1.2,${y0} Z`, fill: o.color || "#f3ecd6", stroke: INK, "stroke-width": 0.55 }, E.B);
        el("path", { d: `M1.1,${q2(y0 - h + 0.4)} C1.6,${q2(y0 - h + 1.4)} 1.6,${q2(y0 - h + 2.2)} 1.3,${q2(y0 - h + 2.6)}`, fill: "none", stroke: "#e6dcc0", "stroke-width": 0.5 }, E.B);
        E.wick = el("path", { d: `M0,${q2(y0 - h)} L0.2,${q2(y0 - h - 1.2)}`, stroke: "#2a2420", "stroke-width": 0.4, "stroke-linecap": "round" }, E.B);
        E.fo = el("path", { fill: "#ffcf5a", stroke: "#e0761e", "stroke-width": 0.3, opacity: 0 }, E.B); E.fc = el("path", { fill: "#fff6cf", opacity: 0 }, E.B); E.fb = el("ellipse", { fill: "#5a8fd8", opacity: 0 }, E.B);
        E.ember = el("circle", { r: 0.35, fill: "#ff7a2a", opacity: 0 }, E.B);
        E.curl = el("path", { fill: "none", stroke: "#a8a49e", "stroke-width": 0.35, "stroke-linecap": "round", opacity: 0 }, E.B);
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sOf(S, o), lit = candleLit(o, t), b = o._sf && o._sf.blown != null ? o._sf.blown : o.blown, wy = E.y0 - 1.1;
        E.B.setAttribute("transform", `translate(${q1(o.x)},${q1(o.y)}) scale(${q3(s)})`);
        let fh = 3.4 * (0.92 + 0.08 * Math.sin(t * 13 + o.x)), lean = Math.sin(t * 2.1 + o.x * 0.01) * 0.35, fa = lit;
        if (b != null && t >= b - 0.05 && t < b + 0.18) { const u = (t - b + 0.05) / 0.23; lean = 1.6 * u; fh *= 1 - 0.8 * u; fa = 1; }
        const shape = (cx, cy, h, w, ln) => `M${q2(cx - w)},${q2(cy)} C${q2(cx - w)},${q2(cy - h * 0.45)} ${q2(cx + ln * 0.5)},${q2(cy - h * 0.7)} ${q2(cx + ln)},${q2(cy - h)} C${q2(cx + w * 0.9 + ln * 0.4)},${q2(cy - h * 0.6)} ${q2(cx + w)},${q2(cy - h * 0.35)} ${q2(cx + w)},${q2(cy)} C${q2(cx + w)},${q2(cy + w * 0.9)} ${q2(cx - w)},${q2(cy + w * 0.9)} ${q2(cx - w)},${q2(cy)} Z`;
        if (fa > 0.02) { setDS(E.fo, shape(0.2, wy + 0.4, fh, 0.95, lean)); setDS(E.fc, shape(0.2, wy + 0.4, fh * 0.55, 0.45, lean * 0.6)); E.fb.setAttribute("cx", 0.2); E.fb.setAttribute("cy", q2(wy + 0.5)); E.fb.setAttribute("rx", 0.5); E.fb.setAttribute("ry", 0.3); }
        opS(E.fo, fa); opS(E.fc, fa * 0.95); opS(E.fb, fa * 0.6);
        const hs = 18 * s * (0.94 + 0.06 * Math.sin(t * 7.1)); E.halo.setAttribute("cx", q1(o.x)); E.halo.setAttribute("cy", q1(o.y + (wy - 1.4) * s)); E.halo.setAttribute("rx", q1(hs)); E.halo.setAttribute("ry", q1(hs)); opS(E.halo, lit * (dayS(S) ? 0.3 : 0.75));
        const ue = b != null ? t - b : -1; opS(E.ember, ue > 0 && ue < 0.9 ? 1 - ue / 0.9 : 0); E.ember.setAttribute("cx", 0.2); E.ember.setAttribute("cy", q2(wy + 0.4));
        if (ue > 0.05 && ue < 3.2) { const k = ue / 3.2, hh = 4 + 18 * Math.min(1, ue / 1.6); setDS(E.curl, wispS(0.2, wy + 0.2, hh, t, 3.1, 30)); opS(E.curl, 0.8 * (1 - k)); } else opS(E.curl, 0);
      },
      flamePt(o, S) { const s = sOf(S, o), h = o.h ?? 7, hk = o.holder ?? "tin", y0 = hk === "bottle" ? -11.4 : hk ? -1.4 : 0; return [o.x, o.y + (y0 - h - 2.4) * s]; },
      light29(o, t, S) { const lit = candleLit(o, t); if (lit < 0.05) return null; const p = OBJ.candle.flamePt(o, S); return [{ x: p[0], y: p[1], c: "#ffc070", r: 210, k: 0.7 * flkS(t, o.x % 53) * (dayS(S) ? 0.5 : 1) }]; },
    };
    // lantern { x, y (its foot on a table / the ground; hang: true → y = the hook it hangs from), state?: "lit" | "dim" | "out" | [[t, state]]
    //   ("lit"), scale? (1: the prop at the floor's figure scale), hang?: true } — the hurricane lantern (PROPS.lantern) with its glass lit / dim
    //   / dark, a halo, and at motion 29 the light on the figures. A HELD lantern (prop `lantern`): the actor key `lamp: [[t, state]]`.
    guardS("lantern");
    const LAMP = { lit: 1, dim: 0.38, out: 0 };
    const lampLv = (v, t) => { if (typeof v === "string") return LAMP[v] ?? 1; if (!Array.isArray(v) || !v.length) return 1; let lv = LAMP[v[0][1]] ?? 1, pv = lv, tk = -1e9; for (const [a, st] of v) { if (t < a) break; pv = lerpS(pv, lv, smS((a - tk) / 0.4)); lv = LAMP[st] ?? 1; tk = a; } return lerpS(pv, lv, smS((t - tk) / 0.4)); };
    const lampMake = (G, sid) => { const gd = el("defs", {}, G), gr = el("radialGradient", { id: sid + "lh" }, gd); [[0, "#fff1b8", 0.85], [0.45, "#ffc25a", 0.3], [1, "#ff9a2a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
      return { halo: el("ellipse", { fill: `url(#${sid}lh)`, opacity: 0 }, G), dark: el("path", { d: "M-2.6,3.4 C-4.6,5.6 -4.6,9.6 -2.6,11.4 L2.6,11.4 C4.6,9.6 4.6,5.6 2.6,3.4 Z", fill: "#3a3226", opacity: 0 }, null) }; };
    OBJ.lantern = {
      make(g, o, id) { const E = { G: el("g", {}, g) }, sid = sidS(id); Object.assign(E, lampMake(E.G, sid)); E.B = el("g", {}, E.G); if (SFW.PROPS && SFW.PROPS.lantern) SFW.PROPS.lantern(E.B); E.B.appendChild(E.dark); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = sOf(S, o) * 1.6, lv = lampLv(o._sf && o._sf.state != null ? o._sf.state : o.state ?? "lit", t), y0 = o.hang ? o.y : o.y - 13 * s;
        E.B.setAttribute("transform", `translate(${q1(o.x)},${q1(y0)}) scale(${q3(s)})`); opS(E.dark, 1 - lv * 0.95);
        const hr = 26 * s * (0.6 + 0.4 * lv); E.halo.setAttribute("cx", q1(o.x)); E.halo.setAttribute("cy", q1(y0 + 7.4 * s)); E.halo.setAttribute("rx", q1(hr)); E.halo.setAttribute("ry", q1(hr)); opS(E.halo, lv * flkS(t, 11) * (dayS(S) ? 0.35 : 0.85));
      },
      light29(o, t, S) { const lv = lampLv(o._sf && o._sf.state != null ? o._sf.state : o.state ?? "lit", t); if (lv < 0.05) return null; const s = sOf(S, o) * 1.6, y0 = o.hang ? o.y : o.y - 13 * s; return [{ x: o.x, y: y0 + 7.4 * s, c: "#ffc98a", r: 380 * (0.5 + 0.5 * lv), k: 0.85 * lv * flkS(t, 7) * (dayS(S) ? 0.5 : 1) }]; },
    };
    // a held lantern's glass / halo (actor key `lamp`): follows the hand (the prop hangs upright, its glass ≈ 7.4 units under the fist)
    OBJ.__lamp_sf = {
      make(g, o, id) { const E = { G: el("g", {}, g) }; Object.assign(E, lampMake(E.G, sidS(id))); E.dk = el("g", {}, E.G); E.dk.appendChild(E.dark); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = S.actors[o.actor]; if (!on || !A || !A.handPx || !A.cur || A.cur.hidden) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1); hidS(o, "_z", A.cur.y + 1); const h = A.handPx[o.hand ?? 1], hs = A.hsNow || 1, lv = lampLv(o.state, t);
        E.dk.setAttribute("transform", `translate(${q1(h[0])},${q1(h[1])}) scale(${q3(hs)})`); opS(E.dark, 1 - lv * 0.95);
        const hr = 26 * hs * (0.6 + 0.4 * lv); E.halo.setAttribute("cx", q1(h[0])); E.halo.setAttribute("cy", q1(h[1] + 7.4 * hs)); E.halo.setAttribute("rx", q1(hr)); E.halo.setAttribute("ry", q1(hr)); opS(E.halo, lv * flkS(t, 13) * (dayS(S) ? 0.35 : 0.85));
      },
      light29(o, t, S) { const A = S.actors[o.actor], lv = lampLv(o.state, t); if (!A || !A.handPx || lv < 0.05) return null; const h = A.handPx[o.hand ?? 1]; return [{ x: h[0], y: h[1] + 7.4 * (A.hsNow || 1), c: "#ffc98a", r: 380 * (0.5 + 0.5 * lv), k: 0.85 * lv * flkS(t, 9) * (dayS(S) ? 0.5 : 1) }]; },
    };

    // ================================================================ 5. flames in the hand: a struck match (burns down), a lighter, ferro sparks, a rag torch
    // (made by the steps; never written by hand) { actor, hand, t0, t1?, kind: "match" | "lighter" | "ferro" | "flint" | "torch", burn? (s) }
    const TR_RE = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)\s*rotate\(([-\d.]+)\)(?:\s*scale\(([-\d.]+)\))?/;
    function handTip(A, hand, len, rot) { // a forearm-frame prop's point `len` units out from the fist (setProp's frame), in px
      const pg = hand === 1 && A.F && A.F.prop && A.F.prop.g, m = pg && TR_RE.exec(pg.getAttribute("transform") || "");
      if (m && A.cur) { const a = (+m[3] * Math.PI) / 180, k = m[4] != null ? +m[4] : 1, lx = +m[1] + Math.cos(a) * len * k, ly = +m[2] + Math.sin(a) * len * k, hs = A.hsNow || 1; return [A.cur.x + (A.cur.face || 1) * lx * hs, A.cur.y + ly * hs]; } // the prop as the rig drew it this frame
      const J = A.J; if (!J || !J.hand) return A.handPx ? A.handPx[hand] : null;
      const h = J.hand[hand], e = J.elbow[hand], a = Math.atan2(h[1] - e[1], h[0] - e[0]) - Math.PI / 2 + ((rot || 0) * Math.PI) / 180, hs = A.hsNow || 1, f = A.cur.face || 1;
      return [A.cur.x + f * (h[0] + Math.cos(a) * len) * hs, A.cur.y + (h[1] + Math.sin(a) * len) * hs];
    }
    OBJ.__flame_sf = {
      make(g, o, id) {
        const sid = sidS(id), E = { G: el("g", {}, g) }, d = el("defs", {}, E.G), K = F13.kit(d, sid + "k"), r = rng(hash(sid));
        E.L = F17.layers(el("g", {}, E.G), K); E.U = F17.unit(E.L, K); E.U2 = o.kind === "torch" ? F17.unit(E.L, K) : null;
        E.stick = el("path", { fill: "none", stroke: "#e8d3a6", "stroke-width": 1, "stroke-linecap": "round", opacity: 0 }, E.G);
        E.char = el("path", { fill: "none", stroke: "#2a2018", "stroke-width": 1, "stroke-linecap": "round", opacity: 0 }, E.G);
        E.spk = Array.from({ length: 10 }, () => ({ e: el("circle", { fill: r() < 0.5 ? "#fff3b0" : "#ffb03a", opacity: 0 }, E.G), s: r(), s2: r() }));
        E.wisp = el("path", { fill: "none", stroke: "#a8a49e", "stroke-width": 1, "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = S.actors[o.actor], hide = () => { E.G.setAttribute("opacity", 0); F17.hideU(E.U); if (E.U2) F17.hideU(E.U2); };
        if (!on || !A || !A.handPx || !A.cur || A.cur.hidden) return hide();
        const u = t - o.t0, end = o.t1 ?? 1e9; if (u < -0.05 || t > end + 3) return hide();
        E.G.setAttribute("opacity", 1); hidS(o, "_z", A.cur.y + 1); const hs = A.hsNow || 1, h = A.handPx[o.hand ?? 1], k = o.kind;
        const out = t > end, ue = t - end;
        if (k === "ferro" || k === "flint") { // scrape sparks shower down at the rod's tip, each stroke
          F17.hideU(E.U); const per = 1 / 3, ph = frS(u / per), live = u >= 0 && !out;
          E.spk.forEach((P, i) => { const a = ph - P.s * 0.12; if (!live || a < 0 || a > 0.45 || (k === "flint" && i % 2)) return opS(P.e, 0); const vx = (0.4 + P.s2) * 60 * hs * (A.cur.face || 1), vy = (P.s - 0.3) * 50 * hs; P.e.setAttribute("cx", q1(h[0] + vx * a)); P.e.setAttribute("cy", q1(h[1] + 9 * hs + vy * a + 140 * hs * a * a)); P.e.setAttribute("r", q2(0.9 * hs)); opS(P.e, 1 - a / 0.45); });
          opS(E.stick, 0); opS(E.char, 0); opS(E.wisp, 0); return;
        }
        E.spk.forEach((P) => opS(P.e, 0));
        if (k === "torch") { const p = handTip(A, o.hand ?? 1, SFR.TORCH_TIP || 25, o.rot), g = smS(u / 0.5), dying = out ? Math.max(0, 1 - ue / 1.5) : 1;
          if (dying <= 0.01) { F17.hideU(E.U); F17.hideU(E.U2); } else { F17.drawU(E.U, p[0], p[1] + 2 * hs, 4.2 * hs, 15 * hs * g * dying, t, 0.31, 0.15, 1); F17.drawU(E.U2, p[0] + 1.2 * hs, p[1] + 2.4 * hs, 3 * hs, 10 * hs * g * dying, t + 0.7, 0.77, -0.1, 1); }
          setDS(E.wisp, wispS(p[0], p[1] - 14 * hs * g, 60 * hs, t, 1.7, 30)); opS(E.wisp, out ? Math.max(0, 0.6 - ue / 3) : 0.35 * g); opS(E.stick, 0); opS(E.char, 0); return; }
        // match / lighter: the flame above the fist (upright): a match flares then burns down its stick (the stick blackens), a lighter steady
        const up = (SFR.FLAME_ABOVE && SFR.FLAME_ABOVE[k]) || 6, burn = o.burn ?? 6;
        let fh, bw, base = [h[0], h[1] - up * hs];
        if (k === "match") { const fl = u < 0.25 ? 1.6 - 0.6 * (u / 0.25) : 1, b = clamp(u / burn, 0, 1); base = [h[0], h[1] - (up - 4.4 * b) * hs]; fh = 6.2 * hs * fl * (out ? 0 : 1); bw = 1.5 * hs * (u < 0.25 ? 1.3 : 1);
          setDS(E.stick, `M${q1(h[0])},${q1(h[1] + 1 * hs)} L${q1(base[0])},${q1(base[1])}`); E.stick.setAttribute("stroke-width", q2(0.9 * hs)); opS(E.stick, u >= -0.05 && !(out && ue > 0.8) ? 1 : 0);
          setDS(E.char, `M${q1(base[0])},${q1(base[1])} L${q1(base[0])},${q1(base[1] - Math.min(4.4 * b + 0.6, 1.4) * hs)}`); E.char.setAttribute("stroke-width", q2(1 * hs)); opS(E.char, u >= 0 && !(out && ue > 0.8) ? 1 : 0);
          if (out && ue < 2) { setDS(E.wisp, wispS(base[0], base[1], 30 * hs * Math.min(1, ue / 1.2 + 0.2), t, 2.3, 20)); opS(E.wisp, 0.7 * (1 - ue / 2)); } else opS(E.wisp, 0); }
        else { fh = 4.6 * hs * (out ? 0 : smS(u / 0.12)); bw = 1.1 * hs; opS(E.stick, 0); opS(E.char, 0); opS(E.wisp, 0); }
        if (fh < 0.3 || u < 0) F17.hideU(E.U); else F17.drawU(E.U, base[0], base[1], bw, fh, t, 0.53, 0.05 * Math.sin(t * 3), 1);
      },
      light29(o, t, S) { const A = S.actors[o.actor]; if (!A || !A.handPx || o.kind === "ferro" || o.kind === "flint") return null; const u = t - o.t0; if (u < 0 || t > (o.t1 ?? 1e9)) return null; const h = A.handPx[o.hand ?? 1]; return [{ x: h[0], y: h[1] - 8 * (A.hsNow || 1), c: "#ffbf6a", r: o.kind === "torch" ? 340 : 170, k: (o.kind === "torch" ? 1 : 0.55) * flkS(t, 17) * (dayS(S) ? 0.5 : 1) }]; },
    };

    // ================================================================ 6. cooking vessels: pot / kettle / pan / can
    // { type: "pot" | "kettle" | "pan" | "can", id?, x, y (its base) | on_fire: "<campfire / stove id>" (NOT `on`: that is the engine's time windows), boil?: [[t, "still" | "simmer" | "boil"]] |
    //   heat?: true (auto: it heats on a lit fire / stove — simmer after `simmerAt` s (6), a rolling boil after `boilAt` s (12), cools off it),
    //   temp? (0..1 at the shot start: 0 cold, 0.5 simmering, 0.9 boiling), lid?: true (pot / kettle), whistle?: false (kettle), food?: pan
    //   "egg" | "meat" | "fish" | "bread" | pot / can "stew" | "beans" | "water" (water), fry?: true (pan: sizzle + spits when hot), size? (units:
    //   pot 11, kettle 10, pan 16, can 5), color?, wind? (px/s 14), take?: [{ t, actor, hand?, cloth? }] / put?: [{ t, x, y } | { t, on_fire }] (made
    //   by take_pot / put_pot steps too), pour?: { t, until, to: [x, y] | into: "<id>" } (pour_hot step), s? } — hot water steams; a lid rattles at
    //   a rolling boil and steam squeezes out under it; a kettle's spout jets steam (and whistles: foley).
    const VSIZE = { pot: 11, kettle: 10, pan: 16, can: 5 };
    const BOIL = { still: 0, simmer: 0.55, boil: 0.92 };
    function srcLevel(S, id, t) { const ob = S._sfIdx && S._sfIdx[id]; if (!ob) return 0; const o = ob.o; if (o.type === "campfire") { const L = levelAt(o, t); return clamp(L.f * 0.9 + L.e * 0.5, 0, 1); } if (o.type === "stove") return stoveLit(o, t); return 0; }
    function vesselTemp(o, t) { const T = o._sf && o._sf.temp; if (!T) { const b = o.boil; if (typeof b === "string") return BOIL[b] ?? 0; if (Array.isArray(b) && b.length) { let v = BOIL[b[0][1]] ?? 0, pv = v, tk = -1e9; for (const [a, st] of b) { if (t < a) break; pv = lerpS(pv, v, smS((a - tk) / 1.5)); v = BOIL[st] ?? 0; tk = a; } return lerpS(pv, v, smS((t - tk) / 1.5)); } return o.temp ?? 0; } const i = clamp(Math.floor(t / 0.1), 0, T.length - 1); return T[i]; }
    const heldAt = (o, t) => { const sf = o._sf || {}; let h = null; for (const q of sf.take || []) if (t >= q.t) h = q; for (const q of sf.put || []) if (h && t >= q.t && q.t > h.t) h = null; return h; };
    function vesselPos(o, t, S) { // → { x, y (base), s, held: take|null, tilt (deg) }
      const sf = o._sf || {}, H0 = heldAt(o, t);
      let tilt = 0; const P = sf.pour; if (P && t >= P.t) { const u = smS((t - P.t) / 0.5) * (1 - smS((t - (P.until ?? P.t + 2)) / 0.4)); tilt = u * (o.type === "kettle" ? 52 : o.type === "pan" ? 30 : 70); }
      const rd = o.read ?? READ;
      if (H0) { const A = S.actors[H0.actor]; if (A && A.handPx && A.cur && !A.cur.hidden) { const hs = (A.hsNow || 1) * rd, h = A.handPx[H0.hand ?? 1], sz = o.size ?? VSIZE[o.type]; return { x: h[0] + (o.type === "pan" ? (A.cur.face || 1) * sz * 0.8 * hs : 0), y: h[1] + (o.type === "kettle" ? 14.6 : o.type === "pan" ? 2 : sz * 1.05) * hs, s: hs, held: H0, tilt: tilt * (A.cur.face || 1), face: A.cur.face || 1 }; } }
      let x = o.x, y = o.y; const lastPut = (sf.put || []).filter((q) => t >= q.t).pop();
      if (lastPut) { if (lastPut.on_fire && S._sfIdx[lastPut.on_fire]) { const p = seatOf(S, lastPut.on_fire); if (p) { x = p[0]; y = p[1]; } } else if (lastPut.x != null) { x = lastPut.x; y = lastPut.y; } }
      else if (o.on_fire && S._sfIdx && S._sfIdx[o.on_fire]) { const p = seatOf(S, o.on_fire); if (p) { x = p[0]; y = p[1]; } }
      const seatF = !lastPut && o.on_fire && S._sfIdx[o.on_fire] && S._sfIdx[o.on_fire].o.type === "campfire" ? S._sfIdx[o.on_fire].o : null;
      return { x, y, s: Number.isFinite(x) && Number.isFinite(y) ? scaleAt(S.plate, seatF ? seatF.y : y, x) * (o.scale ?? 1) * rd : 1, held: null, tilt: tilt * (o.face ?? 1), face: o.face ?? 1, zFire: seatF ? seatF.y : null };
    }
    function seatOf(S, id) { const ob = S._sfIdx[id]; if (!ob) return null; const o = ob.o; if (o.type === "stove") return OBJ.stove.top(o, S); if (o.type === "campfire") { const s = sOf(S, o), sz = SIZE[o.size] || SIZE.small; return [o.x, o.y - (o.grill || o.ring !== false ? 0.17 : 0.05) * (o.w ?? sz.w) * s]; } return [o.x, o.y]; }
    const vesselMake = (type) => (g, o, id) => {
      const sid = sidS(id), r = rng(hash("v" + sid)), E = { G: el("g", {}, g), type };
      E.grill = el("path", { fill: "none", stroke: "#3a3e42", "stroke-width": 1.2, "stroke-linecap": "round", opacity: 0 }, E.G);
      E.R = el("g", {}, E.G); const c = o.color || (type === "can" ? "#a7adb1" : type === "pan" ? "#3b3f44" : type === "kettle" ? "#8b949a" : "#6f777d");
      const sz = o.size ?? VSIZE[type]; E.sz = sz;
      if (type === "pot" || type === "can") { const w = sz * (type === "can" ? 0.5 : 0.62), h = sz * (type === "can" ? 1.25 : 0.82);
        el("path", { d: `M${-w},${-h} L${w},${-h} L${w * 0.96},-0.6 C${w * 0.9},0.4 ${-w * 0.9},0.4 ${-w * 0.96},-0.6 Z`, fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, E.R);
        if (type === "can") for (let k = 1; k < 4; k++) el("path", { d: `M${-w},${q2(-h * k / 4)} L${w},${q2(-h * k / 4)}`, stroke: "#7d8387", "stroke-width": 0.4 }, E.R);
        else { el("path", { d: `M${-w - 1.4},${q2(-h * 0.8)} L${-w},${q2(-h * 0.8)} M${w},${q2(-h * 0.8)} L${w + 1.4},${q2(-h * 0.8)}`, stroke: INK, "stroke-width": 1 }, E.R); E.bail = el("path", { d: `M${-w},${-h * 0.8} C${-w},${-h * 2} ${w},${-h * 2} ${w},${-h * 0.8}`, fill: "none", stroke: "#3a3e42", "stroke-width": 0.6 }, E.R); }
        E.surf = el("path", { d: ellS(0, -h, w * 0.94, w * 0.24), fill: o.food === "stew" ? "#8a5a2a" : o.food === "beans" ? "#b0522a" : "#9fc0cc", stroke: INK, "stroke-width": 0.6 }, E.R);
        E.rim = el("path", { d: `M${-w},${-h} C${-w},${q2(-h - w * 0.3)} ${w},${q2(-h - w * 0.3)} ${w},${-h}`, fill: "none", stroke: INK, "stroke-width": 0.8 }, E.R);
        E.top = -h; E.w = w; }
      else if (type === "kettle") { const k2 = SFW.PROPS && SFW.PROPS.kettle; const KG = el("g", { transform: "translate(0,-14.6)" }, E.R); if (k2) k2(KG, { color: o.color }); E.top = -9; E.w = 5.4; E.spout = [11.2, -10]; }
      else { const w = sz * 0.5; el("path", { d: `M${-w * 2.1},-1.6 L${-w},-1.4`, stroke: "#2b2f33", "stroke-width": 1.6, "stroke-linecap": "round" }, E.R); el("path", { d: `M${-w},-2.2 L${w},-2.2 L${w * 0.86},0 L${-w * 0.86},0 Z`, fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, E.R); el("path", { d: ellS(0, -2.2, w * 0.95, w * 0.22), fill: "#2b2f33", stroke: INK, "stroke-width": 0.5 }, E.R); E.top = -2.2; E.w = w;
        E.food = el("g", {}, E.R); const fd = o.food || "egg"; if (fd === "egg") { [-0.35, 0.3].forEach((dx) => { el("path", { d: ellS(dx * w, -2.5, w * 0.32, w * 0.12), fill: "#fbfaf4", stroke: "#c9c6bd", "stroke-width": 0.3 }, E.food); el("circle", { cx: dx * w + 0.3, cy: -2.6, r: w * 0.09, fill: "#f2b21a" }, E.food); }); } else if (fd === "bread") el("path", { d: ellS(0, -2.6, w * 0.6, w * 0.2), fill: "#d8a45a", stroke: INK, "stroke-width": 0.4 }, E.food); else el("path", { d: ellS(0, -2.6, w * 0.55, w * 0.18), fill: fd === "fish" ? "#c9b48f" : "#a0523a", stroke: INK, "stroke-width": 0.4 }, E.food); }
      if (o.lid && type !== "pan" && type !== "can" && type !== "kettle") { E.lid = el("g", {}, E.R); el("path", { d: `M${-E.w},${E.top} C${-E.w},${q2(E.top - E.w * 0.5)} ${E.w},${q2(E.top - E.w * 0.5)} ${E.w},${E.top} Z`, fill: o.color || "#6f777d", stroke: INK, "stroke-width": 0.7 }, E.lid); el("path", { d: `M-0.8,${q2(E.top - E.w * 0.36)} L-0.8,${q2(E.top - E.w * 0.5)} L0.8,${q2(E.top - E.w * 0.5)} L0.8,${q2(E.top - E.w * 0.36)}`, fill: "none", stroke: INK, "stroke-width": 0.7 }, E.lid); }
      E.cloth = el("path", { d: "M-2,-1.4 C-0.6,-2.8 1.6,-2.6 2.4,-1 L1.8,1 C0.8,-0.2 -0.8,-0.2 -1.6,0.8 Z", fill: "#c94a3a", stroke: INK, "stroke-width": 0.5, opacity: 0 }, E.G);
      E.bub = Array.from({ length: 9 }, () => ({ e: el("circle", { fill: "none", stroke: "#e8f2f6", "stroke-width": 0.35, opacity: 0 }, E.R), s: r(), s2: r() }));
      E.spit = Array.from({ length: 8 }, () => ({ e: el("circle", { fill: "#f2d27a", opacity: 0 }, E.R), s: r(), s2: r() }));
      E.steam = Array.from({ length: 9 }, (_, i) => ({ e: el("path", { fill: "#f1f4f5", stroke: "#c3cacd", "stroke-width": 0.8, opacity: 0 }, E.G), i, s: r() }));
      E.jet = el("path", { fill: "#f4f7f8", stroke: "#c3cacd", "stroke-width": 0.6, opacity: 0 }, E.G);
      E.stream = el("path", { fill: "#cfe8f2", stroke: "#8fb8c8", "stroke-width": 0.6, opacity: 0 }, E.G);
      return E;
    };
    const vesselDraw = (E, o, t, on, S) => {
      S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const P = vesselPos(o, t, S), s = P.s, T = vesselTemp(o, t), wind = o.wind ?? 14, type = E.type;
      hidS(o, "_z", P.held ? null : P.zFire != null ? P.zFire + 0.5 : P.y + 0.5); if (P.held) { const A = S.actors[P.held.actor]; hidS(o, "_z", A && A.cur ? A.cur.y + 1 : P.y); }
      const lidOn = !!E.lid; let rat = 0; if (lidOn && T > 0.85) rat = Math.max(0, Math.sin(t * 52)) * (frS(t * 0.7) < 0.55 ? 1 : 0);
      E.R.setAttribute("transform", `translate(${q1(P.x)},${q1(P.y)}) rotate(${q1(P.tilt)}) scale(${q3(s)})`);
      if (E.lid) E.lid.setAttribute("transform", `translate(${q2(rat * 0.35)},${q2(-rat * 0.9)}) rotate(${q2(rat * 4)})`);
      // a wire grill under a pot on a campfire
      const onFire = !P.held && o.on_fire && S._sfIdx[o.on_fire] && S._sfIdx[o.on_fire].o.type === "campfire" && !(o._sf.put || []).some((q) => t >= q.t);
      if (onFire) { setDS(E.grill, `M${q1(P.x - 9 * s)},${q1(P.y)} L${q1(P.x + 9 * s)},${q1(P.y)} M${q1(P.x - 8 * s)},${q1(P.y + 1.2 * s)} L${q1(P.x + 8 * s)},${q1(P.y + 1.2 * s)}`); E.grill.setAttribute("stroke-width", q2(0.9 * s)); opS(E.grill, 1); } else opS(E.grill, 0);
      if (P.held && P.held.cloth) { const A = S.actors[P.held.actor], h = A.handPx[P.held.hand ?? 1], hs = A.hsNow || 1; E.cloth.setAttribute("transform", `translate(${q1(h[0])},${q1(h[1])}) scale(${q3(hs)})`); opS(E.cloth, 1); } else opS(E.cloth, 0);
      // bubbles: a simmer = a few, a boil = many (only when the surface shows: no lid)
      const showSurf = !E.lid && type !== "kettle";
      E.bub.forEach((B, i) => { const k = T < 0.45 ? 0 : T < 0.8 ? (i < 3 ? 1 : 0) : 1; if (!k || !showSurf || type === "pan") return opS(B.e, 0); const per = T > 0.8 ? 0.45 : 0.9, ph = frS(t / per + B.s); B.e.setAttribute("cx", q2((B.s2 - 0.5) * 1.6 * E.w)); B.e.setAttribute("cy", q2(E.top - 0.2 - ph * 0.6)); B.e.setAttribute("r", q2(0.25 + ph * (T > 0.8 ? 0.7 : 0.45))); opS(B.e, 1 - ph); });
      // pan: sizzle spits once it is hot
      const fry = type === "pan" && o.fry !== false && T > 0.45;
      E.spit.forEach((B) => { if (!fry) return opS(B.e, 0); const per = 0.6 + B.s * 0.5, ph = frS(t / per + B.s2); if (ph > 0.35) return opS(B.e, 0); const a = ph / 0.35; B.e.setAttribute("cx", q2((B.s2 - 0.5) * 2 * E.w * (1 + a * 0.4))); B.e.setAttribute("cy", q2(E.top - 3 * Math.sin(a * Math.PI) * (0.6 + B.s))); B.e.setAttribute("r", 0.35); opS(B.e, 1 - a * 0.5); });
      // steam: rising off the top (thin at a simmer, thick at a boil, out under a rattling lid), drifting with the wind
      const topPx = [P.x, P.y + E.top * s], k = T < 0.35 ? 0 : T < 0.8 ? (T - 0.35) / 0.45 * 0.6 : 0.6 + (T - 0.8) * 2;
      E.steam.forEach((Q) => { if (k < 0.03 || (type === "kettle" && Q.i > 3)) return opS(Q.e, 0); const life = 2.6, age = frS(t / life + Q.i / E.steam.length), cx = topPx[0] + wind * age * life + Math.sin(t * 0.9 + Q.s * 9) * 4 * s * age + (Q.s - 0.5) * E.w * s, cy = topPx[1] - 2 * s - age * 40 * s * (0.6 + k * 0.6), rr = s * (1.4 + 4.4 * age) * (0.7 + 0.5 * k); setDS(Q.e, puffD(cx, cy, rr, t * 0.6, Q.s, 5)); opS(Q.e, Math.min(1, k) * 0.7 * Math.min(1, age * 5) * (1 - age)); });
      // the kettle's spout jet at a boil
      if (type === "kettle" && T > 0.85 && o.whistle !== false || (type === "kettle" && T > 0.85)) { const f = P.face || 1, ca = Math.cos((P.tilt * Math.PI) / 180), sa = Math.sin((P.tilt * Math.PI) / 180), sp = [E.spout[0] * f, E.spout[1]], q = [P.x + (sp[0] * ca - sp[1] * sa) * s, P.y + (sp[0] * sa + sp[1] * ca) * s], L = (12 + 3 * Math.sin(t * 31)) * s, dx = f * L * 0.75, dy = -L * 0.65;
        setDS(E.jet, `M${q1(q[0])},${q1(q[1])} Q${q1(q[0] + dx * 0.5)},${q1(q[1] + dy * 0.5 - 2 * s)} ${q1(q[0] + dx)},${q1(q[1] + dy)} Q${q1(q[0] + dx * 0.6)},${q1(q[1] + dy * 0.5 + 2 * s)} ${q1(q[0])},${q1(q[1] + 0.6 * s)} Z`); opS(E.jet, 0.85 * smS((T - 0.85) / 0.06)); } else opS(E.jet, 0);
      // pouring: a stream from the spout / the rim to the target, steaming when hot
      const Pp = o._sf && o._sf.pour; let dPour = "";
      if (Pp && t >= Pp.t + 0.35 && t < (Pp.until ?? Pp.t + 2) + 0.1) { const f = P.face || 1, sp = type === "kettle" ? [E.spout[0] * f, E.spout[1]] : [E.w * f, E.top], ca = Math.cos((P.tilt * Math.PI) / 180), sa = Math.sin((P.tilt * Math.PI) / 180), q0 = [P.x + (sp[0] * ca - sp[1] * sa) * s, P.y + (sp[0] * sa + sp[1] * ca) * s];
        let to = Pp.to; if (!to && Pp.into && S._sfIdx[Pp.into]) { const R = S._sfIdx[Pp.into].o; const pr = R.type && VSIZE[R.type] ? vesselPos(R, t, S) : { x: R.x, y: R.y, s: sOf(S, R) }; to = [pr.x, pr.y - 3 * pr.s]; }
        if (to) { const w0 = 1.3 * s, n = 10, Lp = [], Rp = []; for (let i = 0; i <= n; i++) { const u = i / n, x = lerpS(q0[0], to[0], u), y = q0[1] + (to[1] - q0[1]) * u * u, wv = w0 * (1 - 0.4 * u); Lp.push([x - wv, y]); Rp.push([x + wv, y]); } dPour = "M" + Lp.concat(Rp.reverse()).map((p) => q1(p[0]) + "," + q1(p[1])).join(" L") + " Z";
          if (T > 0.5) E.steam.forEach((Q) => { if (Q.i > 4) return; const u = frS(t * 0.8 + Q.i / 5), x = lerpS(q0[0], to[0], 0.3 + 0.6 * (Q.i / 5)), y = lerpS(q0[1], to[1], 0.3 + 0.6 * (Q.i / 5)) - u * 26 * s; setDS(Q.e, puffD(x + wind * u, y, s * (1.2 + 3 * u), t, Q.s, 5)); opS(Q.e, 0.6 * (1 - u)); }); } }
      setDS(E.stream, dPour); opS(E.stream, dPour ? 0.85 : 0);
    };
    for (const ty of ["pot", "kettle", "pan", "can"]) { guardS(ty); OBJ[ty] = { make: vesselMake(ty), draw: vesselDraw }; }

    // ================================================================ 7. OBJ roast_stick — food on a stick over the flames
    // { type: "roast_stick", actor?, hand? (1) | base: [x, y] (planted in the ground, leaning), over: [x, y] (where the food hangs: above the fire)
    //   | fire: "<campfire id>", food?: "meat" | "fish" | "sausage" | "bread" | "corn" (meat), turn?: [t…] (turned over), cook? (s to brown, 20),
    //   done? (0..1 at the shot start), s? } — the stick from the hand (or its planted end) to over the flames, the food on its last third,
    //   browning while the fire under it burns; fat drips into the fire; a turn flips the food's browned side.
    guardS("roast_stick");
    const FOOD = { meat: ["#c8644a", "#8a4424", "#3a1e12"], fish: ["#d9c9a6", "#b08a4e", "#4a3420"], sausage: ["#d07a5a", "#9a4a2a", "#3a1e12"], bread: ["#efd9a6", "#c8904a", "#4a2e18"], corn: ["#f2d24a", "#d8a43a", "#5a3a18"] };
    const mixC = (a, b, u) => "#" + [0, 2, 4].map((i) => Math.round(lerpS(parseInt(a.slice(1 + i, 3 + i), 16), parseInt(b.slice(1 + i, 3 + i), 16), clamp(u, 0, 1))).toString(16).padStart(2, "0")).join("");
    OBJ.roast_stick = {
      make(g, o, id) { const E = { G: el("g", {}, g) }; E.st = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G); E.st2 = el("path", { fill: "none", stroke: "#8a6a44", "stroke-linecap": "round" }, E.G); E.food = el("path", { stroke: INK, "stroke-linejoin": "round" }, E.G); E.mark = el("path", { fill: "none", stroke: "#3a1e12", "stroke-linecap": "round" }, E.G); E.drip = el("circle", { fill: "#f2c45a", opacity: 0 }, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = o.actor ? S.actors[o.actor] : null; if (!on || (o.actor && (!A || !A.handPx || !A.cur || A.cur.hidden))) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        let over = o.over; const F = o.fire && S._sfIdx[o.fire] ? S._sfIdx[o.fire].o : null; if (!over && F) { const sz = SIZE[F.size] || SIZE.small, s0 = sOf(S, F); over = [F.x, F.y - (F.h ?? sz.h) * s0 * 0.8 - 5 * s0]; }
        const p0 = A ? A.handPx[o.hand ?? 1] : o.base; if (!p0 || !over) { E.G.setAttribute("opacity", 0); return; }
        if (!o.over && F && S.objs.some((ob) => VSIZE[ob.o.type] && ob.o.on_fire === o.fire)) { const sz = SIZE[F.size] || SIZE.small; over = [over[0] + Math.sign(p0[0] - F.x || 1) * (F.w ?? sz.w) * sOf(S, F) * 0.42, over[1]]; } // a pot on the same fire: the food hangs beside it
        const s = A ? A.hsNow || 1 : sOf(S, { x: p0[0], y: p0[1] }), dx = over[0] - p0[0], dy = over[1] - p0[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, tip = [over[0] + ux * 6 * s, over[1] + uy * 6 * s];
        setDS(E.st, `M${q1(p0[0] - ux * 3 * s)},${q1(p0[1] - uy * 3 * s)} L${q1(tip[0])},${q1(tip[1])}`); E.st.setAttribute("stroke-width", q2(1.9 * s)); setDS(E.st2, E.st.getAttribute("d")); E.st2.setAttribute("stroke-width", q2(0.9 * s));
        // cooking: the fire's flame level under it, integrated (sampled at mount → o._sf.cook)
        const ck = o._sf && o._sf.cook ? o._sf.cook[clamp(Math.floor(t / 0.1), 0, o._sf.cook.length - 1)] : o.done ?? 0, C = FOOD[o.food || "meat"] || FOOD.meat;
        const col = ck < 0.7 ? mixC(C[0], C[1], ck / 0.7) : mixC(C[1], C[2], (ck - 0.7) / 0.3 * 0.7);
        const fl = o.food === "fish" ? 7 : o.food === "corn" ? 6 : o.food === "bread" ? 5 : 5.5, fw = o.food === "sausage" ? 1.2 : o.food === "corn" ? 2 : 2.4, c = [over[0], over[1]], nx = -uy, ny = ux;
        const turns = (o.turn || []).filter((x) => t >= x), lastT = turns.length ? turns[turns.length - 1] : -9, sq = t - lastT < 0.3 ? 1 - Math.abs(Math.sin(((t - lastT) / 0.3) * Math.PI)) * 0.6 : 1, side = turns.length % 2 ? -1 : 1;
        const P = (a, b) => [c[0] + ux * a * s + nx * b * s * sq, c[1] + uy * a * s + ny * b * s * sq];
        const pts = [P(-fl, 0), P(-fl * 0.6, -fw), P(fl * 0.6, -fw * 0.9), P(fl, 0), P(fl * 0.6, fw), P(-fl * 0.6, fw * 0.9)];
        setDS(E.food, `M${q1(pts[0][0])},${q1(pts[0][1])} C${q1(pts[1][0])},${q1(pts[1][1])} ${q1(pts[2][0])},${q1(pts[2][1])} ${q1(pts[3][0])},${q1(pts[3][1])} C${q1(pts[4][0])},${q1(pts[4][1])} ${q1(pts[5][0])},${q1(pts[5][1])} ${q1(pts[0][0])},${q1(pts[0][1])} Z`); E.food.setAttribute("fill", col); E.food.setAttribute("stroke-width", q2(0.7 * s));
        // grill marks on the side that faced the fire (shows once cooked a little)
        const m1 = P(-fl * 0.4, side * fw * 0.3), m2 = P(-fl * 0.1, -side * fw * 0.4), m3 = P(fl * 0.2, side * fw * 0.3), m4 = P(fl * 0.5, -side * fw * 0.4);
        setDS(E.mark, `M${q1(m1[0])},${q1(m1[1])} L${q1(m2[0])},${q1(m2[1])} M${q1(m3[0])},${q1(m3[1])} L${q1(m4[0])},${q1(m4[1])}`); E.mark.setAttribute("stroke-width", q2(0.6 * s)); opS(E.mark, clamp((ck - 0.25) * 3, 0, 0.8));
        const dp = frS(t / 1.7 + (o.x || 0) * 0.001), cooking = ck < 0.98 && o._sf && o._sf.heatNow && o._sf.heatNow(t) > 0.25 && o.food !== "bread" && o.food !== "corn";
        if (cooking && dp < 0.45) { E.drip.setAttribute("cx", q1(c[0])); E.drip.setAttribute("cy", q1(c[1] + fw * s + dp * 60 * s)); E.drip.setAttribute("r", q2(0.6 * s)); opS(E.drip, 1 - dp / 0.45); } else opS(E.drip, 0);
        hidS(o, "_z", A && A.cur ? A.cur.y + 0.5 : (o.base ? o.base[1] : over[1]) + 0.5);
      },
    };

    // ================================================================ 8. OBJ burn_item — a small thing that burns
    // { type: "burn_item", kind?: "paper" | "letter" | "photo" | "map" | "rag" | "book" | "cloth" (paper), lit?: t (it catches; or a `light` step on it), dur? (s: paper / letter 4, photo /
    //   map 5, rag 6, cloth 7, book 14), from?: "corner" | "edge" (corner), actor?, hand? (1) (held: its top corner in the fist), drop?: t (let go:
    //   it flutters down, still burning, to the ground at the actor's feet — or onto `into`), into?: "<campfire id>", x, y (lying on the ground /
    //   a table when no actor), w? / h? (units), angle? (deg, held: 18), color?, seed? } — a flame front eats it from the corner / the bottom
    //   edge: charred brown band, a glowing rim, small F17 flames on the front, ash flakes drifting up; it ends as a few black flakes.
    guardS("burn_item");
    const BURN = { paper: { w: 9, h: 12, dur: 4, c: "#f3efe2" }, letter: { w: 9, h: 12, dur: 4, c: "#efe6cf" }, photo: { w: 8, h: 6.4, dur: 5, c: "#fbfaf4" }, map: { w: 13, h: 10, dur: 5, c: "#efe2c2" }, rag: { w: 10, h: 8, dur: 6, c: "#c9bfa6" }, cloth: { w: 14, h: 11, dur: 7, c: "#8a4a3a" }, book: { w: 9, h: 12, dur: 14, c: "#7a3a2a" } };
    OBJ.burn_item = {
      make(g, o, id) {
        const sid = sidS(id), K0 = BURN[o.kind] || BURN.paper, w = o.w ?? K0.w, h = o.h ?? K0.h, r = rng(hash("bi" + sid + (o.seed ?? 0))), E = { G: el("g", {}, g), w, h };
        const defs = el("defs", {}, E.G), m = el("mask", { id: sid + "m", maskUnits: "userSpaceOnUse", x: -40, y: -40, width: 80, height: 80 }, defs);
        el("rect", { x: -40, y: -40, width: 80, height: 80, fill: "#ffffff" }, m); E.cut = el("path", { fill: "#000000" }, m);
        const cp = el("clipPath", { id: sid + "c" }, defs); el("path", { d: `M0,0 L${w},0 L${w},${h} L0,${h} Z` }, cp);
        E.B = el("g", {}, E.G); E.item = el("g", { mask: `url(#${sid}m)` }, E.B);
        const c = o.color || K0.c, k = o.kind || "paper";
        if (k === "book") { el("path", { d: `M0,0 L${w},0 L${w},${h} L0,${h} Z`, fill: c, stroke: INK, "stroke-width": 0.6 }, E.item); el("path", { d: `M${w * 0.1},${h * 0.2} L${w * 0.9},${h * 0.2}`, stroke: "#d8b86a", "stroke-width": 0.6 }, E.item); el("path", { d: `M0,${h} L${w},${h} L${w},${h + 1.6} L0,${h + 1.6} Z`, fill: "#f3efe2", stroke: INK, "stroke-width": 0.4 }, E.item); }
        else { el("path", { d: `M0,0 L${w},0 L${w},${h} L0,${h} Z`, fill: c, stroke: INK, "stroke-width": 0.5 }, E.item);
          if (k === "letter" || k === "paper") for (let i = 1; i < 7; i++) el("path", { d: `M${w * 0.12},${q2((h * i) / 7.5)} L${q2(w * (0.75 + 0.15 * r()))},${q2((h * i) / 7.5)}`, stroke: k === "letter" ? "#2f4a7a" : "#9a968a", "stroke-width": 0.35 }, E.item);
          if (k === "photo") { el("path", { d: `M${w * 0.08},${h * 0.08} L${w * 0.92},${h * 0.08} L${w * 0.92},${h * 0.74} L${w * 0.08},${h * 0.74} Z`, fill: "#8fbfe0" }, E.item); el("path", { d: `M${w * 0.08},${h * 0.74} L${w * 0.08},${h * 0.5} Q${w * 0.5},${h * 0.36} ${w * 0.92},${h * 0.52} L${w * 0.92},${h * 0.74} Z`, fill: "#6aa86a" }, E.item); [0.35, 0.6].forEach((u) => { el("circle", { cx: w * u, cy: h * 0.36, r: w * 0.055, fill: "#fbfaf4", stroke: INK, "stroke-width": 0.3 }, E.item); el("path", { d: `M${w * u},${h * 0.41} L${w * u},${h * 0.6}`, stroke: INK, "stroke-width": 0.35 }, E.item); }); }
          if (k === "map") { el("path", { d: `M${w * 0.1},${h * 0.2} Q${w * 0.3},${h * 0.1} ${w * 0.45},${h * 0.35} T${w * 0.85},${h * 0.3} L${w * 0.85},${h * 0.6} Q${w * 0.5},${h * 0.7} ${w * 0.1},${h * 0.55} Z`, fill: "#a8c98a" }, E.item); el("path", { d: `M${w * 0.6},${h * 0.1} Q${w * 0.55},${h * 0.5} ${w * 0.7},${h * 0.95}`, fill: "none", stroke: "#5a9ad8", "stroke-width": 0.6 }, E.item); el("path", { d: `M${w * 0.15},${h * 0.85} L${w * 0.4},${h * 0.6} L${w * 0.55},${h * 0.7} L${w * 0.8},${h * 0.4}`, fill: "none", stroke: "#c8322a", "stroke-width": 0.5, "stroke-dasharray": "1 0.8" }, E.item); el("path", { d: `M${w / 2},0 L${w / 2},${h} M0,${h / 2} L${w},${h / 2}`, stroke: "#b8a882", "stroke-width": 0.3 }, E.item); }
          if (k === "rag" || k === "cloth") el("path", { d: `M${w * 0.2},0 Q${w * 0.3},${h * 0.5} ${w * 0.15},${h} M${w * 0.6},0 Q${w * 0.5},${h * 0.5} ${w * 0.65},${h}`, fill: "none", stroke: shadeHexS(c, 0.75), "stroke-width": 0.5 }, E.item); }
        const bc = el("g", { "clip-path": `url(#${sid}c)` }, E.B);
        E.lip = el("path", { fill: mixC(c, "#8a6038", 0.5), stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round", opacity: 0 }, bc); // the edge curling up ahead of the flame (its back shows)
        E.band =el("path", { fill: "none", stroke: "#3a2416", "stroke-linejoin": "round", opacity: 0 }, bc); E.rim = el("path", { fill: "none", stroke: "#ff8a2a", "stroke-linejoin": "round", opacity: 0 }, bc);
        E.K = F13.kit(defs, sid + "k"); E.L = F17.layers(el("g", {}, E.G), E.K); E.U = [0, 1, 2].map((i) => ({ U: F17.unit(E.L, E.K), s: r(), i }));
        E.ash = Array.from({ length: 10 }, () => ({ e: el("path", { fill: "#2a2624", opacity: 0 }, E.G), s: r(), s2: r() }));
        E.r = r; return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const hideF = () => E.U.forEach((Q) => F17.hideU(Q.U)); if (!on) { E.G.setAttribute("opacity", 0); hideF(); return; }
        const K0 = BURN[o.kind] || BURN.paper, at = o._sf && o._sf.at != null ? o._sf.at : o.lit, dur = o.dur ?? K0.dur, w = E.w, h = E.h;
        const p = at == null ? 0 : clamp((t - at) / dur, 0, 1.2), A = o.actor ? S.actors[o.actor] : null;
        // where it is: held at the hand (top-left corner in the fist), fluttering down after `drop`, lying flat
        let X, Y, sc, ang = 0, flat = 0; const dr = o.drop;
        const ground = () => { const F = o.into && S._sfIdx[o.into] ? S._sfIdx[o.into].o : null; if (F) return [F.x, F.y - 2]; if (A && A.cur) return [A.cur.x + (A.cur.face || 1) * 18 * (A.hsNow || 1), A.cur.y + 2]; return [o.x, o.y]; };
        if (A && A.handPx && A.cur && !A.cur.hidden && (dr == null || t < dr)) { const hh = A.handPx[o.hand ?? 1]; X = hh[0]; Y = hh[1]; sc = A.hsNow || 1; ang = (o.angle ?? 18) * (A.cur.face || 1); hidS(o, "_hold", [X, Y, sc, ang]); }
        else if (A && dr != null && t >= dr && o._hold) { const [hx, hy, hs, ha] = o._hold, gp = ground(), u = clamp((t - dr) / 0.9, 0, 1); X = lerpS(hx, gp[0] - w * hs * 0.5, u) + Math.sin(u * 9) * 8 * hs * (1 - u); Y = lerpS(hy, gp[1] - h * hs * 0.2, u * u); sc = hs; ang = lerpS(ha, 0, u) + Math.sin(u * 11) * 25 * (1 - u); flat = u; }
        else if (!A) { const k = sOf(S, o) * (o.read ?? 1.35); X = o.x - w * k * 0.5; Y = o.y - h * k * 0.27; sc = k; flat = 1; } // lying on the ground from the start: drawn a little big (it reads in a wide frame; `read: 1` = true size)
        else { E.G.setAttribute("opacity", 0); hideF(); return; }
        E.G.setAttribute("opacity", p >= 1.15 ? 0 : 1); hidS(o, "_px", [X + w * sc * 0.5, Y]); hidS(o, "_z", A && A.cur && (dr == null || t < dr) ? A.cur.y + 1 : Y + h * sc * 0.3);
        const pc = clamp(p, 0, 1), sy = 1 - 0.55 * flat, curl = 1 - 0.12 * pc, warp = pc > 0 && pc < 1 ? pc * (-9 + 3 * Math.sin(t * 2.3 + (o.seed ?? 0))) * (1 - flat * 0.6) : 0; // the sheet buckles as it burns
        E.B.setAttribute("transform", `translate(${q1(X)},${q1(Y)}) rotate(${q1(ang)}) scale(${q3(sc * curl)},${q3(sc * sy * curl)})${warp ? ` skewY(${q2(warp)})` : ""}`);
        // the burnt region: a wobbly disc from the far corner (held: the bottom-right corner, away from the fist) / a band up from the bottom edge
        const corner = (o.from || "corner") === "corner", O = corner ? [w, h] : [w / 2, h + 2], R = p * Math.hypot(w, h) * (corner ? 1.15 : 0.9) + (corner ? 0 : 0);
        let d = ""; const lipO = [];
        if (p > 0) { const n = 22, cw = Math.min(w, h) * 0.16 * (0.6 + 0.4 * Math.sin(Math.PI * pc)); for (let i = 0; i <= n; i++) { const a = corner ? Math.PI + (i / n) * (Math.PI / 2) - 0.1 + (i / n) * 0.2 : Math.PI + (i / n) * Math.PI, wob = 0.9 + 0.12 * Math.sin(i * 2.3 + t * 3 + (o.seed ?? 0)) + 0.06 * Math.sin(i * 5.1 - t * 5), rr = R * wob, x = corner ? O[0] + Math.cos(a) * rr : lerpS(-2, w + 2, i / n), y = corner ? O[1] + Math.sin(a) * rr : h + 2 - rr * (0.95 + 0.1 * Math.sin(i * 1.9 + t * 4)); d += (i ? " L" : "M") + q2(x) + "," + q2(y);
          const c2 = cw * (0.8 + 0.22 * Math.sin(i * 0.55 + t * 2.6) + 0.08 * Math.sin(i * 1.7 - t * 3.1)); lipO.push(corner ? [O[0] + Math.cos(a) * (rr + c2), O[1] + Math.sin(a) * (rr + c2)] : [x, y - c2]); } }
        const front = d; setDS(E.cut, p > 0 ? front + (corner ? ` L${O[0] + 4},${O[1] + 4} Z` : ` L${w + 4},${h + 6} L-4,${h + 6} Z`) : "M0,0");
        setDS(E.lip, p > 0 && pc < 1 ? front + " L" + lipO.reverse().map((q) => q2(q[0]) + "," + q2(q[1])).join(" L") + " Z" : "M0,0"); opS(E.lip, p > 0.01 && pc < 0.98 ? 1 : 0);
        setDS(E.band, front); E.band.setAttribute("stroke-width", q2(2.2)); opS(E.band, p > 0 && p < 1 ? 1 : 0);
        setDS(E.rim, front); E.rim.setAttribute("stroke-width", q2(0.7)); opS(E.rim, p > 0 && p < 1 ? 0.7 + 0.3 * Math.sin(t * 17) : 0);
        // small flames along the front (in the scene's px: the front's points through the item's transform)
        const big = o.kind === "rag" || o.kind === "cloth" ? 1.6 : o.kind === "book" ? 1.3 : 1, ca = Math.cos((ang * Math.PI) / 180), sa = Math.sin((ang * Math.PI) / 180);
        const tw = Math.tan((warp * Math.PI) / 180), toPx = (u, v0) => { const v = v0 + u * tw; return [X + (u * ca - v * sy * sa) * sc * curl, Y + (u * sa + v * sy * ca) * sc * curl]; };
        E.U.forEach((Q) => { if (!(p > 0.02 && p < 0.97)) return F17.hideU(Q.U); const a = corner ? Math.PI + (0.2 + Q.i * 0.3) * (Math.PI / 2) : null, pt = corner ? [O[0] + Math.cos(a) * R, O[1] + Math.sin(a) * R] : [w * (0.2 + 0.3 * Q.i), h + 2 - R]; if (pt[0] < -0.5 || pt[0] > w + 0.5 || pt[1] < -0.5 || pt[1] > h + 0.5) return F17.hideU(Q.U); const px = toPx(pt[0], pt[1]), fh = (3 + 2.4 * Math.sin(Q.s * 9 + t * 2)) * sc * big * (0.55 + 0.45 * Math.sin(Math.PI * clamp(p, 0, 1))); F17.drawU(Q.U, px[0], px[1], 1.3 * sc * big, fh, t + Q.i * 0.5, Q.s, 0.1, 1); });
        // ash flakes drifting up off the front
        E.ash.forEach((P) => { if (!(p > 0.05)) return opS(P.e, 0); const life = 1.8, age = frS(t / life + P.s), pt = corner ? (() => { const a = Math.PI + P.s2 * (Math.PI / 2); return [O[0] + Math.cos(a) * R * (1 - age * 0.2), O[1] + Math.sin(a) * R]; })() : [w * P.s2, h + 2 - R]; const px = toPx(clamp(pt[0], 0, w), clamp(pt[1], 0, h)), z = sc * (0.6 + 0.6 * P.s), x = px[0] + Math.sin(t * 3 + P.s * 20) * 5 * sc + age * 10 * sc, y = px[1] - age * 30 * sc; setDS(P.e, `M${q1(x - z)},${q1(y)} L${q1(x)},${q1(y - z * 0.6)} L${q1(x + z)},${q1(y + z * 0.2)} Z`); opS(P.e, (p < 1 ? 0.9 : Math.max(0, 1 - (p - 1) * 6)) * (1 - age)); });
      },
      light29(o, t, S) { const at = o._sf && o._sf.at != null ? o._sf.at : o.lit; if (at == null) return null; const p = (t - at) / (o.dur ?? (BURN[o.kind] || BURN.paper).dur); if (p <= 0.02 || p >= 0.97) return null; const A = o.actor ? S.actors[o.actor] : null, h = A && A.handPx && (o.drop == null || t < o.drop) ? A.handPx[o.hand ?? 1] : o._px || [o.x, o.y]; if (!h || !Number.isFinite(h[0]) || !Number.isFinite(h[1])) return null; return [{ x: h[0], y: h[1], c: "#ffa04a", r: 200, k: 0.55 * flkS(t, 23) * (dayS(S) ? 0.5 : 1) }]; },
    };
    function shadeHexS(hex, k) { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; }

    // ================================================================ 9. the steps (mount pre hook)
    const SF_TYPES = new Set(["campfire", "stove", "candle", "lantern", "pot", "kettle", "pan", "can", "roast_stick", "burn_item"]);
    const STEP_KEYS = ["gather_wood", "lay_fire", "strike", "light", "blow", "fan", "add_wood", "poke", "douse", "blow_out", "stir", "take_pot", "put_pot", "pour_hot"];
    // `strike` is ALSO the combat blow step: only a strike whose tool is a fire tool is ours (a combat strike has a target / pose; its numeric
    // `tool` is a reach) — every other step name here is used by nothing else in the engine
    const FIRE_TOOLS = new Set(["match", "lighter", "ferro_rod", "ferro", "flint"]);
    const fireStrike = (v) => (typeof v === "string" ? FIRE_TOOLS.has(v) : !!(v && typeof v === "object" && FIRE_TOOLS.has(v.tool)));
    const isStepSF = (q) => !!q && STEP_KEYS.some((k) => q[k] !== undefined && (k !== "strike" || fireStrike(q[k])));
    const litTorch = (A) => !!(A && A.prop && typeof A.prop === "object" && A.prop.type === "rag_torch" && A.prop.lit != null && A.prop.lit !== false);
    const TORCH_REACH = [21, 37, 29]; // figure units from the actor's x to a ground fire for the poke_fire dip (lo, hi, best)
    const objOf = (S, id) => (id && S._sfIdx[id] ? S._sfIdx[id].o : null);
    const nearFire = (S, A, t, types) => { const [ax, ay] = posBefore(A, t); let best = null, bd = 1e9; for (const ob of S.objs) { const o = ob.o; if (!types.includes(o.type) || !Number.isFinite(o.x)) continue; const d = Math.hypot(o.x - ax, (o.y - ay) * 2); if (d < bd) { bd = d; best = o; } } return best; };
    function expandSteps(S) {
      const flames = {}; // actor key → [[t0, t1, kind]] flames held (lit match / lighter / torch)
      const addFlame = (A, a, b, kind) => (flames[A.key] ||= []).push([a, b, kind]);
      const lightOf = (o) => (o._sf.lightT || hidS(o._sf, "lightT", []) || o._sf.lightT);
      let n = 0;
      for (const A of S.list) {
        const steps = (A.do || []).filter((q) => q && typeof q.t === "number" && isStepSF(q)).sort((a, b) => a.t - b.t);
        if (!steps.length && !A.lamp && !litTorch(A)) continue;
        const nextT = (q) => { const r = (A.do || []).filter((x) => x && typeof x.t === "number" && x.t > q.t + 1e-6 && (x.pose !== undefined || x.cycle !== undefined || x.go || x.strike !== undefined || isStepSF(x))).sort((a, b) => a.t - b.t)[0]; return r ? r.t : null; };
        for (const q of steps) {
          const t = q.t;
          if (q.gather_wood !== undefined) { const D = q.gather_wood === true ? {} : q.gather_wood; const dur = D.dur ?? 2.2;
            putS(A, { t, pose: "pick_floor", blend: 0.35 }, { t: tFix(t + 0.55), prop: "firewood" }, { t: tFix(t + dur * 0.55), pose: "carry_wood", blend: 0.4 }, { t: tFix(t + dur * 0.55 + 0.05), prop: "wood_armful" });
            evS(S, { T: t + 0.55, g: "wood-pick", why: `${A.key} picks up sticks`, actor: A.key }); }
          if (q.lay_fire !== undefined) { const D = q.lay_fire === true ? {} : typeof q.lay_fire === "string" ? { fire: q.lay_fire } : q.lay_fire, F = objOf(S, D.fire) || nearFire(S, A, t, ["campfire"]), dur = D.dur ?? 2.4;
            putS(A, { t, pose: "lay_fire", blend: 0.4 }, { t: tFix(t + 0.02), prop: null });
            if (F) { F._sf.lay = [t + 0.3, t + dur]; for (let k = 0; k < 3; k++) evS(S, { T: t + 0.5 + k * dur / 3.5, g: "wood-place", why: `${A.key} lays a stick`, actor: A.key, vol: 0.55 }); }
            else warnS(S, "NOFIRE", `${A.key} lay_fire at ${t}: no campfire in the shot`); }
          if (fireStrike(q.strike)) { const D = typeof q.strike === "string" ? { tool: q.strike } : q.strike, tool = D.tool === "ferro" ? "ferro_rod" : D.tool;
            const nl = (A.do || []).filter((x) => x && x.light !== undefined && x.t >= t && x.t < t + 5).sort((a, b) => a.t - b.t)[0], nlD = nl ? (typeof nl.light === "string" ? { target: nl.light } : nl.light === true ? {} : nl.light) : null, nlT = nlD && nlD.target ? objOf(S, nlD.target) : null;
            const F = nearFire(S, A, t, ["campfire", "stove"]), heldItem = S.objs.find((ob) => ob.o.type === "burn_item" && ob.o.actor === A.key && (ob.o.hand ?? 1) === 1);
            const low = D.kneel ?? (nlT ? ["campfire", "stove"].includes(nlT.type) || (nlT.type === "burn_item" && !nlT.actor) : nlD && (nlD.target === "torch" || nlD.target === "rag") ? false : !!(F && Math.abs(F.x - posBefore(A, t)[0]) < 140 * scaleAt(S.plate, F.y, F.x)));
            const hnd = D.hand ?? (heldItem || (nlT && nlT.type === "burn_item" && nlT.actor === A.key) ? 0 : 1), pk = hnd === 0 ? "prop2" : "prop", other = hnd === 0 ? "prop" : "prop2";
            const end = D.until ?? nextT(q) ?? t + 6;
            if (tool === "match") { const burn = D.burn ?? 6; putS(A, { t, pose: hnd === 0 ? "light_held" : low ? "match_kneel" : "match_strike", blend: 0.3 }, ...(hnd === 0 ? [] : [{ t: tFix(t - 0.01), prop2: "match_box" }, { t: tFix(t + 0.9), prop2: null }])); const until = Math.min(t + 0.25 + burn, D.out ?? 1e9); addObjS(S, { type: "__flame_sf", actor: A.key, hand: hnd, t0: tFix(t + 0.25), t1: tFix(until), kind: "match", burn }, null, true); addFlame(A, t + 0.25, until, "match"); evS(S, { T: t + 0.2, g: "match-strike", why: `${A.key} strikes a match`, actor: A.key }); }
            else if (tool === "lighter") { putS(A, { t, pose: hnd === 0 ? "light_held" : low ? "lighter_kneel" : "match_strike", blend: 0.3 }, { t: tFix(t - 0.01), [pk]: "lighter" }); const until = D.out ?? end; if (D.out != null && D.keep !== true) putS(A, { t: tFix(D.out + 0.2), [pk]: null }); addObjS(S, { type: "__flame_sf", actor: A.key, hand: hnd, t0: tFix(t + 0.15), t1: tFix(until), kind: "lighter" }, null, true); addFlame(A, t + 0.15, until, "lighter"); evS(S, { T: t + 0.12, g: "lighter-flick", why: `${A.key} flicks a lighter`, actor: A.key }); }
            else { const dur = D.dur ?? 1.4; putS(A, { t, cycle: { name: "ferro" } }, { t: tFix(t - 0.01), prop: tool === "flint" ? "flint_steel" : "ferro_rod" }, { t: tFix(t + dur), pose: "ferro_up", blend: 0.25 }); addObjS(S, { type: "__flame_sf", actor: A.key, hand: 1, t0: tFix(t), t1: tFix(t + dur), kind: tool === "flint" ? "flint" : "ferro" }, null, true); addFlame(A, t + dur * 0.6, t + dur + 0.4, "spark"); for (let k = 0; k < Math.round(dur * 3); k++) evS(S, { T: t + k / 3 + 0.05, g: "ferro-scrape", why: `${A.key} scrapes the ${tool === "flint" ? "flint" : "ferro rod"}`, actor: A.key, vol: 0.6 }); } }
          if (q.light !== undefined) { const D = typeof q.light === "string" ? { target: q.light } : q.light === true ? {} : q.light;
            let tg = D.target === "torch" || D.target === "rag" ? null : objOf(S, D.target) || (D.target ? null : nearFire(S, A, t, ["campfire", "stove", "candle", "lantern", "burn_item"]));
            const held = (flames[A.key] || []).some(([a, b]) => t >= a - 0.3 && t <= b + 0.1), from = D.from ? objOf(S, D.from) : null, fromLit = from && from.type === "campfire" ? levelAt(from, t).f > 0.2 : from && from.type === "candle" ? candleLit(from, t) > 0 : !!from;
            if (!held && !fromLit) warnS(S, "LIGHT_NOSRC", `${A.key} light at ${t}: no flame in hand (strike a match / lighter / ferro first) and no lit \`from\``);
            const T = t + (D.delay ?? 0.3);
            if (D.target === "torch" || D.target === "rag") { const pr = ((A.do || []).filter((x) => x.t <= t && x.prop !== undefined).pop() || {}).prop ?? A.prop, base = pr && typeof pr === "object" ? { ...pr } : { type: "rag_torch" };
              // lit from a fire on the ground: the rag is dipped into it (crouch, the torch pointing down at the flames), then raised —
              // unless the planner poses the actor here itself (any pose / prop / cycle step in [t, t + 2]) or writes `dip: false`
              const own = (A.do || []).some((x) => x && typeof x.t === "number" && x.t >= t - 0.05 && x.t <= t + 2 && (x.pose !== undefined || x.prop !== undefined || x.cycle !== undefined));
              let rot = base.rot ?? 0;
              if (from && from.type === "campfire" && !own && D.dip !== false) {
                rot = 118; putS(A, { t: tFix(t - 0.01), prop: { ...base, rot: 118 } }, { t, pose: "poke_fire", blend: 0.35 }, { t: tFix(T + 0.7), pose: D.then || "torch_light", blend: 0.4 }, { t: tFix(T + 0.7), prop: { ...base, rot: -10 } });
                const [ax] = posBefore(A, t), du = Math.abs(from.x - ax) / Math.max(0.05, scaleAt(S.plate, from.y, from.x)), face = from.x >= ax ? 1 : -1;
                if (du < TORCH_REACH[0] || du > TORCH_REACH[1]) warnS(S, "LIGHT_FAR", `${A.key} dips the torch into ${from.id || "the fire"} at ${t} from ${Math.round(du)} units away (the rag reaches it from ${TORCH_REACH[0]}–${TORCH_REACH[1]}: stand at x ≈ ${Math.round(from.x - face * TORCH_REACH[2] * scaleAt(S.plate, from.y, from.x))})`);
                if (A.face != null && Math.sign(A.face) !== face && !(A.do || []).some((x) => x.t <= t && x.face !== undefined)) warnS(S, "LIGHT_FAR", `${A.key} dips the torch at ${t} facing away from ${from.id || "the fire"} (face: ${face})`);
              }
              addObjS(S, { type: "__flame_sf", actor: A.key, hand: 1, t0: tFix(T), t1: D.until, kind: "torch", rot }, null, true); addFlame(A, T, D.until ?? 1e9, "torch"); hidS(A, "_sfTorch", T); evS(S, { T, g: "ignite-small", why: `${A.key}'s torch catches`, actor: A.key }); }
            else if (!tg) warnS(S, "NOTARGET", `${A.key} light at ${t}: target ${D.target || "(nearest)"} not in the shot`);
            else { lightOf(tg).push(T);
              if (tg.type === "campfire") { const K = tg._sf.keys, own = K.some((k) => k.t > t - 0.05 && ["smoke", "flame", "blaze"].includes(k.s)); if (!own) { tg._sf.keys = [...K.filter((k) => k.t < t), { t: T, s: "smoke", r: 0.4 }, { t: T + (D.catch ?? 0.9), s: "flame", r: 0.9 }, { t: T + (D.catch ?? 0.9) + (D.grow ?? 2.6), s: "blaze" }].sort((a, b) => a.t - b.t); } evS(S, { T: T + 0.6, g: "ignite-small", why: `the ${tg.id || "campfire"} catches`, x: tg.x, vol: 0.6 }); }
              else if (tg.type === "stove") { tg._sf.lit = [[T, null]]; evS(S, { T, g: (tg.kind || "camp_gas") === "wood_stove" ? "ignite-small" : "gas-light", why: `the ${tg.kind || "camp_gas"} stove lit`, x: tg.x, vol: 0.6 }); }
              else if (tg.type === "candle") { tg._sf.lit = [[T, null]]; evS(S, { T, g: "ignite-small", why: "the candle lit", x: tg.x, vol: 0.35 }); }
              else if (tg.type === "lantern") { tg._sf.state = [[0, "out"], [T, "lit"]]; evS(S, { T, g: "ignite-small", why: "the lantern lit", x: tg.x, vol: 0.4 }); }
              else if (tg.type === "burn_item") { if (tg.lit == null) tg._sf.at = T + 0.1; if (tg.actor === A.key && D.then !== false) { putS(A, { t: tFix(T + 0.45), pose: D.then || "hold_out", blend: 0.4 }); if ((A.do || []).some((x) => x.prop2 === "lighter" && x.t <= t)) putS(A, { t: tFix(T + 0.5), prop2: null }); } evS(S, { T: T + 0.1, g: "paper-catch", why: `the ${tg.kind || "paper"} catches`, actor: tg.actor, x: tg.x, vol: 0.5 }); } } }
          if (q.blow !== undefined) { const D = typeof q.blow === "string" ? { fire: q.blow } : q.blow === true ? {} : q.blow, F = objOf(S, D.fire) || nearFire(S, A, t, ["campfire"]), dur = D.dur ?? 1.8;
            putS(A, { t, pose: "blow_fire", blend: 0.4 }); if (D.then !== false) putS(A, { t: tFix(t + dur), pose: D.then || "lay_fire", blend: 0.4 });
            if (F) { for (let k = 0; k < Math.max(1, Math.round(dur / 0.7)); k++) { F._sf.boosts.push({ t: t + 0.45 + k * 0.7, k: 0.5, d: 0.6 }); evS(S, { T: t + 0.4 + k * 0.7, g: "blow-embers", why: `${A.key} blows on the fire`, actor: A.key, vol: 0.55 }); } F._sf.sparks.push({ t: t + 0.5, k: 0.5 }); } }
          if (q.fan !== undefined) { const D = typeof q.fan === "string" ? { fire: q.fan } : q.fan === true ? {} : q.fan, F = objOf(S, D.fire) || nearFire(S, A, t, ["campfire"]), dur = D.dur ?? 2;
            putS(A, { t, cycle: { name: "fan_fire", rate: D.rate ?? 2.2 } }, { t: tFix(t + dur), pose: D.then || "lay_fire", blend: 0.35 });
            if (F) for (let k = 0; k < Math.round(dur / 0.45); k++) F._sf.boosts.push({ t: t + 0.25 + k * 0.45, k: 0.22, d: 0.5 }); }
          if (q.add_wood !== undefined) { const D = typeof q.add_wood === "string" ? { fire: q.add_wood } : q.add_wood === true ? {} : q.add_wood, F = objOf(S, D.fire) || nearFire(S, A, t, ["campfire", "stove"]), nW = D.n ?? 1;
            for (let k = 0; k < nW; k++) { const tk = t + k * 1.1; putS(A, { t: tFix(tk - 0.01), prop: "firewood" }, { t: tFix(tk), pose: "feed_fire", blend: 0.35 }, { t: tFix(tk + 0.6), prop: null });
              if (F && F.type === "campfire") { F._sf.wood.push({ t: tk + 0.5, k: 0.3 }); F._sf.boosts.push({ t: tk + 0.9, k: 0.35, d: 1.4 }); F._sf.sparks.push({ t: tk + 0.55, k: 0.7 }); }
              evS(S, { T: tk + 0.5, g: "wood-drop-fire", why: `${A.key} puts a stick on the fire`, actor: A.key }); } }
          if (q.poke !== undefined) { const D = typeof q.poke === "string" ? { fire: q.poke } : q.poke === true ? {} : q.poke, F = objOf(S, D.fire) || nearFire(S, A, t, ["campfire"]), nP = D.n ?? 2;
            putS(A, { t: tFix(t - 0.01), prop: { type: "poke_stick", rot: D.rot ?? 118 } }, { t, pose: "poke_fire", blend: 0.35 });
            for (let k = 0; k < nP; k++) { const tk = t + 0.4 + k * 0.6; putS(A, { t: tFix(tk - 0.12), pose: "feed_fire", blend: 0.12 }, { t: tFix(tk), pose: "poke_fire", blend: 0.12 }); if (F) { F._sf.sparks.push({ t: tk, k: 1 }); F._sf.boosts.push({ t: tk, k: 0.18, d: 0.7 }); } evS(S, { T: tk, g: "poke-sparks", why: `${A.key} pokes the fire`, actor: A.key, vol: 0.6 }); } }
          if (q.douse !== undefined) { const D = typeof q.douse === "string" ? { with: q.douse } : q.douse === true ? {} : q.douse, F = objOf(S, D.fire) || nearFire(S, A, t, ["campfire"]), w = D.with || "water";
            if (!F) { warnS(S, "NOFIRE", `${A.key} douse at ${t}: no campfire`); continue; }
            const [ax, ay] = posBefore(A, t), hsA = scaleAt(S.plate, ay, ax), fr = [ax + (F.x > ax ? 1 : -1) * 26 * hsA * (A.spec && A.spec.height || 1), ay - 30 * hsA];
            let tOut = t + 0.5, r = 0.9;
            if (w === "water") { putS(A, { t: tFix(t - 0.01), prop: D.prop || "bucket_full" }, { t, pose: "douse_pour", blend: 0.35 }); addObjS(S, { type: "water", from: fr, to: [F.x, F.y - 4], at: tFix(t + 0.3), until: tFix(t + 1.3), w: 9 * hsA, arc: 20 * hsA, color: "#9fc8dc", core: "#e9f6fb" }, "front"); tOut = t + 0.45; r = 0.8; evS(S, { T: t + 0.45, g: "douse-hiss", why: "the fire hisses out", x: F.x, vol: 0.9 }); }
            else if (w === "dirt") { for (let k = 0; k < 2; k++) { const tk = t + k * 0.9; putS(A, { t: tFix(tk), pose: "scoop_dirt", blend: 0.3 }, { t: tFix(tk + 0.45), pose: "throw_dirt", blend: 0.15 }); F._sf.douse.push({ t: tk + 0.75, with: "dirt", from: fr }); evS(S, { T: tk + 0.7, g: "dirt-throw", why: `${A.key} throws dirt on the fire`, actor: A.key, vol: 0.7 }); } tOut = t + 1.0; r = 1.6; }
            else if (w === "stomp") { const nS = D.n ?? 4; putS(A, { t, cycle: { name: "stomp_fire", rate: 1 } }, { t: tFix(t + nS * 0.5 + 0.05), pose: D.then || "stand", blend: 0.3 }); for (let k = 0; k < nS; k++) { const th = t + 0.5 + k * 0.5; F._sf.sparks.push({ t: th, k: 0.9 }); F._sf.stomps.push(th); F._sf.douse.push({ t: th, with: "stomp_hit" }); evS(S, { T: th, g: "stomp-embers", why: `${A.key} stamps out the embers`, actor: A.key, vol: 0.8 }); } tOut = t + 0.5; r = nS * 0.5; } // each stamp lands on the heel (cycle ph 0.5 / 1.0): flames squashed, sparks + ash kicked up
            else if (w === "blanket") { putS(A, { t: tFix(t - 0.01), prop: null }, { t, pose: "smother_fire", blend: 0.4 }); tOut = t + 0.45; r = 0.6; evS(S, { T: t + 0.4, g: "smother", why: `${A.key} smothers the fire with a blanket`, actor: A.key, vol: 0.6 }); }
            F._sf.douse.push({ t: tOut, with: w, from: fr }); F._sf.keys = [...F._sf.keys.filter((k) => k.t < tOut), { t: tOut, s: "out", r }]; }
          if (q.blow_out !== undefined) { const D = typeof q.blow_out === "string" ? { target: q.blow_out } : q.blow_out === true ? {} : q.blow_out, tg = objOf(S, D.target) || nearFire(S, A, t, ["candle", "lantern"]);
            if (D.pose !== false) putS(A, { t, pose: "blow_candle", blend: 0.3 });
            if (!tg) warnS(S, "NOTARGET", `${A.key} blow_out at ${t}: no candle / lantern`);
            else if (tg.type === "candle") { tg._sf.blown = t + 0.35; evS(S, { T: t + 0.35, g: "candle-out", why: "the candle blown out", x: tg.x, vol: 0.6 }); }
            else if (tg.type === "lantern") { const cur = tg._sf.state != null ? tg._sf.state : tg.state ?? "lit"; tg._sf.state = [...(Array.isArray(cur) ? cur : [[0, cur]]), [t + 0.35, "out"]]; evS(S, { T: t + 0.35, g: "candle-out", why: "the lantern blown out", x: tg.x, vol: 0.6 }); } }
          if (q.stir !== undefined) { const D = typeof q.stir === "string" ? { pot: q.stir } : q.stir === true ? {} : q.stir, dur = D.dur ?? 2.5;
            putS(A, { t: tFix(t - 0.01), prop: { type: "spoon", rot: D.rot ?? 96 } }, { t, cycle: { name: "stir_pot", rate: D.rate ?? 1.1 } }, { t: tFix(t + dur), pose: D.then || "pot_lift", blend: 0.35 });
            for (let k = 0; k < Math.round(dur / 1.2); k++) evS(S, { T: t + 0.3 + k * 1.2, g: "stir", why: `${A.key} stirs the pot`, actor: A.key, vol: 0.45 }); }
          if (q.take_pot !== undefined) { const D = typeof q.take_pot === "string" ? { pot: q.take_pot } : q.take_pot, V = objOf(S, D.pot);
            if (!V || !VSIZE[V.type]) { warnS(S, "NOTARGET", `${A.key} take_pot at ${t}: no pot / kettle / pan / can ${D.pot || ""}`); continue; }
            putS(A, { t, pose: D.pose || "pot_lift", blend: 0.35 }, { t: tFix(t - 0.01), prop: null }); V._sf.take.push({ t: t + 0.35, actor: A.key, hand: D.hand ?? 1, cloth: D.cloth ?? true });
            const T0 = vesselTemp(V, t); if (T0 > 0.45 && D.cloth === false) warnS(S, "HOT_HANDLE", `${A.key} takes the hot ${V.id || V.type} at ${t} with a bare hand (cloth: false)`); evS(S, { T: t + 0.35, g: "pot-lift", why: `${A.key} lifts the ${V.type}`, actor: A.key, vol: 0.5 }); }
          if (q.put_pot !== undefined) { const D = typeof q.put_pot === "string" ? { pot: q.put_pot } : q.put_pot, V = objOf(S, D.pot); if (!V || !VSIZE[V.type]) continue;
            putS(A, { t, pose: D.pose || "pot_lift", blend: 0.35 }); V._sf.put.push({ t: t + 0.35, x: D.to ? D.to[0] : null, y: D.to ? D.to[1] : null, on_fire: D.on_fire }); evS(S, { T: t + 0.35, g: "pot-set", why: `${A.key} sets the ${V.type} down`, actor: A.key, vol: 0.5 }); }
          if (q.pour_hot !== undefined) { const D = q.pour_hot, V = objOf(S, D.pot); if (!V || !VSIZE[V.type]) { warnS(S, "NOTARGET", `${A.key} pour_hot at ${t}: no vessel ${D.pot || ""}`); continue; }
            if (!heldAtMount(V, t)) V._sf.take.push({ t: t - 0.4, actor: A.key, hand: 1, cloth: true });
            V._sf.pour = { t, until: t + (D.dur ?? 2), to: D.to, into: D.into }; putS(A, { t, pose: D.pose || "cup_hold", blend: 0.4 }); evS(S, { T: t + 0.4, g: "pour-hot", why: `${A.key} pours hot water`, actor: A.key, vol: 0.55 }); }
        }
        // a torch already burning at the shot's start (prop `{ type: "rag_torch", lit: true }`: lit in an earlier shot)
        if (litTorch(A) && A._sfTorch == null) { addObjS(S, { type: "__flame_sf", actor: A.key, hand: 1, t0: 0, t1: typeof A.prop.lit === "number" ? A.prop.lit : undefined, kind: "torch", rot: A.prop.rot ?? 0 }, null, true); addFlame(A, -1, 1e9, "torch"); hidS(A, "_sfTorch", 0); }
        // walking with a lit torch: the torch arm stays up (an arm1 layer from the first walk after it lights) — unless the planner writes its own arm1
        if (A._sfTorch != null) { const T0 = A._sfTorch, go = (A.do || []).filter((x) => x && x.go && x.t >= T0 - 0.01).sort((a, b) => a.t - b.t)[0];
          if (go && !(A.do || []).some((x) => x && x.arm1 !== undefined && x.t >= T0 - 0.01)) { const tg = tFix(Math.max(T0 + 0.05, go.t - 0.15)); putS(A, { t: tg, arm1: { pose: "torch_light", blend: 0.3 } });
            const pr = ((A.do || []).filter((x) => x.t <= tg && x.prop !== undefined).pop() || {}).prop ?? A.prop; if (pr && typeof pr === "object" && (pr.rot ?? 0) > 60) putS(A, { t: tg, prop: { ...pr, rot: -10 } }); } }
        if (A.lamp) addObjS(S, { type: "__lamp_sf", actor: A.key, hand: 1, state: A.lamp }, null, true);
      }
      hidS(S, "_sfFlames", flames);
    }
    const heldAtMount = (V, t) => (V._sf.take || []).some((q) => q.t <= t);

    // ================================================================ 10. mount: compile, steps, heat tables, sorting
    function pre(S) {
      try {
        const mine = S.objs.filter((ob) => ob.o && SF_TYPES.has(ob.o.type));
        const hasSteps = S.list.some((A) => A.lamp || litTorch(A) || (A.do || []).some(isStepSF));
        if (!mine.length && !hasSteps) return;
        hidS(S, "_sfIdx", {}); hidS(S, "_sfwarn", []); hidS(S, "_sfev", []);
        for (const ob of mine) { const o = ob.o; if (o.id) S._sfIdx[o.id] = ob; hidS(o, "_sf", { boosts: [], sparks: [], douse: [], wood: [], stomps: [], take: [...(o.take || [])], put: [...(o.put || [])], pour: o.pour || null });
          const cy = o.sf_carry; if (cy) { if (o.type === "candle" && o.lit === undefined) o._sf.lit = cy.state === "lit"; if (o.type === "lantern" && o.state == null) o._sf.state = cy.state; if (o.type === "stove" && o.lit === undefined) o._sf.lit = cy.state === "lit"; }
          if (o.type === "campfire") { const c = o.sf_carry; o._sf.keys = c && ST[c.state] && !(o.state ?? o.stage) && o.lit === undefined ? [{ t: 0, s: c.state }, ...(c.next || []).filter((k) => Array.isArray(k) && ST[k[1]]).map((k) => ({ t: +k[0], s: k[1], r: k[2] }))] : fireKeys(o); }
          // sorted with the figures at its ground line (a held thing: just in front of its holder)
          const z = o.z ?? (o.type === "lantern" && o.hang ? o.y + 60 : o.y);
          if (!["roast_stick", "pot", "kettle", "pan", "can", "burn_item"].includes(o.type) || o.z != null) sortS(ob, z); else { if (!ob.sortable) sortS(ob, o.y ?? 0); }
        }
        expandSteps(S);
        // vessels: temperature table (heats on a lit source, cools off it)
        const dur = Math.max(1, S.shotDur || 12) + 2;
        for (const ob of mine) {
          const o = ob.o;
          if (VSIZE[o.type] && (o.heat || (o.on_fire && o.boil == null))) { const T = [], hot = o.heatTime ?? o.boilAt ?? 12, sim = o.simmerAt ?? 6; let v = o.temp ?? (o.sf_carry && o.sf_carry.temp) ?? 0;
            for (let i = 0; i * 0.1 <= dur; i++) { const t = i * 0.1, P = (o._sf.put || []).filter((q) => q.t <= t).pop(), held = heldAt(o, t), src = held ? null : P ? P.on_fire || null : o.on_fire, lv = src ? srcLevel(S, src, t) : 0;
              if (lv > 0.2) v = Math.min(1, v + 0.1 * (v < 0.55 ? 0.55 / Math.max(0.5, sim) : 0.45 / Math.max(0.5, hot - sim)) * Math.min(1, lv * 1.3)); else v = Math.max(0, v - 0.1 / 40); T.push(+v.toFixed(3)); }
            o._sf.temp = T; }
          if (o.type === "roast_stick") { const F = o.fire ? objOf(S, o.fire) : null, C = []; let v = o.done ?? 0; const heat = (t) => (F ? levelAt(F, t).f : 0.6); o._sf.heatNow = heat; for (let i = 0; i * 0.1 <= dur; i++) { const lv = heat(i * 0.1); if (lv > 0.25) v = Math.min(1, v + (0.1 / (o.cook ?? 20)) * lv); C.push(+v.toFixed(3)); } o._sf.cook = C; }
        }
        // gate notes: a fire that catches inside the shot without a light step; steam where nothing heats it
        for (const ob of mine) { const o = ob.o;
          if (o.type === "campfire") { const K = o._sf.keys, lt = o._sf.lightT || []; for (let i = 1; i < K.length; i++) if (["laid", "out"].includes(K[i - 1].s) && ["smoke", "flame", "blaze"].includes(K[i].s) && K[i].t > 0.05 && !lt.some((x) => Math.abs(x - K[i].t) < 2.5)) warnS(S, "LIT_NOSTEP", `campfire ${o.id || ""} goes ${K[i - 1].s} → ${K[i].s} at ${K[i].t} with no \`light\` step on it`); }
          if (VSIZE[o.type] && Array.isArray(o.boil)) { for (const [tb, st] of o.boil) if (st !== "still") { const src = o.on_fire && o._sf && !heldAt(o, tb) ? srcLevel(S, o.on_fire, tb) : 0; if (!o.on_fire && !heldAt(o, tb)) warnS(S, "STEAM_OFF", `${o.type} ${o.id || ""} ${st} at ${tb}: not on a fire / stove (on_fire: …)`); else if (o.on_fire && src < 0.15 && st === "boil" && tb > 1.5) warnS(S, "STEAM_COLD", `${o.type} ${o.id || ""} boils at ${tb} but ${o.on_fire} is not lit then`); } }
          if (o.type === "lantern" || o.type === "candle" || o.type === "stove") { /* lit from the start: fine (lit before the shot) */ }
        }
      } catch (e) { warnS(S, "ERROR", `small-fire pass: ${e.message}`); }
    }
    HOOKS.onMount("smallfire", { pre });

    // ================================================================ 11. for the tools (foley.mjs, fire-check.mjs, carry.mjs, validate)
    const SFX = {
      // [{ T (shot s), g (foley group), why, actor?, x?, vol? }]: the steps' sounds + the beds (crackle by size, boil, sizzle, a kettle whistle)
      events(S) {
        const out = (S._sfev || []).map((e) => ({ ...e, ...(e.g === "ignite-small" ? { k: "ignite" } : {}), key: `${e.g}${e.actor || ""}${(+e.T).toFixed(2)}` }));
        const dur = S.shotDur || 8;
        for (const ob of S.objs || []) { const o = ob.o; if (!o || !o._sf) continue;
          if (o.type === "campfire") { const sz = SIZE[o.size] || SIZE.small; for (let T = 0.2; T < dur; T += 2.6) { const L = levelAt(o, T); if (L.f < 0.15 && L.e < 0.5) continue; out.push({ T, k: "firebed", g: L.f > 0.15 ? (o.size === "camp" ? "crackle-camp" : "crackle-small") : "embers-tick", why: `${o.id || "campfire"} ${stateAt(o, T)}`, x: o.x, vol: (o.size === "tiny" ? 0.35 : o.size === "camp" ? 0.7 : 0.5) * Math.min(1, 0.4 + L.f), key: `cf${o.x}${T.toFixed(1)}` }); }
            for (const b of o._sf.sparks) if (b.k >= 0.9 && !out.some((e) => Math.abs(e.T - b.t) < 0.2)) out.push({ T: b.t, g: "poke-sparks", why: "sparks", x: o.x, vol: 0.4, key: `sp${b.t}` }); }
          if (o.type === "stove") for (let T = 0.2; T < dur; T += 2.8) { if (stoveLit(o, T) < 0.5) continue; out.push({ T, g: (o.kind || "camp_gas") === "wood_stove" ? "crackle-small" : "gas-burner", why: `${o.kind || "camp_gas"} stove burning`, x: o.x, vol: 0.35, key: `st${o.x}${T.toFixed(1)}` }); }
          if (VSIZE[o.type]) { // the boil bed from the first simmer; the lid's rattle in time with the drawing's bursts; the kettle's whistle from the moment it boils, again
            // every 2.2 s (its clip) while it stays on the heat at a boil — taken off / poured / cooled: it stops
            const hot = (T) => vesselTemp(o, T), onHeat = (T) => !heldAt(o, T) && !(o._sf.pour && T >= o._sf.pour.t - 0.2), on0 = (T) => T >= 0 && T < dur;
            let T1 = null; for (let T = 0; T < dur; T += 0.1) if (hot(T) > (o.type === "pan" ? 0.45 : 0.5)) { T1 = +T.toFixed(2); break; }
            if (T1 != null) for (let T = Math.max(0.3, T1); T < dur; T += 2.2) { const v = hot(T); if (o.type === "pan") { if (v > 0.45 && o.fry !== false) out.push({ T, g: "sizzle", why: "the pan sizzles", x: o.x, vol: 0.5, key: `sz${o.x}${T.toFixed(1)}` }); continue; } if (v > 0.5) out.push({ T, g: "water-boil", why: `${o.type} ${v > 0.85 ? "boiling" : "simmering"}`, x: o.x, vol: v > 0.85 ? 0.55 : 0.35, key: `bo${o.x}${T.toFixed(1)}` }); }
            if (o.lid && o.type !== "pan" && o.type !== "can" && o.type !== "kettle") for (let k = 0; k / 0.7 < dur; k++) { const T = +(k / 0.7 + 0.02).toFixed(3); if (on0(T) && hot(T) > 0.85 && onHeat(T)) out.push({ T, g: "lid-rattle", why: "the lid rattles", x: o.x, vol: 0.4, key: `lr${o.x}${T.toFixed(2)}` }); }
            if (o.type === "kettle" && o.whistle !== false) { let Tw = null; for (let T = 0; T < dur; T += 0.05) { if (hot(T) > 0.85 && onHeat(T)) { if (Tw == null || T >= Tw + 2.2) { Tw = +T.toFixed(2); out.push({ T: Tw, g: "kettle-whistle", why: "the kettle whistles", x: o.x, vol: 0.6, key: `kw${o.x}${Tw.toFixed(2)}` }); } } else if (Tw != null && T > Tw + 2.2) Tw = null; } } }
          if (o.type === "burn_item") { const at = o._sf.at ?? o.lit; if (at != null) { const d = o.dur ?? (BURN[o.kind] || BURN.paper).dur; for (let T = at + 0.4; T < Math.min(dur, at + d); T += 2.4) out.push({ T, g: "paper-burn", why: `the ${o.kind || "paper"} burning`, actor: o.actor, x: o.x, vol: 0.4, key: `pb${at}${T.toFixed(1)}` }); } }
          if (o.type === "candle" && o.blown != null && !(S._sfev || []).some((e) => e.g === "candle-out")) out.push({ T: o.blown + 0.2, g: "candle-out", why: "the candle goes out", x: o.x, vol: 0.5, key: `co${o.blown}` });
        }
        return out.filter((e) => Number.isFinite(e.T) && e.T >= 0).sort((a, b) => a.T - b.T);
      },
      warn: (S) => (S._sfwarn || []).slice(),
      // a campfire's keys still to come after shot second d (shifted to the next shot's clock): [[t, state, ramp]]
      nextKeys(S, id, d) { const ob = id && S._sfIdx && S._sfIdx[id]; if (!ob || !ob.o._sf || !ob.o._sf.keys) return []; return ob.o._sf.keys.filter((k) => k.t > d).map((k) => [+(k.t - d).toFixed(3), k.s, ...(k.r != null ? [k.r] : [])]); },
      // the fires / stoves / candles / lanterns / pots of a shot at a time (fire-check: a state change between shots of one scene; carry.mjs:
      // the next shot of the same place starts where this one ended)
      stateAt(S, t) {
        const out = [];
        for (const ob of S.objs || []) { const o = ob.o; if (!o || !o._sf) continue;
          if (o.type === "campfire") { const L = levelAt(o, t); out.push({ id: o.id, type: o.type, x: Math.round(o.x), y: Math.round(o.y), state: stateAt(o, t), f: +L.f.toFixed(2), e: +L.e.toFixed(2) }); }
          else if (o.type === "stove") out.push({ id: o.id, type: o.type, x: Math.round(o.x), y: Math.round(o.y), state: stoveLit(o, t) > 0.5 ? "lit" : "out" });
          else if (o.type === "candle") out.push({ id: o.id, type: o.type, x: Math.round(o.x), y: Math.round(o.y), state: candleLit(o, t) > 0.5 ? "lit" : "out" });
          else if (o.type === "lantern") { const lv = lampLv(o._sf.state != null ? o._sf.state : o.state ?? "lit", t); out.push({ id: o.id, type: o.type, x: Math.round(o.x), y: Math.round(o.y), state: lv > 0.7 ? "lit" : lv > 0.15 ? "dim" : "out" }); }
          else if (VSIZE[o.type]) { const v = vesselTemp(o, t), P = vesselPos(o, t, S); out.push({ id: o.id, type: o.type, x: Math.round(P.x), y: Math.round(P.y), on_fire: o.on_fire || null, held: !!P.held, state: v > 0.85 ? "boil" : v > 0.45 ? "simmer" : "still", temp: +v.toFixed(2) }); }
        }
        return out;
      },
      // did an action in this shot change that thing (a light / douse / blow_out / take / put step, or a planner's keys)?
      acted(S, id) { for (const ob of S.objs || []) { const o = ob.o; if (!o || o.id !== id || !o._sf) continue; return !!((o._sf.lightT || []).length || o._sf.douse.length || o._sf.blown != null || o._sf.take.length || o._sf.put.length || (o._sf.keys && o._sf.keys.length > 1) || (Array.isArray(o.boil) && o.boil.length > 1) || o.heat || Array.isArray(o.lit) || Array.isArray(o.state) || o.blown != null); } return false; },
      // a fire left burning, after `gap` seconds (a time skip): what it has become — blaze → embers after ~20 min, embers → out after ~2 h
      decay(state, gap) { const g = gap || 0; if (["blaze", "flame"].includes(state)) return g > 7200 ? "out" : g > 1200 ? "embers" : state; if (state === "smoke") return g > 300 ? "out" : state; if (state === "embers") return g > 7200 ? "out" : state; return state; },
      STATES: STATES.slice(), SIZE, levelAt, TYPES: [...SF_TYPES], STEPS: STEP_KEYS.slice(), isStep: isStepSF,
    };
    window.H2Stage.SF = SFX;
  }
  // ---- small fire / cooking pass END (stage)
