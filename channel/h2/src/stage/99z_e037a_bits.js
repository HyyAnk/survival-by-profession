  // ================================================================ H2-E037 pass A · 5. THE BATTERY SCREEN + THE METER · 6. SMALL STORE BITS (2026-11-29, no motion level)
  // guide/set-pieces.md "H2-E037 items". New:
  // screen app "battery" — `screen { app: "battery", quad | quad4, battery: [[t, "detected" | "lost" | "pct" | "black"], …], pct?: 26 |
  //   [[t, v]], title? ("BATTERY STORAGE") }` — the store's battery panel screen: GRID DETECTED (green, a charging bar filling), GRID LOST
  //   (red, a warning triangle blinking), the percentage (amber, the battery bar at that level), black (the screen dead: no glow).
  // OBJ panel_meter { x, y (the dial's centre), floor? (y of the floor under it: its size; default y + 160), s?, color? ("#f2c424"), clips?:
  //   [[x, y], [x, y]] (where the red / black leads clip onto the panel), needle?: number 0..1 | [[t, v], …] | { code: "SOL" (CODE37),
  //   unit?, at?, until?, loop?, lo? (0.06), hi? (0.9) } — the needle jumps on / off in the code with a meter's swing and overshoot }
  //   — a yellow analog test meter clipped to the panel (Day 21–25). Point "dial".
  // OBJ tyre_cage { id, x, y, yaw?, w? (m, 1.3), d? (0.8), h? (1.7), tyres? (6), color? ("#7e868c"), moves?: [{ at, dur?, to: [x, y], yaw?,
  //   drag?: true (pulled: the hands on the face toward the move) }], shake?: [[t, dur, px]] } — the steel wheeled tyre cage (mesh sides,
  //   castors, tyres stacked inside). gripPt = the face to push / pull (actor `grip: { obj, hand: "both" }` + a walk / walk_back with it).
  // OBJ floor_chain { from: [x, y] (the roller door's bottom rail), to: [x, y] (the floor anchor), sag? (px, 22), taut?: [[t, 0..1]] (1 =
  //   pulled tight), jerk?: [t, …] (the door heaves: the chain snaps tight, rattles, settles), padlock?: true, color? ("#8e959b"), s? } —
  //   a tow chain run through the door's rail, padlocked to a ring bolted in the floor (Sol, Day 0).
  // OBJ pallet_jack { id, x, y (the floor under its middle), yaw? (0: forks to screen right), color? ("#d8a21c"), handle? (deg from upright,
  //   0), lift? (m, 0: the forks raised), crack?: t (the frame gives: the forks buckle down, a snap, the handle springs back), z? } — the
  //   hand pallet jack; two of them wedged under the shutter's edge (Day 26), one cracking (Day 29).
  // OBJ tv_stack { x, y, yaw?, cols? (3), rows? (4), w? (m, 1.25), h? (0.8), d? (0.18), color? ("#c7a26a"), fall?: { at, dir? (−1 toward
  //   the camera) } } — boxed TVs stood on edge in a stack behind the shutter (a dark screen-shaped panel on each box, no text).
  // OBJ singing_toy { x, y (where it sits), s?, kind?: "bear" | "robot", sing?: [[t0, t1]] (its tummy light pulses, notes float up, sound
  //   rings), color? } — the toy that starts singing on a low shelf (Day 7).
  // OBJ propane_heater { x, y (the floor), s?, lit?: true | [[t0, t1]], glow? (1) } — a patio-style tank heater, its radiant head glowing
  //   orange (Day 3), a warm pool on the floor; a light for stage.dark (light29).
  // Reused (no new code): the dock's inspection flap = a measured `hinge` door (plates_meta doors, the flap's own quad); the front glass
  // exploding inward = `glass_burst`; the shelving wall rocking / tilting / crashing = `plate_tip` (painted) or `pushable shop_shelf` rows;
  // the shutter tearing out of its rails = `plate_tip` on the painted shutter (+ `dust_billow`); emergency blankets = `foil_blanket`.
  //   H2Stage.E037A.events → cage-roll-rattle, chain-snap-taut, jack-crack, toy-song-tinny, heater-hiss.
  {
    const X = E37A, { f1, f2, f3, sm, kv, shade, UPM } = X;
    for (const k of ["panel_meter", "tyre_cage", "floor_chain", "pallet_jack", "tv_stack", "singing_toy", "propane_heater"]) X.guard(k);
    const P2 = (x, y) => f1(x) + "," + f1(y);
    const circ = (x, y, r) => `M${f1(x - r)},${f1(y)} a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0`;
    // ---------------------------------------------------------------- screen app "battery"
    const APPS = OBJ.__tabApps;
    if (APPS && !APPS.battery) {
      const MONO = "IBM Plex Mono, Consolas, monospace";
      const stateAt = (o, t) => { let s = "detected"; for (const [k, v] of o.battery || []) if (t >= k) s = v; return s; };
      APPS.battery = {
        make(G, W, H, o, id) {
          const E = { G }, txt = (s, a) => { const e = el("text", Object.assign({ "font-family": MONO, "font-weight": 700, fill: "#d8e6ea" }, a), G); e.textContent = s; return e; };
          el("rect", { x: 0, y: 0, width: W, height: H, fill: "#0a0f13" }, G);
          el("rect", { x: 0, y: 0, width: W, height: 34, fill: "#121a20" }, G);
          E.title = txt(o.title || "BATTERY STORAGE", { x: 14, y: 23, "font-size": 16, fill: "#7d8e96" });
          E.big = txt("", { x: W / 2, y: H * 0.5, "font-size": 42, "text-anchor": "middle" });
          E.sub = txt("", { x: W / 2, y: H * 0.5 + 34, "font-size": 18, "text-anchor": "middle", fill: "#7d8e96" });
          E.bat = el("rect", { x: W * 0.2, y: H * 0.72, width: W * 0.6, height: 34, rx: 4, fill: "none", stroke: "#7d8e96", "stroke-width": 3 }, G);
          el("rect", { x: W * 0.8, y: H * 0.72 + 10, width: 8, height: 14, fill: "#7d8e96" }, G);
          E.fill = el("rect", { x: W * 0.2 + 5, y: H * 0.72 + 5, width: 0, height: 24, rx: 2, fill: "#59e08a" }, G);
          E.warn = el("path", { d: `M${W / 2 - 22},${H * 0.3} L${W / 2},${H * 0.3 - 38} L${W / 2 + 22},${H * 0.3} Z M${W / 2 - 2},${H * 0.3 - 26} L${W / 2 + 2},${H * 0.3 - 26} L${W / 2 + 1.5},${H * 0.3 - 10} L${W / 2 - 1.5},${H * 0.3 - 10} Z M${W / 2 - 2.5},${H * 0.3 - 6} L${W / 2 + 2.5},${H * 0.3 - 6} L${W / 2 + 2.5},${H * 0.3 - 2} L${W / 2 - 2.5},${H * 0.3 - 2} Z`, fill: "#ff4a3a", "fill-rule": "evenodd", opacity: 0 }, G);
          E.plug = el("path", { d: `M${W / 2 - 16},${H * 0.3 - 30} L${W / 2 + 4},${H * 0.3 - 30} L${W / 2 - 4},${H * 0.3 - 14} L${W / 2 + 14},${H * 0.3 - 14} L${W / 2 - 10},${H * 0.3 + 6} L${W / 2 - 4},${H * 0.3 - 8} L${W / 2 - 20},${H * 0.3 - 8} Z`, fill: "#59e08a", opacity: 0 }, G);
          E.black = el("rect", { x: 0, y: 0, width: W, height: H, fill: "#000000", opacity: 0 }, G);
          E.W = W; E.H = H; return E;
        },
        draw(E, o, t) {
          const s = stateAt(o, t), W = E.W, pct = clamp(kv(o.pct, t, 26), 0, 100);
          E.black.setAttribute("opacity", s === "black" || s === "off" ? 1 : 0);
          let big = "", sub = "", col = "#d8e6ea", fillW = 0, fc = "#59e08a";
          if (s === "detected") { big = "GRID DETECTED"; sub = "CHARGING"; col = "#59e08a"; fillW = ((t * 0.35) % 1) * (W * 0.6 - 10); }
          else if (s === "lost") { big = "GRID LOST"; sub = "ON BATTERY"; col = "#ff4a3a"; fillW = (pct / 100) * (W * 0.6 - 10); fc = "#ffb43a"; }
          else if (s === "pct") { big = `${Math.round(pct)} %`; sub = "BATTERY"; col = pct < 30 ? "#ffb43a" : "#59e08a"; fillW = (pct / 100) * (W * 0.6 - 10); fc = col; }
          E.big.textContent = big; E.big.setAttribute("fill", col); E.sub.textContent = sub;
          E.fill.setAttribute("width", f1(fillW)); E.fill.setAttribute("fill", fc);
          E.warn.setAttribute("opacity", s === "lost" && Math.sin(t * 5) > -0.2 ? 1 : 0); E.plug.setAttribute("opacity", s === "detected" ? 0.9 : 0);
        },
      };
      // the dead screen gives no glow
      const sd = OBJ.screen.draw; OBJ.screen.draw = (E, o, t, on, S) => { sd(E, o, t, on, S); if (o.app === "battery" && E && E.glow) { let s = "detected"; for (const [k, v] of o.battery || []) if (t >= k) s = v; if (s === "black" || s === "off") E.glow.setAttribute("opacity", 0); } };
    }
    // ---------------------------------------------------------------- panel_meter
    function needleAt(o, t) {
      const N = o.needle; if (N == null) return 0.05; if (typeof N === "number" || Array.isArray(N)) return kv(N, t, 0);
      const lo = N.lo ?? 0.06, hi = N.hi ?? 0.9, target = (tt) => CODE37.at(N.code || "SOL", tt, { ...N, edge: 0.001 });
      // a meter movement: each change swings over with an overshoot and settles (a pure function of t: the step responses of the last 0.6 s)
      const dt = 1 / 120; let tr = 0, prev = target(t - 0.6);
      for (let k = Math.round(0.6 / dt); k >= 0; k--) { const tt = t - k * dt, cur = target(tt); if (cur !== prev) { const tau = k * dt; tr += (hi - lo) * (cur - prev) * (-Math.exp(-tau / 0.035) * Math.cos(tau * 38)); prev = cur; } }
      return clamp(lo + (hi - lo) * target(t) + tr, -0.05, 1.05);
    }
    OBJ.panel_meter = {
      keys: X.keys("x", "y", "floor", "s", "color", "clips", "needle"),
      make(g, o, id) { return { G: el("g", {}, g), P: [] }; },
      point(E, o, name) { return [o.x, o.y]; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const s = o.s ?? scaleAt(S.plate, o.floor ?? o.y + 160, o.x), col = o.color || "#f2c424", cmds = [], u = s * 1.0;
        const bw = 15 * u, bh = 22 * u, x0 = o.x - bw / 2, y0 = o.y - bh * 0.36;
        // the leads first (behind the body), with crocodile clips at the panel
        (o.clips || [[o.x - 12 * u, o.y + 24 * u], [o.x + 12 * u, o.y + 26 * u]]).forEach((c, i) => {
          const a = [o.x + (i ? 3 : -3) * u, y0 + bh], m = [(a[0] + c[0]) / 2, Math.max(a[1], c[1]) + 10 * u], d = `M${P2(a[0], a[1])} Q${P2(m[0], m[1])} ${P2(c[0], c[1])}`;
          cmds.push({ d, fill: "none", stroke: INK, sw: 2.6 * u, z: 9 }, { d, fill: "none", stroke: i ? "#2a2c2f" : "#d63a2e", sw: 1.6 * u, z: 8.9 });
          cmds.push({ d: `M${P2(c[0] - 2.4 * u, c[1] - 1)} L${P2(c[0] + 2.4 * u, c[1] - 1)} L${P2(c[0] + 1.2 * u, c[1] + 4 * u)} L${P2(c[0] - 1.2 * u, c[1] + 4 * u)} Z`, fill: "#b8bec2", sw: 0.8 * u, z: 8.8 });
        });
        cmds.push({ d: `M${P2(x0, y0)} L${P2(x0 + bw, y0)} L${P2(x0 + bw, y0 + bh)} L${P2(x0, y0 + bh)} Z`, fill: shade(col, -0.05), sw: 1.6 * u, z: 5 });
        cmds.push({ d: `M${P2(x0 + 1.4 * u, y0 + 1.4 * u)} L${P2(x0 + bw - 1.4 * u, y0 + 1.4 * u)} L${P2(x0 + bw - 1.4 * u, y0 + bh - 1.4 * u)} L${P2(x0 + 1.4 * u, y0 + bh - 1.4 * u)} Z`, fill: "none", stroke: shade(col, -0.3), sw: 0.7 * u, z: 4.9 });
        // the dial window: a cream face, an arc scale with ticks, the red needle on its pivot
        const dc = [o.x, y0 + bh * 0.52], R = 6 * u;
        cmds.push({ d: `M${P2(x0 + 2.2 * u, y0 + 2.4 * u)} L${P2(x0 + bw - 2.2 * u, y0 + 2.4 * u)} L${P2(x0 + bw - 2.2 * u, y0 + bh * 0.6)} L${P2(x0 + 2.2 * u, y0 + bh * 0.6)} Z`, fill: "#f1ecd8", sw: 0.9 * u, z: 4.8 });
        let tk = ""; for (let k = 0; k <= 10; k++) { const a = (-140 + (100 * k) / 10) * D2R, r0 = R * (k % 5 ? 0.86 : 0.78); tk += `M${P2(dc[0] + Math.cos(a) * r0, dc[1] + Math.sin(a) * r0)} L${P2(dc[0] + Math.cos(a) * R, dc[1] + Math.sin(a) * R)} `; }
        cmds.push({ d: tk, fill: "none", stroke: "#2a2a2a", sw: 0.45 * u, z: 4.7 });
        cmds.push({ d: `M${P2(dc[0] + Math.cos(-120 * D2R) * R * 1.02, dc[1] + Math.sin(-120 * D2R) * R * 1.02)} A${f1(R)},${f1(R)} 0 0,1 ${P2(dc[0] + Math.cos(-40 * D2R) * R * 1.02, dc[1] + Math.sin(-40 * D2R) * R * 1.02)}`, fill: "none", stroke: "#d63a2e", sw: 0.8 * u, z: 4.69 });
        const nv = needleAt(o, t), na = (-140 + 100 * nv) * D2R;
        cmds.push({ d: `M${P2(dc[0], dc[1])} L${P2(dc[0] + Math.cos(na) * R * 0.95, dc[1] + Math.sin(na) * R * 0.95)}`, fill: "none", stroke: "#d0261c", sw: 0.75 * u, z: 4.6 }, { d: circ(dc[0], dc[1], 0.9 * u), fill: "#222", sw: 0.3 * u, z: 4.5 });
        // the rotary knob and two jacks
        cmds.push({ d: circ(o.x, y0 + bh * 0.78, 2.6 * u), fill: "#2a2c2f", sw: 0.8 * u, z: 4.4 }, { d: `M${P2(o.x, y0 + bh * 0.78)} L${P2(o.x + 1.8 * u, y0 + bh * 0.78 - 1.4 * u)}`, fill: "none", stroke: "#e8e8e8", sw: 0.6 * u, z: 4.3 });
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- tyre_cage
    function cagePos(o, t) { let x = o.x, y = o.y, yaw = o.yaw ?? 0, mv = 0; for (const m of o.moves || []) { if (t < m.at) break; const u = sm(clamp((t - m.at) / Math.max(0.01, m.dur ?? 1.5), 0, 1)); if (u > 0 && u < 1) mv = 1; x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (m.yaw != null) yaw = lerp(yaw, m.yaw, u); if (u < 1) break; } let jx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) jx += Math.sin((t - a) * 60) * (amp ?? 3) * (1 - (t - a) / d); return { x: x + jx + (mv ? Math.sin(t * 40) * 0.8 : 0), y, yaw, mv }; }
    OBJ.tyre_cage = {
      keys: X.keys("x", "y", "yaw", "w", "d", "h", "tyres", "color", "moves", "shake"),
      make(g, o, id) { return { G: el("g", {}, g), P: [] }; },
      gripPt(o, t, S) {
        S = S || o._stage; const p = cagePos(o, t), Fm = X.frame(S, p.x, p.y, p.yaw), w = o.w ?? 1.3, d = o.d ?? 0.8;
        const mv = (o.moves || []).find((m) => t >= m.at - 0.8 && t <= m.at + (m.dur ?? 1.5) + 0.3) || (o.moves || [])[0];
        let sx = 1; if (mv) { const a = X.pj(S, Fm.W([0, 0, 0])), dirx = mv.to[0] - p.x; sx = Math.sign(dirx || 1) * (mv.drag ? 1 : -1); const b = X.pj(S, Fm.W([1, 0, 0])); if (Math.sign(b[0] - a[0]) < 0) sx = -sx; }
        return Fm.P([sx * w / 2, 1.05, -d * 0.2]);
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; X.sortWith(S, o, E); const p = cagePos(o, t); X.hid(o, "_z", o.z ?? p.y); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const Fm = X.frame(S, p.x, p.y, p.yaw), W = Fm.W, w = o.w ?? 1.3, d = o.d ?? 0.8, h = o.h ?? 1.7, col = o.color || "#7e868c", s0 = scaleAt(S.plate, p.y, p.x), sw = clamp(s0, 0.8, 2.4), cmds = [];
        // tyres inside (stacked flat), drawn first so the mesh is over them
        const nT = o.tyres ?? 6; for (let k = 0; k < nT; k++) { const y0 = 0.2 + k * ((h - 0.35) / Math.max(1, nT)), c3 = W([0, y0 + 0.11, 0]), c = X.pj(S, c3), sc = X.sAt(c3) * UPM, rx = 0.5 * Math.min(w, d * 1.4) * sc, ry = 0.13 * sc;
          cmds.push({ d: `M${f1(c[0] - rx)},${f1(c[1])} a${f1(rx)},${f1(ry * 1.4)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry * 1.4)} 0 1,0 ${f1(-2 * rx)},0`, fill: "#1f2124", sw, z: Math.hypot(...c3) + 0.5 }); cmds.push({ d: `M${f1(c[0] - rx * 0.5)},${f1(c[1] - ry * 0.3)} a${f1(rx * 0.5)},${f1(ry * 0.6)} 0 1,0 ${f1(rx)},0 a${f1(rx * 0.5)},${f1(ry * 0.6)} 0 1,0 ${f1(-rx)},0`, fill: "#3a3d41", sw: sw * 0.5, z: Math.hypot(...c3) + 0.4 }); }
        // the frame: 4 posts, top / bottom rails, mesh lines on the visible faces
        const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
        for (const [cx, cz] of corners) X.bar(S, cmds, W, [cx, 0.12, cz], [cx, h, cz], 0.04, col, sw * 0.8, cz < 0 ? -2 : 2);
        for (const y of [0.14, h]) for (let i = 0; i < 4; i++) { const a = corners[i], b = corners[(i + 1) % 4]; X.bar(S, cmds, W, [a[0], y, a[1]], [b[0], y, b[1]], 0.035, shade(col, -0.1), sw * 0.7, (a[1] + b[1]) < 0 ? -2 : 2); }
        const mesh = (a, b) => { for (let k = 1; k < 7; k++) { const u = k / 7; X.line3(S, cmds, W, [[lerp(a[0], b[0], u), 0.14, lerp(a[1], b[1], u)], [lerp(a[0], b[0], u), h, lerp(a[1], b[1], u)]], shade(col, 0.15), Math.max(0.5, 0.5 * sw), (a[1] + b[1]) < 0 ? -1.5 : 1.5); } for (let k = 1; k < 9; k++) { const y = 0.14 + (k / 9) * (h - 0.14); X.line3(S, cmds, W, [[a[0], y, a[1]], [b[0], y, b[1]]], shade(col, 0.15), Math.max(0.5, 0.5 * sw), (a[1] + b[1]) < 0 ? -1.5 : 1.5); } };
        for (let i = 0; i < 4; i++) mesh(corners[i], corners[(i + 1) % 4]);
        for (const [cx, cz] of corners) { const c3 = W([cx, 0.06, cz]), c = X.pj(S, c3), r = 0.06 * UPM * X.sAt(c3); cmds.push({ d: circ(c[0], c[1], r), fill: "#24272a", sw: sw * 0.6, z: Math.hypot(...c3) - 1 }); }
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- floor_chain
    OBJ.floor_chain = {
      keys: X.keys("from", "to", "sag", "taut", "jerk", "padlock", "color", "s"),
      make(g, o, id) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const a = o.from, b = o.to, s = o.s ?? scaleAt(S.plate, b[1], b[0]), col = o.color || "#8e959b", cmds = [];
        let taut = kv(o.taut, t, 0), rat = 0; for (const j of o.jerk || []) { const q = t - j; if (q >= 0 && q < 0.9) { taut = Math.max(taut, q < 0.12 ? q / 0.12 : Math.max(0, 1 - (q - 0.12) * 1.6)); rat += Math.exp(-q * 6) * Math.sin(q * 50) * 3 * s; } }
        const sag = (o.sag ?? 22) * (1 - taut) * s, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(4, Math.round(L / (5.5 * s)));
        // the anchor: a ring on a bolt plate in the floor
        cmds.push({ d: `M${P2(b[0] - 7 * s, b[1] + 1.5 * s)} L${P2(b[0] + 7 * s, b[1] + 1.5 * s)} L${P2(b[0] + 5 * s, b[1] - 1 * s)} L${P2(b[0] - 5 * s, b[1] - 1 * s)} Z`, fill: "#4a4f55", sw: 0.8 * s, z: 9 });
        cmds.push({ d: `M${f1(b[0] - 3.4 * s)},${f1(b[1] - 1)} a${f1(3.4 * s)},${f1(4 * s)} 0 1,1 ${f1(6.8 * s)},0`, fill: "none", stroke: INK, sw: 2.4 * s, z: 8.9 });
        // the links: alternate flat ovals and edge-on bars along the sagging line
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) + sag * 4 * u * (1 - u) + rat * Math.sin(u * Math.PI), ang = Math.atan2(b[1] - a[1] + sag * 4 * (1 - 2 * u), b[0] - a[0]) / D2R;
          const lw = 3.6 * s, lh = k % 2 ? 1.1 * s : 2.2 * s;
          cmds.push({ d: `M${f1(x - lw)},${f1(y)} a${f1(lw)},${f1(lh)} 0 1,0 ${f1(2 * lw)},0 a${f1(lw)},${f1(lh)} 0 1,0 ${f1(-2 * lw)},0`, fill: k % 2 ? col : "none", stroke: k % 2 ? INK : col, sw: (k % 2 ? 0.7 : 1.4) * s, z: 5 - k * 0.001, rot: ang, cx: x, cy: y });
        }
        if (o.padlock !== false) { const pu = 0.86, x = lerp(a[0], b[0], pu), y = lerp(a[1], b[1], pu) + sag * 4 * pu * (1 - pu) + 2 * s; cmds.push({ d: `M${f1(x - 2.2 * s)},${f1(y)} a${f1(2.2 * s)},${f1(2.6 * s)} 0 1,1 ${f1(4.4 * s)},0`, fill: "none", stroke: "#b9c0c6", sw: 1.1 * s, z: 2 }, { d: `M${P2(x - 3.2 * s, y)} L${P2(x + 3.2 * s, y)} L${P2(x + 3 * s, y + 5 * s)} L${P2(x - 3 * s, y + 5 * s)} Z`, fill: "#c9a43a", sw: 0.8 * s, z: 1.9 }); }
        // the link rotation: draw through the pool, then rotate the paths that asked for it
        X.pool(E, E.G, cmds); cmds.forEach((c, i) => { const p = E.P[i]; if (!p) return; if (c.rot != null) p.setAttribute("transform", `rotate(${f1(c.rot)} ${f1(c.cx)} ${f1(c.cy)})`); else p.removeAttribute("transform"); });
      },
    };
    // ---------------------------------------------------------------- pallet_jack
    OBJ.pallet_jack = {
      keys: X.keys("x", "y", "yaw", "color", "handle", "lift", "crack"),
      make(g, o, id) { return { G: el("g", {}, g), P: [], DG: el("g", {}, g) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; X.sortWith(S, o, E); X.hid(o, "_z", o.z ?? o.y); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const col = o.color || "#d8a21c", s0 = scaleAt(S.plate, o.y, o.x), sw = clamp(s0, 0.8, 2.2), cmds = [];
        const cr = o.crack != null && t >= o.crack ? sm((t - o.crack) / 0.18) : 0, lift = kv(o.lift, t, 0) * (1 - cr * 0.8), bend = cr * 0.09;
        const Fm = X.frame(S, o.x, o.y, o.yaw ?? 0), W = (p) => Fm.W([p[0], p[1] + (p[0] > 0 ? lift - bend * p[0] : lift * 0.3), p[2]]);
        for (const fz of [-0.28, 0.28]) X.box(S, cmds, W, [-0.1, 0.05, fz - 0.08], [1.1, 0.13, fz + 0.08], { top: shade(col, 0.08), side: shade(col, -0.15), front: col }, sw, 0);
        X.box(S, cmds, W, [-0.42, 0.05, -0.36], [-0.05, 0.42, 0.36], { top: shade(col, 0.05), side: shade(col, -0.2), front: col }, sw, 0); // the pump body
        const ha = ((o.handle ?? 0) + cr * 38 * Math.exp(-(t - (o.crack ?? 0)) * 2) * Math.cos((t - (o.crack ?? 0)) * 9)) * D2R, hp = [-0.24, 0.42, 0], ht = [hp[0] - Math.sin(ha) * 1.05, hp[1] + Math.cos(ha) * 1.05, 0];
        X.bar(S, cmds, Fm.W, hp, ht, 0.045, "#2b2d30", sw * 0.8, -1);
        const loop = [[ht[0] - 0.12, ht[1], -0.12], [ht[0] - 0.12, ht[1] + 0.16, -0.12], [ht[0] + 0.12, ht[1] + 0.16, 0.12], [ht[0] + 0.12, ht[1], 0.12]]; X.line3(S, cmds, Fm.W, loop, "#2b2d30", Math.max(1.2, 2 * sw), -1.2);
        for (const [wx, wz] of [[-0.25, -0.3], [-0.25, 0.3], [1.0, -0.28], [1.0, 0.28]]) { const c3 = W([wx, 0.05, wz]), c = X.pj(S, c3), r = 0.05 * UPM * X.sAt(c3); cmds.push({ d: circ(c[0], c[1], r), fill: "#24272a", sw: sw * 0.5, z: Math.hypot(...c3) - 0.8 }); }
        X.pool(E, E.G, cmds);
        const sp = []; if (o.crack != null && t >= o.crack && t < o.crack + 0.5) { const c = X.pj(S, W([0.5, 0.15, -0.3])); sp.push({ t: o.crack, x: c[0], y: c[1], r: 10 * s0, dur: 0.5, color: "#d8d2c4" }); }
        X.puffs(E, E.DG, sp, t);
      },
    };
    // ---------------------------------------------------------------- tv_stack
    OBJ.tv_stack = {
      keys: X.keys("x", "y", "yaw", "cols", "rows", "w", "h", "d", "color", "fall"),
      make(g, o, id) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; X.sortWith(S, o, E); X.hid(o, "_z", o.z ?? o.y); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const Fm = X.frame(S, o.x, o.y, o.yaw ?? 0), cols = o.cols ?? 3, rows = o.rows ?? 4, w = o.w ?? 1.25, h = o.h ?? 0.8, d = o.d ?? 0.18, col = o.color || "#c7a26a", s0 = scaleAt(S.plate, o.y, o.x), sw = clamp(s0, 0.8, 2.2), cmds = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          let rot = 0, drop = 0, dz = 0; const F = o.fall; if (F && t >= F.at) { const a = t - F.at - r * 0.05 - c * 0.07; if (a > 0) { const e = Math.min(1, a / 0.5) ** 2; rot = 80 * e; drop = r * h * e; dz = -(r * h * 0.9 + 0.2) * e; } }
          const x0 = (c - cols / 2) * (w + 0.02), y0 = r * h, piv = [0, y0 - drop, -d / 2], ca = Math.cos(rot * D2R), sa = Math.sin(rot * D2R);
          const W = (p) => { const dy = p[1] - y0, dzz = p[2] - piv[2]; return Fm.W([p[0], piv[1] + dy * ca + dzz * sa, piv[2] - dy * sa + dzz * ca + dz]); };
          const F2 = X.box(S, cmds, W, [x0, y0, -d / 2], [x0 + w, y0 + h - 0.01, d / 2], { top: shade(col, 0.08), side: shade(col, -0.12), front: shade(col, ((c + r) % 3 - 1) * 0.04) }, sw, 0);
          const fr = F2.find((f) => f.name === "front"); if (fr) { const Q = [[x0 + 0.12, y0 + 0.14, -d / 2 - 0.003], [x0 + w - 0.12, y0 + 0.14, -d / 2 - 0.003], [x0 + w - 0.12, y0 + h - 0.16, -d / 2 - 0.003], [x0 + 0.12, y0 + h - 0.16, -d / 2 - 0.003]].map((p) => X.pj(S, W(p))); cmds.push({ d: X.polyD(Q), fill: "#2a3440", stroke: null, sw: 0, z: fr.z - 0.01 }); }
        }
        X.pool(E, E.G, cmds);
      },
    };
    // ---------------------------------------------------------------- singing_toy
    OBJ.singing_toy = {
      keys: X.keys("x", "y", "s", "kind", "sing", "color"),
      make(g, o, id) { return { G: el("g", {}, g), P: [] }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const s = o.s ?? scaleAt(S.plate, o.y, o.x), u = s * 0.55, col = o.color || (o.kind === "robot" ? "#9aa6b0" : "#b98552"), x = o.x, y = o.y, cmds = [];
        const singing = (o.sing || []).some(([a, b]) => t >= a && t < b), beat = singing ? 0.5 + 0.5 * Math.sin(t * 8.4) : 0, bob = singing ? Math.sin(t * 8.4) * 0.8 * u : 0;
        if (o.kind === "robot") {
          cmds.push({ d: `M${P2(x - 8 * u, y)} L${P2(x + 8 * u, y)} L${P2(x + 8 * u, y - 16 * u)} L${P2(x - 8 * u, y - 16 * u)} Z`, fill: col, sw: 1 * u, z: 5 }, { d: `M${P2(x - 6 * u, y - 17 * u + bob)} L${P2(x + 6 * u, y - 17 * u + bob)} L${P2(x + 6 * u, y - 28 * u + bob)} L${P2(x - 6 * u, y - 28 * u + bob)} Z`, fill: shade(col, 0.15), sw: 1 * u, z: 4.9 });
          cmds.push({ d: circ(x - 2.5 * u, y - 23 * u + bob, 1.3 * u) + " " + circ(x + 2.5 * u, y - 23 * u + bob, 1.3 * u), fill: singing ? "#7fe7ff" : "#3a4a52", sw: 0.3 * u, z: 4.8 });
        } else {
          cmds.push({ d: circ(x, y - 9 * u, 9 * u), fill: col, sw: 1.1 * u, z: 5 }, { d: circ(x - 6 * u, y - 1 * u, 3.4 * u) + " " + circ(x + 6 * u, y - 1 * u, 3.4 * u), fill: shade(col, -0.08), sw: 0.9 * u, z: 5.1 });
          cmds.push({ d: circ(x, y - 22 * u + bob, 7 * u), fill: col, sw: 1.1 * u, z: 4.9 }, { d: circ(x - 5.4 * u, y - 28 * u + bob, 2.6 * u) + " " + circ(x + 5.4 * u, y - 28 * u + bob, 2.6 * u), fill: shade(col, -0.1), sw: 0.9 * u, z: 4.95 });
          cmds.push({ d: circ(x - 2.4 * u, y - 23 * u + bob, 0.9 * u) + " " + circ(x + 2.4 * u, y - 23 * u + bob, 0.9 * u), fill: "#141414", stroke: null, sw: 0, z: 4.8 }, { d: circ(x, y - 20 * u + bob, 2.2 * u), fill: shade(col, 0.3), sw: 0.5 * u, z: 4.85 });
        }
        // the tummy light, pulsing on the beat, and its glow
        const hc = [x, o.kind === "robot" ? y - 8 * u : y - 9 * u];
        cmds.push({ d: circ(hc[0], hc[1], 3 * u), fill: singing ? "#ffd86a" : shade(col, -0.2), sw: 0.6 * u, z: 4.7 });
        if (singing) cmds.push({ d: circ(hc[0], hc[1], (8 + 6 * beat) * u), fill: "#ffd86a", stroke: null, sw: 0, z: 6, op: 0.18 + 0.2 * beat });
        // notes floating up
        if (singing) for (let k = 0; k < 4; k++) { const a = ((t * 0.7 + k * 0.25) % 1), nx = x + (8 + Math.sin(k * 2 + t) * 6) * u * (k % 2 ? 1 : -1), ny = y - 30 * u - a * 40 * u, r = 1.8 * u; cmds.push({ d: `M${f1(nx - r)},${f1(ny)} a${f1(r)},${f1(r * 0.8)} 0 1,0 ${f1(2 * r)},0 a${f1(r)},${f1(r * 0.8)} 0 1,0 ${f1(-2 * r)},0 M${f1(nx + r)},${f1(ny)} L${f1(nx + r)},${f1(ny - 7 * u)} L${f1(nx + r + 3 * u)},${f1(ny - 5 * u)}`, fill: "#fff3c8", stroke: "#fff3c8", sw: 0.7 * u, z: 1, op: 1 - a }); }
        X.pool(E, E.G, cmds);
      },
      light29(o, t, S) { if (!(o.sing || []).some(([a, b]) => t >= a && t < b)) return null; const s = scaleAt(S.plate, o.y, o.x); return [{ x: o.x, y: o.y - 6 * s, c: "#ffd86a", r: 60 * s, k: 0.4 }]; },
    };
    // ---------------------------------------------------------------- propane_heater
    const heatOn = (o, t) => (o.lit == null || o.lit === true ? true : Array.isArray(o.lit) ? o.lit.some(([a, b]) => t >= a && t < b) : !!o.lit);
    OBJ.propane_heater = {
      keys: X.keys("x", "y", "s", "lit", "glow"),
      make(g, o, id) { const E = { G: el("g", {}, g), P: [], uid: String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "ph" }; const gr = el("radialGradient", { id: E.uid }, el("defs", {}, E.G)); el("stop", { offset: 0, "stop-color": "#ffb05a", "stop-opacity": 0.55 }, gr); el("stop", { offset: 1, "stop-color": "#ff7a2a", "stop-opacity": 0 }, gr); E.halo = el("ellipse", { fill: `url(#${E.uid})`, opacity: 0 }, E.G); E.pool = el("ellipse", { fill: `url(#${E.uid})`, opacity: 0 }, E.G); E.B = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const s = o.s ?? scaleAt(S.plate, o.y, o.x), u = s, x = o.x, y = o.y, lit = heatOn(o, t), fl = lit ? 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 5.1) : 0, gk = o.glow ?? 1, cmds = [];
        cmds.push({ d: `M${P2(x - 9 * u, y)} L${P2(x + 9 * u, y)} L${P2(x + 9 * u, y - 18 * u)} Q${P2(x, y - 24 * u)} ${P2(x - 9 * u, y - 18 * u)} Z`, fill: "#e9ecee", sw: 1.2 * u, z: 5 }); // the tank
        cmds.push({ d: `M${P2(x - 9 * u, y - 7 * u)} L${P2(x + 9 * u, y - 7 * u)}`, fill: "none", stroke: "#b9c0c6", sw: 0.8 * u, z: 4.9 });
        cmds.push({ d: `M${P2(x - 1.2 * u, y - 21 * u)} L${P2(x + 1.2 * u, y - 21 * u)} L${P2(x + 1.2 * u, y - 27 * u)} L${P2(x - 1.2 * u, y - 27 * u)} Z`, fill: "#8d969c", sw: 0.8 * u, z: 4.8 });
        const hy = y - 31 * u; // the radiant head: a grille dish facing the camera, glowing
        cmds.push({ d: `M${P2(x - 12 * u, hy + 4 * u)} Q${P2(x, hy - 10 * u)} ${P2(x + 12 * u, hy + 4 * u)} L${P2(x + 9 * u, hy + 6 * u)} Q${P2(x, hy - 4 * u)} ${P2(x - 9 * u, hy + 6 * u)} Z`, fill: "#5a6168", sw: 1 * u, z: 4.7 });
        cmds.push({ d: `M${P2(x - 8.4 * u, hy + 4.6 * u)} Q${P2(x, hy - 3 * u)} ${P2(x + 8.4 * u, hy + 4.6 * u)} Q${P2(x, hy + 9 * u)} ${P2(x - 8.4 * u, hy + 4.6 * u)} Z`, fill: lit ? "#ff7a2a" : "#3a3f44", sw: 0.8 * u, z: 4.6 });
        if (lit) { let gl = ""; for (let k = 1; k < 5; k++) gl += `M${P2(x - 8 * u + k * 3.2 * u, hy + 1 * u)} L${P2(x - 8 * u + k * 3.2 * u, hy + 7 * u)} `; cmds.push({ d: gl, fill: "none", stroke: "#ffd86a", sw: 0.9 * u, z: 4.5, op: fl }); }
        X.pool(E, E.B, cmds);
        E.halo.setAttribute("cx", f1(x)); E.halo.setAttribute("cy", f1(hy + 3 * u)); E.halo.setAttribute("rx", f1(60 * u)); E.halo.setAttribute("ry", f1(50 * u)); E.halo.setAttribute("opacity", f3(0.8 * fl * gk));
        E.pool.setAttribute("cx", f1(x)); E.pool.setAttribute("cy", f1(y)); E.pool.setAttribute("rx", f1(70 * u)); E.pool.setAttribute("ry", f1(14 * u)); E.pool.setAttribute("opacity", f3(0.7 * fl * gk));
      },
      light29(o, t, S) { if (!heatOn(o, t)) return null; const s = scaleAt(S.plate, o.y, o.x); return [{ x: o.x, y: o.y - 30 * s, c: "#ff9a4a", r: 220 * s, k: 0.5 }]; },
    };
    X.bitsEvents = (S) => {
      const ev = [];
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (o.type === "tyre_cage") for (const m of o.moves || []) ev.push({ T: m.at, g: "cage-roll-rattle", why: "the tyre cage rolled across", dur: m.dur ?? 1.5, x: o.x });
        if (o.type === "floor_chain") for (const j of o.jerk || []) ev.push({ T: j, g: "chain-snap-taut", why: "the chain snaps taut", x: o.to[0] });
        if (o.type === "pallet_jack" && o.crack != null) ev.push({ T: o.crack, g: "jack-crack", why: "a pallet jack cracks", x: o.x });
        if (o.type === "singing_toy") for (const [a, b] of o.sing || []) ev.push({ T: a, g: "toy-song-tinny", why: "the toy starts singing", dur: +(b - a).toFixed(2), x: o.x });
        if (o.type === "propane_heater" && o.lit !== false) ev.push({ T: Array.isArray(o.lit) ? o.lit[0][0] : 0, g: "heater-hiss", why: "the propane heater hisses", x: o.x });
        if (o.type === "screen" && o.app === "battery") for (const [k, v] of o.battery || []) if (v === "black" || v === "off") ev.push({ T: k, g: "power-down-thunk", why: "the battery screen dies" });
      }
      return ev;
    };
  }
