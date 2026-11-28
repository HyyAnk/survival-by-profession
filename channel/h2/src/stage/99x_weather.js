  // ================================================================ WEATHER PASS 2026-11-24 — stage side (rig: src/rig/99x_weather.js)
  // Guide: pipeline/h2/guide/weather.md. NO motion level: everything here is opt-in through `stage.weather` (or the carried
  // `stage.weather_carry` that pipeline/h2/carry.mjs writes into the next shots of a scene) and the new object `whirlwind`; a shot
  // without them draws exactly as before (the wrapped OBJ.precip / secMotion / secCrowd return the old result untouched).
  //   stage.weather = "rain" | { kind: clear | drizzle | rain | storm | snow | blizzard | hail | sandstorm | fog, intensity? (0–1, the
  //     kind's own), wind?: speed m/s | { dir: "right" | "left" | ±1 | deg (0 = toward +x), speed (m/s), gust?: amp 0–1 | { amp, every } |
  //     [[t, k]] }, ramp?: [[t, v] | [t, v, w]] (v × intensity, w × wind — w defaults to v), indoor?, window?: [[x0,y0,x1,y1]…] (rain /
  //     snow seen only through them), cover?: [[x0,y0,x1,y1]…] (dry boxes: an awning, a bus shelter), ground?: [x0,y0,x1,y1] (the splash /
  //     snow-cover zone; default plates_meta walk), sway?: [{ poly, base? | pivot?, kind?: tree | grass | bush, amp? }] (+ plates_meta[plate].sway),
  //     strikes?: [{ t, x?, dist? km, to?: [x, y], hit?: { x, y, split?, fire?, branch? }, flash? }], lightning?: { every?, seed? } | false (auto
  //     strikes in a storm), debris?: n | false | { n, kinds }, settle?: 0–1 | { from, rate } (snow lying), front?: { at, dur, from } (a sandstorm
  //     wall rolling in), douse?: false, slow?: false, grade?: false, haze?: 0–1, seed? }
  //   OBJ whirlwind { x, y | path: [[t, x, y]…] | to, at?, until?, size? (m: radius at the ground, 3), h? (px), strength? (0–1, 0.8), color?,
  //     lift?: [kinds] (drawn things orbiting), throws?: true }
  //   actor `wind: false` (no wind on it), `shield: false`, step `blown: { what: "umbrella" | "map" | "paper", how: "flip" | "tear" }`.
  //   H2Stage.WX: state / at / events (foley) / summary (carry.mjs, weather-check) / warn.
  {
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const opW = (e, v) => e.setAttribute("opacity", !(v > 0.003) ? 0 : q3(Math.min(1, v)));
    const setDW = (e, d) => { const v = d || "M0,0"; if (e.getAttribute("d") !== v) e.setAttribute("d", v); };
    const hidW = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const rfW = (k) => (hash(String(k)) % 100003) / 100003;
    const frW = (v) => v - Math.floor(v);
    const smW = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const isObjW = (v) => !!v && typeof v === "object" && !Array.isArray(v);
    const sidW = (S) => String((S.shot && S.shot.id) || "x").replace(/[^a-zA-Z0-9_-]/g, "");
    const putW = (A, ...q) => { A.do = [...(A.do || []), ...q].sort((a, b) => a.t - b.t); };
    const tfW = (v) => +(+v).toFixed(4);
    const guardW = (k) => { if (OBJ[k]) throw new Error("H2 stage: weather object name taken: " + k); };
    const inBox = (b, x, y) => Array.isArray(b) && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
    const addObjW = (S, o, layer, sortable, first) => {
      o._stage = S; const host = layer === "front" ? S.front : layer === "back" ? S.back : null;
      const g = el("g", {}, null); if (host) { if (first && host.firstChild) host.insertBefore(g, host.firstChild); else host.appendChild(g); }
      const ob = { o, g, E: OBJ[o.type].make(g, o, `${sidW(S)}wx${S.objs.length}`), sortable: !!sortable }; S.objs.push(ob); return ob;
    };

    // ---------------------------------------------------------------- 1. the state: ONE weather per shot
    // p = what falls, i = intensity, w = wind m/s, grade = darkening of the plate (0–1), haze = the visibility layer, harsh = faces shielded
    const KIND = {
      clear: { p: null, i: 0, w: 0, grade: 0, haze: 0, gc: "#3b4652" },
      drizzle: { p: "rain", i: 0.3, w: 3, grade: 0.16, haze: 0.03, gc: "#46525e", hc: "#c9d2da" },
      rain: { p: "rain", i: 0.62, w: 6, grade: 0.36, haze: 0.03, gc: "#3d4a58", hc: "#bcc7d0" },
      storm: { p: "rain", i: 1, w: 17, grade: 0.4, haze: 0.1, gc: "#2c3846", hc: "#9eabb8", harsh: true, thunder: true },
      snow: { p: "snow", i: 0.55, w: 3, grade: 0.06, haze: 0.14, gc: "#5a6878", hc: "#e6edf3" },
      blizzard: { p: "snow", i: 1, w: 19, grade: 0.16, haze: 0.5, gc: "#56667a", hc: "#eef3f7", harsh: true },
      hail: { p: "hail", i: 0.75, w: 9, grade: 0.28, haze: 0.08, gc: "#34404c", hc: "#c4ccd3", harsh: true },
      sandstorm: { p: "sand", i: 0.9, w: 18, grade: 0.14, haze: 0.55, gc: "#6a4a26", hc: "#c69a5c", harsh: true },
      fog: { p: null, i: 0, w: 1, grade: 0.08, haze: 0.55, gc: "#5d6670", hc: "#cfd6db" },
    };
    const TERM = { rain: 9, snow: 1.2, hail: 22, sand: 0.35 }; // fall speed m/s: the slant = atan(wind / it)
    function rawCfg(S) {
      const st = (S.shot && S.shot.stage) || {}; let w = st.weather != null ? st.weather : st.weather_carry;
      if (w == null || w === false) return null;
      if (typeof w === "string") w = { kind: w };
      if (!isObjW(w) || !KIND[w.kind || "rain"]) return null;
      return w;
    }
    const rampAt = (R, t, col) => { if (!Array.isArray(R) || !R.length) return 1; const v = (r) => (r[col] != null ? +r[col] : +r[1]); if (t <= R[0][0]) return v(R[0]); for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1]; if (t < b[0]) return lerp(v(a), v(b), smW((t - a[0]) / Math.max(0.01, b[0] - a[0]))); } return v(R[R.length - 1]); };
    function wxOf(S) {
      if (S._wxc !== undefined) return S._wxc;
      const c = rawCfg(S); if (!c) return hidW(S, "_wxc", null);
      const K = KIND[c.kind || "rain"], pm = plateMeta(S.plate) || {}, seed = hash(String(c.seed ?? S.plate ?? "wx"));
      const wd = c.wind, wo = typeof wd === "number" ? { speed: wd } : isObjW(wd) ? wd : {};
      const dirV = wo.dir === "left" ? -1 : wo.dir === "right" || wo.dir == null ? 1 : typeof wo.dir === "number" && Math.abs(wo.dir) <= 1 ? wo.dir : Math.cos((+wo.dir || 0) * D2R);
      const gs = wo.gust, gAmp = typeof gs === "number" ? gs : isObjW(gs) ? gs.amp ?? 0.4 : 0.35 + (K.harsh ? 0.15 : 0), every = isObjW(gs) ? gs.every ?? 5 : 5.5;
      const gList = Array.isArray(gs) ? gs.map((r) => ({ t: +r[0], k: +r[1] || 1 })) : Array.from({ length: 24 }, (_, k) => ({ t: (k - 1) * every + (rfW(seed + "g" + k) - 0.5) * every * 0.7, k: 0.45 + 0.55 * rfW(seed + "k" + k) }));
      const W = {
        c, K, kind: c.kind || "rain", seed, p: K.p, i0: c.intensity ?? K.i, w0: wo.speed ?? K.w, dir: Math.sign(dirV) || 1, dirV, gAmp, gList,
        indoor: !!(c.indoor ?? pm.indoor), windows: Array.isArray(c.window) ? (Array.isArray(c.window[0]) ? c.window : [c.window]) : null,
        cover: Array.isArray(c.cover) ? (Array.isArray(c.cover[0]) ? c.cover : [c.cover]) : [],
        grade: c.grade === false ? 0 : K.grade, haze: c.haze ?? K.haze, gc: K.gc, hc: K.hc || "#c9d2da",
      };
      // night: the haze / spray / falling streaks take the dark (a pale haze over a night plate would wash it out)
      const st0 = (S.shot && S.shot.stage) || {}, night = c.night ?? (/(night|_dark|dusk)/.test(String(S.plate || "")) || !!(st0.tint && (st0.tint.alpha ?? 0.35) >= 0.2 && /^#0|^#1/.test(st0.tint.color || "#06142a")));
      W.night = !!night; if (W.night) { W.hc = mixW(W.hc, "#1c2634", 0.62); W.gc = mixW(W.gc, "#05080d", 0.4); }
      // the plate's geometry: horizon from the two measured foot lines (figure height → 0), the ground (walk) box, the ext margin
      const G = Array.isArray(pm.ground) ? pm.ground : [[540, 160], [1080, 330]];
      const [g0, g1] = G, yH = g1[1] !== g0[1] ? g0[0] - g0[1] * (g1[0] - g0[0]) / (g1[1] - g0[1]) : 300;
      W.yH = clamp(yH, -200, 820);
      const e = (() => { const m = pm.ext; return Array.isArray(m) ? m.map((v) => Math.max(0, +v || 0)) : m > 0 ? [m, m, m, m] : [0, 0, 0, 0]; })();
      W.box = [-1920 * e[0] - 80, -1080 * e[1] - 80, 1920 * (1 + e[2]) + 80, 1080 * (1 + e[3]) + 80];
      W.ground = Array.isArray(c.ground) ? c.ground : Array.isArray(pm.walk) ? pm.walk : [0, Math.max(W.yH + 40, 620), 1920, 1080];
      W.ppm = (y) => (scaleAt(S.plate, clamp(y, W.yH + 30, 1400)) * 100) / 1.75; // px per metre at a foot line
      W.lvl = (t) => clamp(rampAt(c.ramp, t, 1), 0, 2);
      W.lvlW = (t) => clamp(rampAt(c.ramp, t, 2), 0, 2);
      // the sandstorm wall: intensity follows its crossing
      if (c.front && W.kind === "sandstorm") { const F = isObjW(c.front) ? c.front : {}; W.front = { at: F.at ?? 0, dur: F.dur ?? 4, from: F.from || (W.dir > 0 ? "left" : "right") }; }
      W.frontU = (t) => (W.front ? smW((t - W.front.at) / W.front.dur) : 1);
      W.gust = (t) => { let g = 0; for (const q of W.gList) { const u = t - q.t; if (u < -0.8 || u > 4) continue; const b = u < 0 ? smW(1 + u / 0.8) : Math.exp(-u / 1.2); g = Math.max(g, q.k * b); } return g; };
      W.at = (t) => {
        const L = W.lvl(t) * W.frontU(t), LW = W.lvlW(t) * (W.front ? 0.35 + 0.65 * W.frontU(t) : 1), g = W.gust(t);
        const w = Math.max(0, W.w0 * LW * (1 + W.gAmp * (g - 0.3)) * (1 + 0.05 * Math.sin(t * 2.3 + seed % 7)));
        return { i: clamp(W.i0 * L, 0, 1.5), L, w, wx: w * W.dirV, g, grade: W.grade * Math.min(1, L * 1.2), haze: clamp(W.haze * Math.min(1, L), 0, 0.9) };
      };
      W.exposed = (x, y) => !W.indoor && !W.cover.some((b) => inBox(b, x, y));
      return hidW(S, "_wxc", W);
    }

    // ---------------------------------------------------------------- 2. the precipitation: rain / snow / hail / sand, far (behind the
    // figures, landing on their own foot line → splash rings) and near (over the figures, falling past the lens). One perspective: every
    // drop has a depth z (0 far … 1 at the lens); size, speed and the landing line follow it; the slant comes from the wind now.
    const P0 = OBJ.precip;
    function precipMake(g, o) {
      const W = o._wx, k = W.p, near = !!o._near, r = rng(hash("wxp" + k + (near ? "n" : "f") + W.seed)), E = { k, near, P: [] };
      const nMax = near ? { rain: 70, snow: 110, hail: 40, sand: 140 }[k] : { rain: 300, snow: 420, hail: 150, sand: 260 }[k];
      const col = k === "rain" ? (W.night ? "#c9d8e4" : "#f2f7fb") : k === "snow" ? "#f6f9fc" : k === "hail" ? "#f2f6f9" : "#d9b47a";
      for (let j = 0; j < nMax; j++) {
        const z = near ? 0.78 + 0.22 * r() : Math.pow(r(), 0.8) * 0.76, P = { z, u: r(), v: r(), s: r() };
        P.e = k === "rain" || k === "sand" || k === "snow" ? el("path", { stroke: col, "stroke-width": q2(k === "sand" ? 0.8 + 1.6 * z : k === "snow" ? (near ? 3.2 + 5 * z : 2.2 + 5.4 * z) : (W.night ? 0.7 + 1.9 * z : 1.1 + 2.3 * z)), "stroke-linecap": "round", fill: "none", opacity: 0 }, g)
          : el("circle", { fill: col, stroke: k === "hail" ? "#9fb6c6" : "none", "stroke-width": 0.7, r: 1, opacity: 0 }, g);
        E.P.push(P);
      }
      if (!near && (k === "rain" || k === "hail")) E.spl = Array.from({ length: k === "rain" ? 110 : 60 }, (_, j) => ({ u: r(), v: r(), ph: r(), sp: 0.45 + 0.35 * r(), e: el("path", { fill: "none", stroke: "#eef4f8", "stroke-width": 1.3, "stroke-linecap": "round", opacity: 0 }, g) }));
      return E;
    }
    function precipDraw(E, o, t, on, S) {
      const W = o._wx, n = W.at(t), k = E.k, [x0, y0, x1, y1] = W.box, Wd = x1 - x0;
      const winOK = (x, y) => !W.windows || W.windows.some((b) => inBox(b, x, y));
      const dens = on && !(W.indoor && !W.windows) ? clamp(n.i, 0, 1.2) : 0;
      const tanA = clamp(n.wx / TERM[k], -6, 6);
      const front = W.front ? W.front : null, fx = front ? (front.from === "left" ? lerp(x0, x1 + 400, W.frontU(t)) : lerp(x1, x0 - 400, W.frontU(t))) : null;
      E.P.forEach((P, j) => {
        if (j / E.P.length >= dens) return opW(P.e, 0);
        const z = P.z, yL = E.near ? y1 + 200 : lerp(Math.max(y0, W.yH + 10), y1, z);
        if (k === "sand") { // grains streaming along the wind at their height, a little lift
          const ppm = W.ppm(lerp(W.yH + 60, 1080, z)), vx = n.wx * ppm * (0.9 + 0.6 * P.s), y = lerp(Math.max(y0, W.yH - 120), y1, P.v) + 18 * Math.sin(t * 1.7 + j);
          let x = x0 + frW(P.u + (vx * t) / Wd) * Wd; if (vx < 0) x = x1 - frW(P.u - (vx * t) / Wd) * Wd;
          if (fx != null && (front.from === "left" ? x > fx : x < fx)) return opW(P.e, 0);
          const L = clamp(Math.abs(vx) * 0.03, 4, 60) * (0.5 + z) * Math.sign(vx || 1);
          setDW(P.e, `M${q1(x)},${q1(y)} l${q1(L)},${q1(L * 0.04)}`); return opW(P.e, 0.32 + 0.4 * z);
        }
        const v = (k === "rain" ? 900 + 1500 * z : k === "hail" ? 1000 + 1000 * z : 50 + 140 * z) * (k === "snow" ? 1 + 0.5 * Math.min(2, n.w / 10) : 1);
        const D = yL - y0, life = D / v + (k === "hail" ? 0.4 : 0), ph = frW(t / life + P.u), tf = ph * life;
        let y = y0 + Math.min(D, tf * v), x = x0 + P.v * Wd + tanA * Math.min(D, tf * v);
        if (k === "snow") x += 18 * (0.5 + z) * Math.sin(t * (0.9 + P.s) + j);
        x = x0 + ((((x - x0) % Wd) + Wd) % Wd);
        if (!winOK(x, y)) return opW(P.e, 0);
        if (k === "rain") { const L = (12 + 52 * z) * (1 + 0.3 * Math.min(1, n.w / 15)), dx = tanA * L / Math.sqrt(1 + tanA * tanA), dy = L / Math.sqrt(1 + tanA * tanA); setDW(P.e, `M${q1(x)},${q1(y)} l${q1(dx)},${q1(dy)}`); return opW(P.e, tf * v > D ? 0 : (0.36 + 0.5 * z) * (W.night ? 0.62 : 1)); }
        if (k === "snow") { const sl = clamp((Math.abs(n.wx) - 5) / 10, 0, 1) * (6 + 26 * z) * (E.near ? 1.6 : 1), dx = Math.sign(tanA) * sl, dy = sl / Math.max(1, Math.abs(tanA)); setDW(P.e, `M${q1(x)},${q1(y)} l${q2(dx || 0.01)},${q2(dy)}`); return opW(P.e, (E.near ? 0.85 : 0.6 + 0.35 * z) * (W.night ? 0.8 : 1)); }
        let rr = k === "snow" ? 1.1 + 3.2 * z : 1.6 + 3.4 * z;
        if (k === "hail" && tf * v > D) { const ub = (tf - D / v) / 0.4, hop = Math.abs(Math.sin(ub * Math.PI * 2)) * (1 - ub) * 26 * (0.3 + z); y = yL - hop; x += tanA * 0; if (ub > 1) return opW(P.e, 0); }
        P.e.setAttribute("cx", q1(x)); P.e.setAttribute("cy", q1(y)); P.e.setAttribute("r", q2(rr));
        opW(P.e, (k === "snow" ? 0.78 : 0.9) * (E.near ? 0.85 : 0.55 + 0.45 * z));
      });
      if (E.spl) {
        const [gx0, gy0, gx1, gy1] = W.ground, dz = dens * (k === "hail" ? 0.9 : 1);
        E.spl.forEach((P, j) => {
          if (j / E.spl.length >= dz) return opW(P.e, 0);
          const cyc = P.sp, a = frW(t / cyc + P.ph), x = gx0 + P.u * (gx1 - gx0), y = gy0 + P.v * (gy1 - gy0);
          if (W.cover.some((b) => inBox(b, x, y)) || !winOK(x, y)) return opW(P.e, 0);
          const sc = scaleAt(S.plate, y), r = (k === "hail" ? 1.5 + 4 * a : 1.5 + 7 * a) * sc * 1.6;
          setDW(P.e, k === "hail" ? `M${q1(x - r)},${q1(y)} L${q1(x - r * 0.4)},${q1(y - r * 0.5)} M${q1(x + r)},${q1(y)} L${q1(x + r * 0.4)},${q1(y - r * 0.5)}` : `M${q1(x - r)},${q1(y)} Q${q1(x)},${q1(y - r * 0.85)} ${q1(x + r)},${q1(y)}`);
          opW(P.e, 0.7 * (1 - a));
        });
      }
    }
    OBJ.precip = { ...P0, make: (g, o, id) => (o._wx ? precipMake(g, o, id) : P0.make(g, o, id)), draw: (E, o, t, on, S) => (o._wx ? precipDraw(E, o, t, on, S) : P0.draw(E, o, t, on, S)) };

    // ---------------------------------------------------------------- 3. the air: grade, haze, rain shafts, ground mist, snow lying,
    // footprints in it, the plate's trees / grass swaying (masked cut-outs of the plate itself), the sandstorm wall, lightning in the sky
    guardW("__wx_back"); guardW("__wx_front"); guardW("__wx_debris"); guardW("__wx_fly"); guardW("__wx_branch"); guardW("whirlwind");
    const plateUrlW = (S) => (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", S.plate);
    function swayList(S, W) { const pm = plateMeta(S.plate) || {}; return [...(Array.isArray(pm.sway) ? pm.sway : []), ...(Array.isArray(W.c.sway) ? W.c.sway : [])].filter((r) => r && Array.isArray(r.poly) && r.poly.length >= 3); }
    OBJ.__wx_back = {
      make: (g, o, id) => {
        const S = o._stage, W = o._wx, E = { sway: [] }, u = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
        const defs = el("defs", {}, g);
        // sway: a blurred patch under each region (the edge the moving copy leaves never shows a hard double), then the region itself
        const L = swayList(S, W);
        if (L.length && !W.indoor) {
          const bf = el("filter", { id: u + "sb", x: "-10%", y: "-10%", width: "120%", height: "120%" }, defs); el("feGaussianBlur", { stdDeviation: 7 }, bf);
          L.forEach((R, k) => {
            const ys = R.poly.map((p) => p[1]), xs = R.poly.map((p) => p[0]), top = Math.min(...ys), bot = Math.max(...ys);
            const pv = Array.isArray(R.pivot) ? R.pivot : [(Math.min(...xs) + Math.max(...xs)) / 2, R.base ?? bot];
            const cp = el("clipPath", { id: `${u}c${k}` }, defs); el("polygon", { points: R.poly.map((p) => p.join(",")).join(" ") }, cp);
            const blur = el("g", { "clip-path": `url(#${u}c${k})`, filter: `url(#${u}sb)` }, g); el("image", { href: plateUrlW(S), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, blur);
            const mv = el("g", {}, g), inner = el("g", { "clip-path": `url(#${u}c${k})` }, mv); el("image", { href: plateUrlW(S), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, inner);
            E.sway.push({ R, mv, blur, pv, h: Math.max(20, pv[1] - top), kind: R.kind || "tree", s: rfW(u + k) });
          });
        }
        E.grade = el("rect", { x: W.box[0], y: W.box[1], width: W.box[2] - W.box[0], height: W.box[3] - W.box[1], fill: W.gc, opacity: 0 }, g);
        const hg = el("linearGradient", { id: u + "hz", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        const hy = clamp((W.yH - W.box[1]) / (W.box[3] - W.box[1]), 0, 1);
        [[0, 0.75], [hy, 1], [Math.min(1, hy + 0.35), 0.62], [1, 0.38]].forEach(([of, a]) => el("stop", { offset: q3(of), "stop-color": W.hc, "stop-opacity": a }, hg));
        E.haze = el("rect", { x: W.box[0], y: W.box[1], width: W.box[2] - W.box[0], height: W.box[3] - W.box[1], fill: `url(#${u}hz)`, opacity: 0 }, g);
        // rain shafts: wide pale slanted bands drifting with the wind
        E.shafts = W.p === "rain" || W.p === "hail" ? Array.from({ length: 5 }, () => el("path", { fill: "#e6edf2", opacity: 0 }, g)) : [];
        // the snow lying: a pale sheet over the ground zone (soft top edge), footprints pressed into it
        if (W.p === "snow" || W.c.settle != null) {
          const sg = el("linearGradient", { id: u + "sn", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
          [[0, 0], [0.18, 0.75], [1, 1]].forEach(([of, a]) => el("stop", { offset: of, "stop-color": "#f3f7fa", "stop-opacity": a }, sg));
          const gy0 = Math.max(W.ground[1] - 60, W.yH + 30), sf = el("filter", { id: u + "sf", x: "-10%", y: "-20%", width: "120%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: 24 }, sf);
          E.snow = el("rect", { x: W.box[0] - 100, y: gy0, width: W.box[2] - W.box[0] + 200, height: W.box[3] - gy0 + 100, fill: `url(#${u}sn)`, filter: `url(#${u}sf)`, opacity: 0 }, g);
          E.prints = el("g", {}, g); E.pr = null;
        }
        // ground mist: soft blobs of spray along the ground zone
        if (W.p === "rain") {
          const mg = el("radialGradient", { id: u + "mi" }, defs); [[0, 0.55], [1, 0]].forEach(([of, a]) => el("stop", { offset: of, "stop-color": "#e8eef3", "stop-opacity": a }, mg));
          E.mist = Array.from({ length: 7 }, (_, k) => ({ e: el("ellipse", { fill: `url(#${u}mi)`, opacity: 0 }, g), s: rfW(u + "m" + k) }));
        }
        return E;
      },
      draw: (E, o, t, on, S) => {
        const W = o._wx, n = W.at(t), vis = on ? 1 : 0;
        // sway (off while the WebGL parallax redraws the plate: the cut-outs would not register)
        for (const R of E.sway) {
          if (S._plx || !vis) { R.mv.setAttribute("transform", ""); opW(R.blur, 0); continue; }
          const amp = (R.R.amp ?? 1) * (R.kind === "grass" ? 0.03 : R.kind === "bush" ? 0.018 : 0.012), fq = R.kind === "grass" ? 1.6 : R.kind === "bush" ? 0.9 : 0.55;
          const base = clamp(n.w / 20, 0, 1.4), osc = Math.sin(t * 2 * Math.PI * fq + R.s * 6) * (0.35 + 0.65 * n.g) + 0.4 * Math.sin(t * 2 * Math.PI * fq * 2.3 + R.s * 9) * 0.3;
          const lean = amp * W.dirV * (base * (0.55 + 0.6 * n.g) + 0.35 * base * osc);
          const a = -Math.atan(lean) / D2R, [px, py] = R.pv;
          R.mv.setAttribute("transform", Math.abs(a) < 0.01 ? "" : `translate(${q1(px)},${q1(py)}) skewX(${q3(a)}) translate(${q1(-px)},${q1(-py)})`);
          opW(R.blur, Math.abs(a) < 0.01 ? 0 : 1);
        }
        opW(E.grade, vis * n.grade * (W.indoor ? 0.6 : 1));
        opW(E.haze, vis * n.haze * (W.indoor ? 0 : W.front ? 1 : 0.85));
        if (E.shafts.length) {
          const [x0, y0, x1, y1] = W.box, H = y1 - y0, Wd = x1 - x0, sk = clamp(n.wx / TERM[W.p], -2, 2) * H;
          E.shafts.forEach((c, j) => { const u = frW(t * (0.04 + 0.012 * Math.abs(n.wx)) * Math.sign(n.wx || 1) + j * 0.23), w = Wd * (0.08 + 0.04 * (j % 3)), cx = x0 - Wd * 0.2 + u * Wd * 1.4;
            setDW(c, `M${q1(cx - sk / 2)},${q1(y0)} L${q1(cx - sk / 2 + w)},${q1(y0)} L${q1(cx + sk / 2 + w * 1.2)},${q1(y1)} L${q1(cx + sk / 2 - w * 0.2)},${q1(y1)} Z`);
            opW(c, vis * (W.indoor && !W.windows ? 0 : 1) * (W.night ? 0.45 : 1) * clamp(n.i, 0, 1) * (0.05 + 0.05 * n.g) * Math.sin(u * Math.PI)); });
        }
        if (E.mist) {
          const [gx0, gy0, gx1, gy1] = W.ground;
          E.mist.forEach((M, j) => { const u = frW(M.s + t * 0.015 * n.wx / 5), x = lerp(gx0 - 200, gx1 + 200, u), y = lerp(gy0, gy1, 0.2 + 0.7 * frW(M.s * 7)), sc = scaleAt(S.plate, y);
            M.e.setAttribute("cx", q1(x)); M.e.setAttribute("cy", q1(y)); M.e.setAttribute("rx", q1(300 * sc)); M.e.setAttribute("ry", q1(36 * sc));
            opW(M.e, vis * (W.indoor ? 0 : 1) * clamp(n.i - 0.25, 0, 1) * 0.35 * Math.sin(u * Math.PI)); });
        }
        if (E.snow) {
          const st = W.c.settle, from = typeof st === "number" ? st : isObjW(st) ? st.from ?? 0.4 : W.p === "snow" ? 0.35 : 0, rate = isObjW(st) ? st.rate ?? 0 : W.p === "snow" ? 0.01 * n.i : 0;
          const cov = clamp(from + rate * t, 0, 1);
          opW(E.snow, vis * (W.indoor ? 0 : cov * 0.72));
          if (E.pr === null) E.pr = printsOf(S, W);
          if (E.pr.length && cov > 0.12) {
            E.prE = E.prE || []; while (E.prE.length < E.pr.length) E.prE.push(el("ellipse", { fill: W.night ? "#2a3644" : "#7f95a8", opacity: 0 }, E.prints));
            E.pr.forEach((p, j) => { const e = E.prE[j]; if (t < p.t) return opW(e, 0); e.setAttribute("cx", q1(p.x)); e.setAttribute("cy", q1(p.y)); e.setAttribute("rx", q1(p.r)); e.setAttribute("ry", q1(p.r * 0.36)); opW(e, vis * Math.min(1, cov * 1.3) * 0.75 * (1 - clamp((t - p.t) * n.i * 0.04, 0, 0.6))); });
          }
        }
        for (const R of o._fg || []) { opW(R.gr, vis * n.grade); opW(R.hz, vis * n.haze * 0.85); }
      },
    };
    // footprints in the snow: each actor's foot line sampled every 0.1 s, a print every stride while it walks
    function printsOf(S, W) {
      const out = [];
      for (const A of S.list || []) {
        if (!A.spec || A.spec.kind === "animal" || A.ride) continue; let last = null, side = 1;
        for (let tt = 0; tt <= (S.shotDur || 4) + 0.01; tt += 0.1) {
          let p; try { p = actorState(A, tt, S.plate); } catch (e) { p = null; } if (!p || p.hidden || !Number.isFinite(p.x)) continue;
          const sc = scaleAt(S.plate, p.y) * (A.spec.height || 1);
          if (!inBox([W.ground[0] - 60, W.ground[1] - 40, W.ground[2] + 60, W.ground[3] + 80], p.x, p.y) || !W.exposed(p.x, p.y)) { last = [p.x, p.y]; continue; }
          if (!last) { last = [p.x, p.y]; continue; }
          if (Math.hypot(p.x - last[0], (p.y - last[1]) * 2) >= 26 * sc) { out.push({ t: tt, x: p.x + side * 3 * sc * 0, y: p.y + side * 2.2 * sc, r: 5.2 * sc }); side = -side; last = [p.x, p.y]; }
          if (out.length > 160) break;
        }
      }
      return out;
    }
    // the front layer: near precipitation is its own precip object; here the veil (uniform: never a depth fade of the figures), blizzard /
    // sand wisps, the sandstorm wall, the sky flicker of far lightning (and its light on the figures through light29)
    OBJ.__wx_front = {
      make: (g, o, id) => {
        const W = o._wx, E = {}, u = String(id).replace(/[^a-zA-Z0-9_-]/g, ""), defs = el("defs", {}, g);
        E.veil = el("rect", { x: W.box[0], y: W.box[1], width: W.box[2] - W.box[0], height: W.box[3] - W.box[1], fill: W.hc, opacity: 0 }, g);
        if (W.haze > 0.3 || W.p === "sand") E.wisp = Array.from({ length: 9 }, (_, k) => ({ e: el("path", { fill: W.hc, opacity: 0 }, g), s: rfW(u + "w" + k) }));
        if (W.front) {
          const wg = el("linearGradient", { id: u + "wl", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 100, y2: 0 }, defs); [[0, "#c49660", 1], [0.25, "#a87a44", 0.97], [1, "#b48a56", 0.5]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, wg));
          E.wallIn = el("rect", { fill: "#b48a56", opacity: 0 }, g); E.wallG = wg;
          E.wall = el("path", { fill: `url(#${u}wl)`, opacity: 0 }, g); E.wallEdge = el("path", { fill: "none", stroke: "#8a6232", "stroke-width": 2.6, "stroke-linejoin": "round", opacity: 0 }, g);
          E.wallRim = el("path", { fill: "none", stroke: "#e0bb84", "stroke-width": 5, "stroke-linecap": "round", opacity: 0 }, g);
          E.wallInner = el("path", { fill: "none", stroke: "#9c703c", "stroke-width": 7, "stroke-linecap": "round", opacity: 0 }, g);
        }
        const sg = el("linearGradient", { id: u + "sk", x1: 0, y1: 0, x2: 0, y2: 1 }, defs); [[0, 1], [0.55, 0.35], [1, 0]].forEach(([of, a]) => el("stop", { offset: of, "stop-color": "#eef2ff", "stop-opacity": a }, sg));
        E.sky = el("rect", { x: W.box[0], y: W.box[1], width: W.box[2] - W.box[0], height: Math.max(200, W.yH - W.box[1] + 260), fill: `url(#${u}sk)`, opacity: 0 }, g);
        E.whole = el("rect", { x: W.box[0], y: W.box[1], width: W.box[2] - W.box[0], height: W.box[3] - W.box[1], fill: "#e8edff", opacity: 0 }, g);
        return E;
      },
      draw: (E, o, t, on, S) => {
        const W = o._wx, n = W.at(t), vis = on ? 1 : 0;
        opW(E.veil, vis * n.haze * 0.24);
        if (E.wisp) { const [x0, y0, x1, y1] = W.box, Wd = x1 - x0;
          E.wisp.forEach((P, j) => { const sp = n.wx * W.ppm(800) * 0.9, u = frW(P.s + (sp * t) / Wd), x = x0 + u * Wd, y = lerp(W.yH - 60, y1 - 80, frW(P.s * 5.3)), L = 260 + 300 * frW(P.s * 3.1), h = 22 + 30 * frW(P.s * 7);
            setDW(P.e, `M${q1(x - L / 2)},${q1(y)} Q${q1(x)},${q1(y - h)} ${q1(x + L / 2)},${q1(y + 6)} Q${q1(x)},${q1(y + h * 0.5)} ${q1(x - L / 2)},${q1(y)} Z`);
            opW(P.e, vis * n.haze * 0.35 * Math.sin(u * Math.PI)); }); }
        if (E.wall) {
          // the wall: a towering band of billowing dust (lumpy front edge, lit rims on the billows), dense behind it, the plate dim through it
          const F = W.front, uu = W.frontU(t), [x0, , x1, y1] = W.box, dirS = F.from === "left" ? 1 : -1, fx = dirS > 0 ? lerp(x0 - 500, x1 + 700, uu) : lerp(x1 + 500, x0 - 700, uu);
          const top = Math.min(W.box[1], W.yH - 560), B = 760, N = 9, pts = [];
          for (let k = 0; k <= N; k++) { const y = lerp(top, y1 + 40, k / N); pts.push([fx + dirS * (70 * Math.sin(k * 1.9 + t * 0.9) + 40 * Math.sin(k * 0.7 - t * 0.5) + 60 * (k / N)), y]); }
          let edge = `M${q1(pts[0][0])},${q1(pts[0][1])}`, rims = "";
          for (let k = 1; k <= N; k++) { const a = pts[k - 1], b = pts[k], m = [(a[0] + b[0]) / 2 + dirS * (55 + 25 * Math.sin(k * 2.3 + t)), (a[1] + b[1]) / 2]; edge += ` Q${q1(m[0])},${q1(m[1])} ${q1(b[0])},${q1(b[1])}`; rims += `M${q1(a[0] - dirS * 8)},${q1(a[1] + 10)} Q${q1(m[0] - dirS * 14)},${q1(m[1])} ${q1(b[0] - dirS * 8)},${q1(b[1] - 10)} `; }
          const rear = fx - dirS * B;
          setDW(E.wall, `${edge} L${q1(rear)},${q1(y1 + 40)} L${q1(rear)},${q1(top)} Z`);
          E.wallG.setAttribute("x1", q1(fx)); E.wallG.setAttribute("x2", q1(rear));
          setDW(E.wallRim, rims);
          let inner = ""; for (let k = 0; k < 7; k++) { const y = lerp(top + 120, y1 - 60, (k + 0.5) / 7), xb = fx - dirS * (120 + 90 * ((k * 37) % 5) + 30 * Math.sin(t * 0.8 + k)), r = 70 + 30 * ((k * 13) % 3); inner += `M${q1(xb - dirS * r)},${q1(y + r * 0.3)} Q${q1(xb)},${q1(y - r)} ${q1(xb + dirS * r)},${q1(y + r * 0.2)} `; }
          setDW(E.wallInner, inner); opW(E.wallInner, vis * (uu > 0 && uu < 1 ? 0.3 : 0)); setDW(E.wallEdge, edge); opW(E.wallEdge, vis * (uu > 0 && uu < 1 ? 0.9 : 0));
          const on1 = uu > 0 && uu < 1; opW(E.wall, vis * (on1 ? 0.92 : 0)); opW(E.wallRim, vis * (on1 ? 0.55 : 0));
          const far = dirS > 0 ? x0 - 800 : x1 + 800; E.wallIn.setAttribute("x", q1(Math.min(far, rear))); E.wallIn.setAttribute("y", q1(top)); E.wallIn.setAttribute("width", q1(Math.abs(rear - far))); E.wallIn.setAttribute("height", q1(y1 + 40 - top));
          opW(E.wallIn, vis * (on1 ? 0.5 : 0));
        }
        const fl = vis * flashAt(S, W, t);
        opW(E.sky, fl.sky); opW(E.whole, fl.whole);
      },
      light29: (o, t, S) => { const W = o._wx, f = flashAt(S, W, t); const k = Math.max(f.sky * 1.1, f.whole * 1.6); if (k < 0.03) return null; return [{ x: f.x, y: -260, c: "#dfe6ff", r: 2600, k: Math.min(1.5, k * (W.indoor ? 0.6 : 1)) }]; },
    };

    // ---------------------------------------------------------------- 4. lightning: strikes from the state (or written), each heard after its
    // distance (≈ 3 s a km: a near crack, a far roll), a flash that lights the figures; a strike can split a tree, drop a branch, start a fire
    function strikesOf(S, W) {
      if (W._strikes) return W._strikes;
      const c = W.c, D = S.shotDur || 4, out = [];
      for (const s of Array.isArray(c.strikes) ? c.strikes : []) if (s && Number.isFinite(+s.t)) out.push({ ...s, t: +s.t, dist: s.dist ?? (s.to || s.hit ? 0.4 : 2.5), x: s.x ?? (s.to ? s.to[0] : s.hit ? s.hit.x : 300 + 1300 * rfW(W.seed + "x" + s.t)) });
      const L = c.lightning;
      if ((W.K.thunder && L !== false && !Array.isArray(c.strikes)) || isObjW(L)) {
        const every = (isObjW(L) && L.every) || 7.5, sd = W.seed + ((isObjW(L) && L.seed) || 0);
        for (let k = 0; k < 40; k++) { const t = 1.2 + k * every + (rfW(sd + "lt" + k) - 0.5) * every * 0.8; if (t > D + 6) break; if (t < -6) continue; out.push({ t: +t.toFixed(3), dist: +(1 + 5 * rfW(sd + "d" + k)).toFixed(2), x: 200 + 1500 * rfW(sd + "lx" + k), auto: true }); }
      }
      return (W._strikes = out.filter((s) => W.lvl(s.t) > 0.2 || !s.auto).sort((a, b) => a.t - b.t));
    }
    function flashAt(S, W, t) {
      let sky = 0, whole = 0, x = 960;
      for (const s of strikesOf(S, W)) {
        const u = t - s.t; if (u < -0.02 || u > 0.7) continue;
        const near = s.dist < 1.2, k = clamp(1.4 / (0.6 + s.dist), 0.18, 1) * (s.flash === false ? 0 : 1);
        const f = u < 0.06 ? 1 : u < 0.11 ? 0.25 : u < 0.17 ? 0.85 : Math.max(0, 0.6 * (1 - (u - 0.17) / 0.5));
        const v = f * k; if (v > sky) { sky = v; x = s.x; }
        if (!s.to && !s.hit) whole = Math.max(whole, (near ? v * 0.42 : v * 0.14) * (W.night ? 1.5 : 1)); // a visible bolt (OBJ.lightning) whites the frame itself
      }
      return { sky: sky * (W.indoor ? 0.5 : 0.9) * (W.night ? 1.15 : 1), whole: Math.min(0.75, whole), x };
    }
    // a branch falling off a struck tree (back layer): from the hit down to the ground, a bounce, then lying
    OBJ.__wx_branch = {
      make: (g, o) => { const E = { g: el("g", { opacity: 0 }, g) }; el("path", { d: "M0,0 L-70,-6 M-30,-2 L-44,-22 M-52,-5 L-66,10 M-14,-1 L-20,14", fill: "none", stroke: "#3a2a1c", "stroke-width": 7, "stroke-linecap": "round" }, E.g); el("path", { d: "M0,0 L-70,-6 M-30,-2 L-44,-22 M-52,-5 L-66,10 M-14,-1 L-20,14", fill: "none", stroke: "#6a4c32", "stroke-width": 3.5, "stroke-linecap": "round" }, E.g); el("path", { d: "M-8,-2 L0,0 L-6,3", fill: "none", stroke: "#ffcf7a", "stroke-width": 2.4, "stroke-linecap": "round" }, E.g); return E; },
      draw: (E, o, t, on, S) => {
        const u = t - o.t0; if (!on || u < 0) return opW(E.g, 0);
        const sc = (o.s || scaleAt(S.plate, o.gy)) * 1.4, fall = Math.min(1, u / o.fd), y = lerp(o.y, o.gy, fall * fall), hop = u > o.fd ? Math.abs(Math.sin((u - o.fd) * 9)) * Math.exp(-(u - o.fd) * 5) * 14 * sc : 0, rot = lerp(o.r0, o.r1, Math.min(1, u / (o.fd + 0.3)));
        E.g.setAttribute("transform", `translate(${q1(o.x + o.dx * fall)},${q1(y - hop)}) rotate(${q1(rot)}) scale(${q2(sc)})`); opW(E.g, 1);
      },
    };

    // ---------------------------------------------------------------- 5. debris blown across: leaves, paper, cans, branches, roof sheets —
    // each from the upwind edge along its own foot line, skipping on the ground (hops shrink to a tumble), spinning; far ones behind the
    // figures, near ones over them
    const DEB = {
      leaf: { col: ["#b8872c", "#8a6a2a", "#5f7a2e", "#c0632a"], d: "M-3,0 Q0,-3 3,0 Q0,3 -3,0 Z", sz: 1.3, hop: 0.9, v: 1.05, hard: false },
      paper: { col: ["#f2efe6", "#e8e2d2"], d: "M-4,-3 L4,-3.6 L4.4,3 L-3.6,3.4 Z", sz: 1.6, hop: 1.1, v: 0.95, hard: false },
      can: { col: ["#c0c6cc", "#b83a2e"], d: "M-2.4,-1.6 L2.4,-1.6 L2.4,1.6 L-2.4,1.6 Z", sz: 1.2, hop: 0.35, v: 0.55, roll: true, hard: true },
      branch: { col: ["#5a4030"], d: "M-8,0 L8,0 M-2,0 L-5,-4 M3,0 L6,-3.5", line: true, sz: 1.5, hop: 0.5, v: 0.6, hard: true },
      sheet: { col: ["#9aa3aa"], d: "M-9,-2.6 Q-7,-3.6 -5,-2.6 Q-3,-1.6 -1,-2.6 Q1,-3.6 3,-2.6 Q5,-1.6 7,-2.6 L9,-2.6 L9,2.6 L-9,2.6 Z", sz: 1.3, hop: 0.7, v: 0.7, hard: true },
      tumbleweed: { col: ["#a98a5a"], d: "M-4,0 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0 M-3,-2 L3,2 M-3,2 L3,-2", line: true, sz: 2.2, hop: 0.6, v: 0.75, roll: true, hard: false },
    };
    function debrisKinds(W) {
      const c = W.c.debris; if (isObjW(c) && Array.isArray(c.kinds)) return c.kinds.filter((k) => DEB[k]);
      if (W.kind === "sandstorm") return ["tumbleweed", "paper", "branch"];
      if (W.p === "snow") return [];
      return W.w0 >= 20 ? ["leaf", "leaf", "leaf", "leaf", "paper", "paper", "branch", "can", "sheet"] : W.w0 >= 14 ? ["leaf", "leaf", "leaf", "paper", "paper", "branch", "can"] : ["leaf", "leaf", "paper"];
    }
    function debrisList(S, W) {
      if (W._deb) return W._deb;
      const c = W.c.debris; if (c === false || W.indoor) return (W._deb = []);
      const n = typeof c === "number" ? c : isObjW(c) && c.n != null ? c.n : Math.round(clamp((W.w0 - 7) / 13, 0, 1) * 14);
      const ks = debrisKinds(W), r = rng(hash("wxd" + W.seed)), [gx0, gy0, gx1, gy1] = W.ground;
      if (!ks.length) return (W._deb = []); let sheets = 0;
      return (W._deb = Array.from({ length: Math.max(0, n) }, (_, j) => { let kind = ks[Math.floor(r() * ks.length) % ks.length]; if (kind === "sheet" && sheets++ >= 1) kind = "leaf"; return { kind, K: DEB[kind], y: lerp(gy0, gy1, r()), ph: r(), sp: 0.7 + 0.6 * r(), spin: (r() - 0.5) * 2, col: DEB[kind].col[Math.floor(r() * DEB[kind].col.length) % DEB[kind].col.length], s: r() }; }));
    }
    // where debris j is at t: x along the wind (wrapping round the box), the hop over the ground
    function debrisAt(S, W, D, t) {
      const n = W.at(t), [x0, , x1] = W.box, Wd = x1 - x0 + 200, ppm = W.ppm(D.y), v = W.w0 * ppm * D.K.v * D.sp * 0.55 * Math.max(0.2, W.lvlW(t));
      const dist = v * t + D.ph * Wd, xr = frW(dist / Wd) * Wd, x = W.dirV >= 0 ? x0 - 100 + xr : x1 + 100 - xr;
      const hopP = (D.K.hop * 0.75 + 0.3 * D.s) / Math.max(0.4, n.w / 14), hp = frW((t + D.ph * 3) / hopP), hop = Math.abs(Math.sin(hp * Math.PI)) * D.K.hop * 0.9 * ppm * (0.4 + 0.6 * n.g + 0.2 * D.s);
      return { x, y: D.y - hop, hp, ground: hop < 2, sc: scaleAt(S.plate, D.y), rot: (D.K.roll ? dist / (6 * scaleAt(S.plate, D.y)) / D2R : dist * 0.9 * D.spin) % 360 };
    }
    OBJ.__wx_debris = {
      make: (g, o) => { const S = o._stage, W = o._wx, L = debrisList(S, W).filter((D, j) => (o._near ? D.y > lerp(W.ground[1], W.ground[3], 0.55) : D.y <= lerp(W.ground[1], W.ground[3], 0.55))); return { L: L.map((D) => { const e = el("path", { d: D.K.d, fill: D.K.line ? "none" : D.col, stroke: D.K.line ? D.col : "#3a3a3a", "stroke-width": D.K.line ? 1.6 : 0.5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g); return { D, e }; }) }; },
      draw: (E, o, t, on, S) => { const W = o._wx, n = W.at(t); for (const it of E.L) { if (!on || n.w < 5) { opW(it.e, 0); continue; } const p = debrisAt(S, W, it.D, t), sc = p.sc * it.D.K.sz * 1.1; it.e.setAttribute("transform", `translate(${q1(p.x)},${q1(p.y)}) rotate(${q1(p.rot)}) scale(${q2(sc)},${q2(sc * (it.D.K.roll ? 1 : 0.5 + 0.5 * Math.abs(Math.cos(p.rot * D2R))))})`); opW(it.e, 0.95); } },
    };
    // a thing torn out of a hand (map, paper, an umbrella) tumbling away downwind and up
    OBJ.__wx_fly = {
      make: (g, o) => { const E = { g: el("g", { opacity: 0 }, g) }; const c = o.color || (o.what === "umbrella" ? "#c8237a" : "#efe6cf");
        if (o.what === "umbrella") { el("path", { d: "M0,0 C-7,-7 -17,-13 -25,-29 Q-12,-25 0,-29 Q12,-25 25,-29 C17,-13 7,-7 0,0 Z", fill: c, stroke: "#141414", "stroke-width": 1.2 }, E.g); el("path", { d: "M0,0 L0,30", stroke: "#2b2b2b", "stroke-width": 2 }, E.g); }
        else el("path", { d: "M-6,-4 L7,-6 L8,5 L-5,7 Z", fill: c, stroke: "#141414", "stroke-width": 0.9, "stroke-linejoin": "round" }, E.g);
        return E; },
      draw: (E, o, t, on, S) => { const u = t - o.t0; if (!on || u < 0 || u > 3.5) return opW(E.g, 0); const W = o._wx, sc = o.s, vx = W.dirV * (300 + 30 * W.w0) * sc / 1.6, x = o.x + vx * u + 30 * sc * Math.sin(u * 5), y = o.y - (160 * u - 40 * u * u) * sc / 1.4 + 18 * sc * Math.sin(u * 7);
        E.g.setAttribute("transform", `translate(${q1(x)},${q1(y)}) rotate(${q1((o.what === "umbrella" ? 140 : 520) * u * W.dirV)}) scale(${q2(sc * (o.what === "umbrella" ? 0.9 : 1.3))})`); opW(E.g, 1); },
    };

    // ---------------------------------------------------------------- 6. the whirlwind: a funnel of dust and debris on its own track
    function whirlPos(o, t) {
      if (Array.isArray(o.path) && o.path.length) { const P = o.path; if (t <= P[0][0]) return [P[0][1], P[0][2]]; for (let i = 0; i < P.length - 1; i++) if (t < P[i + 1][0]) { const u = (t - P[i][0]) / Math.max(0.01, P[i + 1][0] - P[i][0]); return [lerp(P[i][1], P[i + 1][1], u), lerp(P[i][2], P[i + 1][2], u)]; } const L = P[P.length - 1]; return [L[1], L[2]]; }
      if (Array.isArray(o.to)) { const a = o.at ?? 0, b = o.until ?? a + 6, u = clamp((t - a) / Math.max(0.1, b - a), 0, 1); return [lerp(o.x, o.to[0], u), lerp(o.y, o.to[1], u)]; }
      return [o.x, o.y];
    }
    const whirlLife = (o, t) => { const a = o.at ?? 0, b = o.until ?? 1e9; return smW((t - a) / 0.9) * (1 - smW((t - (b - 1)) / 1)); };
    OBJ.whirlwind = {
      make: (g, o, id) => {
        const E = { rings: [], deb: [] }, r = rng(hash("whirl" + (o.seed ?? 0) + id)), c = o.color || "#b49a74", u = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
        const defs = el("defs", {}, g), gr = el("linearGradient", { id: u + "wf", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
        [[0, 0.25], [0.35, 0.8], [0.65, 0.85], [1, 0.3]].forEach(([of, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
        E.skirt = el("ellipse", { fill: c, opacity: 0 }, g); E.cap = el("ellipse", { fill: c, opacity: 0 }, g); E.body = el("path", { fill: `url(#${u}wf)`, stroke: shadeW(c, 0.75), "stroke-width": 2, opacity: 0 }, g);
        for (let k = 0; k < 9; k++) E.rings.push(el("path", { fill: "none", stroke: shadeW(c, 0.68 + 0.04 * (k % 3)), "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, g));
        const kinds = Array.isArray(o.lift) && o.lift.length ? o.lift : ["leaf", "paper", "branch", "sheet", "can", "leaf", "paper"];
        for (let k = 0; k < 22; k++) { const kind = DEB[kinds[k % kinds.length]] ? kinds[k % kinds.length] : "paper", K = DEB[kind]; E.deb.push({ K, h: r(), a: r() * 6.28, w: 0.8 + 0.8 * r(), e: el("path", { d: K.d, fill: K.line ? "none" : K.col[0], stroke: K.line ? K.col[0] : "#3a3a3a", "stroke-width": K.line ? 1.6 : 0.5, opacity: 0 }, g) }); }
        E.dust = Array.from({ length: 16 }, () => ({ a: r() * 6.28, d: r(), e: el("ellipse", { fill: c, opacity: 0 }, g) }));
        return E;
      },
      draw: (E, o, t, on, S) => {
        const k = on ? whirlLife(o, t) * (o.strength ?? 0.8) : 0, [x, y] = whirlPos(o, t), sc = scaleAt(S.plate, y), R = (o.size ?? 1.4) * sc * 100 / 1.75, H = o.h ?? Math.min(y + 300, 440 * sc);
        hidW(o, "_z", y + 1);
        if (k < 0.02) { [E.skirt, E.cap, E.body, ...E.rings, ...E.deb.map((d) => d.e), ...E.dust.map((d) => d.e)].forEach((e) => opW(e, 0)); return; }
        const sway = (hh) => Math.sin(t * 1.3 + hh * 3) * R * 0.5 * hh + Math.sin(t * 0.6) * R * 0.3 * hh, wid = (hh) => R * (0.45 + 1.05 * Math.pow(hh, 1.3));
        const L = [], Rr = []; for (let j = 0; j <= 12; j++) { const hh = j / 12, yy = y - hh * H, cx = x + sway(hh), w = wid(hh) * (1 + 0.06 * Math.sin(t * 9 + j)); L.push([cx - w, yy]); Rr.push([cx + w, yy]); }
        setDW(E.body, "M" + L.map((p) => q1(p[0]) + "," + q1(p[1])).join(" L") + " L" + Rr.reverse().map((p) => q1(p[0]) + "," + q1(p[1])).join(" L") + " Z"); opW(E.body, 0.72 * k);
        { const hw = wid(1), cx = x + sway(1); E.cap.setAttribute("cx", q1(cx)); E.cap.setAttribute("cy", q1(y - H)); E.cap.setAttribute("rx", q1(hw * 1.15)); E.cap.setAttribute("ry", q1(hw * 0.28)); opW(E.cap, 0.6 * k); }
        E.skirt.setAttribute("cx", q1(x)); E.skirt.setAttribute("cy", q1(y)); E.skirt.setAttribute("rx", q1(R * 2.2)); E.skirt.setAttribute("ry", q1(R * 0.45)); opW(E.skirt, 0.55 * k);
        E.rings.forEach((e, j) => { const hh = frW(j / E.rings.length + t * 0.35), yy = y - hh * H, cx = x + sway(hh), w = wid(hh), a0 = t * 7 + j; setDW(e, `M${q1(cx - w * Math.cos(a0 * 0.3))},${q1(yy)} Q${q1(cx)},${q1(yy + w * 0.22)} ${q1(cx + w * 0.9)},${q1(yy - w * 0.05)}`); opW(e, 0.7 * k * Math.sin(hh * Math.PI)); });
        E.deb.forEach((d) => { const hh = frW(d.h + t * 0.12 * d.w), a = d.a + t * 5.5 * d.w, cx = x + sway(hh), w = wid(hh) * 0.95, px = cx + Math.cos(a) * w, py = y - hh * H + Math.sin(a) * w * 0.25; d.e.setAttribute("transform", `translate(${q1(px)},${q1(py)}) rotate(${q1(a * 80)}) scale(${q2(sc * d.K.sz * 1.1)})`); opW(d.e, k * (Math.sin(a) > -0.2 ? 1 : 0.55)); });
        E.dust.forEach((d) => { const a = d.a + t * 3, rr = R * (0.7 + 1.1 * d.d); d.e.setAttribute("cx", q1(x + Math.cos(a) * rr)); d.e.setAttribute("cy", q1(y - 6 * sc + Math.sin(a) * rr * 0.25)); d.e.setAttribute("rx", q1(R * 0.32)); d.e.setAttribute("ry", q1(R * 0.14)); opW(d.e, 0.32 * k); });
      },
    };
    function mixW(a, b, u) { const A = parseInt(String(a).replace("#", ""), 16), B = parseInt(String(b).replace("#", ""), 16), c = (s) => Math.round(lerp((A >> s) & 255, (B >> s) & 255, u)).toString(16).padStart(2, "0"); return `#${c(16)}${c(8)}${c(0)}`; }
    function shadeW(hex, k) { const v = parseInt(String(hex).replace("#", ""), 16), c = (x) => Math.max(0, Math.min(255, Math.round(x * k))).toString(16).padStart(2, "0"); return `#${c((v >> 16) & 255)}${c((v >> 8) & 255)}${c(v & 255)}`; }

    // ---------------------------------------------------------------- 7. the mount: objects for the state, wind on the cast and the things
    const GUSTY = new Set(["crowd_barrier", "road_barrier", "cone", "bin", "street_sign", "stall", "camp_tent", "glass_pane", "shop_shelf", "cart"]);
    const STILL_POSE = /^(lie|dead|z_prone|sit|kneel_spent|lie_|supine|prone|sleep|ride_|seat)/;
    function windActor(A, S, W) {
      if (!A.spec || A.spec.kind === "animal" || A.wind === false || A.ride || W.indoor) return false;
      return true;
    }
    function preWx(S) {
      const W = wxOf(S); if (!W) return;
      const st = S.shot.stage, D = S.shotDur || 4;
      // the far / near precipitation (typed precip: the water pass's wet / drips / puddle rings see it), back + front air
      const back = addObjW(S, { type: "__wx_back", _wx: W }, "back", false, true);
      if (Array.isArray(S.fg)) hidW(back.o, "_fg", S.fg.filter((f) => f && f.g).map((f) => ({ gr: el("rect", { x: W.box[0], y: W.box[1], width: W.box[2] - W.box[0], height: W.box[3] - W.box[1], fill: W.gc, opacity: 0 }, f.g), hz: el("rect", { x: W.box[0], y: W.box[1], width: W.box[2] - W.box[0], height: W.box[3] - W.box[1], fill: W.hc, opacity: 0 }, f.g) })));
      if (W.p) { addObjW(S, { type: "precip", kind: W.p === "sand" ? "sand" : W.p, _wx: W }, "back"); addObjW(S, { type: "precip", kind: W.p === "sand" ? "sand" : W.p, _wx: W, _near: true }, "front"); }
      if (debrisList(S, W).length) { addObjW(S, { type: "__wx_debris", _wx: W }, "back"); addObjW(S, { type: "__wx_debris", _wx: W, _near: true }, "front"); }
      addObjW(S, { type: "__wx_front", _wx: W }, "front");
      // lightning: a visible bolt for a strike with `to` / `hit`, its split / branch / fire
      for (const s of strikesOf(S, W)) {
        if (!s.to && !s.hit) continue;
        const to = s.to || [s.hit.x, s.hit.y], from = s.from || [to[0] + (rfW(W.seed + s.t) - 0.5) * 300, Math.min(W.box[1] + 40, to[1] - 500)];
        const H = s.hit || {};
        addObjW(S, { type: "lightning", from, to, at: s.t, dur: 0.4, split: H.split === false ? false : H.split != null || s.hit ? (isObjW(H.split) ? H.split : { len: 120 }) : false, sparks: s.hit ? 26 : 12, seed: Math.round(s.t * 100) }, "front");
        if (s.hit && H.branch !== false) { const gy = H.ground ?? Math.min(W.ground[3], to[1] + 260); addObjW(S, { type: "__wx_branch", x: to[0], y: to[1] + 20, gy, dx: W.dirV * 60, t0: s.t + 0.15, fd: 0.55, r0: -20, r1: 8 * W.dirV + 4 }, "back"); }
        if (s.hit && H.fire) { const fy = H.fireY ?? to[1] + 30, wet = W.p === "rain" && W.i0 > 0.45; addObjW(S, { type: "fire", x: to[0], y: fy, w: H.w ?? 60, h: H.h ?? 90, at: s.t + 0.2, grow: 0.6, ...(wet && W.c.douse !== false ? { die: [s.t + 0.2 + (H.burn ?? 5), 2.5] } : {}) }, "back"); }
      }
      // the boats' sea state from the wind (an object / stage `sea` written by hand wins)
      for (const ob of S.objs) { const o = ob.o; if (o.type === "boat" && !o.sea && !st.sea) o.sea = W.w0 < 5 ? "calm" : W.w0 < 11 ? "chop" : W.w0 < 18 ? "swell" : "storm"; }
      // small fires: their smoke / sparks drift with the wind (o.wind px/s, the small-fire pass reads it)
      for (const ob of S.objs) { const o = ob.o; if ((o.type === "campfire" || o.type === "pot" || o.type === "kettle" || o.type === "pan") && o.wind == null && W.exposed(o.x ?? 960, o.y ?? 900)) hidW(o, "wind", +(W.w0 * W.dirV * W.ppm(o.y ?? 900) * 0.22).toFixed(1)); }
      // pushables in a gale: the wind presses on them from upwind in the gusts (crowd-push pass: press keys)
      if (W.w0 >= 13 && !W.indoor) for (const ob of S.objs) {
        const o = ob.o; if (!(GUSTY.has(o.type) || o.pushable) || o.wind === false || (o.mass === "heavy")) continue;
        const pk = [];
        for (const q of W.gList) { const pw = W.w0 * (1 + W.gAmp * (q.k - 0.3)); if (q.t < -1 || q.t > D || pw < 15) continue; pk.push({ t: tfW(Math.max(0, q.t - 0.5)), until: tfW(q.t + 1.2), n: +((pw - 12) * (o.type === "cone" || o.type === "bin" ? 0.9 : 0.45)).toFixed(2), from: [(o.x ?? 960) - W.dirV * 400, o.y ?? 900] }); }
        if (o._wxPress0 === undefined) hidW(o, "_wxPress0", o.press == null ? null : o.press);
        const p0 = o._wxPress0; if (pk.length) hidW(o, "press", [...(Array.isArray(p0) ? p0 : p0 ? [p0] : []), ...pk]);
      }
      // loose doors / shutters in the wind (`wind: "bang"` on a hinge / plate door, `wind: "rattle"` on a rolldoor / shutter): every gust over
      // 12 m/s swings the door open and slams it back (open keys + a shake at the slam), a shutter rattles; rebuilt from the plan's own keys each mount
      if (!W.indoor) for (const ob of S.objs) {
        const o = ob.o, mode = o.wind === "bang" || o.bang === true ? "bang" : o.wind === "rattle" ? "rattle" : null; if (!mode) continue;
        if (o._wxDoor0 === undefined) hidW(o, "_wxDoor0", { open: o.open, shake: o.shake });
        const O = o._wxDoor0, base = Array.isArray(O.open) ? O.open : O.open != null ? [[0, +O.open]] : [[0, mode === "bang" ? 0.12 : 0]], keys = base.map((k) => [...k]), sh = [...(O.shake || [])];
        for (const q of W.gList) { const pw = W.w0 * (1 + W.gAmp * (q.k - 0.3)); if (q.t < 0 || q.t > D || pw < 12) continue; const kk = clamp((pw - 10) / 12, 0.2, 1);
          if (mode === "bang") { const v0 = keyAt(base, q.t, 0.12); keys.push([tfW(q.t - 0.55), v0], [tfW(q.t - 0.05), clamp(v0 + 0.55 * kk, 0, 1)], [tfW(q.t + 0.42), v0], [tfW(q.t + 0.6), v0]); sh.push([tfW(q.t + 0.42), 0.3, 2.5 + 2 * kk]); (W._ev ||= []).push({ T: q.t + 0.42, g: "wx-bang", vol: 0.45 + 0.3 * kk, x: o.x, why: `${o.id || o.type} slams in the gust`, key: `bang${o.id || o.x}${q.t.toFixed(2)}` }); }
          else { sh.push([tfW(q.t - 0.3), 1.1, 1.5 + 2 * kk]); (W._ev ||= []).push({ T: q.t - 0.3, g: "wx-bang", vol: 0.3 + 0.2 * kk, x: o.x, why: `${o.id || o.type} rattles`, key: `rat${o.id || o.x}${q.t.toFixed(2)}` }); } }
        if (mode === "bang") o.open = keys.sort((p, q) => p[0] - q[0]); o.shake = sh;
      }
      // the cast: wind on the exposed (joints hook + secondary motion), headwind walks slower, umbrellas / maps torn
      const fight = (S.list || []).some((A) => (A.do || []).some((q) => q.strike || q.combo || q.shoot));
      for (const A of S.list || []) {
        if (!windActor(A, S, W)) continue;
        hidW(A, "_wxS", S);
        if (W.c.slow !== false && !fight && W.w0 >= 8) for (const q of A.do || []) {
          if (!q.go || q.go.dur || !Array.isArray(q.go.to)) continue; const p0 = posBefore(A, q.t), dx = q.go.to[0] - p0[0]; if (dx * W.dirV >= 0 || Math.abs(dx) < 20) continue;
          const gait = q.go.gait || "walk", f = 1 - clamp((W.w0 - 6) / 30, 0, 0.35);
          if (!q._wx0) { hidW(q, "_wx0", { speed: q.go.speed }); q.go = { ...q.go, speed: +((q.go.speed || SPEED[gait] || 95) * f).toFixed(1) }; }
        }
        // blown steps + an open umbrella in a gale flips at the first big gust
        const bl = (A.do || []).filter((q) => q.blown);
        const um = (A.do || []).find((q) => q.prop && typeof q.prop === "object" && q.prop.type === "umbrella" && q.prop.open) || (A.prop && typeof A.prop === "object" && A.prop.type === "umbrella" && A.prop.open ? { t: 0, prop: A.prop } : null);
        if (um && !bl.some((q) => (q.blown.what || "umbrella") === "umbrella") && W.w0 >= 16 && !(um.prop.keep)) { const gq = W.gList.find((q) => q.t > um.t + 0.6 && q.t < D - 0.5 && W.w0 * (1 + W.gAmp * (q.k - 0.3)) >= 17); if (gq) bl.push({ t: tfW(gq.t), blown: { what: "umbrella", how: "flip" }, _auto: true }); }
        for (const q of bl) {
          const B = isObjW(q.blown) ? q.blown : { what: q.blown === true ? "umbrella" : String(q.blown) }, what = B.what || "umbrella", how = B.how || (what === "umbrella" ? "flip" : "tear");
          const pb = (() => { let p = null; for (const r of A.do || []) { if (r.t > q.t) break; if (r.prop !== undefined) p = r.prop; } return p === null && A.prop ? A.prop : p; })(), col = pb && typeof pb === "object" ? pb.color : undefined, hand = pb && typeof pb === "object" && pb.hand != null ? pb.hand : 1;
          const [ax, ay] = posBefore(A, q.t), hs = scaleAt(S.plate, ay) * (A.spec.height || 1);
          if (what === "umbrella" && how === "flip") putW(A, { t: tfW(q.t), prop: { type: "umbrella_inv", hand, ...(col ? { color: col } : {}) } });
          else { putW(A, { t: tfW(q.t), prop: null }); addObjW(S, { type: "__wx_fly", _wx: W, what, color: col, x: ax + (faceBefore(A, q.t) || 1) * 18 * hs, y: ay - 62 * hs, s: hs, t0: q.t }, "front"); }
          (W._ev ||= []).push({ T: q.t, g: what === "umbrella" ? "wx-umbrella" : "wx-flap", vol: 0.6, x: ax, why: `${A.key} ${what} ${how}`, key: `blown${A.key}${q.t}` });
        }
      }
      // whirlwinds: knock / lift the living and the dead in their path, topple pushables
      for (const ob of S.objs) if (ob.o.type === "whirlwind") whirlEffects(S, W, ob);
      // the dead in a crowd lean and stagger too (one hook on the crowd drawing)
      for (const cw of S.crowds || []) if (!W.indoor && cw.C.wind !== false) hidW(cw.C, "_wx", crowdWx(S, W));
    }
    // a whirlwind's effects (any shot, with or without a weather state): it is sorted with the figures at its foot line
    function whirlEffects(S, W, ob) {
      const o = ob.o; if (!ob.sortable) { if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); ob.sortable = true; }
      if (o.throws === false) return;
      const D = S.shotDur || 4, warn = S._wxwarn || hidW(S, "_wxwarn", []);
      for (const A of S.list || []) {
        if (!A.spec || A.spec.kind === "animal" || A.ride || A.hidden || A.wind === false) continue;
        for (let t = Math.max(0, o.at ?? 0); t < Math.min(D, o.until ?? D); t += 0.1) {
          const [wx, wy] = whirlPos(o, t), [ax, ay] = posBefore(A, t), Hh = 100 * scaleAt(S.plate, wy), R = (o.size ?? 1.4) / 1.75 * 1.4, k = whirlLife(o, t) * (o.strength ?? 0.8);
          const d = Math.hypot(ax - wx, (ay - wy) * 2.2) / Math.max(20, Hh); if (d > R * 1.6 || k < 0.4) continue;
          if ((A.do || []).some((q) => (q.down !== undefined || q.hit || q.fall || q.strike) && q.t > t - 0.5 && q.t < t + 3)) break;
          const f = faceBefore(A, t) || 1, dirX = Math.sign(ax - wx) || 1, zed = A.spec.kind === "zombie", T0 = tfW(t);
          if (d < R * 0.7 && k > 0.6 && (zed || o.lift_people)) { // lifted, spun round and flung out
            const lx = ax + dirX * Hh * 1.4, up = Hh * 1.1;
            putW(A, { t: T0, go: { to: [+lx.toFixed(1), +ay.toFixed(1)], dur: 1.1, arc: +up.toFixed(1), pose: "blast_air", face: -f, ease: "inOut" } }, { t: tfW(T0 + 1.1), down: { style: "blast_back", dur: 0.5, alive: !zed } });
            if (!zed) putW(A, { t: tfW(T0 + 3), rise: { dur: 1.2 } });
          } else { // knocked off the feet and dragged a step
            const px = ax + W.dirV * Hh * 0.35;
            putW(A, { t: T0, go: { to: [+px.toFixed(1), +ay.toFixed(1)], dur: 0.35, pose: "hit_chest", face: f, ease: "out" } }, { t: tfW(T0 + 0.33), down: { style: (px - ax) * f > 0 ? "fwd" : "sit", dur: 0.55, alive: true } }, { t: tfW(T0 + 1.9), rise: { dur: 1.1 } });
          }
          const own = (A.do || []).filter((q) => q.t > T0 && q.t < T0 + 3 && (q.go || q.pose) && !q._wxw); if (own.length) warn.push(`${A.key}: the whirlwind knocks it down at ${T0} — its own steps at ${own.map((q) => q.t).join(", ")} fall inside`);
          (W ? (W._ev ||= []) : (S._wxev ||= [])).push({ T: T0, g: "wx-debris-clatter", vol: 0.5, x: ax, why: `${A.key} knocked by the whirlwind`, key: `whk${A.key}${T0}` });
          break;
        }
      }
      for (const ob2 of S.objs) { const p = ob2.o; if (!(GUSTY.has(p.type) || p.pushable) || p.topple || p.wind === false) continue;
        for (let t = Math.max(0, o.at ?? 0); t < Math.min(D, o.until ?? D); t += 0.1) { const [wx, wy] = whirlPos(o, t), Hh = 100 * scaleAt(S.plate, wy), d = Math.hypot((p.x ?? 0) - wx, ((p.y ?? 0) - wy) * 2.2) / Math.max(20, Hh); if (d < (o.size ?? 1.4) / 1.75 * 2 && whirlLife(o, t) > 0.5) { hidW(p, "topple", { at: tfW(t), dir: (p.x ?? 0) > wx ? "right" : "left" }); break; } } }
    }
    // crowd members: lean into a headwind, rocked by the gusts (the pose's own lean + a sway)
    function crowdWx(S, W) {
      return (C, m, tz, x, y, face, pose) => {
        if (!pose || typeof pose !== "object" || !W.exposed(x, y)) return null; const n = W.at(tz); if (n.w < 6) return null;
        const head = -n.wx * (face || 1), lean = clamp(head * 0.5, -6, 10) + (n.w > 12 ? (n.g * (n.w - 12) * 0.5 * Math.sin(tz * 3.1 + (m.ph || 0) * 9)) : 0);
        return { ...pose, lean: (pose.lean || 0) + lean };
      };
    }
    HOOKS.onMount("weather", { pre: (S) => { try { preWx(S); if (!wxOf(S)) for (const ob of S.objs) if (ob.o.type === "whirlwind") whirlEffects(S, null, ob); } catch (e) { (S._wxwarn || hidW(S, "_wxwarn", [])).push("weather mount: " + (e && e.message)); } } });
    // after the small-fire pass built its fires: rain on an open fire smokes it down and puts it out (the fire's own state keys)
    HOOKS.onMount("weather_fire", { post: (S) => { try {
      const W = wxOf(S); if (!W || W.p !== "rain" || W.c.douse === false || W.indoor) return;
      for (const ob of S.objs) { const o = ob.o; if (o.type !== "campfire" || !o._sf || o.rain === false || o.shelter || !W.exposed(o.x, o.y)) continue;
        const t0 = (() => { for (let t = 0; t < (S.shotDur || 4); t += 0.1) if (W.at(t).i >= 0.45) return t; return null; })(); if (t0 == null) continue;
        const i = W.at(t0).i, tS = t0 + 2.5 / i, tO = t0 + 7 / i, keys = o._sf.keys || [];
        o._sf.keys = [...keys.filter((k) => k.t < tS), { t: tS, s: "smoke" }, { t: tO, s: "out" }];
        for (let t = t0 + 0.4; t < Math.min(tO, (S.shotDur || 4)); t += 2.2) (W._ev ||= []).push({ T: t, g: "wx-fire-hiss", vol: 0.45, x: o.x, why: "rain on the fire", key: `hiss${o.id || o.x}${t.toFixed(1)}` });
      } } catch (e) { (S._wxwarn || hidW(S, "_wxwarn", [])).push("weather fire: " + (e && e.message)); } } });

    // ---------------------------------------------------------------- 8. wind on the figures: lean into a headwind, rocked off balance in a
    // gust, the forearm over the face in a harsh wind (hail, sand, blizzard, a storm), hair / coat / scarf streaming (motion-3 secondary)
    const leanUp = (J, deg) => { if (!deg) return J; const c = J.hip, r = deg * D2R, s = Math.sin(r), co = Math.cos(r), R = (q) => [c[0] + (q[0] - c[0]) * co - (q[1] - c[1]) * s, c[1] + (q[0] - c[0]) * s + (q[1] - c[1]) * co];
      const o = { ...J, neck: R(J.neck), sh: R(J.sh), head: { ...J.head, c: R(J.head.c), ang: J.head.ang + deg }, elbow: J.elbow.map(R), hand: J.hand.map(R) };
      if (J.up) o.up = [J.up[0] * co - J.up[1] * s, J.up[0] * s + J.up[1] * co]; return o; };
    function twoBone(sh, tgt, L1, L2, bendSign) { const dx = tgt[0] - sh[0], dy = tgt[1] - sh[1], d = clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 0.1, L1 + L2 - 0.1), a = Math.atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)); const e = [sh[0] + Math.cos(a + bendSign * b) * L1, sh[1] + Math.sin(a + bendSign * b) * L1]; return [e, [sh[0] + Math.cos(a) * d, sh[1] + Math.sin(a) * d]]; }
    HOOKS.onJoints("weather", (A, st, t, depth, J) => {
      const S = A && A._wxS; if (!S || !J || !J.hip || !st || st.hidden) return J;
      const W = wxOf(S); if (!W || !W.exposed(st.x, st.y)) return J;
      if (st.down || st.sink || (typeof st.pose === "string" && STILL_POSE.test(st.pose))) return J;
      const n = W.at(t); if (n.w < 4) return J;
      const f = st.face || 1, side = !J.view || J.view === "side", head = -n.wx * f;
      const zed = A.spec.kind === "zombie", busy = fightNear(A, t - 0.4, t + 0.4);
      let lean = side ? clamp(head * 0.55, -7, 13) : 0;
      // a gust rocks the body downwind (about the feet): bigger for the dead (they never brace)
      const push = n.w > 11 ? clamp((n.w - 11) * 0.55 * n.g, 0, 9) * (zed ? 1.4 : 1) * (busy ? 0.3 : 1) : 0;
      let out = leanUp(J, lean * (busy ? 0.4 : 1));
      if (push > 0.05) { const deg = (side ? Math.sign(n.wx) * f : Math.sign(n.wx) * f) * push * (0.75 + 0.25 * Math.sin(t * 5.3 + (A.phase || 0))), mid = [(J.foot[0][0] + J.foot[1][0]) / 2, Math.max(J.foot[0][1], J.foot[1][1])]; out = rotJ(out, mid, deg); }
      // the forearm across the face (harsh wind into the face)
      if (W.K.harsh && side && !zed && !busy && A.shield !== false && n.i > 0.3) {
        const k = smW((n.w - 9) / 6) * smW((head + 4) / 8);
        const pr = st.prop ? (typeof st.prop === "string" ? { hand: 1 } : st.prop) : null, i = pr && (pr.hand ?? 1) === 0 ? 1 : pr ? 0 : 0;
        if (k > 0.02 && !(pr && (pr.both || pr.hand === "both"))) {
          const L1 = Math.hypot(out.elbow[i][0] - out.sh[0], out.elbow[i][1] - out.sh[1]) || 14, L2 = Math.hypot(out.hand[i][0] - out.elbow[i][0], out.hand[i][1] - out.elbow[i][1]) || 13;
          const hc = out.head.c, tgt = [hc[0] + 9, hc[1] + 3], [e2, h2] = twoBone(out.sh, tgt, L1, L2, 1);
          out = { ...out, elbow: out.elbow.map((p, j) => (j === i ? lerpPW(p, e2, k) : p)), hand: out.hand.map((p, j) => (j === i ? lerpPW(p, h2, k) : p)) };
        }
      }
      return out;
    });
    const lerpPW = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    // hair / coat hem / scarf ends / a hanging bag stream downwind (the motion-3 spring's output, plus the wind; nothing without a state)
    { const sec0 = secMotion;
      secMotion = function (A, cur, t, S) {
        const r = sec0(A, cur, t, S); if (!A || !A._wxS || !A._swingy || !cur || cur.hidden) return r;
        const W = wxOf(A._wxS); if (!W || !W.exposed(cur.x, cur.y)) return r;
        const n = W.at(t); if (n.w < 3) return r;
        const f = cur.face || 1, flut = Math.sin(t * 17 + (A.phase || 0) * 5) * Math.min(6, n.w * 0.28) * (0.4 + 0.6 * n.g);
        const ds = clamp(-n.wx * f * 1.6, -34, 34) + flut, dw = clamp(n.wx * 1.4, -30, 30) + flut * 0.7;
        return { s: ((r && r.s) || 0) + ds, b: (r && r.b) || 0, w: ((r && r.w) || 0) + dw, bob: (r && r.bob) || 0 };
      }; }

    // ---------------------------------------------------------------- 9. stealth: rain / wind mask the noises, haze / heavy rain / the dark
    // of a storm shorten sight (read by the stealth pass: S._wxSight(t), S._wxHear(t))
    HOOKS.onMount("weather_senses", { pre: (S) => { const W = wxOf(S); if (!W) return;
      hidW(S, "_wxSight", (t) => { const n = W.at(t); return clamp(1 - 0.75 * n.haze - (W.p === "rain" || W.p === "hail" ? 0.3 * Math.min(1, n.i) : W.p === "snow" ? 0.25 * Math.min(1, n.i) : 0) - 0.6 * n.grade * 0.5, 0.15, 1); });
      hidW(S, "_wxHear", (t) => { const n = W.at(t), rainK = W.p === "rain" || W.p === "hail" ? 0.5 * Math.min(1, n.i) : W.p === "sand" ? 0.35 : W.p === "snow" ? -0.1 : 0; return clamp(1 - rainK - 0.35 * clamp((n.w - 5) / 15, 0, 1), 0.2, 1.15); });
    } });

    // ---------------------------------------------------------------- 10. tools: foley events, the state for carry.mjs / weather-check
    const WXS = {
      state: (S) => wxOf(S),
      at: (S, t) => { const W = wxOf(S); return W ? W.at(t) : null; },
      strikes: (S) => { const W = wxOf(S); return W ? strikesOf(S, W) : []; },
      // the state at the shot's end (what carries into the next shot of the scene)
      summary: (S) => {
        const W = wxOf(S); if (!W) return null; const D = S.shotDur || 4, n = W.at(D);
        const pending = strikesOf(S, W).map((q) => ({ T: +(q.t + q.dist * 2.94 - D).toFixed(3), dist: q.dist, x: Math.round(q.x) })).filter((q) => q.T > 0 && q.T < 25);
        return { pending, kind: W.kind, intensity: +(W.i0 * W.lvl(D)).toFixed(3), wind: +W.w0.toFixed(2), windEnd: +(W.w0 * W.lvlW(D)).toFixed(2), dir: W.dir, indoor: W.indoor, p: W.p, harsh: !!W.K.harsh, strikes: strikesOf(S, W).length, debris: debrisList(S, W).length, sway: swayList(S, W).length, wNow: +n.w.toFixed(2) };
      },
      events: (S) => {
        const W = wxOf(S), D = S.shotDur || 4, out = [...(S._wxev || [])];
        // thunder still on its way when the previous shot of the scene cut (carry.mjs: stage.thunder_carry)
        for (const q of (S.shot.stage && S.shot.stage.thunder_carry) || []) if (q && q.T >= 0 && q.T <= D) out.push({ T: q.T, g: q.dist < 1.2 ? "wx-thunder-near" : "wx-thunder-far", vol: clamp(1.1 - q.dist * 0.12, 0.35, 1), x: q.x, why: `thunder ${q.dist} km (flash in the previous shot)`, key: `thuc${q.T}`, room: !!(W && W.indoor && !W.windows) });
        if (!W) { for (const ob of S.objs) if (ob.o.type === "whirlwind") for (let T = Math.max(0.05, ob.o.at ?? 0); T < Math.min(D, ob.o.until ?? D); T += 3.2) out.push({ T, g: "wx-whirl", vol: 0.75 * (ob.o.strength ?? 0.8), x: whirlPos(ob.o, T)[0], why: "whirlwind", key: `whirl${T.toFixed(2)}` }); return out.sort((a, b) => a.T - b.T); }
        out.push(...(W._ev || []));
        const room = W.indoor && !W.windows, roofed = !!W.c.roof;
        for (let T = 0.05; T < D; T += 3.2) {
          const n = W.at(T + 1);
          if (W.p === "rain" && n.i > 0.08) out.push({ T, g: room ? "wx-rain-muffled" : roofed ? "wx-rain-roof" : n.i < 0.4 ? "wx-rain-light" : n.i < 0.8 ? "wx-rain" : "wx-rain-heavy", vol: clamp(0.35 + 0.5 * n.i, 0.3, 0.85), why: `${W.kind} ${n.i.toFixed(2)}`, key: `rain${T.toFixed(2)}`, room });
          if (W.p === "hail" && n.i > 0.1) out.push({ T, g: "wx-hail", vol: clamp(0.4 + 0.4 * n.i, 0.3, 0.85), why: "hail", key: `hail${T.toFixed(2)}`, room });
          if (W.p === "sand" && n.i > 0.1) out.push({ T, g: "wx-sand", vol: clamp(0.35 + 0.45 * n.i, 0.3, 0.85), why: "sand", key: `sand${T.toFixed(2)}`, room });
          if (W.kind === "blizzard" && n.i > 0.1) out.push({ T, g: "wx-blizzard", vol: clamp(0.4 + 0.4 * n.i, 0.3, 0.85), why: "blizzard", key: `bliz${T.toFixed(2)}`, room });
          else if (W.p !== "sand" && n.w >= 4) out.push({ T, g: room ? "wx-wind-muffled" : n.w < 9 ? "wx-wind-breeze" : n.w < 16 ? "wx-wind-strong" : "wx-wind-gale", vol: clamp(0.25 + n.w / 40, 0.25, 0.85), why: `wind ${n.w.toFixed(1)} m/s`, key: `wind${T.toFixed(2)}`, room });
        }
        for (const q of W.gList) { if (q.t < 0 || q.t > D) continue; const pw = W.w0 * W.lvlW(q.t) * (1 + W.gAmp * (q.k - 0.3)); if (pw >= 10) out.push({ T: Math.max(0, q.t - 0.7), g: "wx-gust", vol: clamp(0.3 + pw / 40, 0.3, 0.9), why: `gust ${pw.toFixed(1)} m/s`, key: `gust${q.t.toFixed(2)}`, room }); }
        for (const s of strikesOf(S, W)) { const T = s.t + s.dist * 2.94; if (T < 0 || T > D + 0.2) continue; out.push({ T: Math.min(D - 0.05, T), g: s.dist < 1.2 ? "wx-thunder-near" : "wx-thunder-far", vol: clamp(1.1 - s.dist * 0.12, 0.35, 1), x: s.x, why: `thunder ${s.dist} km (flash at ${s.t})`, key: `thu${s.t}`, room });
          if (s.hit && s.hit.split !== false && s.t >= 0 && s.t <= D) out.push({ T: s.t + 0.05, g: "wx-tree-split", vol: 0.8, x: s.x, why: "strike splits the tree", key: `split${s.t}` }); }
        if (W.p === "hail" && (W.c.metal || /car|roof|shed|truck|container|yard|garage|bus|van/.test(S.plate || ""))) for (let T = 0.6; T < D; T += 2.6) if (W.at(T).i > 0.2) out.push({ T, g: "wx-hail-metal", vol: 0.55, why: "hail on metal", key: `hm${T.toFixed(1)}`, room });
        // debris skipping: hard things clatter, leaves / paper skitter (at most one cue each 0.7 s)
        let last = -9; const L = debrisList(S, W);
        for (let T = 0; T < D && L.length; T += 1 / 30) { if (T - last < 1.5) continue; for (const it of L) { const p = debrisAt(S, W, it, T), p2 = debrisAt(S, W, it, T - 1 / 30); if (p.x < 40 || p.x > 1880 || !(p.hp < p2.hp)) continue; out.push({ T, g: it.K.hard ? "wx-debris-clatter" : "wx-debris-soft", vol: it.K.hard ? 0.4 : 0.25, x: p.x, why: `${it.kind} skipping`, key: `deb${T.toFixed(2)}` }); last = T; break; } }
        // cloth flapping: an exposed figure in a coat / scarf / cape, a tarp / banner / tent in a strong wind
        if (!W.indoor) { let n0 = 0; for (const A of S.list || []) { if (!A._wxS || !A._swingy || n0 >= 2) continue; n0++; for (let T = 0.9 + n0 * 0.7; T < D; T += 2.4) { const n = W.at(T); if (n.w >= 12) out.push({ T, g: "wx-flap", vol: clamp(0.2 + (n.w - 12) / 30, 0.2, 0.6), why: `${A.key}'s coat / hair in the wind`, key: `flap${A.key}${T.toFixed(1)}` }); } }
          for (const ob of S.objs) if (/^(rain_tarp|banner|tent|camp_tent|flag|sheet_cover)$/.test(ob.o.type)) for (let T = 0.4; T < D; T += 2.1) if (W.at(T).w >= 10) out.push({ T, g: "wx-flap", vol: 0.45, x: ob.o.x, why: `${ob.o.type} flapping`, key: `flapo${ob.o.type}${T.toFixed(1)}` }); }
        for (const ob of S.objs) if (ob.o.type === "whirlwind") for (let T = Math.max(0.05, ob.o.at ?? 0); T < Math.min(D, ob.o.until ?? D); T += 3.2) out.push({ T, g: "wx-whirl", vol: 0.75 * (ob.o.strength ?? 0.8), x: whirlPos(ob.o, T)[0], why: "whirlwind", key: `whirl${T.toFixed(2)}` });
        return out.sort((a, b) => a.T - b.T);
      },
      warn: (S) => S._wxwarn || [],
      KINDS: Object.keys(KIND),
      DEBRIS: Object.keys(DEB),
    };
    window.H2Stage.WX = WXS;
  }
  // ---- weather pass END (stage)
