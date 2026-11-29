  // ================================================================ H2-E037 pass A · 4. THE FLOOD + THE SWITCH (mass kill 1, Day 30) (2026-11-29, no motion level) — guide/set-pieces.md "H2-E037 items"
  // Reused as they are: `sprinkler` (every head bursts), `stage.water` depth keys + a translucent `floodwater` + `wade` (the water covers the
  // concrete and rises shin-deep; bodies cut at the level), a crowd `move` toward Boyd (wading), `gunfire` up into the ceiling, `water_surge`
  // + crowd kill `{ shock: "<surge id>" }` (white light across the water, each dead one folding into it as the front reaches its feet),
  // `stage.dark` keys + `light_beam` (lights out, Sol's torch on still water), `screen` (the battery screen — app "battery", module bits).
  // New here:
  // OBJ big_switch { id, x, y (the lever's PIVOT on the box's side), floor? (y of the floor / walkway the box stands over: its size; default
  //   y + 90), s?, face? (1: the lever on the box's right side), state?: 0 | 1 | [[t, 0 | 1], …] (1 = thrown: lever DOWN, contacts closed;
  //   each change snaps in 0.16 s with an overshoot), color? ("#8d969c" grey steel), handle? ("#2a2c2f"), lamp?: true (red off → green on),
  //   conduit?: [[x, y], …] (a fat cable run from the box's foot — along the rail, down a leg), flash?: true (blue-white light out of the seams
  //   at each throw), post?: true (a rail post the box is bolted to, down to `floor`), layer?: "actors" }
  //   gripPt / point "handle" = the grip. Step `switch: "<big_switch | breaker id>" | { obj, to?: "on" | "off", dur? (0.55) }` — reach up,
  //   both hands on the handle (IK while it moves), throw it (lever_up → lever_down); the switch's state key lands at t + 0.6 × dur. (The
  //   generator's own `switch` step is unchanged; this adds the two other switch objects.)
  // OBJ arc_run { lines: [[[x, y], …] | { pts, delay? }, …] (polylines along the sprinkler pipes, the shelf rails…), at (the throw), speed?
  //   (px/s, 1700: the light running along each line), dur? (s, 1.2: how long a line crackles after the run reaches its end), color?
  //   ("#e6f7ff"), glow? ("#57b6ff"), width? (px, 3), drops?: { y (the water line under the lines) | ys: [y…] per line, every? (px, 240),
  //   rate? (8 /s flicker) } (bolts jumping from the line down into the water), sparks? (true: spitting at the running head), flash? (0.35:
  //   a blue wash over the frame at the throw; 0 = none), seed? } — blue-white light cracking along every line at once, forking, jumping to
  //   the water. Give `front: true` for lines in front of the crowd. Pair with `water_surge` (+ the crowd's kill shock) for the kill itself.
  // float_debris item kind "vest" (a floating store vest, flat on the water — Boyd's): `{ kind: "vest", x, y, color? ("#1f6fc4") }`.
  //   H2Stage.E037A.events → switch-throw-clunk, arc-crackle-big, power-down-thunk (dark keys), sprinkler-burst (sprinkler spray start).
  {
    const X = E37A, { f1, f2, f3, sm, kv, shade } = X;
    X.guard("big_switch"); X.guard("arc_run");
    function swVal(o, t) {
      const K = typeof o.state === "number" ? [[0, o.state]] : Array.isArray(o.state) ? o.state : [[0, 0]];
      let v = K[0][1], from = v, at = -1e9;
      for (const [k, s] of K) if (t >= k) { from = v; v = s; at = k; }
      const u = (t - at) / 0.16; if (u < 1) return lerp(from, v, sm(u));
      if (u < 3 && from !== v) return v + (v - from) * 0.07 * Math.exp(-(u - 1) * 3) * Math.sin((u - 1) * 9);
      return v;
    }
    function swGeo(S, o, t) {
      const s = o.s ?? scaleAt(S.plate, o.floor ?? o.y + 90, o.x), f = o.face ?? 1, v = swVal(o, t), a = lerp(-72, 58, v) * D2R, L = 34 * s;
      const tip = [o.x + f * Math.cos(a) * L, o.y + Math.sin(a) * L];
      return { s, f, v, a, L, tip, grip: [o.x + f * Math.cos(a) * L * 0.9, o.y + Math.sin(a) * L * 0.9] };
    }
    OBJ.big_switch = {
      keys: X.keys("x", "y", "floor", "s", "face", "state", "color", "handle", "lamp", "conduit", "flash", "post"),
      make(g, o, id) { const E = { G: el("g", {}, g) }; E.P = []; return E; },
      gripPt(o, t, S) { return swGeo(S || o._stage, o, t).grip; },
      point(E, o, name, t, S) { const Q = swGeo(S || o._stage, o, t ?? 0); return name === "pivot" ? [o.x, o.y] : Q.grip; },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; if (o.layer === "actors") { X.sortWith(S, o, E); X.hid(o, "_z", o.z ?? (o.floor ?? o.y + 90)); }
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const Q = swGeo(S, o, t), s = Q.s, f = Q.f, col = o.color || "#8d969c", cmds = [], P = (x, y) => f1(x) + "," + f1(y);
        const bw = 26 * s, bh = 38 * s, dp = 9 * s, bx = o.x - f * bw * 0.5, by = o.y, x0 = bx - bw / 2, x1 = bx + bw / 2, y0 = by - bh * 0.5, y1 = by + bh * 0.5;
        const rect = (a, b, c, d, fill, sw, z) => cmds.push({ d: `M${P(a, b)} L${P(c, b)} L${P(c, d)} L${P(a, d)} Z`, fill, sw, z });
        if (o.post !== false) { const fy = o.floor ?? o.y + 90; rect(bx - 2.4 * s, y1 - 4, bx + 2.4 * s, fy, shade(col, -0.35), Math.max(1, 1.6 * s), 9); }
        if (o.conduit && o.conduit.length) { const d = `M${P(bx - f * bw * 0.25, y1)} ` + o.conduit.map((p) => "L" + P(p[0], p[1])).join(" "); cmds.push({ d, fill: "none", stroke: INK, sw: 7 * s, z: 8 }); cmds.push({ d, fill: "none", stroke: "#3a3e42", sw: 4.6 * s, z: 7.9 }); }
        // the box: a side face for depth (away from the lever), the front, a lid lip, a door seam, four bolts, a hinge column
        const sx = -f; cmds.push({ d: `M${P(sx > 0 ? x1 : x0, y0)} L${P((sx > 0 ? x1 : x0) + sx * dp, y0 - dp * 0.55)} L${P((sx > 0 ? x1 : x0) + sx * dp, y1 - dp * 0.55)} L${P(sx > 0 ? x1 : x0, y1)} Z`, fill: shade(col, -0.32), sw: Math.max(1.2, 2 * s), z: 6 });
        cmds.push({ d: `M${P(x0, y0)} L${P(x0 + sx * dp, y0 - dp * 0.55)} L${P(x1 + sx * dp, y0 - dp * 0.55)} L${P(x1, y0)} Z`, fill: shade(col, 0.18), sw: Math.max(1.2, 2 * s), z: 5.9 });
        rect(x0, y0, x1, y1, col, Math.max(1.4, 2.4 * s), 5);
        rect(x0 + 3 * s, y0 + 3 * s, x1 - 3 * s, y1 - 3 * s, shade(col, -0.06), Math.max(0.8, 1.1 * s), 4.9);
        for (const [u, w] of [[0.18, 0.12], [0.82, 0.12], [0.18, 0.88], [0.82, 0.88]]) cmds.push({ d: `M${P(lerp(x0, x1, u) - 1.4 * s, lerp(y0, y1, w))} a${f1(1.4 * s)},${f1(1.4 * s)} 0 1,0 ${f1(2.8 * s)},0 a${f1(1.4 * s)},${f1(1.4 * s)} 0 1,0 ${f1(-2.8 * s)},0`, fill: "#4a5056", sw: 0.8 * s, z: 4.8 });
        // the lever's slot on the side + the hub; the heavy handle; the black grip
        const hubR = 4.4 * s; cmds.push({ d: `M${P(o.x - hubR, o.y)} a${f1(hubR)},${f1(hubR)} 0 1,0 ${f1(2 * hubR)},0 a${f1(hubR)},${f1(hubR)} 0 1,0 ${f1(-2 * hubR)},0`, fill: "#5a6168", sw: 1.6 * s, z: 3 });
        const ux = f * Math.cos(Q.a), uy = Math.sin(Q.a), nx = -uy, ny = ux, hw = 2.6 * s, g0 = [Q.tip[0] - ux * 11 * s, Q.tip[1] - uy * 11 * s];
        cmds.push({ d: `M${P(o.x + nx * hw, o.y + ny * hw)} L${P(g0[0] + nx * hw, g0[1] + ny * hw)} L${P(g0[0] - nx * hw, g0[1] - ny * hw)} L${P(o.x - nx * hw, o.y - ny * hw)} Z`, fill: shade(col, -0.18), sw: 1.6 * s, z: 2.9 });
        const gw = 3.6 * s; cmds.push({ d: `M${P(g0[0] + nx * gw, g0[1] + ny * gw)} L${P(Q.tip[0] + nx * gw, Q.tip[1] + ny * gw)} Q${P(Q.tip[0] + ux * gw * 1.4, Q.tip[1] + uy * gw * 1.4)} ${P(Q.tip[0] - nx * gw, Q.tip[1] - ny * gw)} L${P(g0[0] - nx * gw, g0[1] - ny * gw)} Z`, fill: o.handle || "#2a2c2f", sw: 1.4 * s, z: 2.8 });
        if (o.lamp !== false) { const lp = [bx, y0 + bh * 0.24], lit = Q.v > 0.5; cmds.push({ d: `M${P(lp[0] - 2.4 * s, lp[1])} a${f1(2.4 * s)},${f1(2.4 * s)} 0 1,0 ${f1(4.8 * s)},0 a${f1(2.4 * s)},${f1(2.4 * s)} 0 1,0 ${f1(-4.8 * s)},0`, fill: lit ? "#5dff7a" : "#ff4a3a", sw: 0.8 * s, z: 2.7 }); }
        // the throw: blue-white light out of the seams + a spark at the hub
        let fu = -1; if (o.flash !== false && Array.isArray(o.state)) for (let i = 1; i < o.state.length; i++) if (o.state[i][1] !== o.state[i - 1][1]) { const a = t - o.state[i][0] - 0.1; if (a >= 0 && a < 0.45) fu = a / 0.45; }
        if (fu >= 0) { const k = 1 - fu; cmds.push({ d: `M${P(x0, y0)} L${P(x1, y0)} L${P(x1, y1)} L${P(x0, y1)} Z`, fill: "none", stroke: "#bfe6ff", sw: (3 + 6 * k) * s, z: 1, op: 0.9 * k }); let d = ""; for (let i = 0; i < 8; i++) { const an = i * 0.785 + fu * 2, r0 = 4 * s, r1 = (8 + 16 * fu) * s * (i % 2 ? 1 : 0.6); d += `M${P(o.x + Math.cos(an) * r0, o.y + Math.sin(an) * r0)} L${P(o.x + Math.cos(an) * r1, o.y + Math.sin(an) * r1)} `; } cmds.push({ d, fill: "none", stroke: "#e8f7ff", sw: 1.6 * s, z: 0.9, op: k }); }
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- step `switch` on a big_switch / breaker (the generator keeps its own)
    const SWT = new Set(["big_switch", "breaker"]);
    HOOKS.onMount("e037a_switch", {
      pre(S) {
        const objOf = (id) => { const ob = S.objs.find((x) => x.o.id === id); return ob ? ob.o : null; };
        for (const ob of S.objs) { const o = ob.o; if (SWT.has(o.type) && o._st37set) o.state = o._st37; } // a re-mount rebuilds from the written value
        for (const A of S.list) {
          const L = A.do || []; if (!L.some((q) => q && q.switch)) continue;
          const add = []; X.hid(A, "_sw37", []);
          for (const q of L) {
            if (!q || !q.switch || typeof q.t !== "number") continue;
            const W = typeof q.switch === "string" ? { obj: q.switch } : q.switch, o = objOf(W.obj); if (!o || !SWT.has(o.type)) continue;
            if (!o._st37set) { X.hid(o, "_st37", o.state); X.hid(o, "_st37set", true); }
            const keys = typeof o.state === "number" ? [[0, o.state]] : Array.isArray(o.state) ? o.state.slice() : [[0, 0]];
            const T = q.t, dur = W.dur ?? 0.55, cur = keys.filter(([k]) => k <= T).pop(), to = W.to === "on" ? 1 : W.to === "off" ? 0 : cur && cur[1] >= 0.5 ? 0 : 1;
            keys.push([+(T + 0.6 * dur).toFixed(3), to]); keys.sort((a, b) => a[0] - b[0]); o.state = keys;
            A._sw37.push({ t: T, dur, o });
            // big_switch: ON = lever DOWN (pull down); breaker: ON = handle UP (shove up)
            const down = o.type === "big_switch" ? to === 1 : to === 0;
            add.push({ t: T, pose: down ? "lever_up" : "lever_down", blend: 0.2 }, { t: T + 0.6 * dur, pose: down ? "lever_down" : "lever_up", blend: 0.12 }, { t: T + dur + 0.5, pose: "stand", blend: 0.5 });
          }
          if (add.length) A.do = [...L, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        }
      },
    });
    HOOKS.onJoints("e037a_switch", (A, st, t, depth, J) => {
      if (!A || !A._sw37 || !A._sw37.length || !st || !J || !J.sh || (J.view && J.view !== "side")) return J;
      const S = CUR; if (!S) return J;
      for (const w of A._sw37) {
        if (t < w.t + 0.05 || t > w.t + w.dur + 0.35) continue;
        const kb = OBJ[w.o.type].gripPt(w.o, t, S), hs = (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1), f = st.face || 1, G = [(kb[0] - st.x) / (hs * f), (kb[1] - st.y) / hs];
        const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() }; for (const i of [0, 1]) { const [e, h] = H.ik(J.sh, [G[0] + (i ? 1.5 : -1.5), G[1]], H.L.upper, H.L.lower, "down"); out.elbow[i] = e; out.hand[i] = h; }
        return out;
      }
      return J;
    });
    // ---------------------------------------------------------------- arc_run: blue light cracking along every line
    function lineOf(L) { const pts = Array.isArray(L) ? L : L.pts || [], cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] || 1, delay: (L && L.delay) || 0 }; }
    function ptAt(Ln, d) { const { pts, cum } = Ln; if (d <= 0) return pts[0]; for (let i = 1; i < pts.length; i++) if (d <= cum[i]) { const u = (d - cum[i - 1]) / Math.max(1e-3, cum[i] - cum[i - 1]); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } return pts[pts.length - 1]; }
    OBJ.arc_run = {
      keys: X.keys("lines", "speed", "dur", "color", "glow", "width", "drops", "sparks", "flash"),
      make(g, o, id) {
        const E = { G: el("g", {}, g), L: (o.lines || []).map(lineOf) };
        E.wash = el("rect", { x: -400, y: -400, width: 2720, height: 1880, fill: o.glow || "#57b6ff", opacity: 0 }, E.G);
        E.gl = el("path", { fill: "none", stroke: o.glow || "#57b6ff", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        E.gl2 = el("path", { fill: "none", stroke: o.glow || "#57b6ff", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        E.core = el("path", { fill: "none", stroke: o.color || "#e6f7ff", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        E.head = el("path", { fill: "#ffffff", stroke: "none", opacity: 0 }, E.G);
        E.sp = el("path", { fill: "none", stroke: "#fff6d0", "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on, S) {
        const at = o.at ?? 0, age = t - at, sp = o.speed ?? 1700, dur = o.dur ?? 1.2;
        const endAll = Math.max(0, ...E.L.map((L) => L.delay + L.len / sp)) + dur;
        const live = on && age >= 0 && age < endAll + 0.4; E.G.setAttribute("opacity", live ? 1 : 0); if (!live) return;
        const fade = age > endAll ? 1 - (age - endAll) / 0.4 : 1, fr = Math.floor(t * 20), w = o.width ?? 3;
        let core = "", hd = "", spd = "";
        E.L.forEach((Ln, li) => {
          const a = age - Ln.delay; if (a < 0) return; const front = Math.min(Ln.len, a * sp), r = rng(hash(`ar${o.seed ?? 1}${li}${fr}`));
          if (a * sp > Ln.len + dur * sp) return;
          // the jagged arc along the lit part: points every ≈ 18 px, thrown off the line, re-drawn 20 times a second; a fork now and then
          let d = "", n = Math.max(2, Math.round(front / 18));
          for (let k = 0; k <= n; k++) { const p = ptAt(Ln, (front * k) / n), j = k === 0 || k === n ? 0 : (r() - 0.5) * 9; d += (k ? "L" : "M") + f1(p[0] + j * 0.4) + "," + f1(p[1] + j); if (k && k < n && r() < 0.08) { let fx = p[0], fy = p[1]; const fd = r() < 0.5 ? -1 : 1; let fk = `M${f1(fx)},${f1(fy)}`; for (let m = 0; m < 3; m++) { fx += (r() - 0.5) * 22; fy += fd * (6 + r() * 12); fk += `L${f1(fx)},${f1(fy)}`; } d += fk + `M${f1(p[0])},${f1(p[1])}`; } }
          core += d + " ";
          if (front < Ln.len) { const p = ptAt(Ln, front); hd += `M${f1(p[0] - 7)},${f1(p[1])} a7,7 0 1,0 14,0 a7,7 0 1,0 -14,0 `; if (o.sparks !== false) for (let m = 0; m < 5; m++) { const an = r() * 6.28, rr = 8 + r() * 20; spd += `M${f1(p[0])},${f1(p[1])} l${f1(Math.cos(an) * rr)},${f1(Math.sin(an) * rr * 0.7 + 4)} `; } }
          // bolts down into the water
          const D = o.drops; if (D) { const wy = Array.isArray(D.ys) ? D.ys[li] ?? D.y : D.y, ev = D.every ?? 240; if (wy != null) for (let x = ev * 0.5; x < front; x += ev) { if (rng(hash(`dr${li}${Math.round(x)}${Math.floor(t * (D.rate ?? 8))}`))() < 0.45) continue; const p = ptAt(Ln, x); let bx = p[0], by = p[1], bd = `M${f1(bx)},${f1(by)}`; const steps = 6; for (let m = 1; m <= steps; m++) { bx = p[0] + (r() - 0.5) * 26; by = lerp(p[1], wy, m / steps); bd += `L${f1(bx)},${f1(by)}`; } core += bd + " "; hd += `M${f1(bx - 10)},${f1(wy)} a10,4 0 1,0 20,0 a10,4 0 1,0 -20,0 `; } }
        });
        const fl = (0.6 + 0.4 * Math.abs(Math.sin(t * 37) * Math.sin(t * 11.3 + 1))) * fade;
        E.core.setAttribute("d", core); E.core.setAttribute("stroke-width", f2(w)); E.core.setAttribute("opacity", f3(fl));
        E.gl.setAttribute("d", core); E.gl.setAttribute("stroke-width", f2(w * 4)); E.gl.setAttribute("opacity", f3(0.45 * fl));
        E.gl2.setAttribute("d", core); E.gl2.setAttribute("stroke-width", f2(w * 11)); E.gl2.setAttribute("opacity", f3(0.16 * fl));
        E.head.setAttribute("d", hd); E.head.setAttribute("opacity", f3(fl));
        E.sp.setAttribute("d", spd); E.sp.setAttribute("stroke-width", f2(Math.max(1, w * 0.6))); E.sp.setAttribute("opacity", f3(fl));
        const fw = o.flash ?? 0.35; E.wash.setAttribute("opacity", f3(fw * Math.max(0, 1 - age / 0.5) * (Math.sin(t * 45) > -0.3 ? 1 : 0.4) + 0.08 * fw * fl));
      },
    };
    // ---------------------------------------------------------------- float_debris kind "vest": a store vest floating flat
    if (OBJ.float_debris && !OBJ.float_debris.__v37) {
      const fd0 = OBJ.float_debris;
      OBJ.float_debris = { ...fd0, make(g, o, id) {
        const E = fd0.make(g, o, id);
        (E.it || []).forEach((I) => { if (I.it.kind !== "vest") return; while (I.body.firstChild) I.body.removeChild(I.body.firstChild); const c = I.it.color || o.color || "#1f6fc4";
          el("path", { d: "M-26,-3 C-22,-8 -10,-9 -6,-6 L-3,-9 L3,-9 L6,-6 C10,-9 22,-8 26,-3 C24,1 14,3 0,3 C-14,3 -24,1 -26,-3 Z", fill: c, stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, I.body);
          el("path", { d: "M-6,-6 C-4,-2 4,-2 6,-6 M-14,-1 L-12,-5 M14,-1 L12,-5", fill: "none", stroke: shade(c, -0.35), "stroke-width": 1.1 }, I.body);
          el("path", { d: "M-22,-4 C-16,-7 -10,-7 -7,-5", fill: "none", stroke: shade(c, 0.4), "stroke-width": 1 }, I.body); });
        return E;
      } };
      Object.defineProperty(OBJ.float_debris, "__v37", { value: true, enumerable: false });
    }
    X.floodEvents = (S) => {
      const ev = [], st = (S.shot && S.shot.stage) || {};
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (SWT.has(o.type) && Array.isArray(o.state)) for (let i = 1; i < o.state.length; i++) if (o.state[i][1] !== o.state[i - 1][1]) ev.push({ T: o.state[i][0], g: "switch-throw-clunk", why: `${o.id || o.type} thrown`, x: o.x });
        if (o.type === "big_switch" && typeof o.state !== "object") void 0;
        if (o.type === "arc_run") ev.push({ T: o.at ?? 0, g: "arc-crackle-big", why: "blue light cracks along the lines", dur: (o.dur ?? 1.2) + 1 });
        if (o.type === "sprinkler" && Array.isArray(o.spray)) for (const [a] of o.spray) ev.push({ T: a, g: "sprinkler-burst", why: "the sprinkler heads burst" });
      }
      const dk = st.dark && typeof st.dark === "object" && Array.isArray(st.dark.keys) ? st.dark.keys : null;
      if (dk) for (let i = 1; i < dk.length; i++) if (dk[i][1] - dk[i - 1][1] > 0.4 && dk[i][0] - dk[i - 1][0] < 0.6) ev.push({ T: dk[i - 1][0], g: "power-down-thunk", why: "the lights die" });
      return ev;
    };
  }
