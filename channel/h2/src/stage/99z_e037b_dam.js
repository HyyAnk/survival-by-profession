  // ================================================================ H2-E037 ENGINE PASS B · 3. THE DAM: the arc flash, cables, hum, logbook (stage, 2026-11-29)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E037 pass B items". Opt-in by name only (no motion level): NEW object types `arc_flash`,
  // `ground_cables`, `yard_hum`, `logbook_open`, NEW key `dead_sea.die`. A shot that names none of them draws exactly as before.
  //   OBJ arc_flash { x, y (the source: the middle of the switchyard on the plate), at, size? (px, 420: the sun's core at its peak), hold?
  //     (s, 0.4: the frame stays white), fade? (s, 2.4: the white drains away), whiteout? (true: the whole frame goes white; false = only the
  //     sun + its bloom: a far view), window?: [[x, y] ×4] (seen through this glass from inside: the glass flares first, the room is washed
  //     white, then the glass rattles), shake?: px (16; false = none — a world event: shake allowed), rattle? (true with `window`), pre? (s,
  //     0.25: a blue-white crackle at the source before the bang), fires?: [[x, y, size?(px, 140)], …] (they catch at at + 0.5 and burn: OBJ
  //     fire + a black smoke column each), afterimage? (true: a dark violet blot at the source while the eyes clear), glow? (true: a low
  //     orange glow over the yard after) } — "the whole yard turns into one white sun, and the boom shakes the glass". Pair the dead in the
  //     yard with crowd `kill: { at, dur: 0.2, n: 999, style: "shock" }` and/or `dead_sea { die: at }`; then `plate_fade` to a burnt twin.
  //   OBJ ground_cables { cables: [{ from: [x, y], to: [x, y], sag? (px, 0.12 × span), at? (clamped on at: before it the loose end is in the
  //     hand of `by`), by?: { actor, hand? (1), from? (t: picked up) } }], w? (px, 6), color? ("#1b1c1e"), clamp? ("#b8742f"), fault?: t (the
  //     arc: the cables flash white-hot and are gone in sparks), z? } — thick grounding cables hung between the yard's steel frames.
  //   OBJ yard_hum { points: [[x, y, r?], …] (transformers / bushings), at?, until?, k? (0.55), color? ("#9fd8ff"), pulse? (s, 1.1),
  //     crackle? (true: tiny arcs now and then) } — the switchyard humming at nine: a cold glow on each transformer.
  //   OBJ logbook_open { quad: [tl, tr, br, bl] (the open book on the desk, both pages), cover? ("#2c3e63"), left?: { text, write?, done?,
  //     hand?: "adult" | "child" ("child": big careful capitals), size? }, right?: { … }, front?, z? } — the dam logbook lying open: cover,
  //     two ruled pages, the spine; the pages' words are OBJ `writing` (made by this object, so `write: [t0, t1]` writes them on).
  //   dead_sea { …, die: t } — every head folds into a lump at t (a far packed yard killed by the flash).
  {
    const f1d = (v) => (Math.round(v * 10) / 10).toString(), f3d = (v) => (Math.round(v * 1000) / 1000).toString();
    const hidD = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const guardD = (k) => { if (OBJ[k]) throw new Error("H2 stage: E037B object name taken: " + k); };
    const smD = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const rndD = (s) => (hash(String(s)) % 100003) / 100003;
    const E037B = (window.H2Stage.E037B = window.H2Stage.E037B || {}), EVB = E037B._ev || (E037B._ev = []);
    const sidD = (id) => String(id).replace(/[^a-zA-Z0-9_-]/g, "");
    const polyDd = (q) => "M" + q.map((p) => f1d(p[0]) + "," + f1d(p[1])).join("L") + "Z";

    // ---------------------------------------------------------------- 1. arc_flash
    // the light level of the flash at t: 0..1 (white), with the pre-crackle and the long tail
    function flashK(o, t) {
      const a = o.at ?? 1, h = o.hold ?? 0.4, f = o.fade ?? 2.4, u = t - a;
      if (u < 0) return 0;
      if (u < 0.05) return u / 0.05;
      if (u < h) return 1;
      const v = (u - h) / f; return v >= 1 ? 0 : Math.pow(1 - v, 2.2);
    }
    guardD("arc_flash");
    OBJ.arc_flash = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidD(id) + "af" }, defs = el("defs", {}, E.G), sz = o.size ?? 420;
        const rg = el("radialGradient", { id: E.id + "s" }, defs);
        [[0, "#ffffff", 1], [0.25, "#ffffff", 1], [0.45, "#eaf6ff", 0.85], [0.7, "#bfe3ff", 0.4], [1, "#9fd0ff", 0]].forEach(([u, c, a]) => el("stop", { offset: u, "stop-color": c, "stop-opacity": a }, rg));
        const wg = el("radialGradient", { id: E.id + "w" }, defs);
        [[0, "#ffb050", 0.5], [0.6, "#ff7a2a", 0.18], [1, "#ff6a1a", 0]].forEach(([u, c, a]) => el("stop", { offset: u, "stop-color": c, "stop-opacity": a }, wg));
        E.warm = el("ellipse", { cx: o.x, cy: o.y, rx: sz * 2.2, ry: sz * 0.9, fill: `url(#${E.id}w)`, opacity: 0 }, E.G);
        E.after = el("ellipse", { cx: o.x, cy: o.y, rx: sz * 0.32, ry: sz * 0.24, fill: "#3a2250", opacity: 0 }, E.G);
        E.sun = el("circle", { cx: o.x, cy: o.y, r: sz, fill: `url(#${E.id}s)`, opacity: 0 }, E.G);
        E.streak = el("ellipse", { cx: o.x, cy: o.y, rx: sz * 2.6, ry: sz * 0.05, fill: `url(#${E.id}s)`, opacity: 0 }, E.G);
        E.arc = el("path", { fill: "none", stroke: "#e8f8ff", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0 }, E.G);
        E.arcG = el("circle", { cx: o.x, cy: o.y, r: 60, fill: `url(#${E.id}s)`, opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = o.at ?? 1, k = flashK(o, t), sz = o.size ?? 420, pre = o.pre ?? 0.25, u = t - a;
        // the crackle before: jagged blue-white arcs at the source
        if (u >= -pre && u < 0.05) { const r = (j) => rndD("af" + Math.floor(t * 30) + ":" + j); let d = ""; for (let b = 0; b < 4; b++) { let x = o.x, y = o.y; d += `M${f1d(x)},${f1d(y)}`; for (let i = 0; i < 6; i++) { x += (r(b * 9 + i) - 0.5) * 70; y += (r(b * 9 + i + 50) - 0.6) * 40; d += `L${f1d(x)},${f1d(y)}`; } } E.arc.setAttribute("d", d); E.arc.setAttribute("opacity", 0.95); E.arcG.setAttribute("r", f1d(60 + 120 * clamp((u + pre) / pre, 0, 1))); E.arcG.setAttribute("opacity", 0.9); }
        else { E.arc.setAttribute("opacity", 0); E.arcG.setAttribute("opacity", 0); }
        const grow = u < 0 ? 0 : u < 0.08 ? 0.3 + 0.7 * (u / 0.08) : 1 + 0.25 * Math.min(1, u);
        E.sun.setAttribute("r", f1d(sz * grow)); E.sun.setAttribute("opacity", f3d(k));
        E.streak.setAttribute("rx", f1d(sz * 2.6 * grow)); E.streak.setAttribute("opacity", f3d(Math.pow(k, 3)));
        const ga = o.glow === false ? 0 : u < 0.3 ? 0 : clamp((u - 0.3) / 1.2, 0, 1) * (0.55 + 0.1 * Math.sin(t * 5));
        E.warm.setAttribute("opacity", f3d(ga));
        const af = o.afterimage === false ? 0 : u < (o.hold ?? 0.4) ? 0 : clamp(1 - (u - (o.hold ?? 0.4)) / ((o.fade ?? 2.4) + 1.6), 0, 1) * 0.4;
        E.after.setAttribute("opacity", f3d(af));
      },
      light29(o, t) { const k = flashK(o, t), u = t - (o.at ?? 1); const L = []; if (k > 0.01) L.push({ x: o.x, y: o.y, c: "#eef8ff", r: 2400, k: 1.6 * k }); if (u > 0.3 && o.glow !== false) L.push({ x: o.x, y: o.y, c: "#ff9a4a", r: 1400, k: 0.6 }); return L; },
    };
    // the frame-fixed white (+ the window): a companion object made at mount
    guardD("__af37_hud");
    OBJ.__af37_hud = {
      make(g, o) {
        const S = o._stage; o.hud = true; if (S && S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ }
        const E = { G: el("g", {}, g) };
        E.white = el("rect", { x: -40, y: -40, width: 2000, height: 1160, fill: "#ffffff", opacity: 0 }, E.G);
        E.tint = el("rect", { x: -40, y: -40, width: 2000, height: 1160, fill: "#cfe8ff", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on) {
        const F = o._af; E.G.setAttribute("opacity", on && F ? 1 : 0); if (!on || !F) return;
        const k = flashK(F, t), u = t - (F.at ?? 1);
        const win = Array.isArray(F.window) && F.window.length >= 3;
        const wk = F.whiteout === false ? 0 : win ? Math.min(1, k * 0.92) : k;
        E.white.setAttribute("opacity", f3d(wk));
        E.tint.setAttribute("opacity", f3d(u > 0 && k > 0 && k < 1 ? 0.25 * k * (1 - k) * 4 : 0));
      },
    };
    // the window's own flare + rattle drawn in stage space (moves with the camera like the painted glass)
    guardD("__af37_win");
    OBJ.__af37_win = {
      make(g, o) { const S = o._stage; if (S && S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ } const E = { G: el("g", {}, g) }; E.glass = el("path", { fill: "#ffffff", opacity: 0 }, E.G); E.lines = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.G); return E; },
      draw(E, o, t, on) {
        const F = o._af; E.G.setAttribute("opacity", on && F ? 1 : 0); if (!on || !F) return;
        const q = F.window, k = flashK(F, t), u = t - (F.at ?? 1), pre = clamp((u + 0.08) / 0.08, 0, 1);
        E.glass.setAttribute("d", polyDd(q)); E.glass.setAttribute("opacity", f3d(Math.max(k, u > -0.08 && u < 0.05 ? pre : 0)));
        // the rattle: thin bright lines shivering along the glass for ~1.6 s after the boom (0.2 s after the flash)
        const r0 = u - 0.2; if (F.rattle !== false && r0 > 0 && r0 < 1.8) {
          const amp = 3.2 * (1 - r0 / 1.8), j = Math.sin(t * 90) * amp; let d = "";
          for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; d += `M${f1d(a[0] + j)},${f1d(a[1] - j * 0.5)}L${f1d(b[0] + j)},${f1d(b[1] - j * 0.5)}`; }
          for (const v of [0.33, 0.66]) { const a = [lerp(q[0][0], q[1][0], v), lerp(q[0][1], q[1][1], v)], b = [lerp(q[3][0], q[2][0], v), lerp(q[3][1], q[2][1], v)]; d += `M${f1d(a[0] - j)},${f1d(a[1])}L${f1d(b[0] - j)},${f1d(b[1])}`; }
          E.lines.setAttribute("d", d); E.lines.setAttribute("opacity", f3d(0.55 * (1 - r0 / 1.8)));
        } else E.lines.setAttribute("opacity", 0);
      },
    };
    HOOKS.onMount("e037b_flash", {
      pre(S) {
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "arc_flash" || o._af37) continue; hidD(o, "_af37", true);
          const at = o.at ?? 1;
          const mk = (type, extra) => { const q = { type, ...extra, _stage: S }; hidD(q, "_af", o); const g = el("g", {}, S.front); S.objs.push({ o: q, g, E: OBJ[type].make(g, q, (S.shot.id || "s") + type + S.objs.length), sortable: false }); return q; };
          if (o.whiteout !== false) mk("__af37_hud", {});
          if (Array.isArray(o.window) && o.window.length >= 3) mk("__af37_win", {});
          for (const [i, f] of (o.fires || []).entries()) {
            const sz = f[2] ?? 140, fo = { type: "fire", x: f[0], y: f[1], w: sz, h: sz * 1.25, at: at + 0.5 + 0.15 * i, grow: 1.2, _stage: S };
            const g = el("g", {}, S.back); S.objs.push({ o: fo, g, E: OBJ.fire.make(g, fo, (S.shot.id || "s") + "aff" + i), sortable: false });
            if (o.smoke !== false) { const so = { type: "smoke", x: f[0], y: f[1] - sz * 0.6, w: sz * 0.8, h: sz * 4, drift: 120, at: at + 0.9 + 0.15 * i, color: "#2a2a2e", _stage: S }; const g2 = el("g", {}, S.back); S.objs.push({ o: so, g: g2, E: OBJ.smoke.make(g2, so, (S.shot.id || "s") + "afs" + i), sortable: false }); }
          }
        }
        // dead_sea { die }: a phantom surge (no veins, no sheet) that reaches every head at once
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "dead_sea" || o.die == null || o.shock) continue;
          const id = "__die37_" + S.objs.length, so = { type: "water_surge", id, from: [960, 540], area: [[-4000, -4000], [6000, -4000], [6000, 6000], [-4000, 6000]], at: o.die, speed: 1e7, veins: 0, sheet: 0, dur: 0.1, _stage: S };
          const g = el("g", {}, S.back); S.objs.push({ o: so, g, E: OBJ.water_surge.make(g, so, id), sortable: false }); hidD(o, "shock", id); if (o.water == null) hidD(o, "water", false);
        }
      },
    });
    HOOKS.onCam("e037b_flash", (S, C, c, t) => {
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "arc_flash" || o.shake === false) continue;
        const u = t - (o.at ?? 1) - 0.12, d = 1.6; if (u < 0 || u > d) continue;
        const amp = (typeof o.shake === "number" ? o.shake : 16) * Math.pow(1 - u / d, 1.6); c.x += Math.sin(t * 71) * amp; c.y += Math.cos(t * 53) * amp * 0.7;
      }
    }, 60);

    // ---------------------------------------------------------------- 2. ground_cables
    guardD("ground_cables");
    const handOf = (S, by, t) => { const A = by && S && S.actors[by.actor]; if (!A || !A.handPx || !A.cur || A.cur.hidden) return null; return A.handPx[by.hand ?? 1]; };
    OBJ.ground_cables = {
      make(g, o) {
        const E = { G: el("g", {}, g), C: [] };
        for (let i = 0; i < (o.cables || []).length; i++) E.C.push({ ink: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G), p: el("path", { fill: "none", stroke: o.color || "#1b1c1e", "stroke-linecap": "round" }, E.G), hot: el("path", { fill: "none", stroke: "#fff4d0", "stroke-linecap": "round", opacity: 0 }, E.G), cl: [0, 1].map(() => el("path", { fill: o.clamp || "#b8742f", stroke: INK, "stroke-linejoin": "round" }, E.G)) });
        E.sp = el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const w = o.w ?? 6, fa = o.fault, fu = fa != null ? t - fa : -1, gone = fu > 0.32;
        let sd = "";
        (o.cables || []).forEach((cb, i) => {
          const q = E.C[i]; if (!q) return;
          let a = cb.from, b = cb.to, show = true;
          if (cb.at != null && t < cb.at) { const h = cb.by && t >= (cb.by.from ?? -1e9) ? handOf(S, cb.by, t) : null; if (h) b = h; else show = false; }
          if (!show || gone || !a || !b) { for (const e of [q.ink, q.p, q.hot, ...q.cl]) e.setAttribute("opacity", 0); return; }
          const span = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = cb.sag ?? Math.max(10, span * 0.12), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag], c = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2];
          const d = `M${f1d(a[0])},${f1d(a[1])}Q${f1d(c[0])},${f1d(c[1])} ${f1d(b[0])},${f1d(b[1])}`;
          for (const e of [q.ink, q.p, q.hot]) e.setAttribute("d", d);
          q.ink.setAttribute("stroke-width", f1d(w + 2.4)); q.p.setAttribute("stroke-width", f1d(w)); q.ink.setAttribute("opacity", 1); q.p.setAttribute("opacity", 1);
          q.hot.setAttribute("stroke-width", f1d(w * 1.8)); q.hot.setAttribute("opacity", fu >= 0 ? f3d(1 - fu / 0.32) : 0);
          [a, b].forEach((p, j) => { const dir = j ? Math.atan2(b[1] - c[1], b[0] - c[0]) : Math.atan2(a[1] - c[1], a[0] - c[0]), k = w / 6, cs = Math.cos(dir), sn = Math.sin(dir), P = (x, y) => [p[0] + (x * cs - y * sn) * k, p[1] + (x * sn + y * cs) * k];
            const pts = [P(-6, -5), P(4, -6), P(7, -2), P(7, 2), P(4, 6), P(-6, 5)]; q.cl[j].setAttribute("d", polyDd(pts)); q.cl[j].setAttribute("stroke-width", f1d(Math.max(0.6, k))); q.cl[j].setAttribute("opacity", cb.at != null && t < cb.at && j === 1 ? 0.95 : 1); });
          if (fu >= 0 && fu < 0.6) for (const p of [a, m, b]) { const r = (j) => rndD("gc" + i + Math.floor(t * 24) + ":" + j); for (let j = 0; j < 5; j++) { const an = r(j) * 6.283, L = w * (3 + 8 * r(j + 9)) * (1 - fu); sd += `M${f1d(p[0])},${f1d(p[1])}L${f1d(p[0] + Math.cos(an) * L)},${f1d(p[1] + Math.sin(an) * L)}`; } }
        });
        E.sp.setAttribute("d", sd); E.sp.setAttribute("opacity", sd ? 1 : 0);
      },
    };

    // ---------------------------------------------------------------- 3. yard_hum
    guardD("yard_hum");
    const humK = (o, t, i) => { if (o.at != null && t < o.at) return 0; if (o.until != null && t >= o.until) return 0; const ramp = o.at != null ? smD((t - o.at) / 0.8) : 1, P = o.pulse ?? 1.1; return ramp * (o.k ?? 0.55) * (0.78 + 0.22 * Math.sin((t / P) * 6.283 + i * 1.3)) * (0.94 + 0.06 * Math.sin(t * 120 + i)); };
    OBJ.yard_hum = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidD(id) + "yh", P: [] }, defs = el("defs", {}, E.G), col = o.color || "#9fd8ff", rg = el("radialGradient", { id: E.id + "g" }, defs);
        [[0, 0.85], [0.35, 0.4], [1, 0]].forEach(([u, a]) => el("stop", { offset: u, "stop-color": col, "stop-opacity": a }, rg));
        for (const p of o.points || []) E.P.push({ p, e: el("ellipse", { cx: p[0], cy: p[1], rx: p[2] ?? 70, ry: (p[2] ?? 70) * 0.75, fill: `url(#${E.id}g)`, opacity: 0 }, E.G) });
        E.arc = el("path", { fill: "none", stroke: "#eaf8ff", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        let d = "";
        E.P.forEach((q, i) => { const k = humK(o, t, i); q.e.setAttribute("opacity", f3d(k)); if (o.crackle !== false && k > 0.1) { const n = Math.floor(t * 9 + i * 3.7); if (rndD("yh" + i + ":" + n) < 0.12) { const r = (j) => rndD("yha" + i + n + ":" + j), R = (q.p[2] ?? 70) * 0.5; let x = q.p[0] + (r(1) - 0.5) * R, y = q.p[1] - R * 0.6; d += `M${f1d(x)},${f1d(y)}`; for (let j = 0; j < 4; j++) { x += (r(j + 3) - 0.5) * R * 0.5; y += (r(j + 9) - 0.3) * R * 0.3; d += `L${f1d(x)},${f1d(y)}`; } } } });
        E.arc.setAttribute("d", d); E.arc.setAttribute("opacity", d ? 0.9 : 0);
      },
      light29(o, t) { return (o.points || []).map((p, i) => ({ x: p[0], y: p[1], c: o.color || "#9fd8ff", r: (p[2] ?? 70) * 4, k: humK(o, t, i) })).filter((L) => L.k > 0.05).slice(0, 8); },
    };

    // ---------------------------------------------------------------- 4. logbook_open
    guardD("logbook_open");
    const lerpP = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const bil = (Q, u, v) => lerpP(lerpP(Q[0], Q[1], u), lerpP(Q[3], Q[2], u), v); // Q = [tl, tr, br, bl]
    function pagesOf(o) { const Q = o.quad, L = [bil(Q, 0.02, 0.04), bil(Q, 0.48, 0.02), bil(Q, 0.48, 0.97), bil(Q, 0.02, 0.96)], R = [bil(Q, 0.52, 0.02), bil(Q, 0.98, 0.04), bil(Q, 0.98, 0.96), bil(Q, 0.52, 0.97)]; return { L, R }; }
    OBJ.logbook_open = {
      make(g, o) {
        const E = { G: el("g", {}, g) }, Q = o.quad; if (!Array.isArray(Q) || Q.length < 4) return E;
        const S = o._stage; if (o.front && S && S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ }
        const cv = [bil(Q, -0.03, -0.05), bil(Q, 1.03, -0.05), bil(Q, 1.03, 1.06), bil(Q, -0.03, 1.06)], sw = Math.max(0.8, Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) / 260);
        el("path", { d: polyDd(cv.map((p) => [p[0] + 6 * sw, p[1] + 7 * sw])), fill: "#000", opacity: 0.25 }, E.G);
        el("path", { d: polyDd(cv), fill: o.cover || "#2c3e63", stroke: INK, "stroke-width": f1d(1.6 * sw), "stroke-linejoin": "round" }, E.G);
        const { L, R } = pagesOf(o);
        for (const P of [L, R]) {
          el("path", { d: polyDd(P), fill: "#f1ead6", stroke: INK, "stroke-width": f1d(1.1 * sw), "stroke-linejoin": "round" }, E.G);
          let d = ""; for (let i = 1; i < 14; i++) { const v = 0.1 + (i / 14) * 0.86, a = lerpP(P[0], P[3], v), b = lerpP(P[1], P[2], v); d += `M${f1d(a[0])},${f1d(a[1])}L${f1d(b[0])},${f1d(b[1])}`; }
          el("path", { d, stroke: "#9fb8d0", "stroke-width": f1d(0.6 * sw), opacity: 0.7 }, E.G);
        }
        // the spine: a soft shadow down the gutter + the page edges stacked under the outer sides
        const g0 = bil(Q, 0.5, 0.0), g1 = bil(Q, 0.5, 1.0);
        el("path", { d: `M${f1d(g0[0])},${f1d(g0[1])}L${f1d(g1[0])},${f1d(g1[1])}`, stroke: "#5a4a32", "stroke-width": f1d(5 * sw), opacity: 0.35, "stroke-linecap": "round" }, E.G);
        el("path", { d: `M${f1d(g0[0])},${f1d(g0[1])}L${f1d(g1[0])},${f1d(g1[1])}`, stroke: INK, "stroke-width": f1d(1 * sw) }, E.G);
        for (const [P, s] of [[L, 0], [R, 1]]) { const a = s ? P[1] : P[0], b = s ? P[2] : P[3]; for (let k = 1; k <= 3; k++) el("path", { d: `M${f1d(a[0] + (s ? 1 : -1) * k * 1.6 * sw)},${f1d(a[1] + k * 1.2 * sw)}L${f1d(b[0] + (s ? 1 : -1) * k * 1.6 * sw)},${f1d(b[1] + k * 1.2 * sw)}`, stroke: "#c9bfa4", "stroke-width": f1d(0.9 * sw) }, E.G); }
        return E;
      },
      draw(E, o, t, on) { E.G.setAttribute("opacity", on ? 1 : 0); },
    };
    HOOKS.onMount("e037b_logbook", {
      pre(S) {
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "logbook_open" || o._lb37 || !Array.isArray(o.quad)) continue; hidD(o, "_lb37", true);
          const P = pagesOf(o);
          for (const [side, Q] of [["left", P.L], ["right", P.R]]) {
            const W = o[side]; if (!W || !W.text) continue;
            const child = W.hand === "child", inset = (A, B, C, D) => [bil([A, B, C, D], 0.08, 0.1), bil([A, B, C, D], 0.94, 0.1), bil([A, B, C, D], 0.94, 0.95), bil([A, B, C, D], 0.08, 0.95)];
            const wo = { type: "writing", surface: "paper", bg: false, shadow: false, ruled: false, text: W.text, quad: inset(...Q), tool: "pen", ink: W.ink || (child ? "#22314f" : "#1d2430"), jitter: W.jitter ?? (child ? 1.25 : 0.35), slant: W.slant ?? (child ? -3 : 6), lead: child ? 1.45 : 1.55, done: W.done ?? (W.write == null), at: o.at, front: o.front, z: o.z, _stage: S };
            if (W.write != null) wo.write = W.write; if (W.size != null) wo.size = W.size; if (W.writer) wo.writer = W.writer;
            const g = el("g", {}, o.front ? S.front : S.back); S.objs.push({ o: wo, g, E: OBJ.writing.make(g, wo, (S.shot.id || "s") + "lb" + side), sortable: false });
          }
        }
      },
    });

    // ---------------------------------------------------------------- foley events
    EVB.push((S) => {
      const out = [];
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "arc_flash") { const a = o.at ?? 1; out.push({ T: a - (o.pre ?? 0.25), g: "arc-crackle", x: o.x, vol: 0.8, why: "arc crackles", key: `af37c_${Math.round(a * 100)}` }, { T: a, g: "arc-flash-boom", x: o.x, vol: 1, why: "arc flash", key: `af37b_${Math.round(a * 100)}` }); if (Array.isArray(o.window) && o.rattle !== false) out.push({ T: a + 0.2, g: "glass-rattle", x: o.x, vol: 0.8, why: "glass rattles", key: `af37g_${Math.round(a * 100)}` }); if ((o.fires || []).length) out.push({ T: a + 0.5, g: "fire-roar", x: o.x, vol: 0.8, why: "the yard catches fire", key: `af37f_${Math.round(a * 100)}` }); }
        else if (o.type === "yard_hum") { const a = o.at ?? 0; out.push({ T: Math.max(0, a), g: "yard-hum", x: (o.points && o.points[0] && o.points[0][0]) || 960, vol: 0.55, why: "switchyard hums", key: `yh37_${Math.round(a * 100)}` }); }
        else if (o.type === "ground_cables") { for (const [i, cb] of (o.cables || []).entries()) if (cb.at != null) out.push({ T: cb.at, g: "clamp-on", x: cb.to ? cb.to[0] : 960, vol: 0.6, why: "cable clamped", key: `gc37_${i}_${Math.round(cb.at * 100)}` }); }
        else if (o.type === "power_line" && o.fallen && o.fallen.live != null) { const L = o.fallen.live === true ? [[0, 1e9]] : o.fallen.live; for (const [a] of L) out.push({ T: Math.max(0, a), g: "arc-crackle", x: o.fallen.ground[o.fallen.ground.length - 1][0], vol: 0.6, why: "live line crackles", key: `pl37_${Math.round(a * 100)}` }); }
        else if ((o.type === "code_light" || o.type === "power_line") && (o.code || o.lit)) { const C = typeof o.code === "string" ? { code: o.code, at: o.at } : o.code; const a = C ? C.at ?? 0 : 0; out.push({ T: Math.max(0, a), g: "lamp-buzz", x: o.x ?? 960, vol: 0.4, why: "streetlights buzz on", key: `cl37_${Math.round(a * 100)}_${o.id || ""}` }); }
      }
      return out;
    });
  }
  // ---- H2-E037 engine pass B · 3. the dam END
