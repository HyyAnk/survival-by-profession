  // ================================================================ H2-E043 ENGINE PASS B · 3 · SMALL ITEMS (stage, 2026-12-04, no motion level)
  // Guides: pipeline/h2/guide/boats.md "compass_view", set-pieces.md "fall_through wood", climbing.md "slide". OPT-IN: new object types / keys.
  //   OBJ compass_view { at?, until?, bearing: deg | [[t, deg]…], target?: [x, y] (frame px: the light on the horizon, the lubber line under
  //     it), flash?: period s | true (4) | false, swing? (deg 3: the card settles after every new reading), scale? (px per degree 22), band?
  //     ([y0, y1] the card band, [610, 880]), r? (the eyepiece radius 500), color? ("#eaf6e4"), lubber? ("#ff7a3c") }
  //     — the hand-bearing compass seen through its prism: the round eyepiece over the picture, the floating card with every degree ticked
  //       and every ten numbered, the lubber line, the reading swinging and settling (270 at midnight … 274). Frame-fixed (like nvg_view).
  //   step fall_through `{ wood: true | { … } }` — `{ t, fall_through: { wood: true, depth? (px: down to the landing), dur?, dx?, land?
  //     ("sit_treat47"), hurt?: "leg_r" | { at, by } (motion ≥ 47), ground?, hole?: false | { w }, crack? (true), cut? (false) } }` — a rotten
  //     tread gives way: a crack, it breaks (splinters + dust + a jagged hole with broken plank ends), the figure drops to the landing below
  //     and stays there (land pose, clutching the ankle). The glass / skylight fall_through is unchanged.
  //   OBJ wood_break { x, y (the tread's top at the break), w?, at, crack? (true), hole? (true), th? (tread thickness px), color? } — the same
  //     break on its own (a plank / a tread / a floorboard).
  {
    const E43 = (window.H2Stage && window.H2Stage.E043B) || {};
    if (window.H2Stage) window.H2Stage.E043B = E43;
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const rnd = (s) => (hash(String(s)) % 100003) / 100003;
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const circ = (c, rx, ry) => `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry ?? rx)} 0 1,0 ${f1(-2 * rx)},0 Z`;
    const P = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const pool = (E, key, g, list) => { const A = E[key] || (E[key] = []); for (let i = 0; i < list.length; i++) { const q = list[i], e = A[i] || (A[i] = P(g, {})); e.setAttribute("d", q.d); e.setAttribute("fill", q.fill || "none"); e.setAttribute("stroke", q.stroke || "none"); e.setAttribute("stroke-width", f1(q.sw ?? 0)); e.setAttribute("opacity", f3(q.op ?? 1)); } for (let i = list.length; i < A.length; i++) A[i].setAttribute("opacity", 0); };
    const INK = "#141414";
    let UID = 0;

    // ================================================================ compass_view
    // the reading at t: each new key swings in like a damped card (overshoot, settle) + a little hand drift
    function bearingAt(o, t) {
      const K = typeof o.bearing === "number" ? [[o.at ?? 0, o.bearing]] : Array.isArray(o.bearing) && o.bearing.length ? o.bearing : [[0, 0]];
      const sw = o.swing ?? 3; let i = 0; while (i + 1 < K.length && t >= K[i + 1][0]) i++;
      const v = K[i][1], prev = i > 0 ? K[i - 1][1] : v + sw, w = Math.max(0, t - Math.max(K[i][0], o.at ?? 0));
      return v + (prev - v) * Math.exp(-2.6 * w) * Math.cos(5.2 * w) + 0.32 * Math.sin(t * 1.7) + 0.18 * Math.sin(t * 3.1 + 1);
    }
    E43.bearingAt = bearingAt;
    OBJ.compass_view = {
      make(g, o) {
        const S = o._stage, host = S && S.cam && S.cam.parentNode, E = { S, id: "e43cv" + ++UID };
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const defs = el("defs", {}, svg), R = o.r ?? 500, cx = 960, cy = 540, band = o.band || [610, 880];
        const mf = el("filter", { id: E.id + "b", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: 22 }, mf);
        const mask = el("mask", { id: E.id + "m", maskUnits: "userSpaceOnUse", x: -50, y: -50, width: 2020, height: 1180 }, defs);
        el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#fff" }, mask); el("circle", { cx, cy, r: R, fill: "#000", filter: `url(#${E.id}b)` }, mask);
        const cp = el("clipPath", { id: E.id + "c", clipPathUnits: "userSpaceOnUse" }, defs); el("circle", { cx, cy, r: R - 6 }, cp);
        E.root = el("g", { opacity: 0 }, svg);
        // the flash of the light on the horizon (under the eyepiece)
        E.fl = el("g", {}, E.root); E.flG = el("circle", { r: 34, fill: "#fff1b8", opacity: 0 }, E.fl); E.flC = el("circle", { r: 7, fill: "#ffffff", opacity: 0 }, E.fl);
        // the card band inside the eyepiece
        E.card = el("g", { "clip-path": `url(#${E.id}c)` }, E.root);
        el("path", { d: `M${cx - R},${band[0] + 26} Q${cx},${band[0] - 24} ${cx + R},${band[0] + 26} L${cx + R},${band[1]} L${cx - R},${band[1]} Z`, fill: "#0b1312", opacity: 0.86 }, E.card);
        el("path", { d: `M${cx - R},${band[0] + 26} Q${cx},${band[0] - 24} ${cx + R},${band[0] + 26}`, fill: "none", stroke: "#3c5a52", "stroke-width": 3, opacity: 0.9 }, E.card);
        E.ticks = P(E.card, { stroke: o.color || "#eaf6e4", "stroke-width": 3 }); E.ticks2 = P(E.card, { stroke: o.color || "#eaf6e4", "stroke-width": 5 });
        E.nums = []; for (let i = 0; i < 7; i++) { const tx = el("text", { x: 0, y: band[0] + 150, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": 72, fill: o.color || "#eaf6e4", stroke: "#0b1312", "stroke-width": 8, "paint-order": "stroke", "text-anchor": "middle", opacity: 0 }, E.card); tx.textContent = ""; E.nums.push(tx); }
        // the lubber line (fixed) + the sight above it
        const lc = o.lubber || "#ff7a3c";
        E.lub = el("g", {}, E.root);
        el("path", { d: `M${cx},${band[0] - 40} L${cx},${band[1] - 6}`, stroke: INK, "stroke-width": 9, fill: "none" }, E.lub); el("path", { d: `M${cx},${band[0] - 40} L${cx},${band[1] - 6}`, stroke: lc, "stroke-width": 4.5, fill: "none" }, E.lub);
        el("path", { d: `M${cx - 16},${band[0] - 62} L${cx + 16},${band[0] - 62} L${cx},${band[0] - 36} Z`, fill: lc, stroke: INK, "stroke-width": 3 }, E.lub);
        el("path", { d: `M${cx},${cy - R + 40} L${cx},${band[0] - 90}`, stroke: lc, "stroke-width": 2, opacity: 0.55, fill: "none" }, E.lub);
        // the eyepiece: black outside the round view, a dark rim
        el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#030505", mask: `url(#${E.id}m)` }, E.root);
        el("circle", { cx, cy, r: R + 4, fill: "none", stroke: "#1b2220", "stroke-width": 16, opacity: 0.9 }, E.root);
        E.svg = svg; E.cx = cx; E.band = band; E.R = R;
        return E;
      },
      draw(E, o, t, on) {
        const a = on ? sm((t - (o.at ?? 0)) / 0.2) * (o.until != null ? sm((o.until - t) / 0.2) : 1) : 0;
        E.root.setAttribute("opacity", f3(a)); if (a <= 0) return;
        const b = bearingAt(o, t), px = o.scale ?? 22, cx = E.cx, y0 = E.band[0], R = E.R, X = (d) => cx + R * 1.05 * Math.sin(((d - b) * px) / (R * 1.05));
        let d1 = "", d2 = ""; const lo = Math.floor(b - R / px) - 1, hi = Math.ceil(b + R / px) + 1;
        for (let d = lo; d <= hi; d++) { const x = X(d), top = y0 + 26 - 50 * (1 - Math.pow((x - cx) / R, 2)) * 0.5 + 14; if (d % 10 === 0) d2 += `M${f1(x)},${f1(top)} v42 `; else d1 += `M${f1(x)},${f1(top)} v${d % 5 === 0 ? 28 : 15} `; }
        E.ticks.setAttribute("d", d1 || "M0,0"); E.ticks2.setAttribute("d", d2 || "M0,0");
        let k = 0; for (let d = Math.ceil(lo / 10) * 10; d <= hi && k < E.nums.length; d += 10) { const x = X(d), edge = Math.abs(x - cx) / R, tx = E.nums[k++]; tx.setAttribute("x", f1(x)); tx.setAttribute("opacity", f3(clamp(1.15 - edge * 1.1, 0, 1))); tx.textContent = String(((d % 360) + 360) % 360).padStart(3, "0"); }
        for (; k < E.nums.length; k++) E.nums[k].setAttribute("opacity", 0);
        // the light: flashing at its period
        const T = o.target, per = o.flash === false ? 0 : o.flash === true || o.flash == null ? 4 : o.flash;
        if (T && per > 0) { const ph = ((t % per) + per) % per, on2 = ph < 0.3 ? Math.sin((ph / 0.3) * Math.PI) : 0; for (const c of [E.flG, E.flC]) { c.setAttribute("cx", f1(T[0])); c.setAttribute("cy", f1(T[1])); } E.flG.setAttribute("opacity", f3(0.55 * on2)); E.flC.setAttribute("opacity", f3(on2)); }
        else { E.flG.setAttribute("opacity", 0); E.flC.setAttribute("opacity", 0); }
        const sw = o.sway ?? 4; try { E.root.setAttribute("transform", `translate(${f1(Math.sin(t * 0.9) * sw)},${f1(Math.cos(t * 0.7) * sw * 0.6)})`); } catch (e) { /* */ }
      },
    };

    // ================================================================ wood_break — a rotten tread / plank giving way
    OBJ.wood_break = {
      make(g, o) { const S = o._stage, E = { G: el("g", {}, g) }; E.h = el("g", {}, E.G); E.fr = el("g", {}, S && S.front ? S.front : g); return E; },
      draw(E, o, t, on) {
        const at = o.at ?? 0, w = o.w ?? 60, th = o.th ?? Math.max(4, w * 0.1), col = o.color || "#8a6a48", x = o.x, y = o.y, hl = [], fl = [];
        E.G.setAttribute("opacity", on ? 1 : 0); E.fr.setAttribute("opacity", on ? 1 : 0);
        if (on && o.crack !== false && t >= at - 0.3 && t < at) { let d = `M${f1(x - w * 0.42)},${f1(y + th * 0.4)} `; for (let i = 1; i <= 6; i++) d += `L${f1(x - w * 0.42 + (w * 0.84 * i) / 6)},${f1(y + th * (i % 2 ? 0.15 : 0.7))} `; hl.push({ d, stroke: INK, sw: 1.6, op: sm((t - at + 0.3) / 0.2) }); }
        if (on && t >= at && o.hole !== false) {
          const r = (i) => rnd((o.seed ?? x) + "w" + i), x0 = x - w / 2, x1 = x + w / 2;
          let gap = `M${f1(x0)},${f1(y - 1)} `; for (let i = 1; i < 7; i++) gap += `L${f1(x0 + (w * i) / 7)},${f1(y - 1 + (r(i) - 0.3) * th * 0.8)} `; gap += `L${f1(x1)},${f1(y - 1)} L${f1(x1 - w * 0.06)},${f1(y + th * 1.6)} L${f1(x0 + w * 0.06)},${f1(y + th * 1.6)} Z`;
          hl.push({ d: gap, fill: "#120e0b", stroke: INK, sw: 1.4 });
          // the broken plank ends hanging down (a slow sag after the break)
          const sag = 18 + 16 * sm((t - at) / 0.4);
          for (const [sx, dir] of [[x0, 1], [x1, -1]]) { const a = sag * D2R, L = w * 0.32, ex = sx + dir * Math.cos(a) * L, ey = y + Math.sin(a) * L; let d = `M${f1(sx)},${f1(y)} L${f1(ex)},${f1(ey)} L${f1(ex - dir * 3)},${f1(ey + th * 0.6)} L${f1(ex + dir * 2)},${f1(ey + th * 1.1)} L${f1(sx)},${f1(y + th)} Z`; hl.push({ d, fill: col, stroke: INK, sw: 1.6 }); }
          // splinters thrown and falling, dust
          const v = t - at;
          if (v < 1.6) for (let i = 0; i < 14; i++) { const r1 = r(10 + i), r2 = r(40 + i), vx = (r1 - 0.5) * w * 3.2, vy = -(40 + 120 * r2), px = x + (r2 - 0.5) * w * 0.6 + vx * v, py = y + vy * v + 520 * v * v, a = (r1 * 6 + v * (8 + 10 * r2)), L = 5 + 9 * r2, ca = Math.cos(a), sa = Math.sin(a); if (py > y + w * 3) continue; fl.push({ d: `M${f1(px - ca * L)},${f1(py - sa * L)} L${f1(px + ca * L)},${f1(py + sa * L)}`, stroke: i % 3 ? col : "#c9a77d", sw: 2.4, op: clamp(1.6 - v, 0, 1) }); }
          if (v < 1.8) { const life = clamp(v / 0.08, 0, 1) * clamp(1 - (v - 0.3) / 1.4, 0, 1); for (let i = 0; i < 7; i++) { const r1 = r(70 + i), gr = 1 - Math.exp(-v * 3); fl.push({ d: circ([x + (r1 - 0.5) * w * (1 + gr), y + th - w * 0.3 * gr * r1], w * (0.16 + 0.22 * gr), w * (0.12 + 0.16 * gr)), fill: "#a8957d", op: 0.3 * life }); } }
        }
        pool(E, "h", E.h, hl); pool(E, "f", E.fr, fl);
      },
      point(E, o) { return [o.x, o.y]; },
    };

    // ---- step `stairs { …, from: "here" }` (E041 kit gap "a stair climb can't start mid-flight"): the E041 step walks to the foot (up) /
    // the platform (down) first and draws a figure already ON the flight behind the stairs' side. With `from: "here"` it starts from the
    // tread under the actor: up = from there to the head (its share of the treads × pace), down = straight down to the foot; the figure
    // sorts in front of the flight from the shot's first frame when it starts on it. `test` is not combined with it (plain up).
    function stairsHere(S, A, q) {
      const M = typeof q.stairs === "string" ? { id: q.stairs } : q.stairs, ob = S.objs.find((x) => x.o.type === "mobile_stairs" && x.o.id === (M.id || M.obj));
      if (!ob || typeof E041C === "undefined" || !E041C.msGeo) return null;
      const o = ob.o, t0 = q.t ?? 0, G = E041C.msGeo(o, S, t0), n = G.n, P0 = posBefore(A, t0), F = G.F, Hd = G.H, v = [Hd[0] - F[0], Hd[1] - F[1]], L2 = v[0] * v[0] + v[1] * v[1] || 1;
      const u = clamp(((P0[0] - F[0]) * v[0] + (P0[1] - F[1]) * v[1]) / L2, 0, 1), pace = M.pace ?? 0.36, gait = M.gait || "walk", zc = (o.z ?? F[1]) + 0.7, down = M.dir === "down";
      const { stairs, ...rest } = q, out = []; let t = t0;
      if (Object.keys(rest).length > 1) out.push({ ...rest, t });
      const P = (a, b, w) => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
      out.push({ t, ground: o.id, z: zc });
      if (down) { const d = Math.max(0.3, u * n * pace); out.push({ t, go: { to: [F[0], F[1]], dur: +d.toFixed(3), gait, ground: o.id, ease: "none" } }); t += d; out.push({ t, ground: null, z: null }); }
      else { const d = Math.max(0.3, (1 - u) * n * pace); out.push({ t, go: { to: Hd, dur: +d.toFixed(3), gait, ground: o.id, ease: "none" } }); t += d; out.push({ t, ground: o.id + ":top" }, { t, go: { to: P(G.H, G.T, 0.55), dur: 0.6, gait, ground: o.id + ":top" } }); t += 0.6; }
      for (const th of M.then ? [].concat(M.then) : []) out.push({ ...th, t: t + (th.t ?? 0) });
      // standing on the flight before the step: in front of the stairs' side from the first frame
      const onIt = A.ground === o.id || (u > 0.02 && u < 0.98 && Math.abs((P0[0] - F[0]) * v[1] - (P0[1] - F[1]) * v[0]) / Math.sqrt(L2) < 40);
      if (onIt && !(A.do || []).some((r) => r !== q && r.z !== undefined && (r.t ?? 0) <= t0)) out.push({ t: 0, z: zc, ...(A.ground ? {} : { ground: o.id }) });
      return out;
    }
    HOOKS.onMount("e043b_stairs", {
      pre(S) {
        for (const A of S.list) {
          if (!A || !(A.do || []).some((q) => q && q.stairs && typeof q.stairs === "object" && q.stairs.from === "here")) continue;
          const out = [];
          for (const q of A.do) { if (q && q.stairs && typeof q.stairs === "object" && q.stairs.from === "here") { const r = stairsHere(S, A, q); if (r) { out.push(...r); continue; } } out.push(q); }
          A.do = out.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        }
      },
    });

    // ---- fall_through { wood } → the actor's own steps (the glass fall_through of 80d never sees it) + a wood_break object
    HOOKS.onMount("e043b_small", {
      pre(S) {
        for (const A of S.list) {
          if (!A || !(A.do || []).some((q) => q && q.fall_through && typeof q.fall_through === "object" && q.fall_through.wood)) continue;
          const keep = [], add = [];
          for (const q of A.do) {
            if (!(q && q.fall_through && typeof q.fall_through === "object" && q.fall_through.wood)) { keep.push(q); continue; }
            const { fall_through: R0, ...rest } = q; if (Object.keys(rest).length > 1) keep.push(rest);
            const R = typeof R0.wood === "object" ? { ...R0, ...R0.wood } : R0, t = q.t ?? 0, P0 = posBefore(A, t), x = P0[0], y = P0[1];
            const hs = scaleAt(S.plate, y, x, A.ground) * ((A.spec && A.spec.height) || 1), depth = R.depth ?? hs * 55, pxm = (hs * 100) / 1.8;
            const dur = R.dur ?? clamp(Math.sqrt((2 * depth) / Math.max(1, 9.8 * pxm)), 0.28, 0.8), z = A.spec && A.spec.kind === "zombie";
            const pose = R.pose || (z ? "z_fall" : "jump_air"), land = R.land || (z ? "crouch" : POSE.sit_treat47 ? "sit_treat47" : "sit_floor"), tl = t + 0.08 + dur, to = [x + (R.dx ?? 0), y + depth];
            add.push({ t, pose: "crouch", blend: 0.06 }, { t: t + 0.08, pose, blend: 0.08 }, { t: t + 0.08, go: { to, dur: +dur.toFixed(3), ease: "in", pose, offWalk: true, ...(R.ground !== undefined ? { ground: R.ground } : {}) } }, { t: tl, pose: "land", blend: 0.05 }, { t: tl + 0.16, pose: land, blend: 0.28 });
            if (R.cut) add.push({ t: t + 0.08, sink: { depth: 0, edge: "straight", to: 1.0, dur: dur * 0.9, at: 0 } });
            if (R.hurt) add.push({ t: tl + 0.04, hurt: typeof R.hurt === "string" ? { at: R.hurt, by: "fall" } : { by: "fall", ...R.hurt } });
            const o2 = { type: "wood_break", x, y, w: (R.hole && R.hole.w) || hs * 34, at: t, crack: R.crack !== false, hole: R.hole !== false, seed: hash(A.key || "w") % 997 }; o2._stage = S;
            const g = el("g", {}, S.back || null); S.objs.push({ o: o2, g, E: OBJ.wood_break.make(g, o2), sortable: false });
            (S._e43wood || hid(S, "_e43wood", [])).push({ actor: A.key, t, tl, x, y });
          }
          A.do = [...keep, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        }
      },
    });
  }
