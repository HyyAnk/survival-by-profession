  // ================================================================ DARKNESS + LIGHT BEAMS (2026-11-28, no motion level) — guide/darkness.md
  // A dark place where only what a light falls on can be seen: a torch beam sweeping a basement finds the dead one standing still, a
  // ceiling tube stutters on, a muzzle flash shows the corridor for a frame. Opt-in through `stage.dark`; a shot without it draws exactly as
  // before (no hook touches it).
  //   stage.dark = true | k (0–1) | { k? (0.9: how dark outside every light; 1 = black), color? ("#02050b"), keys?: [[t, k]] (the darkness over
  //     time: the power cut, dawn), plate?: "<dark twin plate>" (the painted dark twin shows outside the lights instead of the flat colour),
  //     region?: [[x, y], …] (dark only inside: the cellar seen through a door from a lit room), auto? (true: every light the motion-29 pass
  //     knows opens a pool — glow, bonfire, fire, explosion, the muzzle flash, burning actors, a fire_torch in hand, generator / bin_fire …),
  //     pool? (0.7: a found light's hole = its reach × pool), pools?: [{ x, y | follow, from?, r? (m, 2.5), k?, color?, on?, at?, until?,
  //     keys?, flicker?, stutter?: t | { at, dur? (1.2) } (a tube light blinking on), fail?: t | { at, dur? (1) } (a bulb / battery dying) }],
  //     beams? (true: every carrier lights its torch — prop `torch`, headwear `headtorch`, a `phone` with `torch`), haze? (0.16: the beam seen
  //     in the air), soft? (px, 12: the edge of every light), above?: ["<object id>"] (kept over the darkness: a screen, a sign that glows) }
  //   OBJ light_beam { follow: key, from?: "hand" | "hand0" | "head", | x, y, dir? (deg, 0 = +x), aim?: [x, y] | [[t, [x, y]], …] (the beam turns
  //     to it — the carrier's arm points there unless `arm: false`), angle? (deg, the full width, 26), m? (the length in metres, 8), len? (px),
  //     k?, color? ("#fff2d2"), flicker?, keys?, stutter?, fail?, clip?: [[x, y], …] (the beam stops at a wall), at?, until?, on? }
  //   actor `beam: false` (its torch stays off) | { …the beam's keys } (its own torch: aim, angle, m, fail …).
  //   The old drawn-cone OBJ `beam` (10_crowds_objects.js) inside a dark shot becomes a light_beam (its flat cone switched off).
  //   H2Stage.DARK: cfg / litAt / lights / summary (pipeline/h2/dark-check.mjs, stealth: a dark shot is dark for the dead too).
  {
    const D2Rd = Math.PI / 180;
    const f1d = (v) => (Math.round(v * 10) / 10).toString(), f3d = (v) => (Math.round(v * 1000) / 1000).toString();
    const isObjD = (v) => !!v && typeof v === "object" && !Array.isArray(v);
    const hidD = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const sidD = (S) => String((S.shot && S.shot.id) || "x").replace(/[^a-zA-Z0-9_-]/g, "");
    const guardD = (k) => { if (OBJ[k]) throw new Error("H2 stage: darkness object name taken: " + k); };
    const pxPerM = (S, x, y) => (scaleAt(S.plate, y, x) * 100) / 1.75; // a figure is 1.75 m

    function cfgOf(S) {
      if (S._dkCfg !== undefined) return S._dkCfg;
      const d = S.shot && S.shot.stage ? S.shot.stage.dark : null;
      if (d == null || d === false || d === 0) return hidD(S, "_dkCfg", null);
      const c = d === true ? {} : typeof d === "number" ? { k: d } : isObjD(d) ? d : {};
      return hidD(S, "_dkCfg", c);
    }

    // ---------------------------------------------------------------- light level over time (seek-safe: a pure function of t)
    // a blink pattern inside [a, a + d]: a new on / off every 1/15 s, more often on as it goes (u up) — a tube starting, a bulb dying (u down)
    const blinkD = (t, a, d, seed, rising) => { const n = Math.floor((t - a) * 15), u = clamp((t - a) / Math.max(0.05, d), 0, 1), r = (hash(seed + ":" + n) % 1000) / 1000; return r < (rising ? 0.2 + 0.7 * u : 0.85 - 0.75 * u) ? 1 : 0.06; };
    function levelD(L, t, seed) {
      if (Array.isArray(L.on) && !L.on.some(([a, b]) => t >= a && t < b)) return 0;
      if (L.at != null && t < L.at && !L.stutter) return 0;
      if (L.until != null && t >= L.until) return 0;
      let k = L.k ?? 1;
      if (Array.isArray(L.keys)) k *= keyAt(L.keys, t, 1);
      if (L.stutter != null) { const U = typeof L.stutter === "number" ? { at: L.stutter } : L.stutter, a = U.at ?? L.at ?? 0, d = U.dur ?? 1.2; if (t < a) return 0; if (t < a + d) k *= blinkD(t, a, d, seed + "s", true); }
      if (L.fail != null) { const U = typeof L.fail === "number" ? { at: L.fail } : L.fail, a = U.at ?? 0, d = U.dur ?? 1; if (t >= a + d) return 0; if (t >= a) k *= blinkD(t, a, d, seed + "f", false); }
      if (L.flicker) { const s = hash(seed) % 97; k *= 0.84 + 0.1 * Math.sin(t * 17.3 + s) + 0.06 * Math.sin(t * 31.7 + 2 * s); }
      return Math.max(0, k);
    }
    const ptKeys = (K, t) => { if (!Array.isArray(K) || !K.length) return null; if (!Array.isArray(K[0])) return K; if (!Array.isArray(K[0][1])) return K[0]; let a = K[0], b = K[0]; for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { a = K[i]; b = K[i + 1] || K[i]; } const u = b === a ? 0 : smooth(clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1)); return [lerp(a[1][0], b[1][0], u), lerp(a[1][1], b[1][1], u)]; };

    const propType = (p) => (!p ? null : typeof p === "string" ? p : p.type);

    // ---------------------------------------------------------------- beam geometry this frame: source, direction (rad, screen), length, half angle
    function beamGeo(S, o, t) {
      const A = o.follow ? S.actors[o.follow] : null;
      let p = null, dir = o.dir != null ? o.dir * D2Rd : 0, ppm = 60, pool = false, s = 1;
      if (A) {
        if (!A.cur || A.cur.hidden || !A.J || !A.J.hand) return null;
        s = A.hsNow || 1; const f = A.cur.face || 1, P = (j) => [A.cur.x + f * j[0] * s, A.cur.y + j[1] * s];
        ppm = pxPerM(S, A.cur.x, A.cur.y);
        if (o.from === "head") {
          const hc = A.J.head.c, v = A.J.view || "side";
          p = P([hc[0] + 6, hc[1] - 4]);
          if (v === "front" || v === "back") pool = v; // toward / away from the camera: a round splash, no cone
          dir = f > 0 ? 0.1 : Math.PI - 0.1;
          if (A.cur.look && Array.isArray(A.cur.look)) dir += clamp(A.cur.look[1] || 0, -1, 1) * 0.5 * f;
        } else {
          const h = o.from === "hand0" ? 0 : 1, e = P(A.J.elbow[h]), hd = P(A.J.hand[h]);
          dir = Math.atan2(hd[1] - e[1], hd[0] - e[0]);
          p = [hd[0] + Math.cos(dir) * 7 * s, hd[1] + Math.sin(dir) * 7 * s]; // the lens, past the fist
        }
      } else if (o.x != null && o.y != null) { p = [o.x, o.y]; ppm = pxPerM(S, o.x, o.y); }
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
      const aim = o.aim ? ptKeys(o.aim, t) : null;
      if (aim && !pool) dir = Math.atan2(aim[1] - p[1], aim[0] - p[0]);
      else if (o.tilt != null && A) dir = (A.cur.face || 1) > 0 ? o.tilt * D2Rd : Math.PI - o.tilt * D2Rd; // the old beam's "deg below level"
      const len = o.len ?? (o.m ?? 8) * ppm, half = ((o.angle ?? 26) / 2) * D2Rd;
      return { p, dir, len, half, ppm, pool, s };
    }

    // ---------------------------------------------------------------- OBJ light_beam: the geometry is drawn by the darkness frame hook
    guardD("light_beam");
    OBJ.light_beam = {
      make() { return { G: el("g", {}, null) }; },
      draw(E, o, t, on, S) { S = S || o._stage; hidD(o, "_dkNow", on ? (() => { const G = beamGeo(S, o, t); if (!G) return null; const k = levelD(o, t, "bm" + (o.id || o.follow || "")); return k > 0.004 ? { ...G, k } : null; })() : null); },
      // motion 29: a figure in the beam gets the rim (a light part-way down the beam); tagged so the darkness does not open a pool twice
      light29(o, t, S) { const G = o._dkNow; if (!G) return null; const d = Math.min(G.len * 0.35, 3 * G.ppm); return [{ x: G.p[0] + Math.cos(G.dir) * d, y: G.p[1] + Math.sin(G.dir) * d, c: o.color || "#fff2d2", r: G.len * 0.6, k: 1.1 * G.k, _dkBeam: true }]; },
    };

    // ---------------------------------------------------------------- mount: carriers → beam objects; the arm points the torch at `aim`
    function addBeam(S, o) { o._stage = S; const g = el("g", {}, null); S.objs.push({ o, g, E: OBJ.light_beam.make(g, o, `${sidD(S)}dk${S.objs.length}`), sortable: false }); return o; }
    HOOKS.onMount("dark", {
      pre(S) {
        const C = cfgOf(S); if (!C) return;
        const warn = hidD(S, "_dkwarn", []);
        // the old drawn-cone object `beam` (10_crowds_objects.js) in a dark shot becomes a real light (its own cone is switched off)
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "beam" || !o.follow) continue;
          const A = S.actors[o.follow]; if (!A) continue;
          const pr = A.prop || ((A.do || []).find((q) => propType(q.prop) === "torch") || {}).prop, held = propType(pr) === "torch", hand = o.hand ?? (pr && typeof pr === "object" && pr.hand != null ? pr.hand : 1);
          const from = (o.from || (held ? "hand" : "head")) === "hand" ? (hand === 0 ? "hand0" : "hand") : "head", len = o.len || 520;
          addBeam(S, { type: "light_beam", follow: o.follow, from, len, angle: (2 * Math.atan((o.spread || 120) / len)) / D2Rd, ...(o.aim ? { aim: o.aim, arm: false } : { tilt: o.angle ?? 18 }), ...(o.at != null ? { at: o.at } : {}), ...(o.until != null ? { until: o.until } : {}), ...(o.on ? { on: o.on } : {}) });
          o.on = [[-2, -1]];
        }
        if (C.beams !== false) for (const A of S.list) {
          if (A.beam === false || A.spec.kind === "animal") continue;
          // a carrier anywhere in the shot: its prop at any step, or a head torch
          const props = [A.prop, ...(A.do || []).map((q) => q.prop)].filter(Boolean);
          const has = props.some((p) => propType(p) === "torch" || (propType(p) === "phone" && p.torch)) || (A.spec.headwear || []).some((w) => w && w.type === "headtorch");
          if (!has || S.objs.some((ob) => ob.o.type === "light_beam" && ob.o.follow === A.key)) continue;
          const ov = isObjD(A.beam) ? A.beam : {}, tp = props.find((p) => propType(p) === "torch" || propType(p) === "phone");
          const from = tp ? (typeof tp === "object" && tp.hand === 0 ? "hand0" : "hand") : "head", ph = propType(tp) === "phone";
          addBeam(S, { type: "light_beam", follow: A.key, _auto: true, from, ...(ph ? { angle: 40, m: 4, k: 0.75, color: "#f4f8ff" } : from === "head" ? { angle: 22, m: 7 } : {}), ...ov });
        }
        for (const ob of S.objs) {
          const o = ob.o; if (o.type !== "light_beam" || !o.follow) continue;
          const A = S.actors[o.follow]; if (!A) { warn.push(`beam: no actor "${o.follow}"`); continue; }
          if (o.aim && o.arm !== false && o.from !== "head") hidD(A, "_dkAim", { o, h: o.from === "hand0" ? 0 : 1 });
        }
        if (!S.objs.some((ob) => ob.o.type === "light_beam") && !(C.pools || []).length && C.auto === false) warn.push("dark: no light at all (no beam, no pool, auto off) — nothing can be seen");
      },
    });
    // the torch arm: straightened toward the aim (shoulder → aim), the elbow a little below the line; side view only
    HOOKS.onJoints("dark_aim", (A, st, t, depth, J) => {
      const W = A && A._dkAim; if (!W || !J || !st || (J.view && J.view !== "side") || !Array.isArray(J.hand) || !J.sh) return J;
      const o = W.o, h = W.h; if ((o.at != null && t < o.at) || (o.until != null && t >= o.until)) return J;
      const aim = ptKeys(o.aim, t), hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1; if (!aim || !Number.isFinite(st.x)) return J;
      const sh = J.sh, e0 = J.elbow[h], h0 = J.hand[h]; if (!e0 || !h0) return J;
      const L1 = Math.hypot(e0[0] - sh[0], e0[1] - sh[1]), L2 = Math.hypot(h0[0] - e0[0], h0[1] - e0[1]);
      const ax = (aim[0] - st.x) / (f * hs), ay = (aim[1] - st.y) / hs; // the aim in the rig's own frame
      let a = Math.atan2(ay - sh[1], ax - sh[0]); if (Math.cos(a) < 0.05) a = Math.atan2(Math.sin(a), 0.05); // never behind the body
      const bend = 0.22, e = [sh[0] + Math.cos(a + bend) * L1, sh[1] + Math.sin(a + bend) * L1], hd = [e[0] + Math.cos(a - bend * 0.4) * L2, e[1] + Math.sin(a - bend * 0.4) * L2];
      const elbow = J.elbow.slice(), hand = J.hand.slice(); elbow[h] = e; hand[h] = hd;
      return { ...J, elbow, hand };
    });

    // ---------------------------------------------------------------- the darkness layer (frame hook, after the camera)
    function layerOf(S, C) {
      if (S._dk) return S._dk;
      const id = sidD(S) + "dk", svg = S.svg, g = el("g", { class: "h2-dark" }, svg), defs = el("defs", {}, g);
      const soft = C.soft ?? 12;
      const blur = el("filter", { id: id + "b", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: soft }, blur);
      const mask = el("mask", { id: id + "m", maskUnits: "userSpaceOnUse", x: -4000, y: -3000, width: 9920, height: 7080 }, defs);
      el("rect", { x: -4000, y: -3000, width: 9920, height: 7080, fill: "#fff" }, mask);
      const holes = el("g", { filter: `url(#${id}b)` }, mask);
      const pg = el("radialGradient", { id: id + "p" }, defs); // a pool: full light at the middle, none at its rim
      for (const [o, a] of [[0, 1], [0.45, 0.85], [1, 0]]) el("stop", { offset: o, "stop-color": "#000", "stop-opacity": a }, pg);
      const hz = el("radialGradient", { id: id + "hp" }, defs); // a pool's glow in the air (above the darkness)
      for (const [o, a] of [[0, 0.5], [1, 0]]) el("stop", { offset: o, "stop-color": "#fff", "stop-opacity": a }, hz);
      let clip = null;
      if (Array.isArray(C.region) && C.region.length > 2) { const cp = el("clipPath", { id: id + "r" }, defs); el("polygon", { points: C.region.map((q) => q.join(",")).join(" ") }, cp); clip = `url(#${id}r)`; }
      const dark = el("g", clip ? { "clip-path": clip } : {}, g);
      let twin = null, rect = null;
      if (C.plate) { const url = (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", C.plate); twin = el("image", { href: url, x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none", mask: `url(#${id}m)` }, dark); }
      else rect = el("rect", { x: -4000, y: -3000, width: 9920, height: 7080, fill: C.color || "#02050b", mask: `url(#${id}m)` }, dark);
      const up = el("g", { style: "mix-blend-mode:screen" }, g), top = el("g", {}, g);
      // objects kept over the darkness: `above` ids, the screen-fixed ones and the glowing screens / cards
      const ABOVE = new Set(C.above || []), ATYPE = /^(phone_ui|tablet_ui|screen|briefing|tactical_card|torch_flash)$/;
      for (const ob of S.objs) if (ob.g && (ABOVE.has(ob.o.id) || ob.o.hud || ATYPE.test(ob.o.type)) && ob.o.type !== "light_beam") top.appendChild(ob.g);
      return hidD(S, "_dk", { id, g, holes, up, top, twin, rect, pool: [], uses: 0 });
    }
    // reusable elements per frame (no create / remove churn)
    function slot(D, k, make) { while (D.pool.length <= k) D.pool.push(make(D.pool.length)); return D.pool[k]; }
    function makeSlot(D) {
      return (n) => {
        const gid = D.id + "g" + n, defs = D.holes.parentNode.parentNode; // the <defs>
        const gr = el("radialGradient", { id: gid, gradientUnits: "userSpaceOnUse" }, defs);
        for (const [o, a] of [[0, 1], [0.55, 0.9], [1, 0]]) el("stop", { offset: o, "stop-color": "#000", "stop-opacity": a }, gr);
        const hg = el("radialGradient", { id: gid + "h", gradientUnits: "userSpaceOnUse" }, defs);
        const hs0 = el("stop", { offset: 0, "stop-color": "#fff2d2", "stop-opacity": 0.9 }, hg), hs1 = el("stop", { offset: 1, "stop-color": "#fff2d2", "stop-opacity": 0 }, hg);
        return {
          gr, hg, hs: [hs0, hs1],
          cone: el("path", { fill: `url(#${gid})` }, D.holes), poolC: el("circle", { fill: `url(#${D.id}p)` }, D.holes),
          haze: el("path", { fill: `url(#${gid}h)` }, D.up), core: el("path", { fill: `url(#${gid}h)` }, D.up), glow: el("circle", { fill: `url(#${D.id}hp)` }, D.up),
        };
      };
    }
    const cone = (p, dir, half, len) => { const a = [p[0] + Math.cos(dir - half) * len, p[1] + Math.sin(dir - half) * len], b = [p[0] + Math.cos(dir + half) * len, p[1] + Math.sin(dir + half) * len]; return `M${f1d(p[0])},${f1d(p[1])} L${f1d(a[0])},${f1d(a[1])} A${f1d(len)},${f1d(len)} 0 0 1 ${f1d(b[0])},${f1d(b[1])} Z`; };

    // every light this frame: { kind: "beam" | "pool", p, r | dir/half/len, k, c }
    function lightsD(S, t) {
      const C = cfgOf(S); if (!C) return [];
      const out = [];
      for (const ob of S.objs) { const o = ob.o; if (o.type !== "light_beam" || !o._dkNow) continue; const G = o._dkNow; if (G.pool) out.push({ kind: "pool", p: G.pool === "front" ? G.p : [G.p[0], G.p[1] + G.ppm * 1.2], r: G.ppm * (G.pool === "front" ? 2.2 : 1.6), k: G.k, c: o.color || "#fff2d2", src: o }); else { out.push({ kind: "beam", p: G.p, dir: G.dir, half: G.half, len: G.len, k: G.k, c: o.color || "#fff2d2", clip: o.clip, src: o, s: G.s }); out.push({ kind: "pool", p: G.p, r: G.ppm * 1.1, k: 0.5 * G.k, c: o.color || "#fff2d2", spill: true }); } }
      for (const [i, L] of (C.pools || []).entries()) {
        const A = L.follow ? S.actors[L.follow] : null, p = A ? (L.from === "hand" ? A.handPx && A.handPx[1] : A.headPx) : [L.x, L.y]; if (!p || !Number.isFinite(p[0])) continue;
        const k = levelD(L, t, "pl" + i); if (k <= 0.004) continue;
        const wk = (plateMeta(S.plate) || {}).walk, floor = L.floor ?? (Array.isArray(wk) ? (wk[1] + wk[3]) / 2 : 950), yM = Array.isArray(wk) ? clamp(p[1], wk[1], wk[3]) : p[1], ppm = pxPerM(S, p[0], yM), c = L.color || "#ffd9a0";
        // a hanging lamp (`hang: true`, or written well above the walk area): it throws its light DOWN — a cone from the fixture to the floor
        if (!A && (L.hang === true || (L.hang !== false && floor - p[1] > 1.6 * ppm))) {
          const h = Math.max(40, floor - p[1]);
          out.push({ kind: "beam", p, dir: Math.PI / 2, half: ((L.spread ?? 90) / 2) * D2Rd, len: h * 1.3, k, c, s: ppm / 57, lamp: true });
          out.push({ kind: "pool", p: [p[0], floor], r: L.r != null ? L.r * ppm : Math.max(h * 0.9, 2.5 * ppm), k: 0.85 * k, c });
          out.push({ kind: "pool", p, r: 0.6 * ppm, k, c, glow: L.glow !== false });
        } else out.push({ kind: "pool", p, r: L.r != null ? L.r * ppm : L.px ?? 2.5 * ppm, k, c, glow: L.glow !== false });
      }
      // a muzzle flash in the dark throws a short burst of light down the line of fire (the target seen for a frame); the round pool comes below
      if (C.auto !== false) for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "gunfire" || !o.actor) continue; const A = S.actors[o.actor]; if (!A || !A.handPx || !A.cur || A.cur.hidden) continue;
        let best = 0; for (const s of (o.shots || []).flat(Infinity)) if (typeof s === "number") { const u = t - s; if (u >= 0 && u < 0.12) best = Math.max(best, u < 0.04 ? 1 : 1 - (u - 0.04) / 0.08); }
        if (best <= 0) continue;
        const f = A.cur.face || 1, s = A.hsNow || 1, p = [A.handPx[1][0] + f * 14 * s, A.handPx[1][1]], T = o.target && S.actors[o.target], tp = T && T.headPx ? T.headPx : Array.isArray(o.to) ? o.to : null;
        const dir = tp ? Math.atan2(tp[1] - p[1], tp[0] - p[0]) : f > 0 ? 0 : Math.PI, len = tp ? Math.hypot(tp[0] - p[0], tp[1] - p[1]) * 1.3 + 60 : 9 * pxPerM(S, p[0], A.cur.y);
        out.push({ kind: "beam", p, dir, half: 22 * D2Rd, len, k: 0.85 * best, c: "#ffe2a0", s, lamp: true });
      }
      if (C.auto !== false && H2_M29 && H2_M29.lights) for (const L of H2_M29.lights(S, t)) if (!L._dkBeam && Number.isFinite(L.x)) out.push({ kind: "pool", p: [L.x, L.y], r: L.r * (C.pool ?? 0.7), k: clamp(L.k, 0, 1), c: L.c });
      return out;
    }
    function frameD(S, t) {
      const C = cfgOf(S); if (!C || !S.svg) return;
      const D = layerOf(S, C), mk = makeSlot(D), L = lightsD(S, t);
      hidD(S, "_dkNow", { t, L, k: clamp((C.k ?? 0.9) * (Array.isArray(C.keys) ? keyAt(C.keys, t, 1) : 1), 0, 1) });
      const kD = S._dkNow.k;
      if (D.rect) D.rect.setAttribute("opacity", f3d(kD)); if (D.twin) D.twin.setAttribute("opacity", f3d(kD));
      const haze = C.haze ?? 0.16;
      let n = 0;
      for (const l of L) {
        const q = slot(D, n++, mk);
        if (l.kind === "beam") {
          q.gr.setAttribute("cx", f1d(l.p[0])); q.gr.setAttribute("cy", f1d(l.p[1])); q.gr.setAttribute("r", f1d(l.len));
          q.hg.setAttribute("cx", f1d(l.p[0])); q.hg.setAttribute("cy", f1d(l.p[1])); q.hg.setAttribute("r", f1d(l.len));
          q.hs.forEach((e) => e.setAttribute("stop-color", l.c));
          const d = cone(l.p, l.dir, l.half, l.len);
          q.cone.setAttribute("d", d); q.cone.setAttribute("opacity", f3d(clamp(l.k, 0, 1)));
          const hk = l.lamp ? 0.55 : 1; // a lamp's cone is a softer glow in the air than a torch beam
          q.haze.setAttribute("d", d); q.haze.setAttribute("opacity", f3d(haze * hk * l.k));
          q.core.setAttribute("d", cone(l.p, l.dir, l.half * 0.4, l.len * 0.8)); q.core.setAttribute("opacity", f3d(haze * 1.3 * hk * l.k));
          q.glow.setAttribute("cx", f1d(l.p[0])); q.glow.setAttribute("cy", f1d(l.p[1])); q.glow.setAttribute("r", f1d(9 * (l.s || 1))); q.glow.setAttribute("opacity", f3d(Math.min(1, 1.4 * l.k)));
          if (l.clip) { if (!q.clipId) { q.clipId = D.id + "c" + (n - 1); const cp = el("clipPath", { id: q.clipId }, D.holes.parentNode.parentNode); q.clipP = el("polygon", {}, cp); } q.clipP.setAttribute("points", l.clip.map((v) => v.join(",")).join(" ")); q.cone.setAttribute("clip-path", `url(#${q.clipId})`); q.haze.setAttribute("clip-path", `url(#${q.clipId})`); q.core.setAttribute("clip-path", `url(#${q.clipId})`); }
          else if (q.clipId) { q.cone.removeAttribute("clip-path"); q.haze.removeAttribute("clip-path"); q.core.removeAttribute("clip-path"); }
          q.poolC.setAttribute("opacity", 0);
        } else {
          q.poolC.setAttribute("cx", f1d(l.p[0])); q.poolC.setAttribute("cy", f1d(l.p[1])); q.poolC.setAttribute("r", f1d(Math.max(1, l.r))); q.poolC.setAttribute("opacity", f3d(clamp(l.k, 0, 1)));
          q.cone.setAttribute("opacity", 0); q.haze.setAttribute("opacity", 0); q.core.setAttribute("opacity", 0);
          if (l.glow) { q.glow.setAttribute("cx", f1d(l.p[0])); q.glow.setAttribute("cy", f1d(l.p[1])); q.glow.setAttribute("r", f1d(Math.max(1, l.r * 0.35))); q.glow.setAttribute("opacity", f3d(0.35 * clamp(l.k, 0, 1))); } else q.glow.setAttribute("opacity", 0);
        }
      }
      for (let i = n; i < D.pool.length; i++) { const q = D.pool[i]; for (const e of [q.cone, q.poolC, q.haze, q.core, q.glow]) e.setAttribute("opacity", 0); }
    }
    HOOKS.onFrame("dark", (S, t) => { if (!cfgOf(S)) return; try { frameD(S, t); } catch (e) { /* validator DOM */ } }, 20);

    // ---------------------------------------------------------------- how lit a point is (0 = unseen in the dark … 1 = full light), last frame drawn
    function litAt(S, x, y) {
      const N = S._dkNow; if (!N) return cfgOf(S) ? 1 - (cfgOf(S).k ?? 0.9) : 1;
      let lit = 0;
      for (const l of N.L) {
        const dx = x - l.p[0], dy = y - l.p[1], d = Math.hypot(dx, dy);
        if (l.kind === "pool") { const u = d / Math.max(1, l.r); if (u < 1) lit = Math.max(lit, l.k * (u < 0.45 ? 1 : 1 - (u - 0.45) / 0.55)); }
        else if (d < l.len) { let da = Math.atan2(dy, dx) - l.dir; da = Math.atan2(Math.sin(da), Math.cos(da)); const e = Math.abs(da) / Math.max(1e-3, l.half); if (e < 1.15) { const u = d / l.len; lit = Math.max(lit, l.k * (u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45) * (e < 0.85 ? 1 : 1 - (e - 0.85) / 0.3)); } }
      }
      return clamp(1 - N.k * (1 - clamp(lit, 0, 1)), 0, 1);
    }
    window.H2Stage.DARK = {
      cfg: cfgOf, litAt, lights: lightsD, level: levelD,
      summary(S) { const C = cfgOf(S); if (!C) return null; return { k: C.k ?? 0.9, beams: S.objs.filter((ob) => ob.o.type === "light_beam").map((ob) => ob.o.follow || ob.o.id || "beam"), pools: (C.pools || []).length, auto: C.auto !== false, warn: S._dkwarn || [] }; },
    };
  }
