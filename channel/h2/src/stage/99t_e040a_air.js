  // ================================================================ H2-E040 ENGINE PASS A · THE NIGHT DROP + NIGHT VISION (stage, 2026-11-25)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E040 items". Opt-in by name only (no motion level): new object types, a new key on the old
  // parachute (`cut`), a new stage look alias. A shot that names none of them draws exactly as before.
  //   OBJ canopy_pov · OBJ canopy_snag · parachute `cut` · stage `look: "nvg"` (+ `nvg: { … }` = the nvg_view keys)
  {
    const f1 = (v) => (Math.round(v * 10) / 10).toString(), pt = (p) => f1(p[0]) + "," + f1(p[1]);
    const hidA = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const kvA = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
    const winA = (w, t) => (w === true ? true : Array.isArray(w) ? w.some(([a, b]) => t >= a && t < (b ?? 1e9)) : false);
    const smA = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const rndA = (s) => (hash(String(s)) % 100003) / 100003;
    const pathA = (parent, attrs) => el("path", Object.assign({ fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, attrs || {}), parent);
    const INKA = typeof INK !== "undefined" ? INK : "#141414";
    const atA = (S, A, T) => { const prev = CUR; CUR = S; try { const ta = aClock(A, T), st = actorState(A, ta, S.plate), J = actorJoints(A, st, ta, 1), hs = (st.rideS || st.sNow || (A.s || scaleAt(S.plate, st.y)) || 1) * (A.spec.height || 1), f = st.face || 1; return { st, J, hs, f, P: (q) => [st.x + f * q[0] * hs, st.y + q[1] * hs] }; } finally { CUR = prev; } };

    // ---------------------------------------------------------------- canopy_pov — the POV under your own square canopy, falling
    // { type: "canopy_pov", at?, until?, color? ("#2c3136"), cells? (9), sway? (1: the canopy swings a little), bank?: deg | [[t, deg]] (a
    //   turn: the canopy and the risers tilt, the toggle on the inside pulled down), flare?: [[t0, t1]] (both toggles pulled down to the
    //   waist, the leading edge lifts: the landing), hands?: true (gloved fists on the toggles in the bottom corners), glove? ("#2a2d31"),
    //   sleeve? ("#3a3f44" charcoal), rim? ("#ffb46a": the city's glow on the canopy's underside; null = none), lines? ("#c9cdd1"),
//   edge? (px, 120: the leading edge's height at the frame's middle — keep the [WIDE]'s far things under it) }
    // — frame-fixed (drawn in front): the underside of the canopy's front across the top of the frame (cell ribs running up into it,
    // the open cell mouths along its leading edge), the suspension lines fanning down to the four risers, the risers to the shoulders
    // out of frame, the steering lines to the toggles in your fists. Under it: the city plate with a slow `cam` drift (and plate
    // parallax when the plate has a depth map). Bridges blowing far away = small `explosion`s (look45) on the plate.
    OBJ.canopy_pov = {
      make(g, o) {
        const S = o._stage; o.hud = true; if (S && S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ }
        const E = { G: el("g", {}, g) };
        E.lines = pathA(E.G, { stroke: o.lines || "#c9cdd1", "stroke-width": 1.3, opacity: 0.75 });
        E.under = el("path", { fill: o.color || "#2c3136", stroke: INKA, "stroke-width": 3, "stroke-linejoin": "round" }, E.G);
        E.shade = el("path", { fill: "#000", opacity: 0.28, stroke: "none" }, E.G);
        E.rim = el("path", { fill: o.rim === null ? "none" : o.rim || "#ffb46a", opacity: 0.16, stroke: "none" }, E.G);
        E.ribs = pathA(E.G, { stroke: INKA, "stroke-width": 1.6, opacity: 0.8 });
        E.mouths = el("path", { fill: "#121417", stroke: INKA, "stroke-width": 1.4 }, E.G);
        E.risers = pathA(E.G, { stroke: "#2b2f33", "stroke-width": 9 }); E.risers2 = pathA(E.G, { stroke: "#4a5056", "stroke-width": 5 });
        E.toggles = pathA(E.G, { stroke: o.lines || "#c9cdd1", "stroke-width": 2 });
        E.arms = [0, 1].map(() => ({ sl: pathA(E.G, { stroke: INKA, "stroke-width": 34 }), sl2: pathA(E.G, { stroke: o.sleeve || "#3a3f44", "stroke-width": 28 }), fist: el("circle", { fill: o.glove || "#2a2d31", stroke: INKA, "stroke-width": 3 }, E.G), tog: el("rect", { fill: "#d9772b", stroke: INKA, "stroke-width": 2, rx: 4 }, E.G) }));
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const n = o.cells ?? 9, sw = (o.sway ?? 1), bank = kvA(o.bank, t, 0) + sw * (2.2 * Math.sin(t * 0.9) + 1.1 * Math.sin(t * 2.3 + 1));
        let fl = 0; for (const [a, b] of o.flare || []) { if (t >= a) fl = Math.max(fl, smA((t - a) / 0.5) * (t < b ? 1 : 1 - smA((t - b) / 0.6))); }
        const lift = fl * 70 + 6 * Math.sin(t * 1.7), turnIn = clamp(kvA(o.bank, t, 0) / 25, -1, 1);
        const c = Math.cos(bank * D2R), s = Math.sin(bank * D2R), R = (p) => { const x = p[0] - 960, y = p[1] - 1500; return [960 + x * c - y * s, 1500 + x * s + y * c]; };
        // the leading edge: an arc across the top third, its ends curving down out of the frame (the canopy's anhedral)
        const e0 = o.edge ?? 120, LE = (u) => { const x = -260 + 2440 * u, a = (u - 0.5) * 2; return [x, e0 - lift + 230 * a * a * a * a + 50 * a * a]; };
        const N = 40, top = [], le = [];
        for (let i = 0; i <= N; i++) { const u = i / N; le.push(R(LE(u))); top.push(R([-700 + 3320 * u, -900])); }
        E.under.setAttribute("d", "M" + le.map(pt).join("L") + "L" + top.slice().reverse().map(pt).join("L") + "Z");
        // shading toward the ends + the warm city glow along the leading edge
        const sh = []; for (let i = 0; i <= N; i++) { const u = i / N, d = Math.abs(u - 0.5) * 2, p = LE(u); sh.push(R([p[0], p[1] - 40 - 160 * (1 - d * d)])); }
        E.shade.setAttribute("d", "M" + sh.map(pt).join("L") + "L" + top.slice().reverse().map(pt).join("L") + "Z");
        const rm = []; for (let i = 0; i <= N; i++) { const u = i / N, p = LE(u); rm.push(R([p[0], p[1] - 22])); }
        E.rim.setAttribute("d", "M" + le.map(pt).join("L") + "L" + rm.slice().reverse().map(pt).join("L") + "Z");
        // ribs run up toward a vanishing point above the frame; a cell mouth between two ribs along the leading edge
        let rb = "", md = "", ld = "";
        const vp = R([960, -1400]);
        for (let i = 0; i <= n; i++) { const u = 0.04 + (0.92 * i) / n, p = R(LE(u)); rb += `M${pt(p)} L${pt([p[0] + (vp[0] - p[0]) * 0.32, p[1] + (vp[1] - p[1]) * 0.32])} `; }
        for (let i = 0; i < n; i++) { const u0 = 0.04 + (0.92 * i) / n, u1 = 0.04 + (0.92 * (i + 1)) / n, a = R(LE(u0 + 0.008)), b = R(LE(u1 - 0.008)), m = R(LE((u0 + u1) / 2)), h = 26 + 10 * Math.abs(Math.sin(t * 3 + i)); md += `M${pt(a)} Q${pt([m[0], m[1] - h * 1.6])} ${pt(b)} Q${pt([m[0], m[1] - h * 0.5])} ${pt(a)} Z `; }
        E.ribs.setAttribute("d", rb); E.mouths.setAttribute("d", md);
        // risers (four, two per shoulder) out of the bottom corners; lines fan from the ribs' feet to the riser tops
        const sL = R([250, 1180 - fl * 20]), sR = R([1670, 1180 - fl * 20]), rTop = [R([380, 760 - lift * 0.4]), R([470, 790 - lift * 0.4]), R([1450, 790 - lift * 0.4]), R([1540, 760 - lift * 0.4])];
        let rd = ""; rd += `M${pt(sL)} L${pt(rTop[0])} M${pt(sL)} L${pt(rTop[1])} M${pt(sR)} L${pt(rTop[2])} M${pt(sR)} L${pt(rTop[3])}`;
        E.risers.setAttribute("d", rd); E.risers2.setAttribute("d", rd);
        for (let i = 0; i <= n; i++) { const u = 0.04 + (0.92 * i) / n, p = R(LE(u)), tgt = rTop[u < 0.5 ? (u < 0.25 ? 0 : 1) : u < 0.75 ? 2 : 3]; ld += `M${pt(p)} L${pt(tgt)} `; const p2 = R(LE(Math.min(0.97, u + 0.05))); ld += `M${pt(p2)} L${pt(tgt)} `; }
        E.lines.setAttribute("d", ld);
        // hands on the toggles: pulled down for the flare and on the turn's inside
        let td = "";
        E.arms.forEach((A, k) => {
          const side = k ? 1 : -1, pull = clamp(fl + (side * turnIn > 0 ? Math.abs(turnIn) * 0.8 : 0), 0, 1), hx = 960 + side * (560 - 60 * pull), hy = 760 + 300 * pull, fist = R([hx, hy]), elbow = R([960 + side * 860, 1180]), tail = R([960 + side * 1240, -60]);
          if (o.hands === false) { [A.sl, A.sl2, A.fist, A.tog].forEach((e) => e.setAttribute("opacity", 0)); return; }
          A.sl.setAttribute("d", `M${pt(elbow)} L${pt(fist)}`); A.sl2.setAttribute("d", `M${pt(elbow)} L${pt(fist)}`);
          A.fist.setAttribute("cx", f1(fist[0])); A.fist.setAttribute("cy", f1(fist[1])); A.fist.setAttribute("r", 30);
          A.tog.setAttribute("x", f1(fist[0] - 10)); A.tog.setAttribute("y", f1(fist[1] - 52)); A.tog.setAttribute("width", 20); A.tog.setAttribute("height", 34); A.tog.setAttribute("transform", `rotate(${f1(bank)},${f1(fist[0])},${f1(fist[1])})`);
          td += `M${pt([fist[0], fist[1] - 50])} L${pt(tail)} `;
        });
        E.toggles.setAttribute("d", td);
      },
    };

    // ---------------------------------------------------------------- canopy_snag — a canopy caught on a streetlight / pole, hanging
    // { type: "canopy_snag", x, y (the hook point: the lamp arm), s? (figure scale there), color? ("#f1f1ec" white), size? (1 ≈ 3.6 m wide
    //   draped), drop? (m, 2.6: how far the cloth hangs), sway? (1), lines?: true (a bundle hanging below it), len? (m, 4.5), to?: "<actor key>"
    //   (the lines run down to that actor's shoulders: still clipped on), cut?: t (the lines cut: they drop and swing free), wind? (±1) }
    // — a deflated canopy draped over the arm: two lobes hanging either side with vertical folds, a ragged hem, the cell seams, swinging
    // in the air; the suspension lines hang in a bundle below it. Drawn sorted at `y` + the drop (behind / in front of figures by depth).
    OBJ.canopy_snag = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.lines = pathA(E.G, { stroke: o.lineColor || "#c9cdd1", "stroke-width": 1.2, opacity: 0.85 }); E.back = el("path", { fill: shadeHex(o.color || "#f1f1ec", 0.78), stroke: INKA, "stroke-linejoin": "round" }, E.G); E.cloth = el("path", { fill: o.color || "#f1f1ec", stroke: INKA, "stroke-linejoin": "round" }, E.G); E.folds = pathA(E.G, { stroke: shadeHex(o.color || "#f1f1ec", 0.62) }); E.seams = pathA(E.G, { stroke: shadeHex(o.color || "#f1f1ec", 0.8) }); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = o.s || scaleAt(S.plate, o.y + 300, o.x) * 0.9, U = (m) => (m * 100) / 1.8 * s, sz = o.size ?? 1, W = U(3.6) * sz, Hd = U(o.drop ?? 2.6) * sz;
        if (!o._sorted) { const ob = S.objs.find((x) => x.o === o); if (ob) { ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* */ } } hidA(o, "_sorted", true); hidA(o, "_z", o.z ?? o.y + Hd + U(0.6)); }
        const sw = (o.sway ?? 1) * (Math.sin(t * 1.3) * 0.06 + Math.sin(t * 2.9 + 1) * 0.025) + (o.wind ?? 0) * 0.08, x0 = o.x, y0 = o.y;
        const R = (dx, dy) => [x0 + dx * Math.cos(sw) - dy * Math.sin(sw), y0 + dx * Math.sin(sw) + dy * Math.cos(sw)];
        // draped over the arm by its middle: a peak at the hook, the two halves falling away and down in scalloped lobes (the cells), a
        // ragged hem; fold panels radiate from the hook (every other one in shade); the far half shows behind, darker
        const lob = 5, flut = (u) => 0.05 * Math.sin(u * 17 + t * 2.4) + 0.03 * Math.sin(u * 31 - t * 3.1);
        const hem = (u) => Hd * (0.74 + 0.2 * Math.abs(Math.sin(Math.PI * lob * u)) + flut(u)) * (1 - 0.3 * Math.pow(Math.abs(u - 0.5) * 2, 3));
        const edgeX = (u) => (u - 0.5) * W * (1 - 0.12 * Math.cos(Math.PI * (u - 0.5)));
        const N = 40, front = [R(0, -U(0.1))];
        front.push(R(-W * 0.18, U(0.05))); front.push(R(-W * 0.44, U(0.4)));
        for (let i = 0; i <= N; i++) { const u = i / N; front.push(R(edgeX(u) * 0.9, hem(u))); }
        front.push(R(W * 0.44, U(0.38))); front.push(R(W * 0.18, U(0.04)));
        E.cloth.setAttribute("d", "M" + front.map(pt).join("L") + "Z"); E.cloth.setAttribute("stroke-width", f1(Math.max(1.2, 2.4 * s)));
        const back = [R(-W * 0.12, 0)]; for (let i = 0; i <= N; i++) { const u = i / N; back.push(R(edgeX(u) * 0.62 - W * 0.05, hem(1 - u) * 0.5 + U(0.1))); } back.push(R(W * 0.1, 0));
        E.back.setAttribute("d", "M" + back.map(pt).join("L") + "Z"); E.back.setAttribute("stroke-width", f1(Math.max(1, 2 * s)));
        let fd = "", sd = "";
        for (let k = 0; k < lob * 2; k++) { const u0 = k / (lob * 2), u1 = (k + 1) / (lob * 2); if (k % 2) continue; fd += `M${pt(R(0, U(0.02)))} L${pt(R(edgeX(u0) * 0.9, hem(u0)))} L${pt(R(edgeX(u1) * 0.9, hem(u1)))} Z `; }
        for (let k = 1; k < lob; k++) { const u = k / lob; sd += `M${pt(R(0, U(0.02)))} Q${pt(R(edgeX(u) * 0.55, hem(u) * 0.45))} ${pt(R(edgeX(u) * 0.9, hem(u) * 0.96))} `; }
        E.folds.setAttribute("d", fd); E.folds.setAttribute("fill", shadeHex(o.color || "#f1f1ec", 0.84)); E.folds.setAttribute("stroke", "none");
        E.seams.setAttribute("d", sd); E.seams.setAttribute("stroke-width", f1(Math.max(0.6, 1.2 * s)));
        // the lines: a bundle from the hem down (free: swinging, ending loose; `to`: to that actor's shoulders)
        let ld = "";
        if (o.lines !== false) {
          const cutT = o.cut, A = o.to && S.actors ? S.actors[o.to] : null; let end = null;
          if (A && !(cutT != null && t >= cutT)) { const Z = atA(S, A, t); if (Z && Z.J && !Z.st.hidden) end = Z.P(Z.J.sh); }
          for (let k = 0; k < 8; k++) {
            const u = 0.15 + 0.7 * (k / 7), a = R((u - 0.5) * W * 0.85, hem(u) * 0.8);
            let b; if (end) b = [end[0] + (k - 3.5) * 2 * s, end[1]]; else { const L = U(o.len ?? 4.5) * (cutT != null && t >= cutT ? 0.55 : 1) * (0.85 + 0.15 * rndA("ln" + k)), ph = Math.sin(t * 1.6 + k * 0.4) * 0.12; b = [a[0] + Math.sin(sw * 2 + ph) * L * 0.4 + (k - 3.5) * 3 * s, a[1] + L * Math.cos(ph)]; }
            const m = [(a[0] + b[0]) / 2 + Math.sin(t * 2 + k) * 6 * s, (a[1] + b[1]) / 2 + (end ? U(0.4) : 0)]; ld += `M${pt(a)} Q${pt(m)} ${pt(b)} `;
          }
        }
        E.lines.setAttribute("d", ld);
      },
    };

    // ---------------------------------------------------------------- parachute `cut`: cut away — the canopy collapses and blows off
    // parachute { …, cut?: t (the jumper cuts it loose: from t its lines go slack, it crumples and the wind carries it off — up, away,
    //   tumbling, gone by t + 2.2), cutDir? (±1: where the wind takes it; default behind the jumper) } — before `cut` it draws as before.
    if (OBJ.parachute && !OBJ.parachute._cut40) {
      const P0 = OBJ.parachute;
      OBJ.parachute = {
        ...P0, _cut40: true,
        make(g, o, id) { const E = P0.make(g, o, id); if (o.cut != null) { E.c40 = { G: el("g", {}, g) }; E.c40.cloth = el("path", { fill: o.color || "#3a3e44", stroke: INKA, "stroke-linejoin": "round" }, E.c40.G); E.c40.lines = pathA(E.c40.G, { stroke: o.line || "#c9cdd1", "stroke-width": 1, opacity: 0.8 }); } return E; },
        draw(E, o, t, on, S) {
          S = S || o._stage;
          if (o.cut == null || !E.c40) return P0.draw(E, o, t, on, S);
          if (t < o.cut) { E.c40.G.setAttribute("opacity", 0); return P0.draw(E, o, t, on, S); }
          P0.draw(E, o, t, false, S); // the original hides itself
          const C = E.c40, A = S.actors[o.follow], u = (t - o.cut) / 2.2; if (!on || !A || u >= 1) { C.G.setAttribute("opacity", 0); return; }
          if (!E.c40.base) { const Z = atA(S, A, o.cut); if (!Z || !Z.J) { C.G.setAttribute("opacity", 0); return; } const sh = Z.P(Z.J.sh); E.c40.base = { cx: sh[0], cy: sh[1] - 165 * Z.hs * (o.size || 1), hs: Z.hs, f: Z.f }; }
          const B = E.c40.base, dir = o.cutDir ?? -B.f, W = 250 * B.hs * (o.size || 1), e = smA(u), cx = B.cx + dir * W * 1.4 * u + 30 * B.hs * Math.sin(u * 7), cy = B.cy - 120 * B.hs * u + 40 * B.hs * Math.sin(u * 4), sc = 1 - 0.55 * e, rot = dir * 140 * u, wk = (1 - 0.6 * smA(u * 2.5)) * sc;
          const R = (x, y) => { const a = rot * D2R, X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a); return [cx + X, cy + Y]; };
          const N = 18, pts = []; for (let i = 0; i <= N; i++) { const v = i / N, x = (v - 0.5) * W * wk, y = -Math.sin(Math.PI * v) * 30 * B.hs * sc + Math.sin(v * 17 + t * 9) * 8 * B.hs * sc * (0.4 + u); pts.push(R(x, y)); } for (let i = N; i >= 0; i--) { const v = i / N, x = (v - 0.5) * W * wk * 0.92, y = 12 * B.hs * sc + Math.sin(v * 13 + t * 7) * 10 * B.hs * sc * (0.3 + u); pts.push(R(x, y)); }
          C.cloth.setAttribute("d", "M" + pts.map(pt).join("L") + "Z"); C.cloth.setAttribute("stroke-width", f1(Math.max(1, 1.2 * B.hs))); C.G.setAttribute("opacity", f1(1 - smA((u - 0.7) / 0.3)));
          let ld = ""; for (let k = 0; k < 6; k++) { const a = R((k / 5 - 0.5) * W * wk * 0.8, 12 * B.hs * sc), L = 120 * B.hs * sc; ld += `M${pt(a)} Q${pt([a[0] - dir * L * 0.3, a[1] + L * 0.5])} ${pt([a[0] - dir * L * 0.6 + Math.sin(t * 5 + k) * 8 * B.hs, a[1] + L * 0.9])} `; }
          C.lines.setAttribute("d", ld);
        },
      };
    }

    // ---------------------------------------------------------------- stage look "nvg": the night-vision POV (an nvg_view with the stage's `nvg` keys)
    HOOKS.onMount("e040a_air", {
      pre(S) {
        const st = (S.shot && S.shot.stage) || {};
        if (st.look === "nvg" && OBJ.nvg_view && !S.objs.some((ob) => ob.o.type === "nvg_view")) {
          const o = { type: "nvg_view", ...(st.nvg || {}) }; o._stage = S; const g = el("g", {}, S.front);
          try { S.objs.push({ o, g, E: OBJ.nvg_view.make(g, o, `${S.shot.id}nvg40`), sortable: false }); } catch (e) { /* validator */ }
        }
      },
    });
  }
