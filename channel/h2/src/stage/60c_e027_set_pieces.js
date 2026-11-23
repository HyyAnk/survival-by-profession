  // ==== H2-E027 SET PIECES BEGIN
  // ── H2-E027 set pieces ── (F1 driver: Elmport Motor Hall, the Corkscrew shutter, the Roof Ring, Ridge Park; 2026-11-03)
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E027 set pieces)". All additive; nothing earlier changes. Objects:
  //   start_lights (F1 gantry: five columns light one by one, all out), tyre_wall (stacked tyres + impact scatter), tyre_rack,
  //   rain_tarp (a tarp on tyre racks filling with rain), drain_cover, shutter (code roller shutter + small glass panel with the
  //   dead behind it + hammering), thuds (fists on a door: dents + bang marks), chain_winch (wall gearbox + hand chain), floodlights,
  //   blink_lights / car_alarm, launch_film (the giant screen's code film + its words), mirror_flash, window_flash, laser_measure,
  //   bell_ring, sound_unit, wet_sheen, skylight. Crowd behaviors (via the H2_E025.mount member hook): pour_edge (a long line of
  //   runners straight off an edge), slump (sitting slumped against a wall), sit_down (they sit down one by one), sit_up (lying /
  //   slumped dead sit up all at once); `rise` after any of them stands up from sitting.
  {
    let N27 = 0; const id27 = (p) => `e27${p}${++N27}`;
    const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const MU = 57; // rig units per metre
    const pth = (par, d, fill, w, extra) => el("path", { d: d || "M0,0", fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 3, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, par);
    const tlist = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
    const sOf = (o, S, y) => o.s || scaleAt(S.plate, y ?? o.y) * (o.scale || 1);
    const kv = (v, t, d0) => (v == null ? d0 : v === true ? 1 : v === false ? 0 : typeof v === "number" ? v : keyAt(v, t, d0));
    function adopt(E, o, S) { if (E._ad || !S) return; E._ad = true; if (o.layer === "back") return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
    function toFront(g, o) { const S = o._stage; if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); }
    const ptOf = (S, v, t) => {
      if (Array.isArray(v)) return v;
      if (v && v.actor && S.actors[v.actor]) { const A = S.actors[v.actor]; const p = v.from === "head" ? A.headPx : (A.handPx || [])[v.hand ?? 1] || A.headPx; if (p) return [p[0] + (v.dx || 0), p[1] + (v.dy || 0)]; }
      if (v && v.obj && OBJ.__point) return OBJ.__point(S, v.obj, v.pt ?? v.at, t);
      return null;
    };
    const radG = (par, color, a0) => { const id = id27("g"), gr = el("radialGradient", { id }, el("defs", {}, par)); el("stop", { offset: 0, "stop-color": color, "stop-opacity": a0 ?? 1 }, gr); el("stop", { offset: 0.45, "stop-color": color, "stop-opacity": (a0 ?? 1) * 0.35 }, gr); el("stop", { offset: 1, "stop-color": color, "stop-opacity": 0 }, gr); return `url(#${id})`; };
    const star = (cx, cy, r0, r1, n, rot) => { let d = ""; for (let i = 0; i < n; i++) { const a = rot + (i / n) * 6.283, r = i % 2 ? r1 * 0.45 : r1; d += `M${f1(cx + Math.cos(a) * r0)},${f1(cy + Math.sin(a) * r0)} L${f1(cx + Math.cos(a) * r)},${f1(cy + Math.sin(a) * r)} `; } return d; };
    const ell = (cx, cy, rx, ry) => `M${f1(cx - rx)},${f1(cy)} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0 Z `;
    // a flash train: n flashes of `on` s every `on + off` s from `at` (or at the given `times`) → brightness 0..1 + the flash index
    function flashK(t, o, d) {
      d = d || {}; const on = o.on ?? d.on ?? 0.3, off = o.off ?? d.off ?? 0.3, ts = o.times || Array.from({ length: o.n ?? d.n ?? 5 }, (_, i) => (o.at ?? 0) + (o.delay || 0) + i * (on + off));
      for (let i = 0; i < ts.length; i++) { const w = t - ts[i]; if (w >= 0 && w < on) return [Math.min(1, w / 0.04, (on - w) / 0.07), i]; }
      return [0, -1];
    }
    // blow times: explicit list + ranges at `rate` per second (seeded jitter)
    const beats = (times, ranges, rate, seed) => { const r = rng(hash("e27b" + seed)), out = tlist(times).slice(); for (const [a, b] of ranges || []) { let t = a + r() * 0.08; while (t < b) { out.push(t); t += (0.55 + 0.9 * r()) / (rate || 5); } } return out.sort((a, b) => a - b); };
    const bilin = (Q, u, v) => { const [tl, tr, br, bl] = Q, a = [lerp(tl[0], tr[0], u), lerp(tl[1], tr[1], u)], b = [lerp(bl[0], br[0], u), lerp(bl[1], br[1], u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };

    // ---------------------------------------------------------------- start_lights: the F1 start light gantry
    // { type: "start_lights", x, y (the middle of the light bar's top edge), w? (px, the bar's width, 560; 60 = far and small),
    //   times?: [t1…t5] (column k lights at times[k]) | at? + step? (1.0: the five come on one a second), lit?: n (static: n columns
    //   lit), out?: t (ALL go out together), gantry?: true | { x0, x1, ground } (a steel truss over the track on two legs down to
    //   `ground`; default x ± 0.9 w and y + 1.5 w) | false (the plate paints the gantry: only the bar + pods), glow?: true (red halo
    //   + a red wash on the track under it), z? } — a black bar with five black pods, each with two red lamps (dark red glass when
    //   off, a white-hot core + halo when lit). Drawn behind the actors unless `layer: "actors"` / `front: true`.
    function makeLights(g, o) {
      const E = { G: el("g", {}, g) }, w = o.w || 560, k = w / 560, G = E.G, lw = Math.max(1.2, 4 * k);
      E.wash = el("ellipse", { fill: radG(G, "#ff3020", 0.8), opacity: 0 }, G);
      const gy = o.gantry === false ? null : typeof o.gantry === "object" ? o.gantry : {};
      if (gy) {
        const x0 = gy.x0 ?? o.x - 0.92 * w, x1 = gy.x1 ?? o.x + 0.92 * w, gr = gy.ground ?? o.y + 1.5 * w, top = o.y - 0.07 * w, bot = o.y + 0.02 * w, col = gy.color || "#59636b";
        for (const lx of [x0, x1]) { // the legs: two tubes + lattice
          const a = lx - 0.035 * w, b = lx + 0.035 * w;
          pth(G, `M${f1(a)},${f1(top)} L${f1(a)},${f1(gr)} M${f1(b)},${f1(top)} L${f1(b)},${f1(gr)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.4) });
          pth(G, `M${f1(a)},${f1(top)} L${f1(a)},${f1(gr)} M${f1(b)},${f1(top)} L${f1(b)},${f1(gr)}`, null, 0, { stroke: col, "stroke-width": f1(lw * 1.1) });
          let d = ""; for (let yy = top, i = 0; yy < gr - 0.05 * w; yy += 0.08 * w, i++) d += `M${f1(i % 2 ? a : b)},${f1(yy)} L${f1(i % 2 ? b : a)},${f1(yy + 0.08 * w)} `;
          pth(G, d, null, 0, { stroke: col, "stroke-width": f1(lw * 0.7) });
          pth(G, `M${f1(a - 0.03 * w)},${f1(gr)} L${f1(b + 0.03 * w)},${f1(gr)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2) });
        }
        let d = `M${f1(x0)},${f1(top)} L${f1(x1)},${f1(top)} M${f1(x0)},${f1(bot)} L${f1(x1)},${f1(bot)}`; // the truss across the track
        pth(G, d, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.4) }); pth(G, d, null, 0, { stroke: col, "stroke-width": f1(lw * 1.1) });
        d = ""; for (let xx = x0, i = 0; xx < x1 - 1; xx += 0.07 * w, i++) d += `M${f1(xx)},${f1(i % 2 ? top : bot)} L${f1(Math.min(x1, xx + 0.07 * w))},${f1(i % 2 ? bot : top)} `;
        pth(G, d, null, 0, { stroke: col, "stroke-width": f1(lw * 0.8) });
      }
      // the bar + five pods
      pth(G, `M${f1(o.x - w / 2)},${f1(o.y)} L${f1(o.x + w / 2)},${f1(o.y)} L${f1(o.x + w / 2)},${f1(o.y + 0.06 * w)} L${f1(o.x - w / 2)},${f1(o.y + 0.06 * w)} Z`, "#18191b", lw);
      E.L = [];
      for (let i = 0; i < 5; i++) {
        const cx = o.x - w / 2 + w * (0.1 + 0.2 * i), pw = 0.15 * w, ph = 0.34 * w, y0 = o.y + 0.05 * w;
        pth(G, `M${f1(cx - pw * 0.18)},${f1(o.y + 0.04 * w)} L${f1(cx + pw * 0.18)},${f1(o.y + 0.04 * w)} L${f1(cx + pw * 0.18)},${f1(y0 + 0.02 * w)} L${f1(cx - pw * 0.18)},${f1(y0 + 0.02 * w)} Z`, "#2a2c2f", lw * 0.7);
        el("rect", { x: f1(cx - pw / 2), y: f1(y0 + 0.02 * w), width: f1(pw), height: f1(ph), rx: f1(pw * 0.18), fill: "#1b1c1e", stroke: INK, "stroke-width": f1(lw) }, G);
        el("rect", { x: f1(cx - pw / 2 + lw), y: f1(y0 + 0.02 * w + lw), width: f1(pw * 0.16), height: f1(ph - 2 * lw), rx: f1(pw * 0.08), fill: "#3a3d41" }, G); // the pod's lit edge
        const col = [];
        for (const v of [0.3, 0.72]) {
          const cy = y0 + 0.02 * w + ph * v, r = pw * 0.3;
          const halo = el("circle", { cx: f1(cx), cy: f1(cy), r: f1(r * 3.4), fill: radG(G, "#ff3b22", 0.85), opacity: 0 }, G);
          el("circle", { cx: f1(cx), cy: f1(cy), r: f1(r * 1.18), fill: "#0c0c0d" }, G); // the hood ring
          const lamp = el("circle", { cx: f1(cx), cy: f1(cy), r: f1(r), fill: "#43110f", stroke: INK, "stroke-width": f1(lw * 0.6) }, G);
          const core = el("circle", { cx: f1(cx - r * 0.12), cy: f1(cy - r * 0.12), r: f1(r * 0.5), fill: "#ffd9c8", opacity: 0 }, G);
          const hi = el("circle", { cx: f1(cx - r * 0.38), cy: f1(cy - r * 0.38), r: f1(r * 0.18), fill: "#ffffff", opacity: 0.35 }, G);
          col.push({ halo, lamp, core, hi });
        }
        E.L.push(col);
      }
      E.wash.setAttribute("cx", f1(o.x)); E.wash.setAttribute("cy", f1(o.y + 0.25 * w)); E.wash.setAttribute("rx", f1(0.9 * w)); E.wash.setAttribute("ry", f1(0.45 * w));
      return E;
    }
    function lightsLit(o, t) {
      if (o.out != null && t >= o.out) return 0;
      if (o.times) return o.times.filter((x) => t >= x).length;
      if (o.at != null && o.lit == null) return clamp(Math.floor((t - o.at) / (o.step ?? 1)) + 1, 0, 5);
      return o.lit ?? 0;
    }
    function drawLights(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const n = lightsLit(o, t), glow = o.glow !== false;
      E.L.forEach((col, i) => col.forEach((L) => {
        const lit = i < n, t0 = o.times ? o.times[i] : o.at != null ? o.at + i * (o.step ?? 1) : -9, k = lit ? Math.min(1, (t - t0) / 0.05 + (o.times || o.at != null ? 0 : 1)) : 0;
        L.lamp.setAttribute("fill", lit ? "#ff2a17" : "#43110f"); L.core.setAttribute("opacity", (0.95 * k).toFixed(3));
        L.halo.setAttribute("opacity", glow ? (0.9 * k).toFixed(3) : 0); L.hi.setAttribute("opacity", lit ? 0.7 : 0.35);
      }));
      E.wash.setAttribute("opacity", glow ? (0.09 * n).toFixed(3) : 0);
    }
    OBJ.start_lights = { make: (g, o) => makeLights(g, o), draw: (E, o, t, on) => drawLights(E, o, t, on) };
    OBJ.start_lights.lit = lightsLit;

    // ---------------------------------------------------------------- tyre_wall: stacks of black tyres + the impact
    // { type: "tyre_wall", x0, x1 (the row's ends), y (ground under the front row), s? (px per rig unit; default the plate scale at y),
    //   rows? (tyres per stack, 4 ≈ 0.85 m), back?: true (a second row behind, darker), tilt? (0.3: how much of the top ring shows), belt?:
    //   "#c8322b" (a plain coloured band strapped across the middle of the front — no text, no stripes), hit?: { at, x (where the car
    //   strikes), dir? (±1: the push along the wall, 1 = toward +x), force? (1), spill?: true (top tyres fly off) }, shake?: [[t, dur,
    //   amp]], z? } — sorted with the actors at y (a car in front of it has a bigger y). Tyre ≈ 0.62 m across, 0.21 m tall.
    const TYR = 0.31 * MU, TYH = 0.21 * MU;
    function tyreArt(G, R, h, e, lw, top, dark) {
      const body = dark ? "#151618" : "#1d1f22", tread = dark ? "#26282c" : "#33373c";
      pth(G, `M${f1(-R)},${f1(-h)} L${f1(-R)},0 A${f1(R)},${f1(R * e)} 0 0,0 ${f1(R)},0 L${f1(R)},${f1(-h)} A${f1(R)},${f1(R * e)} 0 0,1 ${f1(-R)},${f1(-h)} Z`, body, lw);
      pth(G, `M${f1(-R * 0.96)},${f1(-h * 0.5)} A${f1(R * 0.96)},${f1(R * e * 0.96)} 0 0,0 ${f1(R * 0.96)},${f1(-h * 0.5)}`, null, 0, { stroke: tread, "stroke-width": f1(lw * 0.9) });
      pth(G, `M${f1(-R * 0.5)},${f1(R * e * 0.86)} L${f1(-R * 0.46)},${f1(R * e * 0.86 - h)} M${f1(R * 0.2)},${f1(R * e * 0.98)} L${f1(R * 0.2)},${f1(R * e * 0.98 - h)} M${f1(R * 0.72)},${f1(R * e * 0.68)} L${f1(R * 0.7)},${f1(R * e * 0.68 - h)}`, null, 0, { stroke: tread, "stroke-width": f1(lw * 0.5) });
      if (top) { pth(G, ell(0, -h, R, R * e), dark ? "#202225" : "#2b2e32", lw); pth(G, ell(0, -h + R * e * 0.06, R * 0.56, R * e * 0.56), "#08090a", lw * 0.7); pth(G, `M${f1(-R * 0.8)},${f1(-h - R * e * 0.45)} A${f1(R * 0.85)},${f1(R * e * 0.8)} 0 0,1 ${f1(R * 0.3)},${f1(-h - R * e * 0.92)}`, null, 0, { stroke: "#5b6067", "stroke-width": f1(lw * 0.55), opacity: 0.8 }); }
    }
    function makeTyreWall(g, o) {
      const S = o._stage, s = sOf(o, S), R = TYR * s, h = TYH * s, e = o.tilt ?? 0.3, lw = Math.max(1.2, 1.25 * s), rows = o.rows ?? 4;
      const E = { G: el("g", {}, g), T: [], s, R, h }, r = rng(hash("e27tw" + (o.seed ?? 0) + o.x0));
      const n = Math.max(1, Math.floor((o.x1 - o.x0) / (2 * R * 1.02)));
      const rowsOf = (dy, dx, dark) => { for (let i = 0; i < n; i++) { const cx = o.x0 + R + i * 2 * R * 1.02 + dx; for (let j = 0; j < rows; j++) { const tg = el("g", {}, E.G); tyreArt(tg, R, h, e, lw, j === rows - 1, dark); E.T.push({ g: tg, x: cx + (r() - 0.5) * R * 0.08, y: o.y + dy - j * h, j, top: j === rows - 1, back: dark, rr: r(), rr2: r() }); } } };
      if (o.back) rowsOf(-R * e * 1.6, R * 0.9, true);
      rowsOf(0, 0, false);
      if (o.belt) {
        E.belt = el("g", {}, E.G); const bm = o.y - h * (rows * 0.5), y0 = bm - h * 0.42, y1 = bm + h * 0.42;
        pth(E.belt, `M${f1(o.x0 - R * 0.1)},${f1(y0)} L${f1(o.x0 + n * 2 * R * 1.02 + R * 0.1)},${f1(y0)} L${f1(o.x0 + n * 2 * R * 1.02 + R * 0.1)},${f1(y1)} L${f1(o.x0 - R * 0.1)},${f1(y1)} Z`, o.belt, lw);
        pth(E.belt, `M${f1(o.x0)},${f1(y0 + (y1 - y0) * 0.22)} L${f1(o.x0 + n * 2 * R * 1.02)},${f1(y0 + (y1 - y0) * 0.22)}`, null, 0, { stroke: shadeHex(o.belt, 1.35), "stroke-width": f1(lw * 0.8), opacity: 0.8 });
        let d = ""; for (let i = 0; i < n; i++) d += circ(o.x0 + R + i * 2 * R * 1.02, (y0 + y1) / 2, Math.max(1, lw * 0.9));
        pth(E.belt, d, "#8f969c", lw * 0.4);
      }
      E.dust = Array.from({ length: 9 }, () => el("circle", { fill: "#b9b3a6", stroke: INK, "stroke-width": f1(lw * 0.5), opacity: 0 }, E.G));
      E.bits = Array.from({ length: 10 }, () => pth(E.G, "M0,0", "#111214", 0));
      return E;
    }
    function drawTyreWall(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const H = o.hit, s = E.s, R = E.R;
      let jx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) jx += Math.sin((t - a) * 64) * (amp ?? 2) * (1 - (t - a) / d);
      const tau = H ? t - H.at : -1, dir = (H && H.dir) || 1, F = (H && H.force) ?? 1;
      const order = [];
      E.T.forEach((T) => {
        let x = T.x + jx, y = T.y, rot = 0;
        if (H && tau >= 0) {
          const dc = Math.abs(T.x - H.x) / (2 * R), A = F * Math.exp(-dc / 1.1) * (T.back ? 0.6 : 1);
          const fly = H.spill !== false && A > 0.32 && (T.top || (A > 0.75 && T.j >= 1)) && !T.back;
          if (fly) { // launched: a ballistic arc, lands, one low bounce, rolls to a stop lying flat
            const vx = dir * (90 + 220 * T.rr) * A * s / 1.6 + (T.x - H.x) * 0.6, vy = -(260 + 260 * T.rr2) * A * s / 1.6, g = 1500 * s / 1.6, fl = o.y + (8 + 18 * T.rr) * s;
            const tl = (-vy + Math.sqrt(vy * vy + 2 * g * (fl - y))) / g;
            if (tau < tl) { x += vx * tau; y += vy * tau + 0.5 * g * tau * tau; rot = dir * (300 + 400 * T.rr) * tau; }
            else { const b = tau - tl, vb = 0.28 * g * tl * 0.4, tb = (2 * vb) / g, xl = T.x + jx + vx * tl; if (b < tb) { x = xl + vx * 0.4 * b; y = fl - (vb * b - 0.5 * g * b * b); rot = dir * (300 + 400 * T.rr) * tl + dir * 120 * b; } else { const rr = 1 - Math.exp(-(b - tb) * 3); x = xl + vx * 0.4 * tb + vx * 0.25 * rr; y = fl; const r0 = dir * (300 + 400 * T.rr) * tl + dir * 120 * tb; rot = lerp(r0, Math.round(r0 / 180) * 180, Math.min(1, (b - tb) * 4)); } }
          } else { // shoved back + along, a springy settle
            const k = Math.exp(-tau * 5) * Math.sin(Math.min(tau * 22, Math.PI / 2) + Math.max(0, tau - 0.07) * 16), sh = 1 - Math.exp(-tau * 9);
            x += dir * A * R * (0.45 * sh + 0.25 * k); y += -A * R * 0.25 * sh; rot = dir * A * 9 * k;
          }
        }
        T.g.setAttribute("transform", `translate(${f1(x)},${f1(y)}) rotate(${f1(rot)})`);
        order.push([T, y + (T.back ? -1000 : 0) - T.j * 0.01]);
      });
      if (E.belt) { const A = H && tau >= 0 ? F * (1 - Math.exp(-tau * 9)) : 0; E.belt.setAttribute("transform", `translate(${f1(jx + dir * A * R * 0.3)},${f1(-A * R * 0.18)})`); }
      E.dust.forEach((c, i) => {
        const u = H ? (tau - (i % 3) * 0.04) / 0.9 : -1; if (u < 0 || u > 1) { c.setAttribute("opacity", 0); return; }
        const a = -Math.PI * (0.15 + 0.7 * (i / 8)), d = (20 + 90 * (1 - (1 - u) * (1 - u))) * s;
        c.setAttribute("cx", f1(H.x + Math.cos(a) * d)); c.setAttribute("cy", f1(o.y - E.h * 1.2 + Math.sin(a) * d * 0.55)); c.setAttribute("r", f1((10 + 22 * u) * s * 0.5)); c.setAttribute("opacity", (0.75 * (1 - u)).toFixed(3));
      });
      E.bits.forEach((b, i) => {
        const u = H ? tau / 0.7 : -1; if (u < 0 || u > 1) { b.setAttribute("opacity", 0); return; }
        const a = -Math.PI * (0.1 + 0.8 * ((i * 7) % 10) / 10), v = (120 + 90 * (i % 3)) * s / 1.6, x = H.x + Math.cos(a) * v * tau * dir, y = o.y - E.h * 1.5 + Math.sin(a) * v * tau + 700 * s / 1.6 * tau * tau, z = 2.2 * s;
        b.setAttribute("d", `M${f1(x - z)},${f1(y)} L${f1(x)},${f1(y - z)} L${f1(x + z)},${f1(y + z * 0.4)} Z`); b.setAttribute("opacity", (1 - u).toFixed(3));
      });
      // draw order: back row first, then bottom-up, lower tyres (bigger y) in front
      order.sort((a, b) => a[1] - b[1]).forEach(([T]) => E.G.appendChild(T.g));
      if (E.belt) E.G.appendChild(E.belt); E.dust.forEach((c) => E.G.appendChild(c)); E.bits.forEach((b) => E.G.appendChild(b));
    }
    OBJ.tyre_wall = { make: (g, o) => makeTyreWall(g, o), draw: (E, o, t, on, S) => drawTyreWall(E, o, t, on, S) };

    // ---------------------------------------------------------------- tyre_rack: a steel rack of tyres (jammed under a wheel)
    // { type: "tyre_rack", x, y (floor under its middle), s?, w? (m, 1.2), tiers? (2), n? (tyres per tier, 3), view?: "front" (the
    //   treads face you) | "end" (seen end-on: tyres as rings), tilt? (deg about the near foot: jammed at a slant), color? ("#5e6a73"),
    //   tyres?: true, shake?: [[t, dur, amp]] (a car shoved against it: it judders), face?, z? } — sorted with the actors at y.
    //   Points: `top` (the top rail's middle), `foot`.
    function rackArt(G, o, s, lw) {
      const W = (o.w ?? 1.2) * MU * s, tiers = o.tiers ?? 2, th = 0.5 * MU * s, Hh = tiers * th + 0.08 * MU * s, col = o.color || "#5e6a73", n = o.n ?? 3, end = o.view === "end";
      for (let k = 0; k < tiers; k++) { // tyres first (the frame is drawn over them)
        if (o.tyres === false) continue;
        const yb = -0.08 * MU * s - k * th;
        for (let i = 0; i < n; i++) {
          if (end) { const R = th * 0.47, cx = -W / 2 + W * (i + 0.5) / n; pth(G, circ(cx, yb - R, R), "#1d1f22", lw); pth(G, circ(cx, yb - R, R * 0.62), "#2f3337", lw * 0.6); pth(G, circ(cx, yb - R, R * 0.32), "#7d858c", lw * 0.6); pth(G, `M${f1(cx - R * 0.8)},${f1(yb - R * 1.3)} A${f1(R * 0.9)},${f1(R * 0.9)} 0 0,1 ${f1(cx + R * 0.1)},${f1(yb - R * 1.9)}`, null, 0, { stroke: "#4f555c", "stroke-width": f1(lw * 0.6) }); }
          else { const tw = Math.min(W / n * 0.8, 0.24 * MU * s), cx = -W / 2 + W * (i + 0.5) / n, hh = th * 0.94; el("rect", { x: f1(cx - tw / 2), y: f1(yb - hh), width: f1(tw), height: f1(hh), rx: f1(tw * 0.45), fill: "#1d1f22", stroke: INK, "stroke-width": f1(lw) }, G); let d = ""; for (let q = 1; q < 6; q++) d += `M${f1(cx - tw * 0.3)},${f1(yb - hh * q / 6)} L${f1(cx + tw * 0.3)},${f1(yb - hh * q / 6 - hh * 0.04)} `; pth(G, d, null, 0, { stroke: "#3b4046", "stroke-width": f1(lw * 0.6) }); }
        }
      }
      const tube = (d, w2) => { pth(G, d, null, 0, { stroke: INK, "stroke-width": f1(w2 + lw * 1.6) }); pth(G, d, null, 0, { stroke: col, "stroke-width": f1(w2) }); };
      const tw = 0.05 * MU * s;
      tube(`M${f1(-W / 2)},0 L${f1(-W / 2)},${f1(-Hh)} M${f1(W / 2)},0 L${f1(W / 2)},${f1(-Hh)}`, tw);
      let d = ""; for (let k = 0; k <= tiers; k++) { const yy = -0.08 * MU * s - k * th + (k === tiers ? 0.04 * MU * s : 0); d += `M${f1(-W / 2)},${f1(yy)} L${f1(W / 2)},${f1(yy)} `; }
      tube(d, tw * 0.8);
      pth(G, `M${f1(-W / 2 - tw)},0 L${f1(-W / 2 + tw)},0 M${f1(W / 2 - tw)},0 L${f1(W / 2 + tw)},0`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.2) });
      pth(G, `M${f1(-W / 2 + tw * 0.15)},${f1(-Hh + tw)} L${f1(-W / 2 + tw * 0.15)},${f1(-tw)}`, null, 0, { stroke: shadeHex(col, 1.5), "stroke-width": f1(tw * 0.3) });
      return { W, Hh };
    }
    function makeRack(g, o) { const S = o._stage, s = sOf(o, S), E = { G: el("g", {}, g), s }; E.in = el("g", {}, E.G); E.geo = rackArt(E.in, o, s, Math.max(1.1, 1.2 * s)); return E; }
    function drawRack(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      let jx = 0, jr = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; jx += Math.sin((t - a) * 70) * (amp ?? 2) * k; jr += Math.sin((t - a) * 53) * (amp ?? 2) * 0.4 * k; }
      const f = o.face || 1, tilt = kv(o.tilt, t, 0) + jr, px = -f * E.geo.W / 2;
      E.in.setAttribute("transform", `translate(${f1(o.x + jx)},${f1(o.y)}) scale(${f},1) translate(${f1(px * f)},0) rotate(${f1(-tilt)}) translate(${f1(-px * f)},0)`);
    }
    OBJ.tyre_rack = { make: (g, o) => makeRack(g, o), draw: (E, o, t, on, S) => drawRack(E, o, t, on, S),
      point(E, o, name, t, S) { const s = sOf(o, S), W = (o.w ?? 1.2) * MU * s, Hh = (o.tiers ?? 2) * 0.5 * MU * s + 0.08 * MU * s; return name === "foot" ? [o.x, o.y] : [o.x, o.y - Hh]; } };

    // ---------------------------------------------------------------- rain_tarp: Hugo's tarp on a frame of tyre racks
    // { type: "rain_tarp", x0, x1 (the two rack stacks' middles), y (floor), s?, h? (m: the frame's height, 1.05), depth? (m into the
    //   scene, 1.8), color? ("#2f6fa8" plain blue tarp), fill?: [[t, 0..1]] | number (the water in the sag: 1 = brim-full), rain?:
    //   true (drops ring the pool), sag? (px extra), spill?: t (it overflows: a stream off the low front corner), z? } — two tyre racks
    //   (end-on, three tiers) hold the corners; the tarp sags and the pool grows in the middle. Points `low` (the pool's middle), `lip`.
    function makeTarp(g, o) {
      const S = o._stage, s = sOf(o, S), lw = Math.max(1.2, 1.2 * s), E = { G: el("g", {}, g), s };
      const hh = (o.h ?? 1.05) * MU * s, dp = (o.depth ?? 1.8) * MU * s;
      E.racks = [o.x0, o.x1].map((x) => { const G = el("g", { transform: `translate(${f1(x)},${f1(o.y)})` }, E.G); rackArt(G, { w: 0.75, tiers: 2, n: 2, view: "end", color: o.rackColor || "#6a6f74" }, hh / (1.08 * MU), lw); return G; });
      E.back = pth(E.G, "M0,0", shadeHex(o.color || "#2f6fa8", 0.72), lw);
      E.top = pth(E.G, "M0,0", o.color || "#2f6fa8", lw);
      E.crease = pth(E.G, "M0,0", null, 0, { stroke: shadeHex(o.color || "#2f6fa8", 0.6), "stroke-width": f1(lw * 0.8) });
      E.pool = pth(E.G, "M0,0", "#6f8798", lw * 0.8); E.poolHi = pth(E.G, "M0,0", null, 0, { stroke: "#c9d6de", "stroke-width": f1(lw * 0.9), opacity: 0.8 });
      E.rings = Array.from({ length: 8 }, () => pth(E.G, "M0,0", null, 0, { stroke: "#d8e2e8", "stroke-width": f1(lw * 0.6), opacity: 0 }));
      E.front = pth(E.G, "M0,0", shadeHex(o.color || "#2f6fa8", 0.88), lw);
      E.ties = pth(E.G, "M0,0", null, 0, { stroke: "#e2d3a8", "stroke-width": f1(lw * 0.9) });
      E.spill = pth(E.G, "M0,0", null, 0, { stroke: "#a9c0cd", "stroke-width": f1(4 * s), opacity: 0 });
      E.hh = hh; E.dp = dp;
      return E;
    }
    function tarpGeo(o, E, t) {
      const yt = o.y - E.hh, dx = E.dp * 0.3, dy = E.dp * 0.36, w = o.x1 - o.x0, fill = clamp(kv(o.fill, t, 0), 0, 1);
      const sag = (o.sag ?? 0) + Math.min(dy * 0.9, w * (0.04 + 0.07 * fill)), cx = (o.x0 + o.x1) / 2 + dx / 2, cy = yt - dy / 2 + sag * 0.55;
      return { yt, dx, dy, w, fill, sag, cx, cy };
    }
    function drawTarp(E, o, t, on, S) {
      adopt(E, o, S); o._z = o.z ?? o.y;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const g = tarpGeo(o, E, t), { yt, dx, dy, w, fill, sag, cx, cy } = g, s = E.s;
      const A = [o.x0, yt], B = [o.x1, yt], A2 = [o.x0 + dx, yt - dy], B2 = [o.x1 + dx, yt - dy];
      const Fm = [(A[0] + B[0]) / 2, yt + sag * 0.9], Bm = [(A2[0] + B2[0]) / 2, yt - dy + sag * 0.5];
      E.back.setAttribute("d", `M${P2(A2)} Q${P2(Bm)} ${P2(B2)} L${P2([B2[0], B2[1] + E.hh * 0.18])} Q${P2([Bm[0], Bm[1] + E.hh * 0.15])} ${P2([A2[0], A2[1] + E.hh * 0.18])} Z`);
      E.top.setAttribute("d", `M${P2(A)} Q${P2(Fm)} ${P2(B)} L${P2(B2)} Q${P2(Bm)} ${P2(A2)} Z`);
      E.crease.setAttribute("d", `M${P2([A[0] + dx * 0.5, yt - dy * 0.5])} Q${P2([cx, cy + sag * 0.3])} ${P2([B[0] + dx * 0.5, yt - dy * 0.5])} M${P2(A)} L${P2([cx - w * 0.12, cy])} M${P2(B2)} L${P2([cx + w * 0.12, cy])}`);
      const rx = w * 0.34 * Math.sqrt(fill), ry = dy * 0.36 * Math.sqrt(fill);
      E.pool.setAttribute("d", fill > 0.02 ? ell(cx, cy, rx, Math.max(1, ry)) : "M0,0"); E.pool.setAttribute("opacity", fill > 0.02 ? 1 : 0);
      E.poolHi.setAttribute("d", fill > 0.02 ? `M${f1(cx - rx * 0.6)},${f1(cy - ry * 0.35)} Q${f1(cx - rx * 0.1)},${f1(cy - ry * 0.75)} ${f1(cx + rx * 0.35)},${f1(cy - ry * 0.55)}` : "M0,0");
      E.rings.forEach((p, i) => {
        if (!o.rain || fill < 0.05) { p.setAttribute("opacity", 0); return; }
        const u = (t * 1.6 + i * 0.37) % 1, j = Math.floor(t * 1.6 + i * 0.37), q = rng(hash("e27tr" + i + ":" + j)), px = cx + (q() - 0.5) * rx * 1.4, py = cy + (q() - 0.5) * ry * 1.2, r = (2 + 10 * u) * s * 0.6;
        p.setAttribute("d", ell(px, py, r, r * 0.4)); p.setAttribute("opacity", (0.8 * (1 - u)).toFixed(3));
      });
      E.front.setAttribute("d", `M${P2(A)} Q${P2(Fm)} ${P2(B)} L${P2([B[0], B[1] + E.hh * 0.14])} Q${P2([Fm[0], Fm[1] + E.hh * 0.12])} ${P2([A[0], A[1] + E.hh * 0.14])} Z`);
      E.ties.setAttribute("d", [A, B, A2, B2].map((p) => `M${P2(p)} L${P2([p[0] + 2 * s, p[1] + E.hh * 0.3])}`).join(" "));
      if (o.spill != null && t >= o.spill && fill > 0.6) { const lp = [Fm[0] + w * 0.05, (A[1] + 2 * Fm[1] + B[1]) / 4 + E.hh * 0.1], wob = Math.sin(t * 9) * 2 * s; E.spill.setAttribute("d", `M${P2(lp)} q${f1(4 * s + wob)},${f1(E.hh * 0.4)} ${f1(5 * s)},${f1(o.y - lp[1])}`); E.spill.setAttribute("opacity", 0.85); }
      else E.spill.setAttribute("opacity", 0);
    }
    OBJ.rain_tarp = { make: (g, o) => makeTarp(g, o), draw: (E, o, t, on, S) => drawTarp(E, o, t, on, S),
      point(E, o, name, t) { if (!E || !E.hh) return [o.x0, o.y]; const g = tarpGeo(o, E, t); return name === "lip" ? [(o.x0 + o.x1) / 2, g.yt + g.sag * 0.45 + E.hh * 0.2] : [g.cx, g.cy]; } };

    // ---------------------------------------------------------------- drain_cover: the square grate on the back straight
    // { type: "drain_cover", x, y (its middle on the track), w? (px, 70), persp? (0.34: its height on screen ÷ width; seen low = small),
    //   quad?: [tl, tr, br, bl] (exact corners instead), bars? (7), color? ("#3d4247"), wet?: true (a pale sheen), glint?: t | [t…]
    //   (a bright glint sweeps across: headlights / lightning), mark?: true (a fresh chalk tick beside it: your braking marker) } — a
    //   heavy steel frame with dark slots. Drawn behind the actors (on the ground).
    function makeDrain(g, o) {
      const w = o.w || 70, hq = w * (o.persp ?? 0.34), Q = o.quad || [[o.x - w / 2 + w * 0.08, o.y - hq / 2], [o.x + w / 2 - w * 0.08, o.y - hq / 2], [o.x + w / 2, o.y + hq / 2], [o.x - w / 2, o.y + hq / 2]];
      const E = { G: el("g", {}, g), Q }, lw = Math.max(1.2, w / 40), col = o.color || "#3d4247";
      pth(E.G, polyD(Q.map((p, i) => [p[0] + (i === 2 || i === 3 ? 2 : 0) * lw, p[1] + 2.2 * lw])), "#000", 0, { opacity: 0.35 });
      pth(E.G, polyD(Q), col, lw * 1.4);
      const n = o.bars ?? 7, inner = [bilin(Q, 0.1, 0.16), bilin(Q, 0.9, 0.16), bilin(Q, 0.9, 0.84), bilin(Q, 0.1, 0.84)];
      pth(E.G, polyD(inner), "#0b0c0d", lw * 0.7);
      let d = ""; for (let i = 1; i < n; i++) { const u = 0.1 + 0.8 * i / n; d += `M${P2(bilin(Q, u, 0.16))} L${P2(bilin(Q, u, 0.84))} `; }
      pth(E.G, d, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.4) }); pth(E.G, d, null, 0, { stroke: shadeHex(col, 1.15), "stroke-width": f1(lw * 1.2) });
      pth(E.G, `M${P2(bilin(Q, 0.02, 0.06))} L${P2(bilin(Q, 0.98, 0.06))}`, null, 0, { stroke: shadeHex(col, 1.7), "stroke-width": f1(lw * 0.8) });
      if (o.wet) pth(E.G, polyD([bilin(Q, 0.2, 0), bilin(Q, 0.45, 0), bilin(Q, 0.3, 1), bilin(Q, 0.05, 1)]), "#cfe0ea", 0, { opacity: 0.22 });
      if (o.mark) pth(E.G, `M${P2([Q[2][0] + w * 0.15, Q[2][1] - hq * 0.1])} l${f1(w * 0.08)},${f1(hq * 0.25)} l${f1(w * 0.2)},${f1(-hq * 0.6)}`, null, 0, { stroke: "#f2efe4", "stroke-width": f1(lw * 1.8) });
      E.band = pth(E.G, "M0,0", "#ffffff", 0, { opacity: 0 }); E.star = pth(E.G, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": f1(lw * 1.4), opacity: 0 });
      E.w = w; E.lw = lw; return E;
    }
    function drawDrain(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      let k = 0, u = 0;
      if (o.glint === true) { u = (t * 0.5) % 1; k = Math.sin(u * Math.PI); }
      else for (const a of tlist(o.glint)) { const q = (t - a) / 0.7; if (q >= 0 && q <= 1) { u = q; k = Math.sin(q * Math.PI); } }
      if (k <= 0.01) { E.band.setAttribute("opacity", 0); E.star.setAttribute("opacity", 0); return; }
      const Q = E.Q, a = clamp(u * 1.3 - 0.25, 0, 1);
      E.band.setAttribute("d", polyD([bilin(Q, a, 0), bilin(Q, Math.min(1, a + 0.14), 0), bilin(Q, Math.max(0, a + 0.02), 1), bilin(Q, Math.max(0, a - 0.12), 1)])); E.band.setAttribute("opacity", (0.55 * k).toFixed(3));
      const c = bilin(Q, clamp(a + 0.05, 0, 1), 0.1); E.star.setAttribute("d", star(c[0], c[1], E.w * 0.04, E.w * (0.18 + 0.2 * k), 8, 0.3)); E.star.setAttribute("opacity", k.toFixed(3));
    }
    OBJ.drain_cover = { make: (g, o) => makeDrain(g, o), draw: (E, o, t, on) => drawDrain(E, o, t, on) };

    // ---------------------------------------------------------------- thuds: fists hammering on a door / shutter / car window
    // { type: "thuds", area: [x0, y0, x1, y1] | points: [[x, y], …], hammer?: [[t0, t1]] (blows at `rate`/s, 5), times?: [t…] (single
    //   blows), size? (px, 26), dents?: true (each blow leaves a small dark dent that fades over 1.5 s), color? ("#fff6e0"), seed? } —
    //   comic impact marks: a burst of short bold strokes + a ring at the struck point, 0.22 s each. Drawn in front. Pair with a
    //   `shake` on the door / shutter and the SFX bed of fists.
    function makeThuds(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, r = rng(hash("e27th" + (o.seed ?? 0)));
      E.ts = beats(o.times, o.hammer, o.rate, o.seed ?? 0).map((t) => { const p = o.points ? o.points[Math.floor(r() * o.points.length)] : [lerp(o.area[0], o.area[2], r()), lerp(o.area[1], o.area[3], r())]; return { t, p, rot: r() * 6 }; });
      E.dent = Array.from({ length: 6 }, () => el("ellipse", { fill: "#000", opacity: 0 }, E.G));
      E.ring = Array.from({ length: 3 }, () => el("circle", { fill: "none", stroke: o.color || "#fff6e0", opacity: 0 }, E.G));
      E.ink = Array.from({ length: 3 }, () => pth(E.G, "M0,0", null, 0, { stroke: INK, opacity: 0 }));
      E.ray = Array.from({ length: 3 }, () => pth(E.G, "M0,0", null, 0, { stroke: o.color || "#fff6e0", opacity: 0 }));
      return E;
    }
    function drawThuds(E, o, t, on) {
      const sz = o.size || 26, live = on ? E.ts.filter((b) => t >= b.t && t < b.t + 0.22).slice(-3) : [], old = on && o.dents !== false ? E.ts.filter((b) => t >= b.t && t < b.t + 1.5).slice(-6) : [];
      E.dent.forEach((d, i) => { const b = old[i]; if (!b) { d.setAttribute("opacity", 0); return; } const u = (t - b.t) / 1.5; d.setAttribute("cx", f1(b.p[0])); d.setAttribute("cy", f1(b.p[1])); d.setAttribute("rx", f1(sz * 0.28)); d.setAttribute("ry", f1(sz * 0.2)); d.setAttribute("opacity", (0.35 * (1 - u)).toFixed(3)); });
      for (let i = 0; i < 3; i++) {
        const b = live[i]; if (!b) { E.ring[i].setAttribute("opacity", 0); E.ink[i].setAttribute("opacity", 0); E.ray[i].setAttribute("opacity", 0); continue; }
        const u = (t - b.t) / 0.22, e = 1 - (1 - u) * (1 - u), [x, y] = b.p;
        E.ring[i].setAttribute("cx", f1(x)); E.ring[i].setAttribute("cy", f1(y)); E.ring[i].setAttribute("r", f1(sz * (0.3 + 0.7 * e))); E.ring[i].setAttribute("stroke-width", f1(sz * 0.1 * (1 - u) + 0.6)); E.ring[i].setAttribute("opacity", (0.9 * (1 - u)).toFixed(3));
        let d = ""; for (let k = 0; k < 7; k++) { const a = b.rot + k * 0.9, r0 = sz * (0.45 + 0.35 * e), r1 = r0 + sz * (0.45 + 0.25 * (k % 2)) * (1 - 0.5 * u); d += `M${f1(x + Math.cos(a) * r0)},${f1(y + Math.sin(a) * r0)} L${f1(x + Math.cos(a) * r1)},${f1(y + Math.sin(a) * r1)} `; }
        E.ink[i].setAttribute("d", d); E.ink[i].setAttribute("stroke-width", f1(sz * 0.2)); E.ink[i].setAttribute("opacity", (1 - u).toFixed(3));
        E.ray[i].setAttribute("d", d); E.ray[i].setAttribute("stroke-width", f1(sz * 0.1)); E.ray[i].setAttribute("opacity", (1 - u).toFixed(3));
      }
    }
    OBJ.thuds = { make: (g, o) => makeThuds(g, o), draw: (E, o, t, on) => drawThuds(E, o, t, on) };

    // ---------------------------------------------------------------- shutter: the steel roller shutter at the top of the Corkscrew
    // { type: "shutter", quad: [tl, tr, br, bl] (the opening: top = under the drum box, bottom = the floor) | door: "<plates_meta door>"
    //   (its quad), open: [[t, 0..1]] (1 = rolled up, 0 = down on the floor; same meaning as rolldoor), paint?: true (the code
    //   curtain: slats, bottom rail with a rubber lip, side guides) | false (over a plate-cut `rolldoor { door }` with the same
    //   `open`: only the panel + marks), color? ("#7b848b"), panel?: { u? (0.5: across), v? (0.42: its middle above the bottom rail ÷
    //   the opening height), w? (0.16), h? (0.11) } | false (the small glass panel, riding on the curtain), behind?: { n? (3), at?,
    //   sit?: t (the faces sink: the dead sit down), lit? } (grey dead faces + palms pressed to the panel; none = dark glass), hammer?:
    //   [[t0, t1]] (forty fists: the curtain shakes and bulges, thud marks burst on it), rate? (6), shake?: [[t, dur, amp]] (one slam),
    //   z? } — sorted with the actors at the bottom y (drawn behind people standing in front of it). Points `panel`, `bottom`, `switch`.
    function shutterQuad(o, S) { if (o.quad) return o.quad; const d = o.door && (plateMeta(S.plate).doors || {})[o.door]; return d && d.quad ? d.quad : [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]]; }
    function makeShutter(g, o) {
      const S = o._stage, Q = shutterQuad(o, S), Hq = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]), lw = Math.max(1.2, Hq / 160), col = o.color || "#7b848b";
      const E = { G: el("g", {}, g), Q, Hq, lw };
      if (o.paint !== false) {
        E.guides = pth(E.G, "M0,0", "#3e4449", lw);
        E.panelBody = pth(E.G, "M0,0", col, lw * 1.2);
        E.slatsD = pth(E.G, "M0,0", null, 0, { stroke: shadeHex(col, 0.62), "stroke-width": f1(lw * 1.1) });
        E.slatsL = pth(E.G, "M0,0", null, 0, { stroke: shadeHex(col, 1.28), "stroke-width": f1(lw * 0.8) });
        E.rail = pth(E.G, "M0,0", "#4a5056", lw * 1.2); E.lip = pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": f1(lw * 3) });
        if (o.hood !== false) { // the drum box over the opening: a steel box with a lit lower lip and bolts
          const [tl, tr] = Q, hh = Hq * 0.1, gw = lw * 6, a = [tl[0] - gw, tl[1] + lw], b = [tr[0] + gw, tr[1] + lw];
          pth(E.G, polyD([[a[0], a[1] - hh], [b[0], b[1] - hh], b, a]), shadeHex(col, 0.78), lw * 1.3);
          pth(E.G, `M${P2([a[0] + lw, a[1] - lw * 1.5])} L${P2([b[0] - lw, b[1] - lw * 1.5])}`, null, 0, { stroke: shadeHex(col, 1.3), "stroke-width": f1(lw) });
          let d = ""; for (let i = 0; i <= 6; i++) { const q = [lerp(a[0], b[0], i / 6), lerp(a[1], b[1], i / 6) - hh * 0.55]; d += circ(q[0], q[1], lw * 1.1); } pth(E.G, d, "#9aa1a7", lw * 0.5);
        }
      }
      if (o.panel !== false) {
        E.pg = el("g", {}, E.G); const cid = id27("c"); E.cp = el("path", {}, el("clipPath", { id: cid }, el("defs", {}, E.G)));
        E.glass = pth(E.pg, "M0,0", o.behind && o.behind.lit ? "#3b4a52" : "#16202a", 0);
        E.faces = el("g", { "clip-path": `url(#${cid})` }, E.pg);
        const nb = o.behind ? o.behind.n ?? 3 : 0, r = rng(hash("e27sh" + (o.seed ?? 0)));
        E.F = Array.from({ length: nb }, (_, i) => { const G = el("g", {}, E.faces); const head = pth(G, circ(0, 0, 10), "#9aa596", 2.2); pth(G, circ(-3.5, -1, 1.5) + circ(3.5, -1, 1.5), INK, 0); const mouth = pth(G, "M-3,5 L3,5", null, 0, { stroke: INK, "stroke-width": 1.6 }); const palm = pth(G, ell(13, -4, 4.5, 6), "#9aa596", 1.8); return { G, head, mouth, palm, u: (i + 0.5) / nb + (r() - 0.5) * 0.12, v: 0.55 + (r() - 0.5) * 0.2, ph: r() * 6, side: r() < 0.5 ? -1 : 1 }; });
        E.sheen = pth(E.pg, "M0,0", "#d8e6ee", 0, { opacity: 0.28 });
        E.frame = pth(E.pg, "M0,0", "none", lw * 1.6);
      }
      E.T = o.hammer ? beats(null, o.hammer, o.rate ?? 6, o.seed ?? 3) : [];
      E.marks = o.hammer ? (() => { const G = el("g", {}, E.G); return makeThuds(G, { times: [], hammer: [], seed: 1 }); })() : null;
      if (E.marks) E.marks.ts = E.T.map((t, i) => ({ t, p: null, rot: i * 1.7, k: [((i * 0.37) % 1), 0.2 + ((i * 0.61) % 1) * 0.65] }));
      return E;
    }
    function drawShutter(E, o, t, on, S) {
      adopt(E, o, S);
      const Q0 = E.Q; o._z = o.z ?? Math.max(Q0[2][1], Q0[3][1]) - 1;
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const v = clamp(kv(o.open, t, 0), 0, 1), c = 1 - v; // c = the share of the opening the curtain covers
      let dx = 0, dy = 0, bulge = 0;
      for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; dx += Math.sin((t - a) * 60) * (amp ?? 3) * k; }
      for (const b of E.T) { const w = t - b; if (w >= 0 && w < 0.18) { const k = 1 - w / 0.18; dx += Math.sin(w * 90 + b) * E.Hq * 0.006 * k; dy += Math.cos(w * 70) * E.Hq * 0.003 * k; bulge = Math.max(bulge, k); } }
      const Q = Q0.map((p) => [p[0] + dx, p[1] + dy]), [tl, tr, br, bl] = Q, L = (u) => [lerp(tl[0], bl[0], u), lerp(tl[1], bl[1], u)], R = (u) => [lerp(tr[0], br[0], u), lerp(tr[1], br[1], u)];
      const lb = L(c), rb = R(c), bg = bulge * E.Hq * 0.025, mid = [(lb[0] + rb[0]) / 2, (lb[1] + rb[1]) / 2 + bg];
      if (E.panelBody) {
        const gw = E.lw * 4;
        E.guides.setAttribute("d", polyD([[Q0[0][0] - gw, Q0[0][1]], [Q0[0][0] + gw * 0.4, Q0[0][1]], [Q0[3][0] + gw * 0.4, Q0[3][1]], [Q0[3][0] - gw, Q0[3][1]]]) + polyD([[Q0[1][0] - gw * 0.4, Q0[1][1]], [Q0[1][0] + gw, Q0[1][1]], [Q0[2][0] + gw, Q0[2][1]], [Q0[2][0] - gw * 0.4, Q0[2][1]]]));
        const vis = c > 0.005;
        E.panelBody.setAttribute("d", vis ? `M${P2(tl)} L${P2(tr)} L${P2(rb)} Q${P2(mid)} ${P2(lb)} Z` : "M0,0");
        let d1 = "", d2 = ""; const n = Math.max(4, Math.round(E.Hq / 22));
        for (let i = 1; i <= n * 2; i++) { const u = c - i / n; if (u <= 0.002) break; const p = L(u), q = R(u), m2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + bg * (u / Math.max(0.01, c))]; d1 += `M${P2(p)} Q${P2(m2)} ${P2(q)} `; const off = E.lw * 1.4; d2 += `M${P2([p[0], p[1] + off])} Q${P2([m2[0], m2[1] + off])} ${P2([q[0], q[1] + off])} `; }
        E.slatsD.setAttribute("d", vis ? d1 || "M0,0" : "M0,0"); E.slatsL.setAttribute("d", vis ? d2 || "M0,0" : "M0,0");
        const rh = E.Hq * 0.035, lbT = [lb[0], lb[1] - rh], rbT = [rb[0], rb[1] - rh], midT = [mid[0], mid[1] - rh];
        E.rail.setAttribute("d", vis ? `M${P2(lbT)} Q${P2(midT)} ${P2(rbT)} L${P2(rb)} Q${P2(mid)} ${P2(lb)} Z` : "M0,0");
        E.lip.setAttribute("d", vis ? `M${P2(lb)} Q${P2(mid)} ${P2(rb)}` : "M0,0");
      }
      if (E.pg) {
        const P = o.panel || {}, pu = P.u ?? 0.5, pv = P.v ?? 0.42, pw = P.w ?? 0.16, ph = P.h ?? 0.11, vc = c - pv; // the panel's middle in opening units
        const vis = vc - ph / 2 > 0.01;
        E.pg.setAttribute("opacity", vis ? 1 : 0);
        if (vis) {
          const q = [bilin(Q, pu - pw / 2, vc - ph / 2), bilin(Q, pu + pw / 2, vc - ph / 2), bilin(Q, pu + pw / 2, vc + ph / 2), bilin(Q, pu - pw / 2, vc + ph / 2)];
          E.glass.setAttribute("d", polyD(q)); E.cp.setAttribute("d", polyD(q)); E.frame.setAttribute("d", polyD(q));
          E.sheen.setAttribute("d", polyD([bilin(Q, pu - pw * 0.3, vc - ph / 2), bilin(Q, pu - pw * 0.12, vc - ph / 2), bilin(Q, pu - pw * 0.34, vc + ph / 2), bilin(Q, pu - pw * 0.5, vc + ph / 2)]));
          const B = o.behind || {}, pwPx = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), sc = pwPx / 60, sunk = B.sit != null ? smooth(seg(t, B.sit, B.sit + 2.5)) : 0, ham = inRanges(o.hammer, t);
          E.F.forEach((F, i) => {
            const shown = t >= (B.at ?? -1e9);
            const p = bilin(Q, pu - pw / 2 + pw * F.u, vc - ph / 2 + ph * (F.v + sunk * (0.55 + 0.15 * i) + 0.03 * Math.sin(t * 1.7 + F.ph)));
            const slap = ham ? Math.max(0, Math.sin(t * 9 + F.ph * 3)) : 0;
            F.G.setAttribute("transform", `translate(${P2(p)}) scale(${f1(sc * (1 + 0.04 * slap))})`); F.G.setAttribute("opacity", shown ? 1 : 0);
            F.palm.setAttribute("opacity", sunk > 0.5 ? 0 : 1); F.palm.setAttribute("transform", `translate(${f1(F.side < 0 ? -26 : 0)},${f1(-6 * slap)})`);
          });
        }
      }
      if (E.marks) { // thud marks spread over the visible curtain
        E.marks.ts.forEach((b) => { const uu = clamp(c - b.k[1] * c, 0.03, Math.max(0.03, c - 0.04)); b.p = bilin(Q, 0.12 + 0.76 * b.k[0], uu); });
        drawThuds(E.marks, { size: E.Hq * 0.1 }, t, on && c > 0.08);
      }
    }
    OBJ.shutter = { make: (g, o) => makeShutter(g, o), draw: (E, o, t, on, S) => drawShutter(E, o, t, on, S),
      point(E, o, name, t, S) { const Q = shutterQuad(o, S), c = 1 - clamp(kv(o.open, t, 0), 0, 1), P = o.panel || {}; if (name === "bottom") return bilin(Q, 0.5, c); if (name === "switch") return bilin(Q, 1.12, 0.55); return bilin(Q, P.u ?? 0.5, c - (P.v ?? 0.42)); } };

    // ---------------------------------------------------------------- chain_winch: the shutter's manual chain winch on the wall
    // { type: "chain_winch", x, y (the gearbox's middle on the wall), bottom (y of the chain loop's bottom ≈ waist height), s? (px per
    //   rig unit; default 0.6 × the plate scale at `bottom`), wind?: [[t0, t1]] | [[t0, t1, dir]] (someone hauls the chain: the gears
    //   and the chain run; dir 1 = the shutter goes UP), speed? (90), side? (1: the chain sprocket on the right of the gearbox), color?
    //   } — a grey gearbox plate with four bolts, a big toothed wheel + a small pinion turning, the shaft up to the drum, and the hand
    //   chain (the E025 `hand_chain`) hanging in a loop. Drawn behind the actors. `grip: { obj: "<id>", hand }` puts a hand on the
    //   front strand (point `grip`); hand-over-hand = alternate the `pull` pose / IK on the beat of `wind`.
    function makeWinch(g, o) {
      const S = o._stage, s = o.s || scaleAt(S.plate, o.bottom) * 0.6, E = { G: el("g", {}, g), s }, side = o.side ?? 1, lw = Math.max(1, 2.2 * s);
      E.chainO = { x: o.x + side * 30 * s, top: o.y + 2 * s, bottom: o.bottom, s, haul: o.wind || [], speed: o.speed ?? 90, color: o.chainColor };
      pth(E.G, `M${f1(o.x - side * 18 * s)},${f1(o.y - 60 * s)} L${f1(o.x - side * 18 * s)},${f1(o.y - 22 * s)}`, null, 0, { stroke: INK, "stroke-width": f1(9 * s) });
      pth(E.G, `M${f1(o.x - side * 18 * s)},${f1(o.y - 60 * s)} L${f1(o.x - side * 18 * s)},${f1(o.y - 22 * s)}`, null, 0, { stroke: "#8b9399", "stroke-width": f1(5 * s) });
      el("rect", { x: f1(o.x - 34 * s), y: f1(o.y - 26 * s), width: f1(68 * s), height: f1(50 * s), rx: f1(5 * s), fill: o.color || "#5b646b", stroke: INK, "stroke-width": f1(lw * 1.3) }, E.G);
      pth(E.G, [[-28, -20], [28, -20], [28, 18], [-28, 18]].map(([a, b]) => circ(o.x + a * s, o.y + b * s, 2.4 * s)).join(""), "#9aa1a7", lw * 0.6);
      pth(E.G, `M${f1(o.x - 31 * s)},${f1(o.y - 23 * s)} L${f1(o.x + 31 * s)},${f1(o.y - 23 * s)}`, null, 0, { stroke: "#8f989f", "stroke-width": f1(lw) });
      const gear = (r, teeth) => { let d = ""; for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * 6.283, a2 = ((i + 1) / (teeth * 2)) * 6.283, rr = i % 2 ? r : r * 1.16; d += `${i ? "L" : "M"}${f1(Math.cos(a) * rr)},${f1(Math.sin(a) * rr)} L${f1(Math.cos(a2) * rr)},${f1(Math.sin(a2) * rr)} `; } return d + "Z"; };
      E.big = el("g", {}, E.G); pth(E.big, gear(15, 14), "#9aa2a8", lw); pth(E.big, circ(0, 0, 10), "#7d858c", lw * 0.7); pth(E.big, "M-10,0 L10,0 M0,-10 L0,10", null, 0, { stroke: "#5b6369", "stroke-width": f1(2.4) }); pth(E.big, circ(0, 0, 3.4), "#c9cdd1", lw * 0.6);
      E.small = el("g", {}, E.G); pth(E.small, gear(6.5, 7), "#b8bec3", lw * 0.8); pth(E.small, circ(0, 0, 2.2), "#5b6369", 0);
      E.chainG = el("g", {}, E.G); E.chain = OBJ.hand_chain.make(E.chainG, E.chainO);
      E.lw = lw; return E;
    }
    function drawWinch(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const s = E.s; let run = 0; for (const [a, b, dir] of o.wind || []) if (t > a) run += (Math.min(t, b) - a) * (dir ?? 1);
      const ang = run * (o.speed ?? 90) * 0.9; // deg
      E.big.setAttribute("transform", `translate(${f1(o.x - (o.side ?? 1) * 6 * s)},${f1(o.y)}) scale(${s.toFixed(3)}) rotate(${f1(ang)})`);
      E.small.setAttribute("transform", `translate(${f1(o.x + (o.side ?? 1) * 16 * s)},${f1(o.y - 4 * s)}) scale(${s.toFixed(3)}) rotate(${f1(-ang * 2.2)})`);
      OBJ.hand_chain.draw(E.chain, E.chainO, t, on, S);
    }
    OBJ.chain_winch = { make: (g, o) => makeWinch(g, o), draw: (E, o, t, on, S) => drawWinch(E, o, t, on, S),
      gripPt: (o, t, S) => { const s = o.s || scaleAt(S.plate, o.bottom) * 0.6, cx = o.x + (o.side ?? 1) * 30 * s; return [cx - 16 * s * 0.9, lerp(o.y, o.bottom, 0.72)]; },
      point(E, o, name, t, S) { const s = o.s || scaleAt(S.plate, o.bottom) * 0.6, cx = o.x + (o.side ?? 1) * 30 * s; return name === "box" ? [o.x, o.y] : [cx - 16 * s * 0.9, lerp(o.y, o.bottom, 0.72)]; } };

    // ---------------------------------------------------------------- floodlights: roof floodlight heads on poles
    // { type: "floodlights", heads: [[x, y], …] (the lamp faces' middles) | x, y, n?, gap? (a row), ground?: y (poles down to it; a pole
    //   per head) | poles: false, size? (px: lamp face width, 58), aim?: [x, y] (where every cone points) | angle? (deg from straight
    //   down, + toward +x; 25), len? (px, 620), spread? (deg, 30), lit?: true (static on), keys?: [[t, 0|1]] (switch on / off), flashes?:
    //   { at, n? (5), on? (0.3), off? (0.3) } (Hugo's five flashes), color? ("#fff3d2"), pool?: true (a lit patch where each cone lands),
    //   haze? (0.2: the cone strength), front?: false } — steel heads (housing, bright face, a yoke) on tall grey poles; the cones and
    //   the pools are soft light over the plate (under the figures). Off = dark glass, no cone.
    function floodHeads(o) { if (o.heads) return o.heads; const n = o.n ?? 3; return Array.from({ length: n }, (_, i) => [o.x + i * (o.gap ?? 260), o.y]); }
    function makeFloodlights(g, o) { // own name: a second makeFlood would replace the flood wash maker above (hoisting)
      const E = { G: el("g", {}, g), H: [] }, sz = o.size || 58, col = o.color || "#fff3d2", lw = Math.max(1.2, sz / 14);
      E.coneG = el("g", {}, E.G); E.poolG = el("g", {}, E.G); E.hg = el("g", {}, E.G);
      floodHeads(o).forEach(([x, y], i) => {
        const aim = o.aim || [x + Math.tan(((o.angle ?? 25) * D2R)) * (o.len ?? 620), y + (o.len ?? 620)], a = Math.atan2(aim[1] - y, aim[0] - x), L = Math.min(o.len ?? 9999, Math.hypot(aim[0] - x, aim[1] - y)), sp = ((o.spread ?? 30) / 2) * D2R;
        const gid = id27("lg"), lg = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: f1(x), y1: f1(y), x2: f1(x + Math.cos(a) * L), y2: f1(y + Math.sin(a) * L) }, el("defs", {}, E.G));
        el("stop", { offset: 0, "stop-color": col, "stop-opacity": 0.75 }, lg); el("stop", { offset: 0.6, "stop-color": col, "stop-opacity": 0.22 }, lg); el("stop", { offset: 1, "stop-color": col, "stop-opacity": 0 }, lg);
        const p1 = [x + Math.cos(a - sp) * L, y + Math.sin(a - sp) * L], p2 = [x + Math.cos(a + sp) * L, y + Math.sin(a + sp) * L], n0 = [-Math.sin(a) * sz * 0.45, Math.cos(a) * sz * 0.45];
        const cone = el("path", { fill: `url(#${gid})`, opacity: 0 }, E.coneG);
        cone.setAttribute("d", `M${P2([x - n0[0], y - n0[1]])} L${P2(p1)} Q${P2([x + Math.cos(a) * L * 1.04, y + Math.sin(a) * L * 1.04])} ${P2(p2)} L${P2([x + n0[0], y + n0[1]])} Z`);
        const end = [x + Math.cos(a) * L * 0.95, y + Math.sin(a) * L * 0.95], pr = L * Math.tan(sp) * 1.1;
        const pool = el("ellipse", { cx: f1(end[0]), cy: f1(end[1]), rx: f1(pr), ry: f1(pr * 0.32), fill: radG(E.G, col, 0.7), opacity: 0 }, E.poolG);
        const HG = el("g", { transform: `translate(${f1(x)},${f1(y)})` }, E.hg);
        if (o.poles !== false && o.ground != null) { pth(HG, `M0,${f1(sz * 0.3)} L0,${f1(o.ground - y)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 3.2) }); pth(HG, `M0,${f1(sz * 0.3)} L0,${f1(o.ground - y)}`, null, 0, { stroke: "#6c757c", "stroke-width": f1(lw * 1.6) }); pth(HG, `M${f1(-sz * 0.3)},${f1(o.ground - y)} L${f1(sz * 0.3)},${f1(o.ground - y)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2) }); }
        pth(HG, `M${f1(-sz * 0.62)},${f1(-sz * 0.1)} L${f1(-sz * 0.62)},${f1(sz * 0.32)} L${f1(sz * 0.62)},${f1(sz * 0.32)} L${f1(sz * 0.62)},${f1(-sz * 0.1)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 2.4) }); // the yoke
        pth(HG, `M${f1(-sz * 0.62)},${f1(-sz * 0.1)} L${f1(-sz * 0.62)},${f1(sz * 0.32)} L${f1(sz * 0.62)},${f1(sz * 0.32)} L${f1(sz * 0.62)},${f1(-sz * 0.1)}`, null, 0, { stroke: "#7c858c", "stroke-width": f1(lw * 1.1) });
        const box = el("g", { transform: `rotate(${f1(a / D2R - 90)})` }, HG);
        pth(box, polyD([[-sz * 0.55, -sz * 0.42], [sz * 0.55, -sz * 0.42], [sz * 0.5, sz * 0.18], [-sz * 0.5, sz * 0.18]]), "#3c4247", lw * 1.2);
        pth(box, `M${f1(-sz * 0.35)},${f1(-sz * 0.42)} L${f1(-sz * 0.35)},${f1(-sz * 0.6)} M0,${f1(-sz * 0.42)} L0,${f1(-sz * 0.6)} M${f1(sz * 0.35)},${f1(-sz * 0.42)} L${f1(sz * 0.35)},${f1(-sz * 0.6)}`, null, 0, { stroke: INK, "stroke-width": f1(lw * 1.4) }); // cooling fins
        const face = pth(box, polyD([[-sz * 0.5, sz * 0.12], [sz * 0.5, sz * 0.12], [sz * 0.44, sz * 0.32], [-sz * 0.44, sz * 0.32]]), "#4c565e", lw);
        const halo = el("circle", { cx: 0, cy: f1(sz * 0.3), r: f1(sz * 1.6), fill: radG(box, col, 0.9), opacity: 0 }, box);
        E.H.push({ cone, pool, face, halo, ph: i * 0.07 });
      });
      return E;
    }
    function floodOn(o, t, i) {
      if (o.flashes) { const [k] = flashK(t - (i || 0) * 0.02, o.flashes, { n: 5, on: 0.3, off: 0.3 }); return k; }
      if (o.keys) return kv(o.keys, t, 0) > 0.5 ? 1 : 0;
      return o.lit === false ? 0 : 1;
    }
    function drawFloodlights(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const hz = o.haze ?? 0.2;
      E.H.forEach((H, i) => { const k = floodOn(o, t, i); H.cone.setAttribute("opacity", (k * hz * 2.4).toFixed(3)); H.pool.setAttribute("opacity", o.pool === false ? 0 : (k * 0.55).toFixed(3)); H.face.setAttribute("fill", k > 0.4 ? "#fffdf2" : "#4c565e"); H.halo.setAttribute("opacity", (k * 0.95).toFixed(3)); });
    }
    OBJ.floodlights = { make: (g, o) => makeFloodlights(g, o), draw: (E, o, t, on) => drawFloodlights(E, o, t, on) };

    // ---------------------------------------------------------------- blink_lights / car_alarm
    // { type: "blink_lights", points: [[x, y] | [x, y, color]], color? ("#ffae22" amber), rate? (blinks/s, 1.5), duty? (0.5), size? (px,
    //   12), pattern?: "together" | "alternate" (odd/even points swap) | "alarm" (fast double flash, 2.4/s) | "chase", halo? (× size, 4),
    //   ring?: [x, y] (sound arcs: the alarm's wail), ringScale?, at, until } — little lamps that blink on the beat (indicators, hazard
    //   lights, a beacon); the lamp itself is a bright dot with a white core + soft halo, dark between blinks (the painted lamp shows).
    //   `car_alarm` = the same with pattern "alarm" and the sound arcs on (ring defaults to the points' middle, a little above).
    function makeBlink(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g), P: [] }, sz = o.size || 12;
      (o.points || []).forEach((p) => { const c = p[2] || o.color || "#ffae22"; E.P.push({ x: p[0], y: p[1], halo: el("circle", { cx: f1(p[0]), cy: f1(p[1]), r: f1(sz * (o.halo ?? 4)), fill: radG(E.G, c, 0.85), opacity: 0 }, E.G), dot: el("circle", { cx: f1(p[0]), cy: f1(p[1]), r: f1(sz * 0.5), fill: c, opacity: 0 }, E.G), core: el("circle", { cx: f1(p[0]), cy: f1(p[1]), r: f1(sz * 0.24), fill: "#fffbe8", opacity: 0 }, E.G) }); });
      if (o.ring || o._alarm) { const pts = o.points || [[0, 0]], c = o.ring || [pts.reduce((a, p) => a + p[0], 0) / pts.length, Math.min(...pts.map((p) => p[1])) - sz * 3]; E.rc = c; E.rings = OBJ.ringwaves.make(el("g", {}, E.G), { color: o.ringColor || "#fff3c4" }); }
      return E;
    }
    function blinkK(o, t, i) {
      const a = o.at || 0, tt = t - a, pat = o.pattern || (o._alarm ? "alarm" : "together");
      if (pat === "alarm") { const c = (tt * (o.rate ?? 1.2)) % 1; return c < 0.16 || (c > 0.3 && c < 0.46) ? 1 : 0; }
      const r = o.rate ?? 1.5, c = (tt * r + (pat === "alternate" && i % 2 ? 0.5 : 0) + (pat === "chase" ? i * 0.15 : 0)) % 1;
      return c < (o.duty ?? 0.5) ? 1 : 0;
    }
    function drawBlink(E, o, t, on) {
      E.P.forEach((P, i) => { const k = on ? blinkK(o, t, i) : 0; P.halo.setAttribute("opacity", (0.9 * k).toFixed(2)); P.dot.setAttribute("opacity", k); P.core.setAttribute("opacity", k); });
      if (E.rings) OBJ.ringwaves.draw(E.rings, { x: E.rc[0], y: E.rc[1], scale: o.ringScale || 1, period: 0.5 }, t, on);
    }
    OBJ.blink_lights = { make: (g, o) => makeBlink(g, o), draw: (E, o, t, on) => drawBlink(E, o, t, on) };
    OBJ.car_alarm = { make: (g, o) => { o._alarm = true; return makeBlink(g, o); }, draw: (E, o, t, on) => drawBlink(E, o, t, on) };

    // ---------------------------------------------------------------- launch_film: the house-sized screen above the launch stage
    // { type: "launch_film", quad: [tl, tr, bl] (as `screen`: the picture's corners on the plate), h? (local height for a 400-wide
    //   picture, 225 = 16:9), at? (film time 0 = the shot's `at`), t0? (film seconds already run at `at`), loop? (s, 9: the wide lap
    //   then the close pass), scene?: "cut" (wide → close → wide …) | "wide" | "close", text?: ["Tonight.", "Ridge Park.", "Two a.m."],
    //   textAt?: [t…] (shot times each line appears; default at + 1.2 / 2.0 / 2.8), textPos?: "left" | "bottom" | "center" (stacked mid-screen), glow? (0.16: the
    //   screen's light on the stage round it), flicker?, off?: t (the screen dies) } — a dark hill under a night sky, a pale circuit
    //   ribbon round it with a hairpin, a WHITE single-seat car (open cockpit, wings, big black wheels; no text, no numbers) running
    //   the lap with its light trail; the close pass is the car side-on at speed over a streaking track. The words are code text in
    //   League Gothic, white with a dark shadow.
    function filmCar(G, lw) { // side view, facing +x, origin = between the wheels on the ground, ≈ 64 × 16 local units
      pth(G, "M-31,-13 L-22,-13 L-22,-10 L-31,-10 Z M-26,-10 L-26,-5", "#f4f4ee", lw); // rear wing + post
      pth(G, "M-30,-4 C-30,-7 -27,-8 -22,-8 L-11,-8 C-8,-8 -6,-12 -2,-12 L3,-12 C6,-12 7,-9 9,-8 L22,-6.5 C27,-6 31,-5 33,-3 L33,-1.5 L-30,-1.5 Z", "#f4f4ee", lw);
      pth(G, "M-4,-8.4 C-3,-11.4 4,-11.6 6.5,-8.4 Z", "#15171a", lw * 0.6); // the open cockpit
      pth(G, "M-3,-12 C-1,-15 4,-15 6,-12", null, 0, { stroke: INK, "stroke-width": lw }); // the halo bar over the cockpit
      pth(G, "M27,-0.5 L36,-0.5 L36,1.2 L27,1.2 Z", "#f4f4ee", lw * 0.8); // front wing
      pth(G, "M-14,-7 L2,-7", null, 0, { stroke: "#c9ccd0", "stroke-width": lw * 0.7 });
      return [el("g", {}, G), el("g", {}, G)].map((W, i) => { W.setAttribute("transform", `translate(${i ? 22 : -20},-4.5)`); pth(W, circ(0, 0, 5.4), "#111214", lw); pth(W, circ(0, 0, 3), "#2b2e33", lw * 0.5); pth(W, circ(0, 0, 1.2), "#9aa1a8", 0); pth(W, "M0,-3 L0,-1.6", null, 0, { stroke: "#6b7178", "stroke-width": lw * 0.6 }); return W; });
    }
    const filmLap = (u) => { const a = u * 6.283; return [212 + 136 * Math.cos(a) + 30 * Math.cos(2 * a) + 9 * Math.cos(3 * a), 146 + 36 * Math.sin(a) + 16 * Math.sin(2 * a) - 9 * Math.cos(3 * a)]; };
    function makeFilm(g, o, id) {
      const W = 400, Hh = o.h || 225, [p0, p1, p3] = o.quad;
      const M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]];
      const G = el("g", { opacity: 0, transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g), E = { G, Hh };
      E.glow = el("rect", { x: -70, y: -60, width: W + 140, height: Hh + 120, rx: 60, fill: radG(G, "#cfe0ff", 1), opacity: 0 }, G);
      const cid = id27("fc"), cp = el("clipPath", { id: cid }, el("defs", {}, G)); el("rect", { x: 0, y: 0, width: W, height: Hh }, cp);
      const C = el("g", { "clip-path": `url(#${cid})` }, G);
      // scene A: the hill circuit at night
      E.A = el("g", {}, C);
      const sky = id27("sk"), lg = el("linearGradient", { id: sky, x1: 0, y1: 0, x2: 0, y2: 1 }, el("defs", {}, E.A)); el("stop", { offset: 0, "stop-color": "#060a16" }, lg); el("stop", { offset: 1, "stop-color": "#1b2440" }, lg);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: `url(#${sky})` }, E.A);
      const r = rng(hash("e27film")); let st = ""; for (let i = 0; i < 26; i++) st += circ(r() * W, r() * Hh * 0.45, 0.6 + r() * 0.9); pth(E.A, st, "#dfe6ff", 0, { opacity: 0.7 });
      pth(E.A, `M0,${f1(Hh * 0.6)} C60,${f1(Hh * 0.5)} 120,${f1(Hh * 0.34)} 210,${f1(Hh * 0.3)} C290,${f1(Hh * 0.28)} 350,${f1(Hh * 0.46)} 400,${f1(Hh * 0.56)} L400,${f1(Hh)} L0,${f1(Hh)} Z`, "#101828", 3, { stroke: "#4d5d80" });
      pth(E.A, `M20,${f1(Hh * 0.6)} C90,${f1(Hh * 0.46)} 150,${f1(Hh * 0.36)} 210,${f1(Hh * 0.335)}`, null, 0, { stroke: "#6d7fa6", "stroke-width": 1.2, opacity: 0.7 });
      pth(E.A, `M0,${f1(Hh * 0.82)} C100,${f1(Hh * 0.74)} 300,${f1(Hh * 0.76)} 400,${f1(Hh * 0.86)} L400,${f1(Hh)} L0,${f1(Hh)} Z`, "#05070c", 0);
      let d = ""; for (let i = 0; i <= 120; i++) { const p = filmLap(i / 120); d += `${i ? "L" : "M"}${f1(p[0])},${f1(p[1] * Hh / 225)} `; }
      pth(E.A, d + "Z", null, 0, { stroke: "#000", "stroke-width": 9 }); pth(E.A, d + "Z", null, 0, { stroke: "#4a5468", "stroke-width": 5.5 }); pth(E.A, d + "Z", null, 0, { stroke: "#7d889e", "stroke-width": 0.9, "stroke-dasharray": "5 7" });
      E.trail = Array.from({ length: 14 }, () => pth(E.A, "M0,0", null, 0, { stroke: "#ff5a3a", "stroke-linecap": "round", opacity: 0 }));
      E.beamA = pth(E.A, "M0,0", "#fff6d0", 0, { opacity: 0.45 }); E.patchA = el("ellipse", { rx: 16, ry: 5, fill: radG(E.A, "#fff6d0", 0.9), opacity: 0.8 }, E.A);
      E.carA = el("g", {}, E.A); E.wA = filmCar(E.carA, 2.2);
      // scene B: the close pass
      E.B = el("g", {}, C);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: `url(#${sky})` }, E.B);
      pth(E.B, `M0,${f1(Hh * 0.55)} C80,${f1(Hh * 0.45)} 200,${f1(Hh * 0.5)} 400,${f1(Hh * 0.42)} L400,${f1(Hh * 0.7)} L0,${f1(Hh * 0.7)} Z`, "#0b0f18", 0);
      el("rect", { x: 0, y: f1(Hh * 0.68), width: W, height: f1(Hh * 0.32), fill: "#1e222a" }, E.B);
      pth(E.B, `M0,${f1(Hh * 0.68)} L400,${f1(Hh * 0.68)}`, null, 0, { stroke: "#8a93a3", "stroke-width": 2.2 });
      E.streaks = Array.from({ length: 14 }, (_, i) => ({ e: pth(E.B, "M0,0", null, 0, { stroke: i % 3 ? "#5b6476" : "#c9d1de", "stroke-width": i % 3 ? 1.6 : 1, opacity: 0.8 }), y: Hh * (0.72 + 0.26 * ((i * 0.37) % 1)), l: 30 + ((i * 53) % 60), ph: (i * 0.29) % 1 }));
      E.blur = pth(E.B, "M0,0", "#f4f4ee", 0, { opacity: 0.25 });
      E.carB = el("g", {}, E.B); E.wB = filmCar(E.carB, 0.9);
      // the words
      E.tx = (o.text || ["Tonight.", "Ridge Park.", "Two a.m."]).map((s, i) => { const bottom = o.textPos === "bottom", mid = o.textPos === "center", tt = el("text", { x: bottom || mid ? W / 2 : 22, y: bottom ? Hh * 0.88 : mid ? Hh * 0.5 - 6 + i * 38 : 44 + i * 40, "font-family": "League Gothic, Impact, sans-serif", "font-size": bottom ? 30 : 34, "letter-spacing": 1.5, fill: "#ffffff", stroke: "#000", "stroke-width": 4, "paint-order": "stroke", "text-anchor": bottom || mid ? "middle" : "start", opacity: 0 }, C); tt.textContent = s; return tt; }); // textPos "center": the lines stacked in the middle (a camera that pans across the screen keeps them in frame)
      for (let y = 0; y < Hh; y += 5) el("rect", { x: 0, y, width: W, height: 1.6, fill: "#000", opacity: 0.1 }, C);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: "#0b0b0c", "stroke-width": 7, rx: 2 }, G);
      E.W = W; return E;
    }
    function drawFilm(E, o, t, on) {
      const dead = o.off != null && t >= o.off, fl = o.flicker ? (Math.sin(t * 41) > 0.92 ? 0.6 : 1) : 1;
      E.G.setAttribute("opacity", on && !dead ? fl : 0); if (!on || dead) return;
      const ft = t - (o.at || 0) + (o.t0 || 0), loop = o.loop ?? 9, sc = o.scene || "cut", lu = ((ft % loop) + loop) % loop / loop, Hh = E.Hh, W = E.W;
      const close = sc === "close" || (sc === "cut" && lu > 0.62);
      E.A.setAttribute("opacity", close ? 0 : 1); E.B.setAttribute("opacity", close ? 1 : 0);
      E.glow.setAttribute("opacity", ((o.glow ?? 0.16) * (close ? 1.2 : 0.9)).toFixed(3));
      if (!close) {
        const lapT = 3.2, u = ((ft / lapT) % 1 + 1) % 1, p = filmLap(u), q = filmLap((u + 0.004) % 1), ys = Hh / 225, dirx = q[0] >= p[0] ? 1 : -1;
        const depth = 0.55 + 0.4 * clamp((p[1] - 105) / 85, 0, 1), ang = Math.atan2((q[1] - p[1]) * ys, Math.abs(q[0] - p[0]) + 1e-3) / D2R * 0.6;
        E.carA.setAttribute("transform", `translate(${f1(p[0])},${f1(p[1] * ys)}) scale(${f1(dirx * depth)},${f1(depth)}) rotate(${f1(dirx * ang)})`);
        E.trail.forEach((e, i) => { const a = filmLap(((u - 0.01 * (i + 1)) % 1 + 1) % 1), b = filmLap(((u - 0.01 * i) % 1 + 1) % 1); e.setAttribute("d", `M${f1(a[0])},${f1(a[1] * ys - 3)} L${f1(b[0])},${f1(b[1] * ys - 3)}`); e.setAttribute("stroke-width", f1(3 * (1 - i / 14))); e.setAttribute("opacity", (0.85 * (1 - i / 14)).toFixed(3)); });
        const hb = [p[0] + dirx * 33 * depth, p[1] * ys - 4 * depth]; E.beamA.setAttribute("d", `M${P2(hb)} L${P2([hb[0] + dirx * 80 * depth, hb[1] - 12 * depth])} L${P2([hb[0] + dirx * 80 * depth, hb[1] + 10 * depth])} Z`); E.patchA.setAttribute("cx", f1(hb[0] + dirx * 70 * depth)); E.patchA.setAttribute("cy", f1(hb[1] + 3 * depth)); E.patchA.setAttribute("rx", f1(22 * depth));
        E.wA.forEach((w2, i) => w2.setAttribute("transform", `translate(${i ? 22 : -20},-4.5) rotate(${f1(ft * 900)})`));
      } else {
        const bu = sc === "close" ? ((ft / 2.2) % 1) : (lu - 0.62) / 0.38, x = lerp(-90, W + 90, bu), y = Hh * 0.7, k = 2.6;
        E.carB.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${k})`);
        E.wB.forEach((w2, i) => w2.setAttribute("transform", `translate(${i ? 22 : -20},-4.5) rotate(${f1(ft * 1600)})`));
        E.blur.setAttribute("d", `M${f1(x - 32 * k)},${f1(y - 12 * k)} L${f1(x - 160 * k)},${f1(y - 8 * k)} L${f1(x - 160 * k)},${f1(y - 2 * k)} L${f1(x - 32 * k)},${f1(y - 1.5 * k)} Z`);
        E.streaks.forEach((s) => { const xx = W + 60 - ((ft * 900 * (0.6 + s.ph) + s.ph * W) % (W + 160)); s.e.setAttribute("d", `M${f1(xx)},${f1(s.y)} L${f1(xx + s.l)},${f1(s.y)}`); });
      }
      const ta = o.textAt || [(o.at || 0) + 1.2, (o.at || 0) + 2.0, (o.at || 0) + 2.8];
      E.tx.forEach((tt, i) => { const u = smooth(seg(t, ta[i] ?? 1e9, (ta[i] ?? 1e9) + 0.35)); tt.setAttribute("opacity", u.toFixed(3)); if (o.textPos === "bottom") tt.setAttribute("opacity", (i === E.tx.filter((_, j) => t >= (ta[j] ?? 1e9)).length - 1 ? u : 0).toFixed(3)); });
    }
    OBJ.launch_film = { make: (g, o, id) => makeFilm(g, o, id), draw: (E, o, t, on) => drawFilm(E, o, t, on) };

    // ---------------------------------------------------------------- mirror_flash / window_flash: the Day 60 signal
    // { type: "mirror_flash", x, y | follow: "<actor>" (+ hand? (1), dx?, dy?: px from the hand) (where the glass is), to?: [x, y] (the
    //   target: a long beam with sparkles runs to it on every flash), n? (5), at, on? (0.35), off? (0.35), times?: [t…], size? (px, 46),
    //   mirror?: "wing" | "hand" | false (draw the mirror glass at the point: a wing mirror's black housing + silver glass, or a round
    //   hand mirror; false when the rig prop draws it), angle? (deg: the glass's tilt), color? } — each flash: a white star + halo at
    //   the glass, a thin bright beam toward `to`. Drawn in front.
    // { type: "window_flash", x, y (the far window's middle), w? (px, 18), h? (13), n? (5), at, on? (0.35), off? (0.35), times?, color?
    //   ("#fff1b8"), halo? (px, 70), board?: { at, dir? (1) } (a dark board covering it comes away first and drops), frame?: true }
    //   — a small window that flashes back n times (a light behind it), seen far away; dark (or boarded) otherwise.
    function makeMirrorFlash(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, sz = o.size || 46, c = o.color || "#fffbe6";
      E.beamG = el("g", {}, E.G); E.beam = pth(E.beamG, "M0,0", "#fff6d8", 0, { opacity: 0 }); E.beam2 = pth(E.beamG, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": 2, opacity: 0 });
      E.sp = Array.from({ length: 4 }, () => pth(E.beamG, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": 2, opacity: 0 }));
      E.mir = el("g", {}, E.G);
      if (o.mirror === "wing") { pth(E.mir, "M-15,-9 C-15,-13 -10,-14 0,-14 C11,-14 16,-11 16,-4 C16,5 10,10 -2,10 C-11,10 -15,6 -15,0 Z", "#18191b", 2.6); pth(E.mir, "M-11,-7 C-11,-10 -7,-10 0,-10 C9,-10 12,-8 12,-3 C12,3 8,6 -1,6 C-8,6 -11,3 -11,-1 Z", "#cdd7de", 1.6); pth(E.mir, "M-7,-6 L2,-9", null, 0, { stroke: "#ffffff", "stroke-width": 1.6 }); }
      else if (o.mirror === "hand") { pth(E.mir, "M0,9 L0,24", null, 0, { stroke: INK, "stroke-width": 6 }); pth(E.mir, "M0,9 L0,24", null, 0, { stroke: "#8a5a32", "stroke-width": 3 }); pth(E.mir, circ(0, 0, 10), "#cdd7de", 2.6); pth(E.mir, "M-5,-4 L1,-7", null, 0, { stroke: "#ffffff", "stroke-width": 1.6 }); }
      E.halo = el("circle", { r: f1(sz), fill: radG(E.G, c, 0.95), opacity: 0 }, E.G);
      E.rays = pth(E.G, "M0,0", null, 0, { stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 });
      E.core = el("circle", { r: f1(sz * 0.16), fill: "#ffffff", opacity: 0 }, E.G);
      return E;
    }
    function drawMirrorFlash(E, o, t, on, S) {
      let p = [o.x, o.y];
      if (o.follow) { const A = S.actors[o.follow]; const h = A && A.handPx && A.handPx[o.hand ?? 1]; if (h) p = [h[0] + (o.dx || 0), h[1] + (o.dy || 0)]; }
      const sz = o.size || 46, [k] = on ? flashK(t, o, { n: 5, on: 0.35, off: 0.35 }) : [0];
      E.mir.setAttribute("transform", `translate(${P2(p)}) rotate(${f1(o.angle || 0)}) scale(${f1(sz / 46 * (o.mirrorScale || 1))})`); E.mir.setAttribute("opacity", on ? 1 : 0);
      E.halo.setAttribute("cx", f1(p[0])); E.halo.setAttribute("cy", f1(p[1])); E.halo.setAttribute("opacity", (0.9 * k).toFixed(3)); E.halo.setAttribute("r", f1(sz * (0.6 + 0.6 * k)));
      E.core.setAttribute("cx", f1(p[0])); E.core.setAttribute("cy", f1(p[1])); E.core.setAttribute("opacity", k.toFixed(3));
      E.rays.setAttribute("d", star(p[0], p[1], sz * 0.12, sz * (0.5 + 0.7 * k), 8, 0.2 + t * 0.4)); E.rays.setAttribute("stroke-width", f1(sz * 0.07)); E.rays.setAttribute("opacity", k.toFixed(3));
      if (o.to && o.beam !== false && k > 0) {
        const q = o.to, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L], w0 = sz * 0.22;
        E.beam.setAttribute("d", `M${P2([p[0] + n[0] * w0, p[1] + n[1] * w0])} L${P2([q[0] + n[0] * 1.2, q[1] + n[1] * 1.2])} L${P2([q[0] - n[0] * 1.2, q[1] - n[1] * 1.2])} L${P2([p[0] - n[0] * w0, p[1] - n[1] * w0])} Z`); E.beam.setAttribute("opacity", (0.5 * k).toFixed(3));
        E.beam2.setAttribute("d", `M${P2(p)} L${P2(q)}`); E.beam2.setAttribute("opacity", (0.7 * k).toFixed(3));
        E.sp.forEach((e, i) => { const u = ((t * 1.3 + i / 4) % 1), c = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], r2 = sz * 0.18 * (1 - u * 0.6); e.setAttribute("d", star(c[0], c[1], 0, r2, 4, 0.78)); e.setAttribute("opacity", (k * (1 - u)).toFixed(3)); });
      } else { E.beam.setAttribute("opacity", 0); E.beam2.setAttribute("opacity", 0); E.sp.forEach((e) => e.setAttribute("opacity", 0)); }
    }
    OBJ.mirror_flash = { make: (g, o) => makeMirrorFlash(g, o), draw: (E, o, t, on, S) => drawMirrorFlash(E, o, t, on, S) };
    function makeWindowFlash(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, w = o.w || 18, h = o.h || 13, c = o.color || "#fff1b8", lw = Math.max(1, w / 9);
      E.halo = el("circle", { cx: f1(o.x), cy: f1(o.y), r: f1(o.halo || 70), fill: radG(E.G, c, 0.9), opacity: 0 }, E.G);
      E.win = el("rect", { x: f1(o.x - w / 2), y: f1(o.y - h / 2), width: f1(w), height: f1(h), fill: "#0e1218", stroke: o.frame === false ? "none" : INK, "stroke-width": f1(lw) }, E.G);
      E.rays = pth(E.G, "M0,0", null, 0, { stroke: "#ffffff", "stroke-width": f1(lw * 0.9), opacity: 0 });
      if (o.board) E.board = pth(E.G, polyD([[o.x - w * 0.62, o.y - h * 0.62], [o.x + w * 0.62, o.y - h * 0.5], [o.x + w * 0.62, o.y + h * 0.62], [o.x - w * 0.62, o.y + h * 0.55]]), "#3e2f22", lw);
      return E;
    }
    function drawWindowFlash(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const [k] = flashK(t, o, { n: 5, on: 0.35, off: 0.35 }), w = o.w || 18;
      E.win.setAttribute("fill", k > 0.3 ? o.color || "#fff1b8" : "#0e1218"); E.halo.setAttribute("opacity", (0.9 * k).toFixed(3));
      E.rays.setAttribute("d", star(o.x, o.y, w * 0.7, w * (1 + 1.4 * k), 8, 0.4)); E.rays.setAttribute("opacity", k.toFixed(3));
      if (E.board) { const B = o.board, u = clamp((t - B.at) / 0.9, 0, 1), dr = B.dir || 1; E.board.setAttribute("transform", u > 0 ? `translate(${f1(dr * 12 * u)},${f1(380 * u * u)}) rotate(${f1(dr * 160 * u)} ${f1(o.x)} ${f1(o.y)})` : ""); E.board.setAttribute("opacity", u >= 1 ? 0 : 1); }
    }
    OBJ.window_flash = { make: (g, o) => makeWindowFlash(g, o), draw: (E, o, t, on) => drawWindowFlash(E, o, t, on) };

    // ---------------------------------------------------------------- laser_measure: Nina's beam, dot and readout
    // { type: "laser_measure", from: [x, y] | { actor, hand?, dx?, dy? } (the measure's lens: the rig prop draws the measure itself),
    //   to: [x, y] | { obj, pt } (the dot), at, until?, readout?: "20.4 m" (code text), panel?: [x, y] (the readout's middle; default
    //   above `from`), count?: true (the digits roll for 0.6 s, then settle), sweep?: [[t, [x, y]], …] (the dot moves: aiming), color?
    //   ("#ff2a1f"), w? (px, 2.4), dot? (px, 7), size? (readout font px, 30) } — a thin red line with a soft glow, a red dot with a
    //   pulsing halo where it lands, a small dark display with red digits next to the measure. Drawn in front.
    function makeLaser(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, c = o.color || "#ff2a1f", sz = o.size || 30;
      E.glow = pth(E.G, "M0,0", null, 0, { stroke: c, "stroke-width": f1((o.w || 2.4) * 4), opacity: 0.25 }); E.line = pth(E.G, "M0,0", null, 0, { stroke: c, "stroke-width": f1(o.w || 2.4) }); E.core = pth(E.G, "M0,0", null, 0, { stroke: "#ffd6cf", "stroke-width": f1((o.w || 2.4) * 0.35) });
      E.halo = el("circle", { r: f1((o.dot || 7) * 3.4), fill: radG(E.G, c, 0.9) }, E.G); E.dot = el("circle", { r: f1(o.dot || 7), fill: c, stroke: "#ffe0d8", "stroke-width": 1.4 }, E.G);
      if (o.readout) { E.pan = el("g", {}, E.G); E.box = el("rect", { x: f1(-sz * 2.1), y: f1(-sz * 0.72), width: f1(sz * 4.2), height: f1(sz * 1.44), rx: f1(sz * 0.25), fill: "#141618", stroke: INK, "stroke-width": f1(sz * 0.12) }, E.pan); el("rect", { x: f1(-sz * 1.85), y: f1(-sz * 0.5), width: f1(sz * 3.7), height: f1(sz), rx: f1(sz * 0.12), fill: "#2a1210" }, E.pan); E.txt = el("text", { x: 0, y: f1(sz * 0.34), "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": f1(sz), fill: "#ff5a3a", "text-anchor": "middle" }, E.pan); E.txt.textContent = o.readout; }
      return E;
    }
    function drawLaser(E, o, t, on, S) {
      const p = ptOf(S, o.from, t), q0 = o.sweep ? null : ptOf(S, o.to, t); let q = q0;
      if (o.sweep) { const K = o.sweep; q = K[0][1]; for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { const nx = K[i + 1]; q = nx && t < nx[0] ? [lerp(K[i][1][0], nx[1][0], smooth(seg(t, K[i][0], nx[0]))), lerp(K[i][1][1], nx[1][1], smooth(seg(t, K[i][0], nx[0])))] : K[i][1]; } }
      const vis = on && p && q; E.G.setAttribute("opacity", vis ? 1 : 0); if (!vis) return;
      const u = smooth(seg(t, o.at || 0, (o.at || 0) + 0.14)), e = [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], fl = 0.85 + 0.15 * Math.sin(t * 53);
      for (const L of [E.glow, E.line, E.core]) L.setAttribute("d", `M${P2(p)} L${P2(e)}`);
      E.glow.setAttribute("opacity", (0.25 * fl).toFixed(3));
      const pul = 1 + 0.18 * Math.sin(t * 11);
      E.halo.setAttribute("cx", f1(e[0])); E.halo.setAttribute("cy", f1(e[1])); E.halo.setAttribute("opacity", u >= 1 ? 0.9 : 0); E.halo.setAttribute("r", f1((o.dot || 7) * 3.4 * pul));
      E.dot.setAttribute("cx", f1(e[0])); E.dot.setAttribute("cy", f1(e[1])); E.dot.setAttribute("opacity", u >= 1 ? 1 : 0);
      if (E.pan) {
        const sz = o.size || 30, pp = o.panel || [p[0], p[1] - sz * 1.9]; E.pan.setAttribute("transform", `translate(${P2(pp)})`);
        const cu = (t - (o.at || 0)) / 0.6;
        if (o.count !== false && cu < 1) { const txt = String(o.readout), r = rng(hash("e27lz" + Math.floor(t * 20))); E.txt.textContent = txt.replace(/[0-9]/g, () => String(Math.floor(r() * 10))); } else E.txt.textContent = o.readout;
        E.pan.setAttribute("opacity", smooth(seg(t, o.at || 0, (o.at || 0) + 0.2)).toFixed(3));
      }
    }
    OBJ.laser_measure = { make: (g, o) => makeLaser(g, o), draw: (E, o, t, on, S) => drawLaser(E, o, t, on, S) };

    // ---------------------------------------------------------------- bell_ring: a bike bell / hand bell ringing
    // { type: "bell_ring", x, y | follow: "<actor>" (+ from: "hand" (default) | "head", hand?, dx?, dy?), rings?: [t…] (each stroke) |
    //   ring?: [[t0, t1]] (rung continuously at `rate`, 4/s), size? (1), color? ("#fff3c4") } — on every stroke two short bold arcs
    //   each side spread and fade (0.45 s) and three tiny ticks spring up; ringing marks, not a picture of the bell (the rig prop / bike
    //   draws that). Drawn in front.
    function makeBell(g, o) { toFront(g, o); const E = { G: el("g", {}, g) }; E.I = Array.from({ length: 12 }, () => pth(E.G, "M0,0", null, 0, { stroke: INK, opacity: 0 })); E.A = Array.from({ length: 12 }, () => pth(E.G, "M0,0", null, 0, { stroke: o.color || "#fff3c4", opacity: 0 })); E.ts = beats(o.rings, o.ring, o.rate ?? 4, 5).filter((x, i, a) => !o.ring || i === 0 || x - a[i - 1] > 0.12); return E; }
    function drawBell(E, o, t, on, S) {
      let p = [o.x, o.y];
      if (o.follow) { const A = S.actors[o.follow]; const h = A && (o.from === "head" ? A.headPx : (A.handPx || [])[o.hand ?? 1]); if (h) p = [h[0] + (o.dx || 0), h[1] + (o.dy || 0)]; }
      const k = (o.size || 1) * 22, live = on ? E.ts.filter((b) => t >= b && t < b + 0.45).slice(-2) : [];
      for (let i = 0; i < 12; i++) { E.I[i].setAttribute("opacity", 0); E.A[i].setAttribute("opacity", 0); }
      live.forEach((b, j) => {
        const u = (t - b) / 0.45, e = 1 - (1 - u) * (1 - u), op = (1 - u).toFixed(3);
        const ds = [-1, 1].flatMap((sd) => [0.7, 1.15].map((m) => { const r = k * (m + 0.6 * e), a0 = -0.6, a1 = 0.6; return `M${f1(p[0] + sd * r * Math.cos(a0))},${f1(p[1] + r * Math.sin(a0))} A${f1(r)},${f1(r)} 0 0,${sd > 0 ? 1 : 0} ${f1(p[0] + sd * r * Math.cos(a1))},${f1(p[1] + r * Math.sin(a1))}`; }));
        const ticks = [-0.5, 0, 0.5].map((a) => { const r0 = k * (0.8 + 0.5 * e), r1 = r0 + k * 0.45; return `M${f1(p[0] + Math.sin(a) * r0)},${f1(p[1] - Math.cos(a) * r0)} L${f1(p[0] + Math.sin(a) * r1)},${f1(p[1] - Math.cos(a) * r1)}`; });
        ds.concat(ticks).forEach((d, i) => { const q = j * 7 + i; if (q >= 12) return; E.I[q].setAttribute("d", d); E.I[q].setAttribute("stroke-width", f1(k * 0.22)); E.I[q].setAttribute("opacity", op); E.A[q].setAttribute("d", d); E.A[q].setAttribute("stroke-width", f1(k * 0.11)); E.A[q].setAttribute("opacity", op); });
      });
    }
    OBJ.bell_ring = { make: (g, o) => makeBell(g, o), draw: (E, o, t, on, S) => drawBell(E, o, t, on, S) };

    // ---------------------------------------------------------------- sound_unit: the saloon's sound unit pulled out by its wire
    // { type: "sound_unit", socket: [x, y] (the hole in the dashboard), to: [x, y] | { actor, hand? } (the hand that pulls the wire),
    //   pull?: { at, dur? (0.55) } (before: it sits in the socket; after: it dangles under the hand on the wire), s? (px per rig unit;
    //   default the plate scale at the socket), size? (units, 8), wire? ("#c8322b") } — a small black box with a speaker grille and a
    //   red + black wire; a spark at the socket on the yank. Drawn in front (over the dashboard).
    function makeSound(g, o) { toFront(g, o); const E = { G: el("g", {}, g) }; E.w1 = pth(E.G, "M0,0", null, 0, { stroke: INK, "stroke-width": 4 }); E.w2 = pth(E.G, "M0,0", null, 0, { stroke: o.wire || "#c8322b", "stroke-width": 2 }); E.box = el("g", {}, E.G); const z = o.size || 8; pth(E.box, `M${-z},${-z * 0.7} L${z},${-z * 0.7} L${z},${z * 0.7} L${-z},${z * 0.7} Z`, "#1a1b1d", 1.4); pth(E.box, circ(-z * 0.3, 0, z * 0.42), "#2d3034", 0.9); pth(E.box, `M${-z * 0.55},0 L${-z * 0.05},0 M${-z * 0.3},${-z * 0.25} L${-z * 0.3},${z * 0.25}`, null, 0, { stroke: "#55595e", "stroke-width": 0.7 }); pth(E.box, `M${z * 0.35},${-z * 0.35} L${z * 0.75},${-z * 0.35}`, null, 0, { stroke: "#ff4a2a", "stroke-width": 1.4 }); E.spark = pth(E.G, "M0,0", null, 0, { stroke: "#ffe37a", "stroke-width": 2, opacity: 0 }); return E; }
    function drawSound(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const s = o.s || scaleAt(S.plate, o.socket[1]), hp = ptOf(S, o.to, t) || o.socket, P = o.pull || { at: 1e9 }, d = P.dur ?? 0.55, u = clamp((t - P.at) / d, 0, 1), e = 1 - Math.pow(1 - u, 3), Lw = 14 * s;
      const hang = [hp[0] + Math.sin((t - P.at - d) * 4) * Lw * 0.25 * Math.exp(-Math.max(0, t - P.at - d) * 1.5), hp[1] + Lw];
      const b = u <= 0 ? o.socket : [lerp(o.socket[0], hang[0], e), lerp(o.socket[1], hang[1], e) - Math.sin(u * Math.PI) * Lw * 0.6];
      const wire = u <= 0 ? `M${P2(o.socket)} L${P2(o.socket)}` : `M${P2(o.socket)} Q${P2([(o.socket[0] + hp[0]) / 2, Math.max(o.socket[1], hp[1]) + Lw * 0.5 * (1 - e * 0.6)])} ${P2(hp)} L${P2(b)}`;
      E.w1.setAttribute("d", wire); E.w2.setAttribute("d", wire); E.w1.setAttribute("stroke-width", f1(1.6 * s + 1.6)); E.w2.setAttribute("stroke-width", f1(0.8 * s));
      E.box.setAttribute("transform", `translate(${P2(b)}) scale(${f1(s * 0.9)}) rotate(${f1(u > 0 ? 18 * Math.sin(t * 5) * (1 - u * 0.5) : 0)})`);
      const sp = t - P.at; E.spark.setAttribute("d", sp >= 0 && sp < 0.25 ? star(o.socket[0], o.socket[1], 2 * s, 9 * s * (1 - sp * 2), 6, sp * 9) : "M0,0"); E.spark.setAttribute("opacity", sp >= 0 && sp < 0.25 ? 1 - sp * 4 : 0);
    }
    OBJ.sound_unit = { make: (g, o) => makeSound(g, o), draw: (E, o, t, on, S) => drawSound(E, o, t, on, S) };

    // ---------------------------------------------------------------- wet_sheen: a wet track / street at night
    // { type: "wet_sheen", area: [x0, y0, x1, y1] (the wet ground), lights?: [[x, y] | [x, y, color]] (light sources whose wobbling
    //   reflections stretch down the wet ground below them: floodlights, the car's lamps, lightning), ripples? (n, 40: rain rings, smaller
    //   toward the top = far), alpha? (0.55), color? ("#cfe0ea") } — drawn on the ground (behind the actors). Pair with `precip {
    //   kind: "rain", sheet: true }` (+ its splashes) and `lightning` for the Day 30 storm.
    function makeWet(g, o) {
      const E = { G: el("g", {}, g) }, r = rng(hash("e27wet" + (o.seed ?? 0))), [x0, y0, x1, y1] = o.area;
      E.L = (o.lights || []).map((l) => ({ l, P: Array.from({ length: 26 }, () => pth(E.G, "M0,0", null, 0, { stroke: l[2] || "#fff1c8", "stroke-linecap": "round", opacity: 0 })) }));
      E.R = Array.from({ length: o.ripples ?? 40 }, () => ({ e: pth(E.G, "M0,0", null, 0, { stroke: o.color || "#cfe0ea", "stroke-width": 1.4, opacity: 0 }), u: r(), v: r(), ph: r() }));
      E.band = Array.from({ length: 5 }, (_, i) => pth(E.G, `M${f1(x0)},${f1(lerp(y0, y1, 0.15 + i * 0.18))} L${f1(x1)},${f1(lerp(y0, y1, 0.15 + i * 0.18) + 6)}`, null, 0, { stroke: o.color || "#cfe0ea", "stroke-width": f1(2 + i), opacity: 0.05 }));
      return E;
    }
    function drawWet(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const [x0, y0, x1, y1] = o.area, al = o.alpha ?? 0.55;
      E.L.forEach(({ l, P }) => { const top = Math.max(y0, l[1] + 10); P.forEach((p, i) => { const v = i / P.length, y = lerp(top, y1, v), w = (6 + 30 * v) * (0.7 + 0.45 * Math.sin(t * 7 + i * 1.7)), x = l[0] + 7 * Math.sin(t * 3 + i * 0.8); p.setAttribute("d", `M${f1(x - w)},${f1(y)} L${f1(x + w)},${f1(y)}`); p.setAttribute("stroke-width", f1(5 + 8 * v)); p.setAttribute("opacity", Math.min(1, al * 1.4 * (1 - 0.75 * v) * (0.65 + 0.35 * Math.sin(t * 11 + i * 2.3))).toFixed(3)); }); });
      E.R.forEach((R) => { const a = (t * 1.8 + R.ph) % 1, j = Math.floor(t * 1.8 + R.ph), q = rng(hash("e27wr" + R.u + j)), x = x0 + q() * (x1 - x0), v = q(), y = lerp(y0, y1, v), k = 0.4 + 0.9 * v, r = (2 + 12 * a) * k; R.e.setAttribute("d", ell(x, y, r, r * 0.32)); R.e.setAttribute("opacity", (al * 0.9 * (1 - a)).toFixed(3)); });
    }
    OBJ.wet_sheen = { make: (g, o) => makeWet(g, o), draw: (E, o, t, on) => drawWet(E, o, t, on) };

    // ---------------------------------------------------------------- skylight: looking down through roof glazing
    // { type: "skylight", quad: [tl, tr, br, bl] (the glazed area on screen), cols? (4), rows? (3), bar? (px, 10), color? ("#59626a"),
    //   sheen?: true (diagonal glass shine), dirt?: true, rain?: true (drops sliding down the panes) } — steel glazing bars over the
    //   view below + glass shine. Drawn in front (it is the glass the camera looks through).
    function makeSky(g, o) {
      toFront(g, o); const E = { G: el("g", {}, g) }, Q = o.quad, c = o.cols ?? 4, r = o.rows ?? 3, b = o.bar || 10, col = o.color || "#59626a";
      if (o.sheen !== false) for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) { const u0 = i / c, v0 = j / r; pth(E.G, polyD([bilin(Q, u0 + 0.25 / c, v0), bilin(Q, u0 + 0.45 / c, v0), bilin(Q, u0 + 0.15 / c, v0 + 1 / r), bilin(Q, u0 - 0.05 / c < u0 ? u0 : u0, v0 + 1 / r)]), "#e4eef4", 0, { opacity: 0.1 }); }
      if (o.dirt) { const rr = rng(hash("e27sd")); let d = ""; for (let i = 0; i < 60; i++) { const p = bilin(Q, rr(), rr()); d += circ(p[0], p[1], 1 + rr() * 3); } pth(E.G, d, "#3d3a33", 0, { opacity: 0.25 }); }
      let d = ""; for (let i = 0; i <= c; i++) d += `M${P2(bilin(Q, i / c, 0))} L${P2(bilin(Q, i / c, 1))} `; for (let j = 0; j <= r; j++) d += `M${P2(bilin(Q, 0, j / r))} L${P2(bilin(Q, 1, j / r))} `;
      pth(E.G, d, null, 0, { stroke: INK, "stroke-width": f1(b + 4) }); pth(E.G, d, null, 0, { stroke: col, "stroke-width": f1(b) }); pth(E.G, d, null, 0, { stroke: shadeHex(col, 1.45), "stroke-width": f1(b * 0.25), transform: `translate(${f1(-b * 0.2)},${f1(-b * 0.2)})` });
      if (o.rain) { const rr = rng(hash("e27sr")); E.drops = Array.from({ length: 26 }, () => ({ e: pth(E.G, "M0,0", "#dfeaf0", 0, { opacity: 0.6 }), u: rr(), v: rr(), sp: 0.05 + rr() * 0.12 })); }
      E.Q = Q; return E;
    }
    function drawSky(E, o, t, on) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !E.drops) return;
      E.drops.forEach((D) => { const v = (D.v + t * D.sp) % 1, p = bilin(E.Q, D.u, v), q = bilin(E.Q, D.u, Math.max(0, v - 0.03)); D.e.setAttribute("d", `M${P2(q)} L${P2([p[0] + 2.4, p[1]])} A2.4,2.4 0 1,1 ${P2([p[0] - 2.4, p[1]])} Z`); });
    }
    OBJ.skylight = { make: (g, o) => makeSky(g, o), draw: (E, o, t, on) => drawSky(E, o, t, on) };

    // ---------------------------------------------------------------- crowd behaviors (member hook)
    // Phases (or the crowd's own `behavior`) the default crowd code does not know; drawn here, member by member:
    //   slump      sitting on the floor slumped against a wall: legs out, head dropped, arms hanging (the dead that "switched off").
    //   sit_down   { at, spread? (s, 4: one by one), blend? (1.4), order?: "left" | "right" | "random" } — standing → slumped, one after
    //              another (Day 23 "the dead on the ramp are sitting down").
    //   sit_up     { at, spread? (0.15: all at once), blend? (0.32), face?, jerk? } — lying (`lie`) or slumped (`slump` / `sit_down`) dead
    //              snap upright, sitting, arms coming up, heads toward `face` (Day 30 twist: "the whole ramp sits up").
    //   rise       after slump / sit_down / sit_up: they climb from sitting to their feet (spread 1.4, blend 1.3), then any later phase.
    //   pour_edge  { at, edge: x | [x, y] (the drop line: the roof edge, the missing barrier), from?: [x, y] (where the line enters;
    //              default each member's own place), dir? (auto), speed? (px/s, 400), gap? (s between runners, 0.3), dur? (s the line
    //              keeps pouring; default the rest of the shot), lanes? (px of y spread, 50), drop? (px they fall before they are
    //              gone, 520), clip?: true (they drop BEHIND the edge: cut away below the edge line — for an edge seen from the
    //              track) | false (falling in the open, side-on), tumble? (deg, 120) } — a long line of running dead (arms out,
    //              sprinting) reaches the edge and goes straight over with a little tumble, out of frame; members are reused, so
    //              n ≥ (run + fall time) ÷ gap keeps the line unbroken (else the gap widens). Cartoon, dry, no gore.
    const MINE = new Set(["pour_edge", "sit_up", "sit_down", "slump"]);
    const usesMine = (C) => MINE.has(C.behavior) || (C.phases || []).some((p) => MINE.has(p.behavior));
    const SITP = (k, sw) => ({ lean: lerp(-3, 6, k), bob: 41, ht: lerp(-2, 48, k) + sw, legs: [{ ik: [lerp(34, 40, k), -1], bend: "up" }, { ik: [lerp(27, 34, k), -1], bend: "up" }], arms: [{ a: lerp(70, 10, k), e: lerp(-8, 6, k) }, { a: lerp(60, -2, k), e: lerp(-12, 8, k) }] });
    const frac = (C, m, mode) => { if (mode === "left" || mode === "right") { const [x0, , x1] = C.area || [0, 0, 1920, 0], u = clamp((m.x - x0) / Math.max(1, x1 - x0), 0, 1); return mode === "left" ? u : 1 - u; } return (m.ph * 7) % 1; };
    function restore27(m) { if (m._e27h) { m.F.g.setAttribute("opacity", 1); m._e27h = false; } if (m._e27c) { m.F.g.removeAttribute("clip-path"); m._e27c = false; } }
    function hook27(C, m, mi, tz, plate) {
      const ph = crowdPhases(C); let i = 0; for (let k = 1; k < ph.length; k++) if (tz >= ph[k].at) i = k;
      const P = i === 0 ? { ...C, ...ph[0] } : ph[i], beh = P.behavior, prev = i > 0 ? ph[i - 1] : null, pb = prev && prev.behavior;
      const sitBefore = pb === "slump" || pb === "sit_down" || pb === "sit_up";
      if (!MINE.has(beh) && !(beh === "rise" && sitBefore)) return null;
      const cs = crowdState(C, m, tz), x = cs.x, y = cs.y, sw = Math.sin((tz / m.per) * 6.283 + m.ph), ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1);
      let face = P.face !== undefined ? phaseFace(P, x, m.face) : m.face, J = null, pose = null, X = x, Y = y, alpha = 1, rot = 0, low = 0;
      const t0 = P.at > -1e8 ? P.at : (P.start ?? -60); // the crowd's own behavior: already under way (a pour_edge line already full at t 0)
      if (beh === "slump") { pose = SITP(1, 0.8 * sw); low = 1; }
      else if (beh === "sit_down") {
        const d0 = t0 + frac(C, m, P.order) * (P.spread ?? 4), u = clamp((tz - d0) / (P.blend ?? 1.4), 0, 1);
        const A = POSE.z_still(); pose = SITP(1, 0.8 * sw);
        J = u <= 0 ? joints(A) : u >= 1 ? null : blendJ(joints(A), joints(pose), smooth(u));
        if (u <= 0) pose = A; low = smooth(u);
      } else if (beh === "sit_up") {
        const d0 = t0 + frac(C, m, P.order) * (P.spread ?? 0.15), u = clamp((tz - d0) / (P.blend ?? 0.32), 0, 1), A = pb === "lie" ? POSE.lie_side() : SITP(1, 0);
        pose = SITP(0, 0.6 * sw);
        pose.arms = [{ a: 74 + 6 * sw, e: -8 }, { a: 62 - 6 * sw, e: -12 }];
        J = u <= 0 ? joints(A) : u >= 1 ? null : blendJ(joints(A), joints(pose), EASE.out(u));
        if (u <= 0) { pose = A; low = pb === "lie" ? 0 : 1; }
      } else if (beh === "rise") {
        const d0 = t0 + ((m.ph * 7) % 1) * (P.spread ?? 1.4), u = clamp((tz - d0) / (P.blend ?? 1.3), 0, 1), A = pb === "sit_up" ? { ...SITP(0, 0), arms: [{ a: 74, e: -8 }, { a: 62, e: -12 }] } : SITP(1, 0), B = POSE.z_stand();
        pose = u >= 1 ? B : A; J = u <= 0 ? joints(A) : u >= 1 ? null : blendJ(joints(A), joints(B), smooth(u));
        if (u >= 1) { pose = POSE.z_stand(); pose.sway = 2.6 * sw; pose.arms = [{ a: 76 + 4 * sw, e: -8 }, { a: 68 - 4 * sw, e: -12 }]; }
      } else if (beh === "pour_edge") {
        const n = C._e27n || 20, sp = P.speed ?? 400, from = P.from || [x, y], lane = ((m.ph * 13) % 1 - 0.5) * (P.lanes ?? 50);
        const ex = Array.isArray(P.edge) ? P.edge[0] : P.edge ?? 1920, ey = (Array.isArray(P.edge) ? P.edge[1] : from[1]) + lane, fy = from[1] + lane;
        const dist = Math.hypot(ex - from[0], ey - fy), Tr = dist / sp, fs = scaleAt(plate, fy, from[0], C.ground) * (C.scale || 1), G = 1300 * fs / 1.6, drop = P.drop ?? 520, Tf = Math.sqrt((2 * drop) / G);
        const per = Math.max(n * (P.gap ?? 0.3), Tr + Tf + 0.05), gap = per / n, tau0 = tz - t0 - mi * gap - ((m.ph * 3) % 1) * gap * 0.4, kr = Math.floor(tau0 / per), tau = tau0 - kr * per;
        const startT = t0 + mi * gap + kr * per, last = P.dur != null ? t0 + P.dur : 1e9, dx = (ex - from[0]) / (dist || 1), dy = (ey - fy) / (dist || 1);
        if (tau0 < 0 || startT > last) { alpha = 0; }
        else if (tau < Tr) { // running at the edge
          X = from[0] + dx * sp * tau; Y = fy + dy * sp * tau; face = dx >= 0 ? 1 : -1;
          const s2 = scaleAt(plate, Y, X, C.ground) * (C.scale || 1); pose = CYCLE.run(sp * tau / strideAt("run", s2) + m.ph); pose.lean = 22; pose.arms = [{ a: 82 + 8 * Math.sin(tz * 9 + m.ph), e: -10 }, { a: 70 - 8 * Math.sin(tz * 9 + m.ph), e: -14 }];
        } else { // over the edge: carried on, falling, tumbling forward
          const q = tau - Tr; face = dx >= 0 ? 1 : -1; X = ex + dx * sp * 0.55 * q; Y = ey + 0.5 * G * q * q + dy * sp * 0.3 * q;
          if (q > Tf) alpha = 0;
          rot = Math.min(P.tumble ?? 120, 260 * q); pose = { lean: 14, ht: -10, legs: [{ a: 34 + 12 * Math.sin(q * 14), k: 46 }, { a: -24 - 10 * Math.sin(q * 14), k: 30 }], arms: [{ a: 150 + 15 * Math.sin(q * 17), e: 20 }, { a: 128 - 15 * Math.sin(q * 17), e: 28 }], rot, pivot: [0, -50] };
        }
        const sDraw = tau < Tr ? scaleAt(plate, Y, X, C.ground) * (C.scale || 1) : scaleAt(plate, ey, ex, C.ground) * (C.scale || 1);
        if (alpha === 0) { if (!m._e27h) { m.F.g.setAttribute("opacity", 0); m._e27h = true; } m.cy = Y; return true; }
        if (m._e27h) { m.F.g.setAttribute("opacity", 1); m._e27h = false; }
        draw(m.F, { x: X, y: Y, s: sDraw, face, pose, expr: "zombie", t: tz, noShadow: tau >= Tr });
        if (P.clip !== false && tau >= Tr) { // cut away below the edge line (figure units: the group carries translate + scale)
          if (!m._e27cp) { const cid = id27("pc"); m._e27cp = cid; m._e27r = el("rect", { x: -400, y: -400, width: 800, height: 400 }, el("clipPath", { id: cid }, el("defs", {}, m.F.g))); }
          m._e27r.setAttribute("y", f1(-2000)); m._e27r.setAttribute("height", f1(Math.max(0, 2000 + (ey + 2 - Y) / sDraw)));
          m.F.g.setAttribute("clip-path", `url(#${m._e27cp})`); m._e27c = true;
        } else if (m._e27c) { m.F.g.removeAttribute("clip-path"); m._e27c = false; }
        m.cy = tau >= Tr ? ey - 1 : Y; // over the edge: drawn behind what stands on the roof in front of the edge
        return true;
      }
      if (m._e27h) { m.F.g.setAttribute("opacity", 1); m._e27h = false; }
      if (m._e27c) { m.F.g.removeAttribute("clip-path"); m._e27c = false; }
      m.cy = Y;
      draw(m.F, { x: X, y: Y, s: ms, face, pose, joints: J || undefined, expr: "zombie", exprOver: low > 0.3 ? { gaze: [0.3 * low, 1.9 * low] } : null, t: tz, noShadow: false });
      return true;
    }
    function mount27(S) {
      S.crowds.forEach((cw) => {
        const C = cw.C; if (C.kind === "animal" || !usesMine(C)) return;
        C._e27n = cw.m.length;
        const prev = C._e25 && C._e25.__e27 ? C._e25.__prev : C._e25;
        const fn = (C2, m, mi, tz, plate, z) => { const r = hook27(C2, m, mi, tz, plate); if (r) return r; restore27(m); return prev ? prev(C2, m, mi, tz, plate, z) : null; };
        fn.__e27 = true; fn.__prev = prev; C._e25 = fn;
      });
    }
    HOOKS.onMount("e027_set", { post: mount27 });
    OBJ.__e27 = { flashK, beats, mount27 };
    Object.defineProperty(OBJ, "__e27", { enumerable: false });
  }
  // ==== H2-E027 SET PIECES END