  // ==== H2-E028 CRANE KIT BEGIN
  // ── H2-E028 crane kit ── (crane operator × zombie, 2026-11-05). Guide: pipeline/h2/guide/cranes.md. All additive; nothing
  // earlier changes (vehicle `tip` only acts on a vehicle that names it). Objects:
  //   crane_hook (trolley / boom point → wire ropes → orange-black hook block; pendulum swing that follows the top's motion,
  //     forced swing, wind gusts; loads beam (+ fir tree), skip (riders, tilt, bangs), plate (hanging or dragged on the ground),
  //     girder, cage (riders), bag, bottles; drop), jib (lattice jib side view: luffing, slew foreshortening, catwalk + rail,
  //     tip light, mast stub, counter-jib, A-frame pendants, trolley, bend, tear, drop, shudder), crane_tie (a wire between two
  //     points: slack → taut, wrap, twang, snap), mobile_crane (white truck crane: outriggers, boom angle + telescope, point tip),
  //     hookcam (the cab monitor: another plate seen from the hook camera + crosshair + readouts + load alarm), plate_patch
  //     (hide a painted thing with the plate's own texture from nearby). Vehicle `tip` (a side-view vehicle rolls onto its side).
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const MU = 57, HY = 76; // rig units per metre; the hook bowl below the block top (rig units)
    let N28 = 0; const id28 = (p) => `e28${p}${++N28}`;
    const kv = (v, t, d0) => (v == null ? d0 : v === true ? 1 : v === false ? 0 : typeof v === "number" ? v : keyAt(v, t, d0));
    const isPt = (v) => Array.isArray(v) && v.length >= 2 && typeof v[0] === "number";
    const ranges = (v, t) => (v === true ? true : Array.isArray(v) ? v.some(([a, b]) => t >= a && t < (b ?? 1e9)) : false);
    // a point: [x, y] | keyed [[t, [x, y]], …] | { obj, pt } (a point on another object) | { actor, hand } (+ dx, dy)
    function ptAt(S, v, t) {
      if (v == null) return null;
      if (isPt(v)) return v;
      if (Array.isArray(v) && Array.isArray(v[0])) return [keyAt(v.map((k) => [k[0], k[1][0]]), t, 0), keyAt(v.map((k) => [k[0], k[1][1]]), t, 0)];
      if (v.obj && OBJ.__point) { const q = OBJ.__point(S, v.obj, v.pt ?? v.at, t); return q ? [q[0] + (v.dx || 0), q[1] + (v.dy || 0)] : null; }
      if (v.actor && S.actors[v.actor]) { const A = S.actors[v.actor], p = v.from === "head" ? A.headPx : (A.handPx || [])[v.hand ?? 1]; if (p) return [p[0] + (v.dx || 0), p[1] + (v.dy || 0)]; }
      return null;
    }
    const mkP = (par, a) => el("path", { d: "M0,0", fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, par);
    const rot2 = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
    const P2 = (p) => `${f1(p[0])},${f1(p[1])}`;
    const shade = (hex, k) => { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; };
    // sortable with the actors (riders sit between the back and the front group) unless layer "back" / front: true
    function adopt28(E, o, S) { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
    const obOf = (S, o) => S && S.objs.find((x) => x.o === o);
    // deterministic sparks: emit(tb) → { x, y, dir (rad), spread?, on } at the particle's birth time; returns streak path d
    function sparkD(t, emit, n, life, speed, seed, grav, len) {
      let d = "";
      for (let i = 0; i < n; i++) {
        const off = (i / n) * life, c = Math.floor((t + off) / life), tb = c * life - off, age = t - tb;
        const e = emit(tb); if (!e || !e.on) continue;
        const r = rng(hash(`${seed}:${i}:${c}`)), a = e.dir + (r() - 0.5) * (e.spread ?? 1.3), v = speed * (0.45 + 0.8 * r()), lf = life * (0.5 + 0.5 * r());
        if (age > lf) continue;
        const vx = Math.cos(a) * v, vy = Math.sin(a) * v, x = e.x + vx * age, y = e.y + vy * age + 0.5 * grav * age * age, sx = vx, sy = vy + grav * age, sl = Math.hypot(sx, sy) || 1, L = len * (1 - 0.6 * age / lf);
        d += `M${f1(x)},${f1(y)} L${f1(x - sx / sl * L)},${f1(y - sy / sl * L)} `;
      }
      return d;
    }
    // a dust burst: n puffs from (x, y) over `dur` s after `t0`, spread w px
    function dustD(t, t0, x, y, w, n, seed, dur) {
      const u = (t - t0) / (dur || 1.4); if (u < 0 || u > 1) return ["", 0];
      const r = rng(hash("e28d" + seed)); let d = "";
      for (let i = 0; i < n; i++) { const dx = (r() - 0.5) * w, rise = (0.2 + 0.5 * r()) * w * 0.25, rr = w * (0.04 + 0.06 * r()) * (0.5 + 1.4 * Math.sqrt(u)), cx = x + dx * (0.6 + 0.6 * u), cy = y - rise * Math.sqrt(u); d += `M${f1(cx - rr)},${f1(cy)} a${f1(rr)},${f1(rr * 0.8)} 0 1,0 ${f1(2 * rr)},0 a${f1(rr)},${f1(rr * 0.8)} 0 1,0 ${f1(-2 * rr)},0 Z `; }
      return [d, (1 - u) * 0.85];
    }
    const chainPair = (par) => [mkP(par, { stroke: "#26292d", "stroke-width": 3.8 }), mkP(par, { stroke: "#c4cacf", "stroke-width": 1.8, "stroke-dasharray": "3.5 2.5", "stroke-linecap": "butt" })];
    const setPair = (pp, d) => pp.forEach((p) => p.setAttribute("d", d || "M0,0"));

    // ================================================================ crane_hook
    const hookTop = (o, t, S) => ptAt(S, o.top, t) || [960, 80];
    const hookLen = (o, t, s) => (o.lenM != null ? kv(o.lenM, t, 5) * s * MU : kv(o.len, t, 300));
    function makeBlock(G, o) {
      const or = o.blockColor || "#ec7a1e", bk = "#1c1d1f";
      el("path", { d: "M-15,15 L-15,8 Q-15,-3 0,-3 Q15,-3 15,8 L15,15 Z", fill: bk, stroke: INK, "stroke-width": 2.6 }, G); // sheave cover
      el("path", { d: "M-17,14 L17,14 L17,40 Q17,47 10,47 L-10,47 Q-17,47 -17,40 Z", fill: or }, G);
      el("path", { d: "M-9,14 L-2,14 L-17,33 L-17,24 Z M5,14 L12,14 L-6,47 L-13,47 Z M17,21 L17,31 L8,47 L2,47 Z", fill: bk }, G); // black chevrons
      el("path", { d: "M-17,14 L17,14 L17,40 Q17,47 10,47 L-10,47 Q-17,47 -17,40 Z", fill: "none", stroke: INK, "stroke-width": 2.8, "stroke-linejoin": "round" }, G);
      el("circle", { cx: -10, cy: 6, r: 1.8, fill: "#8d9399" }, G); el("circle", { cx: 10, cy: 6, r: 1.8, fill: "#8d9399" }, G);
      el("path", { d: "M-4,47 L4,47 L4,55 L-4,55 Z", fill: "#3a3d41", stroke: INK, "stroke-width": 2 }, G); // shank
      const hk = "M0,55 C11,56 13,64 12,69 C11,76 5,78 0,77 C-6,76 -9,71 -8,65";
      el("path", { d: hk, fill: "none", stroke: INK, "stroke-width": 8.5, "stroke-linecap": "round" }, G);
      el("path", { d: hk, fill: "none", stroke: "#50565c", "stroke-width": 4.6, "stroke-linecap": "round" }, G);
      el("path", { d: "M-8,65 L1,58", fill: "none", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round" }, G); // safety latch
    }
    // loads: make(B (back group), F (front group), L, E, o) → { y0, cg, bottom, draw(t, C), seats?, pts?, tilt?(t), pivot? }
    // all in block-local rig units (y down from the block top; the hook bowl at (0, HY))
    const LOAD = {};
    LOAD.beam = {
      make(B, F, L) {
        const R = { y0: HY + (L.sling ?? 62) }; R.cg = R.y0 + 11; R.bottom = R.y0 + 22;
        R.sl = [mkP(B, { stroke: INK, "stroke-width": 4.2 }), mkP(B, { stroke: L.slingColor || "#d9a520", "stroke-width": 2.2 })];
        R.beam = mkP(F, { fill: L.color || "#8b939a", stroke: INK, "stroke-width": 3 }); R.fl = mkP(F, { stroke: "#5b6268", "stroke-width": 2 });
        R.tree = el("g", {}, F);
        if (L.tree !== false) {
          el("path", { d: "M-3,1 L-3,-11 L3,-11 L3,1 Z", fill: "#6b4a2b", stroke: INK, "stroke-width": 2 }, R.tree);
          for (const [w, y1, y2] of [[27, -10, -43], [22, -33, -63], [16, -53, -86]]) el("path", { d: `M${-w},${y1} L${w},${y1} L0,${y2} Z`, fill: "#2e8b45", stroke: INK, "stroke-width": 2.8, "stroke-linejoin": "round" }, R.tree);
          el("path", { d: "M0,-43 L-12,-14 M0,-63 L-9,-36 M0,-86 L-6,-56", fill: "none", stroke: "#57b06a", "stroke-width": 2, "stroke-linecap": "round" }, R.tree);
          R.ties = mkP(F, { stroke: "#efe7d2", "stroke-width": 1.6 });
        }
        R.hbNow = (L.m ?? 4.2) * MU / 2;
        R.draw = (t, C) => {
          const yaw = kv(L.yaw, t, 0) + (L.spin || 0) * t, hb = Math.max(9, ((L.m ?? 4.2) * MU / 2) * Math.abs(Math.cos(yaw * D2R))), y0 = R.y0; R.hbNow = hb;
          setPair(R.sl, `M0,${HY} L${f1(-0.62 * hb)},${y0} M0,${HY} L${f1(0.62 * hb)},${y0}`);
          R.beam.setAttribute("d", `M${f1(-hb)},${y0} L${f1(hb)},${y0} L${f1(hb)},${y0 + 22} L${f1(-hb)},${y0 + 22} Z`);
          R.fl.setAttribute("d", `M${f1(-hb + 2)},${y0 + 5} L${f1(hb - 2)},${y0 + 5} M${f1(-hb + 2)},${y0 + 17} L${f1(hb - 2)},${y0 + 17}`);
          if (R.ties) {
            const sh = (L.shake ?? 1) * (3 * Math.sin(t * 13.7) + 1.6 * Math.sin(t * 23.1 + 1.1)) * (0.35 + Math.min(1.6, Math.abs(C.w) * 5)) - clamp(C.w * 40, -14, 14) * (L.shake ?? 1);
            R.tree.setAttribute("transform", `translate(0,${y0}) rotate(${f1(sh)})`);
            const tp = rot2([0, -30], sh * D2R);
            R.ties.setAttribute("d", `M${f1(tp[0])},${f1(y0 + tp[1])} L${f1(-0.3 * hb)},${y0} M${f1(tp[0])},${f1(y0 + tp[1])} L${f1(0.3 * hb)},${y0}`);
          }
        };
        R.pts = { end_l: () => [-R.hbNow, R.y0 + 11], end_r: () => [R.hbNow, R.y0 + 11], tree: () => [0, R.y0 - 86] };
        return R;
      },
    };
    LOAD.skip = {
      make(B, F, L) {
        const col = L.color || "#5f7684", R = { y0: HY + (L.chain ?? 80) }; R.cg = R.y0 + 32; R.bottom = R.y0 + 64; R.pivot = [0, R.cg];
        R.chB = chainPair(B); R.inB = el("g", {}, B);
        el("path", { d: "M-56,-7 L56,-7 L46,58 L-46,58 Z", fill: shade(col, 0.5), stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, R.inB); // the far wall inside
        el("path", { d: "M-46,52 L46,52 L46,58 L-46,58 Z", fill: shade(col, 0.38) }, R.inB);
        R.fr = el("g", {}, F);
        el("path", { d: "M-62,3 L62,3 L48,64 L-48,64 Z", fill: col, stroke: INK, "stroke-width": 3.4, "stroke-linejoin": "round" }, R.fr);
        el("path", { d: "M-30,9 L-26,60 M0,9 L0,61 M30,9 L26,60", fill: "none", stroke: shade(col, 0.72), "stroke-width": 3.2 }, R.fr);
        el("path", { d: "M-65,-1 L65,-1 L65,8 L-65,8 Z", fill: shade(col, 1.18), stroke: INK, "stroke-width": 2.8 }, R.fr); // rim
        el("path", { d: "M-46,58 L46,58", fill: "none", stroke: shade(col, 0.6), "stroke-width": 2.4 }, R.fr);
        for (const x of [-60, 60]) el("circle", { cx: x, cy: 3, r: 4.2, fill: "#3a3d41", stroke: INK, "stroke-width": 1.6 }, R.fr);
        R.chF = chainPair(F);
        R.tilt = (t) => kv(L.tilt, t, 0);
        R.loc = (p, t) => { const c = [0, R.y0 + 32], q = rot2([p[0], p[1] - 32], R.tilt(t) * D2R); return [c[0] + q[0], c[1] + q[1]]; }; // skip-local (rim top origin) → block-local
        R.draw = (t) => {
          const tf = `translate(0,${R.y0 + 32}) rotate(${f1(R.tilt(t))}) translate(0,-32)`;
          R.inB.setAttribute("transform", tf); R.fr.setAttribute("transform", tf);
          const lf = R.loc([-60, 3], t), rf = R.loc([60, 3], t), lb = R.loc([-50, -6], t), rb = R.loc([50, -6], t);
          setPair(R.chF, `M0,${HY} L${P2(lf)} M0,${HY} L${P2(rf)}`); setPair(R.chB, `M0,${HY} L${P2(lb)} M0,${HY} L${P2(rb)}`);
        };
        // seats: [x, y (skip-local), dz, face]; in / in2 / mid stand on the floor behind the front wall; hang / hang_l outside on a chain
        R.seats = { in: [-22, 47, -1, 1], in2: [22, 47, -1, -1], mid: [0, 47, -1, 1], hang: [70, 20, 1, -1], hang_l: [-70, 20, 1, 1] };
        R.pts = { rim: () => [0, 0], corner_l: () => [-48, 64], corner_r: () => [48, 64] }; R.cgL = [0, 32]; R.zL = [0, 64];
        R.contact = (side) => [side * 50, 63];
        return R;
      },
    };
    LOAD.plate = {
      make(B, F, L) {
        const R = { y0: HY + (L.chain ?? 74) }, hw = (L.w ?? 3) * MU / 2, y = R.y0; R.cg = y; R.bottom = y + 12;
        R.chB = chainPair(B);
        R.top = el("path", { d: `M${f1(-hw)},${y + 8} L${f1(hw)},${y + 8} L${f1(hw + 12)},${y - 8} L${f1(-hw + 12)},${y - 8} Z`, fill: L.color || "#737c84", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, F);
        let tr = ""; for (let x = -hw + 14; x < hw - 4; x += 16) tr += `M${f1(x)},${y + 3} l6,-6 M${f1(x + 8)},${y - 3} l6,6 `;
        el("path", { d: tr, fill: "none", stroke: "#a3abb2", "stroke-width": 1.6, "stroke-linecap": "round" }, F);
        el("path", { d: `M${f1(-hw)},${y + 8} L${f1(hw)},${y + 8} L${f1(hw)},${y + 13} L${f1(-hw)},${y + 13} Z`, fill: "#4b5258", stroke: INK, "stroke-width": 2.4 }, F);
        R.chF = chainPair(F);
        R.draw = () => { setPair(R.chB, `M0,${HY} L${f1(-hw + 18)},${y - 7} M0,${HY} L${f1(hw + 6)},${y - 7}`); setPair(R.chF, `M0,${HY} L${f1(-hw + 6)},${y + 7} M0,${HY} L${f1(hw - 6)},${y + 7}`); };
        return R;
      },
    };
    LOAD.girder = {
      make(B, F, L) {
        const half0 = (L.m ?? 20) * MU / 2, R = { y0: HY + (L.sling ?? Math.max(80, 0.27 * half0)) }; R.cg = R.y0 + 70; R.bottom = R.y0 + 94; R.hNow = half0;
        R.sl = [mkP(B, { stroke: INK, "stroke-width": 4.5 }), mkP(B, { stroke: "#7d8790", "stroke-width": 2.2 })];
        R.rInk = mkP(F, { stroke: INK, "stroke-width": 4.6 }); R.rCol = mkP(F, { stroke: L.rail || "#dfe3e6", "stroke-width": 2.2 });
        R.deck = mkP(F, { fill: L.color || "#f2f2ee", stroke: INK, "stroke-width": 3.4 }); R.soff = mkP(F, { fill: "#bfc4c8", stroke: INK, "stroke-width": 2.4 }); R.ends = mkP(F, { fill: "#d3d7da", stroke: INK, "stroke-width": 2.4 });
        R.draw = (t) => {
          const yaw = kv(L.yaw, t, 0) + (L.spin || 0) * t, h = Math.max(20, half0 * Math.abs(Math.cos(yaw * D2R))), y0 = R.y0; R.hNow = h;
          setPair(R.sl, `M0,${HY} L${f1(-0.6 * h)},${y0 + 50} M0,${HY} L${f1(0.6 * h)},${y0 + 50}`);
          let rp = `M${f1(-h + 4)},${y0 + 4} L${f1(h - 4)},${y0 + 4} M${f1(-h + 4)},${y0 + 27} L${f1(h - 4)},${y0 + 27}`; const n = Math.max(2, Math.round(2 * h / 57));
          for (let i = 0; i <= n; i++) { const x = -h + 4 + (2 * h - 8) * i / n; rp += ` M${f1(x)},${y0 + 4} L${f1(x)},${y0 + 50}`; }
          R.rInk.setAttribute("d", rp); R.rCol.setAttribute("d", rp);
          R.deck.setAttribute("d", `M${f1(-h)},${y0 + 50} L${f1(h)},${y0 + 50} L${f1(h)},${y0 + 86} L${f1(-h)},${y0 + 86} Z`);
          R.soff.setAttribute("d", `M${f1(-h + 6)},${y0 + 86} L${f1(h - 6)},${y0 + 86} L${f1(h - 12)},${y0 + 94} L${f1(-h + 12)},${y0 + 94} Z`);
          R.ends.setAttribute("d", `M${f1(-h)},${y0 + 50} L${f1(-h + 7)},${y0 + 50} L${f1(-h + 7)},${y0 + 86} L${f1(-h)},${y0 + 86} Z M${f1(h - 7)},${y0 + 50} L${f1(h)},${y0 + 50} L${f1(h)},${y0 + 86} L${f1(h - 7)},${y0 + 86} Z`);
        };
        R.pts = { end_l: () => [-R.hNow, R.y0 + 70], end_r: () => [R.hNow, R.y0 + 70], deck: () => [0, R.y0 + 50] };
        return R;
      },
    };
    LOAD.cage = {
      make(B, F, L) {
        const col = L.color || "#e3b21e", R = { y0: HY + (L.chain ?? 76) }, y = R.y0, hw = 62, h = 126; R.cg = y + h / 2; R.bottom = y + h;
        R.chB = chainPair(B);
        let mesh = ""; for (let x = -hw + 10; x < hw; x += 11) mesh += `M${x},${y - 6} L${x},${y + h - 18} `;
        el("path", { d: `M${-hw + 6},${y - 6} L${hw + 6},${y - 6} L${hw + 6},${y + h - 6} L${-hw + 6},${y + h - 6} Z`, fill: "#2b3036", opacity: 0.18 }, B);
        el("path", { d: mesh, fill: "none", stroke: "#7d858c", "stroke-width": 1.5 }, B);
        el("path", { d: `M${-hw + 6},${y - 6} L${hw + 6},${y - 6} L${hw + 6},${y + h - 6} L${-hw + 6},${y + h - 6} Z`, fill: "none", stroke: INK, "stroke-width": 3 }, B);
        el("path", { d: `M${-hw},${y + h - 6} L${hw},${y + h - 6} L${hw + 6},${y + h - 6}`, fill: "none", stroke: "#4b5258", "stroke-width": 3 }, B);
        const fr = `M${-hw},${y} L${hw},${y} M${-hw},${y + 58} L${hw},${y + 58} M${-hw},${y} L${-hw},${y + h} M${hw},${y} L${hw},${y + h} M0,${y} L0,${y + 58} M${-hw},${y} L${-hw + 6},${y - 6} M${hw},${y} L${hw + 6},${y - 6}`;
        el("path", { d: fr, fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round" }, F);
        el("path", { d: fr, fill: "none", stroke: col, "stroke-width": 3.2, "stroke-linecap": "round" }, F);
        el("path", { d: `M${-hw},${y + h - 18} L${hw},${y + h - 18} L${hw},${y + h} L${-hw},${y + h} Z`, fill: col, stroke: INK, "stroke-width": 3 }, F); // toe board
        R.chF = chainPair(F);
        R.draw = () => { setPair(R.chB, `M0,${HY} L${-hw + 8},${y - 6} M0,${HY} L${hw + 6},${y - 6}`); setPair(R.chF, `M0,${HY} L${-hw},${y} M0,${HY} L${hw},${y}`); };
        R.seats = { in: [-28, h - 2, -1, 1], in2: [28, h - 2, -1, -1], in3: [0, h - 3, -1, 1], mid: [0, h - 3, -1, 1] };
        R.loc = (p) => [p[0], y + p[1]]; R.cgL = [0, h / 2]; R.zL = [0, h];
        return R;
      },
    };
    LOAD.bag = {
      make(B, F, L) {
        const R = { y0: HY + (L.rope ?? 46) }, y = R.y0; R.cg = y + 22; R.bottom = y + 46;
        el("path", { d: `M0,${HY} L0,${y}`, fill: "none", stroke: INK, "stroke-width": 2.6 }, F);
        el("path", { d: `M-17,${y + 2} Q-24,${y + 40} -14,${y + 46} L14,${y + 46} Q24,${y + 40} 17,${y + 2} Q0,${y + 8} -17,${y + 2} Z`, fill: L.color || "#2f6fa8", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, F);
        el("path", { d: `M-6,${y} L6,${y} L4,${y + 5} L-4,${y + 5} Z`, fill: shade(L.color || "#2f6fa8", 0.7), stroke: INK, "stroke-width": 2 }, F);
        R.draw = () => {}; return R;
      },
    };
    LOAD.bottles = {
      make(B, F, L) {
        const R = { y0: HY + (L.rope ?? 40) }, y = R.y0; R.cg = y + 20; R.bottom = y + 40;
        el("path", { d: `M0,${HY} L0,${y} M0,${y} L-21,${y + 8} M0,${y} L21,${y + 8}`, fill: "none", stroke: INK, "stroke-width": 2.4 }, F);
        for (let i = 0; i < 6; i++) { const x = -18 + (i % 3) * 13 + (i > 2 ? 6 : 0), yy = y + 8 + (i > 2 ? 4 : 0); el("path", { d: `M${x - 5},${yy + 6} Q${x - 5},${yy + 2} ${x - 2},${yy + 1} L${x - 2},${yy - 3} L${x + 2},${yy - 3} L${x + 2},${yy + 1} Q${x + 5},${yy + 2} ${x + 5},${yy + 6} L${x + 5},${yy + 28} L${x - 5},${yy + 28} Z`, fill: "#bfe3f2", stroke: INK, "stroke-width": 2 }, i > 2 ? F : B); el("rect", { x: x - 2.5, y: yy - 5, width: 5, height: 3, fill: "#2f6fa8" }, i > 2 ? F : B); }
        el("path", { d: `M-24,${y + 10} L24,${y + 34} M-24,${y + 34} L24,${y + 10} M-24,${y + 22} L24,${y + 22}`, fill: "none", stroke: "#e9e2cf", "stroke-width": 1.4, opacity: 0.85 }, F);
        R.draw = () => {}; return R;
      },
    };
    // fix X 2026-11-05: `glass` — a stack of glass panels (pale blue-green, white glints) on a spreader bar + two slings; `w` / `h`
    // (m, 3 / 3.6), `n` sheets (4), `gap` (units between sheets, 9); spins on the hook with `yaw` (deg, keyed) / `spin` (deg/s): the
    // faces narrow and the stack's depth fans out, glints flare when a face turns to the camera. Point `glass` (the middle).
    LOAD.glass = {
      make(B, F, L) {
        const hw0 = (L.w ?? 3) * MU / 2, hh = (L.h ?? 3.6) * MU, n = L.n ?? 4, gap = L.gap ?? 9, R = { y0: HY + (L.sling ?? 58) }, y = R.y0 + 12;
        R.cg = y + hh / 2; R.bottom = y + hh;
        R.sl = [mkP(B, { stroke: INK, "stroke-width": 4.2 }), mkP(B, { stroke: "#4b5258", "stroke-width": 2 })];
        R.bar = mkP(F, { fill: "#5e666d", stroke: INK, "stroke-width": 3 });
        R.sh = []; for (let i = 0; i < n; i++) R.sh.push({ p: mkP(F, { fill: L.color || "#9fdcd6", "fill-opacity": 0.62, stroke: INK, "stroke-width": 3 }), mul: mkP(F, { stroke: shade(L.color || "#9fdcd6", 0.62), "stroke-width": 2 }), gl: mkP(F, { stroke: "#ffffff", "stroke-width": 3.2 }) });
        R.band = mkP(F, { stroke: INK, "stroke-width": 7 }); R.bandC = mkP(F, { stroke: "#3c4248", "stroke-width": 3.6 });
        R.hNow = hw0;
        R.draw = (t) => {
          const yaw = (kv(L.yaw, t, 0) + (L.spin || 0) * t) * D2R, c = Math.cos(yaw), sn = Math.sin(yaw), hw = Math.max(6, hw0 * Math.abs(c)); R.hNow = hw;
          setPair(R.sl, `M0,${HY} L${f1(-0.75 * hw - 4)},${R.y0 + 2} M0,${HY} L${f1(0.75 * hw + 4)},${R.y0 + 2}`);
          const bw = hw + Math.abs(sn) * gap * n * 0.5 + 4; R.bar.setAttribute("d", `M${f1(-bw)},${R.y0} L${f1(bw)},${R.y0} L${f1(bw)},${R.y0 + 8} L${f1(-bw)},${R.y0 + 8} Z`);
          const order = R.sh.map((q, i) => [i, (i - (n - 1) / 2) * c]).sort((a, b) => a[1] - b[1]);
          let bands = "";
          order.forEach(([i], k) => {
            const q = R.sh[i], dz = (i - (n - 1) / 2) * gap, dx = dz * sn, dy = dz * c * 0.18, x0 = dx - hw, x1 = dx + hw, y0 = y + dy, y1 = y + dy + hh;
            q.p.setAttribute("d", `M${f1(x0)},${f1(y0)} L${f1(x1)},${f1(y0)} L${f1(x1)},${f1(y1)} L${f1(x0)},${f1(y1)} Z`);
            q.mul.setAttribute("d", hw > 20 ? `M${f1(dx)},${f1(y0 + 3)} L${f1(dx)},${f1(y1 - 3)} M${f1(x0 + 3)},${f1(y0 + hh * 0.5)} L${f1(x1 - 3)},${f1(y0 + hh * 0.5)}` : "M0,0");
            const face = Math.abs(c), gk = 0.3 + 0.7 * Math.pow(face, 6), gx = x0 + (x1 - x0) * (0.18 + 0.5 * ((sn + 1) / 2));
            q.gl.setAttribute("d", hw > 12 ? `M${f1(gx)},${f1(y0 + hh * 0.62)} L${f1(gx + hw * 0.32)},${f1(y0 + hh * 0.2)} M${f1(gx + hw * 0.16)},${f1(y0 + hh * 0.72)} L${f1(gx + hw * 0.36)},${f1(y0 + hh * 0.46)}` : "M0,0");
            q.gl.setAttribute("opacity", f3(gk)); q.gl.parentNode.appendChild(q.p); q.gl.parentNode.appendChild(q.mul); q.gl.parentNode.appendChild(q.gl);
          });
          const ext = Math.abs(sn) * gap * (n - 1) / 2; for (const u of [-0.62, 0.62]) { const bx = u * hw; bands += `M${f1(bx - ext)},${f1(y - 4)} L${f1(bx - ext)},${f1(y + hh + 4)} M${f1(bx + ext)},${f1(y - 4)} L${f1(bx + ext)},${f1(y + hh + 4)} `; }
          R.band.setAttribute("d", bands); R.bandC.setAttribute("d", bands); F.appendChild(R.band); F.appendChild(R.bandC);
        };
        R.pts = { glass: () => [0, y + hh / 2] };
        return R;
      },
    };
    // the swing: pendulum about the top, driven by the top's sideways acceleration (deterministic integration from t 0 on a
    // fixed 1/120 s grid, cached forward; a seek backwards restarts) + analytic forced swing / breeze / bang jolts on top
    function pendAt(E, o, S, t) {
      const sw = o.swing || {}, s = E.s, dt = 1 / 120, cg = E.LD ? E.LD.cg : HY;
      const Lp = (tt) => Math.max(10, hookLen(o, tt, s) + cg * s);
      const Tn = (tt) => sw.natural ?? clamp(2 * Math.PI * Math.sqrt(Lp(tt) / (s * MU) / 9.81), 2.2, 9);
      const X = (tt) => hookTop(o, tt, S)[0];
      const zeta = sw.damp ?? 0.08, K = sw.k ?? 0.5, wind = o.wind || [];
      const F = (tt, p, w) => {
        const L = Lp(tt), w0 = 2 * Math.PI / Tn(tt), a = (X(tt + dt) - 2 * X(tt) + X(tt - dt)) / (dt * dt), Ld = (Lp(tt + dt) - Lp(tt - dt)) / (2 * dt);
        let g = 0; for (const [a0, b0, deg] of wind) g += (deg ?? 8) * D2R * smooth(seg(tt, a0, a0 + 0.7)) * (1 - smooth(seg(tt, b0 ?? 1e9, (b0 ?? 1e9) + 0.9)));
        return -w0 * w0 * (Math.sin(p) - g) - K * a / L * Math.cos(p) - 2 * zeta * w0 * w - 2 * Ld / L * w;
      };
      if (!E.sim || t < E.sim.n * dt - 1e-9) E.sim = { n: 0, p: (sw.from ?? 0) * D2R, w: 0 };
      let { n, p, w } = E.sim; const nT = Math.min(Math.floor(t / dt + 1e-9), 120 * 60);
      while (n < nT) { const tt = n * dt, a1 = F(tt, p, w), pm = p + w * dt / 2, wm = w + a1 * dt / 2, a2 = F(tt + dt / 2, pm, wm); p += wm * dt; w += a2 * dt; n++; }
      E.sim = { n, p, w };
      const tau = Math.max(0, t - n * dt); let phi = p + w * tau, wv = w;
      if (sw.amp) { const t0 = sw.at ?? 0, T = sw.period ?? Tn(t), tt = t - t0; if (tt >= 0 || sw.at == null) { const dec = sw.decay ? Math.exp(-Math.max(0, tt) / sw.decay) : 1, ph = 2 * Math.PI * tt / T + (sw.phase ?? Math.PI / 2); phi += sw.amp * D2R * Math.sin(ph) * dec; wv += sw.amp * D2R * Math.cos(ph) * dec * 2 * Math.PI / T; } }
      if (o.breeze) phi += o.breeze * D2R * (0.7 * Math.sin(t * 0.9 + 1.3) + 0.3 * Math.sin(t * 2.3 + 0.4));
      const L = E.L || o;
      if (L && L.bang) { const bg = Array.isArray(L.bang) ? { times: L.bang } : L.bang, side = bg.side ?? 1, k = bg.kick ?? 7; for (const tb of bg.times || []) { const q = t - tb; if (q >= 0 && q < 3) phi += -side * k * D2R * Math.sin(9 * q) * Math.exp(-2.6 * q); } }
      return { phi: clamp(phi, -1.45, 1.45), w: wv };
    }
    const dragOn = (L, t) => !!(L && L.kind === "plate" && L.drag && (L.drag === true || ranges(L.drag, t)));
    function dropAt(L, t) { // the load released: px fallen (stage), alpha, spin
      const D = L && (L.drop || L.release); if (!D || t < D.at) return { dy: 0, a: 1, spin: 0, tau: -1 };
      const q = t - D.at, by = D.by ?? 600, dy = Math.min(by, 0.5 * (D.g ?? 1800) * q * q);
      return { dy, a: D.stay || dy < by ? 1 : 0, spin: (D.spin ?? 0) * dy / by, tau: q };
    }
    function platePos(E, o, S, t) { const L = E.L; return ptAt(S, L.pos, t) || [960, 900]; }
    function plateGeo(E, o, S, t) { // a plate lying on the ground: its centre, size, lug
      const L = E.L, pos = platePos(E, o, S, t), sg = L.sg ?? scaleAt(S.plate, pos[1]), W = (L.w ?? 3) * MU * sg, D = (L.d ?? 1.5) * MU * sg * (L.persp ?? 0.4);
      const dr = dropAt(L, t), top = hookTop(o, t, S), side = Math.sign(top[0] - pos[0]) || 1;
      return { pos: [pos[0], pos[1] + dr.dy], sg, W, D, side, lug: [pos[0] + side * W * 0.4, pos[1] + dr.dy - D * 0.15], dr };
    }
    function hookGeo(E, o, S, t) {
      const s = E.s, top = hookTop(o, t, S), L = E.L;
      if (dragOn(L, t) || (L && L.kind === "plate" && L.drag && E.dragEver && t >= E.dragEver[0])) {
        const ta = dragOn(L, t) ? t : E.dragEver[1]; // after the drag (released or lifted off): the hook swings back from where it was
        const P = plateGeo(E, o, S, ta), tp = hookTop(o, ta, S), v = [tp[0] - P.lug[0], tp[1] - P.lug[1]], dl = Math.hypot(v[0], v[1]) || 1, ch = (L.chainM ?? 1.3) * MU * s;
        const hp = [P.lug[0] + v[0] / dl * ch, P.lug[1] + v[1] / dl * ch];
        let phi = Math.atan2(hp[0] - tp[0], hp[1] - tp[1]), Ln = Math.max(10, Math.hypot(hp[0] - tp[0], hp[1] - tp[1]) - HY * s);
        if (ta !== t) { const q = t - ta, w0 = 2 * Math.PI / 4; phi = phi * Math.cos(w0 * q) * Math.exp(-0.35 * q); Ln = hookLen(o, t, s); }
        return { top, L: Ln, phi, w: 0, s, drag: ta === t, P: dragOn(L, t) ? P : null };
      }
      const ph = pendAt(E, o, S, t), dr = dropAt(L, t);
      let Ln = hookLen(o, t, s);
      if (dr.tau >= 0) Ln -= ((L.drop || L.release).recoil ?? 0.6) * MU * s * Math.exp(-2.2 * dr.tau) * Math.abs(Math.sin(5 * dr.tau)); // the hook kicks up when the load lets go
      return { top, L: Ln, phi: ph.phi, w: ph.w, s };
    }
    const locStage = (G, p) => { const q = rot2([p[0] * G.s, G.L + p[1] * G.s], -G.phi); return [G.top[0] + q[0], G.top[1] + q[1]]; };
    function loadToBlock(E, o, p, t, G) { // load-local point → block-local (skip tilt, the drop)
      let q = E.LD && E.LD.loc ? E.LD.loc(p, t) : p;
      const lv = levelOf(E) * G.phi; if (lv) { const r = rot2([q[0], q[1] - HY], lv); q = [r[0], r[1] + HY]; }
      const dr = dropAt(E.L, t);
      if (dr.dy) { const dl = rot2([0, dr.dy], G.phi); q = [q[0] + dl[0] / G.s, q[1] + dl[1] / G.s]; }
      return q;
    }
    const levelOf = (E) => (E.L && E.L.level != null ? E.L.level : E.LD ? 0.6 : 0);
    const zBase = (E, o, G, t) => { if (o.z != null) return o.z; if (G.P) return G.P.pos[1]; const b = loadToBlock(E, o, E.LD ? (E.LD.zL || [0, E.LD.bottom]) : [0, HY], t, G); return locStage(G, b)[1]; };
    function makeHook(g, o) {
      const S = o._stage, E = {};
      E.s = o.s || (o.ppm ? o.ppm / MU : scaleAt(S.plate, o.ground ?? 900));
      E.back = el("g", {}); if (g.parentNode) g.parentNode.insertBefore(E.back, g);
      E.gnd = el("g", {}, E.back); E.streak = mkP(E.gnd, { stroke: "#e7e2d6", "stroke-width": 1.8, opacity: 0.75 }); E.hot = mkP(E.gnd, { stroke: "#ffb24a", "stroke-width": 2.6, opacity: 0.85 });
      E.dPlate = el("g", {}, E.gnd); E.dChain = chainPair(E.gnd);
      E.rotB = el("g", {}, E.back); E.rInk = mkP(E.rotB, { stroke: INK }); E.rCore = mkP(E.rotB, { stroke: "#a9b1b8" });
      E.blkB = el("g", {}, E.rotB); E.lwB = el("g", {}, E.blkB);
      makeBlock(el("g", {}, E.blkB), o);
      if (o.trolley) { E.trol = el("g", {}, E.back); el("path", { d: "M-32,-20 L32,-20 L32,0 L-32,0 Z", fill: "#6d747a", stroke: INK, "stroke-width": 3 }, E.trol); for (const x of [-18, 18]) el("circle", { cx: x, cy: -24, r: 6, fill: "#3a3d41", stroke: INK, "stroke-width": 2 }, E.trol); }
      E.rotF = el("g", {}, g); E.blkF = el("g", {}, E.rotF); E.lwF = el("g", {}, E.blkF);
      E.fx = el("g", {}, g); E.spk = mkP(E.fx, { stroke: "#ffd36a", "stroke-width": 2.6 }); E.spk2 = mkP(E.fx, { stroke: "#fffbe6", "stroke-width": 1.1 });
      E.L = o.load ? (typeof o.load === "string" ? { kind: o.load } : o.load) : null;
      if (E.L && LOAD[E.L.kind]) E.LD = LOAD[E.L.kind].make(E.lwB, E.lwF, E.L, E, o);
      if (E.L && E.L.kind === "plate" && E.L.drag) { // the dragged plate lies on the ground (stage space)
        const L = E.L, r = Array.isArray(L.drag) ? L.drag : null, kt = Array.isArray(L.pos) && Array.isArray(L.pos[0]) ? L.pos.map((k) => k[0]) : [0];
        E.dragEver = r ? [r[0][0], r[r.length - 1][1] ?? 1e9] : [Math.min(...kt), 1e9];
        E.dpTop = el("path", { fill: L.color || "#737c84", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, E.dPlate);
        E.dpEdge = el("path", { fill: "#4b5258", stroke: INK, "stroke-width": 2.4 }, E.dPlate); E.dpTr = mkP(E.dPlate, { stroke: "#a3abb2", "stroke-width": 1.6 });
        E.lwB.setAttribute("opacity", 0); E.lwF.setAttribute("opacity", 0); // the hanging copy shows only after a lift-off
      }
      return E;
    }
    function drawHook(E, o, t, on, S) {
      adopt28(E, o, S);
      E.back.setAttribute("opacity", on ? 1 : 0); E.fx.parentNode.setAttribute("opacity", on ? 1 : 0);
      if (!on) return;
      const G = hookGeo(E, o, S, t), s = G.s, L = E.L;
      E.rotB.setAttribute("transform", `translate(${f1(G.top[0])},${f1(G.top[1])}) rotate(${f3(-G.phi / D2R)})`); E.rotF.setAttribute("transform", E.rotB.getAttribute("transform"));
      const tb = `translate(0,${f1(G.L)}) scale(${f3(s)})`; E.blkB.setAttribute("transform", tb); E.blkF.setAttribute("transform", tb);
      if (E.trol) E.trol.setAttribute("transform", `translate(${f1(G.top[0])},${f1(G.top[1])}) scale(${f3(s)})`);
      const n = o.falls ?? 2, gt = (o.gap ?? 4) * s, gb = 9 * s; let d = "";
      for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) * 2 - 1; d += `M${f1(u * gt)},0 L${f1(u * gb)},${f1(G.L + 2 * s)} `; }
      const rw = o.w ?? Math.max(1.6, 2.4 * s);
      E.rInk.setAttribute("d", d); E.rCore.setAttribute("d", d); E.rInk.setAttribute("stroke-width", f1(rw * 1.7)); E.rCore.setAttribute("stroke-width", f1(Math.max(0.6, rw * 0.55)));
      // the load
      const dr = dropAt(L, t);
      if (E.LD) {
        E.LD.draw(t, { w: G.w, phi: G.phi, s });
        let tf = ""; if (dr.dy) { const dl = rot2([0, dr.dy], G.phi); tf = `translate(${f1(dl[0] / s)},${f1(dl[1] / s)}) rotate(${f1(dr.spin)},0,${E.LD.cg})`; }
        const lv = levelOf(E) * G.phi / D2R; if (lv) tf += ` rotate(${f3(lv)},0,${HY})`;
        const hid = E.dragEver && t >= E.dragEver[0] && (dragOn(L, t) || dr.dy);
        for (const w of [E.lwB, E.lwF]) { w.setAttribute("transform", tf); w.setAttribute("opacity", hid ? 0 : dr.a); }
      }
      let spk = "", spk2 = "";
      // the dragged plate: on the ground, the chain from the hook to its lug, scrape streaks, sparks
      if (E.dragEver) {
        const showP = t >= E.dragEver[0] && (dragOn(L, t) || (dr.dy && dr.a));
        E.gnd.setAttribute("opacity", t >= E.dragEver[0] ? 1 : 0);
        const ta = Math.min(t, E.dragEver[1]), P = plateGeo(E, o, S, ta), P0 = dropAt(L, t).dy ? plateGeo(E, o, S, t) : P, { W, D } = P;
        const c = P0.pos, th = Math.max(2, 0.06 * MU * P.sg);
        E.dPlate.setAttribute("opacity", showP ? (dr.a ?? 1) : 0);
        E.dpTop.setAttribute("d", `M${f1(c[0] - W / 2)},${f1(c[1] + D / 2)} L${f1(c[0] + W / 2)},${f1(c[1] + D / 2)} L${f1(c[0] + W / 2 + D * 0.35)},${f1(c[1] - D / 2)} L${f1(c[0] - W / 2 + D * 0.35)},${f1(c[1] - D / 2)} Z`);
        E.dpEdge.setAttribute("d", `M${f1(c[0] - W / 2)},${f1(c[1] + D / 2)} L${f1(c[0] + W / 2)},${f1(c[1] + D / 2)} L${f1(c[0] + W / 2)},${f1(c[1] + D / 2 + th)} L${f1(c[0] - W / 2)},${f1(c[1] + D / 2 + th)} Z`);
        let tr = ""; for (let x = -W / 2 + W * 0.08; x < W / 2 - W * 0.06; x += W * 0.11) tr += `M${f1(c[0] + x)},${f1(c[1] + D * 0.2)} l${f1(W * 0.04)},${f1(-D * 0.35)} `;
        E.dpTr.setAttribute("d", tr);
        if (G.P) { const hp = locStage(G, [0, HY]); setPair(E.dChain, `M${P2(hp)} L${P2(G.P.lug)}`); E.dChain[0].setAttribute("stroke-width", f1(Math.max(2.5, 4.4 * s))); E.dChain[1].setAttribute("stroke-width", f1(Math.max(1.2, 2 * s))); E.dChain[1].setAttribute("stroke-dasharray", `${f1(4 * s)} ${f1(3 * s)}`); } else setPair(E.dChain, "");
        // streaks: the path of the plate's near edge from the drag start to now
        if (L.scrape !== false) {
          const t0 = E.dragEver[0], n2 = 18; let s1 = "", s2 = "";
          for (const [dy, k] of [[0.42, 0], [0.12, 1], [-0.2, 2]]) {
            let p = ""; for (let i = 0; i <= n2; i++) { const tt = t0 + (ta - t0) * i / n2, q = platePos(E, o, S, tt), x = q[0] + (k - 1) * W * 0.18; p += `${i ? "L" : "M"}${f1(x)},${f1(q[1] + D * dy)} `; } s1 += p;
            const th0 = Math.max(t0, ta - 0.35); let h = ""; for (let i = 0; i <= 6; i++) { const tt = th0 + (ta - th0) * i / 6, q = platePos(E, o, S, tt), x = q[0] + (k - 1) * W * 0.18; h += `${i ? "L" : "M"}${f1(x)},${f1(q[1] + D * dy)} `; } s2 += h;
          }
          E.streak.setAttribute("d", ta > t0 ? s1 : "M0,0"); E.hot.setAttribute("d", dragOn(L, t) ? s2 : "M0,0");
          const sp = 260 * P.sg + 80, gr = 1300 * P.sg;
          const em = (k) => (tb) => { if (!dragOn(L, tb)) return null; const a = platePos(E, o, S, tb - 0.03), b = platePos(E, o, S, tb + 0.03), vx = (b[0] - a[0]) / 0.06, vy = (b[1] - a[1]) / 0.06; if (Math.hypot(vx, vy) < 6) return null; const q = platePos(E, o, S, tb), dir = Math.sign(vx) || 1; const Pq = plateGeo(E, o, S, tb); return { on: true, x: q[0] - dir * Pq.W * (k ? 0.48 : -0.46), y: q[1] + Pq.D * 0.5, dir: Math.atan2(-0.9, -dir * (k ? 1 : 0.55)), spread: 1.1 }; };
          spk += sparkD(t, em(1), 26, 0.5, sp, "pl" + (o.id || "") + "a", gr, 10 * P.sg + 4) + sparkD(t, em(0), 12, 0.4, sp * 0.8, "pl" + (o.id || "") + "b", gr, 8 * P.sg + 3);
        }
      }
      // skip bangs / scraping on an edge: sparks at the bottom corner on the struck side
      const BL = E.LD ? L : o; // a bare hook takes bang / scrape on the object itself
      if (BL && (E.LD ? E.LD.contact : true) && (BL.bang || BL.scrape)) {
        const bg = Array.isArray(BL.bang) ? { times: BL.bang } : BL.bang || {}, side = bg.side ?? BL.side ?? 1;
        const em = (tb) => { const hit = (bg.times || []).some((x) => tb >= x && tb < x + 0.22) || ranges(BL.scrape, tb); if (!hit) return null; const Gb = hookGeo(E, o, S, tb), p = E.LD ? locStage(Gb, loadToBlock(E, o, E.LD.contact(side, tb), tb, Gb)) : locStage(Gb, [side * 6, 78]); return { on: true, x: p[0], y: p[1], dir: Math.atan2(-0.8, -side * 0.6), spread: 1.6 }; };
        spk += sparkD(t, em, 44, 0.5, 380 * s + 80, "sk" + (o.id || ""), 1500 * s, 16 * s + 5);
      }
      E.spk.setAttribute("d", spk || "M0,0"); E.spk2.setAttribute("d", spk || "M0,0");
      o._z = zBase(E, o, G, t);
    }
    function hookPoint(E, o, name, t, S) {
      const G = hookGeo(E, o, S, t);
      if (name === "top") return G.top;
      if (name === "block") return locStage(G, [0, 0]);
      if (name === "hook" || name == null) return locStage(G, [0, HY]);
      if (name === "lug" && G.P) return G.P.lug;
      if (name === "plate" && G.P) return G.P.pos;
      if (!E.LD) return locStage(G, [0, HY]);
      if (name === "load") return locStage(G, loadToBlock(E, o, E.LD.cgL || [0, E.LD.cg], t, G));
      if (E.LD.pts && E.LD.pts[name]) return locStage(G, loadToBlock(E, o, E.LD.pts[name](), t, G));
      if (E.LD.seats && E.LD.seats[name]) { const q = E.LD.seats[name]; return locStage(G, loadToBlock(E, o, [q[0], q[1]], t, G)); }
      return locStage(G, [0, HY]);
    }
    OBJ.crane_hook = { make: (g, o) => makeHook(g, o), draw: (E, o, t, on, S) => drawHook(E, o, t, on, S),
      point(E, o, name, t, S) { return hookPoint(E, o, name, t, S); },
      seat(o, sk, t, S) {
        const ob = obOf(S, o); if (!ob || !ob.E.LD || !ob.E.LD.seats) return { x: NaN, y: NaN };
        const E = ob.E, q = E.LD.seats[sk] || E.LD.seats.in || Object.values(E.LD.seats)[0], G = hookGeo(E, o, S, t), p = locStage(G, loadToBlock(E, o, [q[0], q[1]], t, G));
        return { x: p[0], y: p[1], s: E.s, rot: -G.phi / D2R * (1 - levelOf(E)) + (E.LD.tilt ? E.LD.tilt(t) : 0), z: zBase(E, o, G, t) + (q[2] ?? -1), face: q[3] ?? 1, pose: /^hang/.test(sk) ? "hang_rope" : "stand" };
      } };

    // ================================================================ jib (lattice side elevation)
    function jibGeo(o, S, t) {
      const f = o.face || 1, r0 = ptAt(S, o.root, t) || [600, 300], root = [r0[0], r0[1]];
      if (o.drop) { const D = o.drop, u = seg(t, D.at ?? 0, (D.at ?? 0) + (D.dur ?? 0.22)), q = t - (D.at ?? 0) - (D.dur ?? 0.22); root[1] += (D.by ?? 30) * u * u + (q > 0 ? -(D.by ?? 30) * 0.12 * Math.exp(-6 * q) * Math.abs(Math.sin(14 * q)) : 0); }
      if (o.shake) for (const [a, b, amp] of o.shake) if (t >= a && t < (b ?? a + 1)) { root[0] += (amp ?? 3) * Math.sin(t * 53.1); root[1] += (amp ?? 3) * 0.6 * Math.sin(t * 61.7 + 1); }
      let ang = kv(o.angle, t, 0), pv = root, broken = false, landed = -1;
      let vis = Math.max(0.04, Math.abs(Math.cos(kv(o.slew, t, 0) * D2R))), L = o.len * vis, e0 = [f * Math.cos(ang * D2R), -Math.sin(ang * D2R)], p3 = null; const d = o.depth ?? Math.max(8, 0.06 * o.len);
      if (o.slewView != null) { // fix X 2026-11-05: 3/4 plan-view slew — the jib swings round the mast (ellipse), the counter-jib the other way
        const sl = (kv(o.slew, t, 0) + jibTurn(o, t)) * D2R, k = o.slewView; p3 = [f * Math.cos(sl), k * Math.sin(sl)];
        const v = [p3[0] * Math.cos(ang * D2R), p3[1] * Math.cos(ang * D2R) - Math.sin(ang * D2R)], m = Math.max(0.04, Math.hypot(v[0], v[1])); vis = m; L = o.len * m; e0 = [v[0] / m, v[1] / m]; }
      if (o.tear && t >= o.tear.at) {
        const T = o.tear, dur = T.dur ?? 1.5, brk = [root[0] + e0[0] * d * 0.9, root[1] + e0[1] * d * 0.9];
        let to = T.to ?? ang - 60; if (T.land) { const Lf = L - d * 0.9, dy = T.land[1] - brk[1] - (T.drop ?? 0), dl = Math.hypot(T.land[0] - brk[0], dy); to = dl > Lf && Math.abs(dy) < Lf ? -Math.asin(dy / Lf) / D2R : Math.atan2(-dy, (T.land[0] - brk[0]) * f) / D2R; } // the tip comes to rest on the land height (or on the point when it is in reach)
        const u = clamp((t - T.at) / dur, 0, 1), e = u * u * (1.6 - 0.6 * u);
        ang = lerp(ang, to, e); const q = t - T.at - dur; if (q > 0) { ang = to + (T.bounce ?? 3) * Math.exp(-5 * q) * Math.abs(Math.sin(9 * q)); landed = q; }
        pv = [brk[0] + (T.slide ?? 0) * e, brk[1] + (T.drop ?? 0) * e]; broken = true;
      }
      const bk = o.bend ? (o.bend.k ?? 22) * (o.bend.at == null ? 1 : smooth(seg(t, o.bend.at, o.bend.at + (o.bend.dur ?? 0.6)))) + (o.bend.at != null && t > o.bend.at + (o.bend.dur ?? 0.6) ? 2.5 * Math.exp(-4 * (t - o.bend.at - (o.bend.dur ?? 0.6))) * Math.sin(16 * (t - o.bend.at)) : 0) : 0;
      const bu = o.bend ? (o.bend.near ?? 0.72) : 1, Lj = broken ? L - d * 0.9 : L;
      const e1 = p3 ? e0 : [f * Math.cos(ang * D2R), -Math.sin(ang * D2R)], e2 = p3 ? e0 : [f * Math.cos((ang - bk) * D2R), -Math.sin((ang - bk) * D2R)];
      const pb = [pv[0] + e1[0] * Lj * bu, pv[1] + e1[1] * Lj * bu], tip = [pb[0] + e2[0] * Lj * (1 - bu), pb[1] + e2[1] * Lj * (1 - bu)];
      const nrm = (e) => (p3 ? [0, 1] : [-e[1] * f, e[0] * f]);
      return { f, root, pv, ang, ang0: kv(o.angle, t, 0), e0, e1, e2, n1: nrm(e1), n2: nrm(e2), pb, tip, L: Lj, bu, bk, d, broken, landed, vis, p3 };
    }
    // fix X 2026-11-05: `turn: { rate (deg/s), stop? (s: eases to a halt there), ease? (0.9 s), from? (s: starts turning) }` — a steady
    // slew added to `slew` (the far cranes turning, then stopping one by one); with `slewView` it reads as a real rotation.
    function jibTurn(o, t) {
      const T = o.turn; if (!T) return 0; const r = T.rate ?? 20, t0 = T.from ?? 0, te = T.stop ?? 1e9, e = Math.min(T.ease ?? 0.9, Math.max(0.05, te - t0)), tq = t - t0;
      if (tq <= 0) return 0; const a = te - t0 - e; if (tq <= a) return r * tq; const q = Math.min(tq - a, e); let v = r * a + r * (q - q * q / (2 * e));
      if (tq > a + e) { const w = tq - a - e; v += r * 0.02 * Math.exp(-3 * w) * Math.sin(9 * w); } return v;
    }
    function jibAt(G, u, under) { // a point on the top chord (or the bottom chord) at u 0 (root) … 1 (tip)
      const p = u <= G.bu ? [G.pv[0] + G.e1[0] * G.L * u, G.pv[1] + G.e1[1] * G.L * u] : [G.pb[0] + G.e2[0] * G.L * (u - G.bu), G.pb[1] + G.e2[1] * G.L * (u - G.bu)];
      if (!under) return p; const n = u <= G.bu ? G.n1 : G.n2, dd = G.d * (u > 0.9 ? 1 - (u - 0.9) / 0.1 * 0.6 : 1); return [p[0] + n[0] * dd, p[1] + n[1] * dd];
    }
    function lattice(a, b, n, d, k, taper, startV) { // top chord a→b, bottom chord offset by n·d (tapering to taper·d at b), k panels
      const at = (u, low) => { const dd = low ? d * (1 - (1 - taper) * u) : 0; return [a[0] + (b[0] - a[0]) * u + n[0] * dd, a[1] + (b[1] - a[1]) * u + n[1] * dd]; };
      const ch = `M${P2(at(0))} L${P2(at(1))} M${P2(at(0, 1))} L${P2(at(1, 1))}`; let dg = startV ? `M${P2(at(0))} L${P2(at(0, 1))} ` : "";
      for (let i = 0; i < k; i++) dg += `M${P2(at(i / k, i % 2))} L${P2(at((i + 1) / k, (i + 1) % 2))} `;
      dg += `M${P2(at(1))} L${P2(at(1, 1))}`;
      return { ch, dg, at };
    }
    // lean (H2-E028 fix): the WHOLE crane (mast + cab + counter-jib + jib) tips about the mast base — deg, keyed, + = out toward
    // the jib (face). A shudder when it starts to move (`leanShake` deg, 0.7), a settle wobble at the last key, `creak: [t…]` = later
    // small shudders while it hangs. Pivot `leanAt: [x, y]` (default: the mast foot, else the root).
    function jibLean(o, S, t) {
      if (o.lean == null) return null;
      let a = kv(o.lean, t, 0);
      const K = Array.isArray(o.lean) ? o.lean : null;
      if (K && K.length > 1) {
        const i = K.findIndex((k, j) => j < K.length - 1 && K[j + 1][1] !== k[1]);
        if (i >= 0) { const q = t - K[i][0]; if (q > 0 && q < 2.5) a += (o.leanShake ?? 0.7) * Math.exp(-2.2 * q) * Math.sin(38 * q); }
        const tl = K[K.length - 1][0], dl = K[K.length - 1][1] - K[K.length - 2][1], q2 = t - tl;
        if (q2 > 0 && q2 < 3 && dl) a += Math.sign(dl) * Math.min(1.2, Math.abs(dl) * 0.12) * Math.exp(-2.6 * q2) * Math.sin(7 * q2);
      }
      for (const c of o.creak || []) { const q = t - c; if (q > 0 && q < 1.6) a += (o.creakAmp ?? 0.5) * Math.exp(-2.8 * q) * Math.sin(31 * q); }
      const r0 = ptAt(S, o.root, t) || [600, 300], d = o.depth ?? Math.max(8, 0.06 * o.len), f = o.face || 1;
      const c = o.leanAt || (o.mast ? [r0[0] + f * (o.mast.dx ?? 0), r0[1] + d + (o.mast.h ?? d * 4)] : r0);
      return { a: f * a, c };
    }
    const leanPt = (L, p) => { if (!L || !p) return p; const q = rot2([p[0] - L.c[0], p[1] - L.c[1]], L.a * D2R); return [L.c[0] + q[0], L.c[1] + q[1]]; };
    function makeJib(g, o) {
      const E = { G: el("g", {}, g) }, col = o.color || "#e3b21e";
      E.lw = o.lw ?? clamp((o.depth ?? Math.max(8, 0.06 * o.len)) * 0.09, 1, 3.4);
      E.cIk = mkP(E.G, { stroke: INK, "stroke-width": f1(E.lw * 3.1) }); E.dIk = mkP(E.G, { stroke: INK, "stroke-width": f1(E.lw * 2.3) });
      E.walk = mkP(E.G, { stroke: "#2f3338", "stroke-width": f1(E.lw * 1.4) });
      E.dCl = mkP(E.G, { stroke: col, "stroke-width": f1(E.lw * 1.05) }); E.cCl = mkP(E.G, { stroke: col, "stroke-width": f1(E.lw * 1.5) });
      E.wt = el("path", { d: "M0,0", fill: "#a7a9a6", stroke: INK, "stroke-width": f1(E.lw * 1.6), "stroke-linejoin": "round" }, E.G);
      E.pend = mkP(E.G, { stroke: "#2b2e33", "stroke-width": f1(Math.max(1, E.lw * 0.9)) });
      E.trol = el("path", { d: "M0,0", fill: "#6d747a", stroke: INK, "stroke-width": f1(E.lw * 1.4), "stroke-linejoin": "round" }, E.G);
      E.torn = mkP(E.G, { stroke: INK, "stroke-width": f1(E.lw * 1.6) });
      if (o.cab) { E.cab = el("path", { d: "M0,0", fill: o.cab.color || col, stroke: INK, "stroke-width": f1(E.lw * 1.5), "stroke-linejoin": "round" }, E.G); E.cabW = el("path", { d: "M0,0", fill: o.cab.glass || "#bfd6df", stroke: INK, "stroke-width": f1(E.lw * 0.9), "stroke-linejoin": "round" }, E.G); }
      E.halo = el("circle", { r: 1, fill: "#ff3b22", opacity: 0 }, E.G); E.lamp = el("circle", { r: 1, fill: "#7a1410", stroke: INK, "stroke-width": f1(E.lw) }, E.G);
      E.fx = el("g", {}, g); E.dust = el("path", { d: "M0,0", fill: "#b9b3a8", opacity: 0 }, E.fx); E.spk = mkP(E.fx, { stroke: "#ffd36a", "stroke-width": 2.6 }); E.spk2 = mkP(E.fx, { stroke: "#fffbe6", "stroke-width": 1.1 });
      return E;
    }
    function drawJib(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); E.fx.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      if (o.layer === "actors" && !E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
      const G = jibGeo(o, S, t), d = G.d, k = Math.max(3, Math.round(o.len / d));
      if (o.lean != null) { const L = jibLean(o, S, t), tr = `rotate(${f3(L.a)} ${f1(L.c[0])} ${f1(L.c[1])})`; E.G.setAttribute("transform", tr); E.fx.setAttribute("transform", tr); }
      if (E.cab) { const c = o.cab, w = c.w ?? d * 2.6, h = c.h ?? d * 2.2, cx = G.root[0] + G.f * (c.dx ?? (o.mast ? o.mast.dx ?? 0 : 0)), y0 = G.root[1] + d * 0.5 + (c.dy ?? 0);
        E.cab.setAttribute("d", `M${f1(cx - w / 2)},${f1(y0)} L${f1(cx + w / 2)},${f1(y0)} L${f1(cx + w / 2 + G.f * w * 0.12)},${f1(y0 + h * 0.55)} L${f1(cx + w / 2)},${f1(y0 + h)} L${f1(cx - w / 2)},${f1(y0 + h)} Z`);
        const gx0 = G.f > 0 ? cx : cx - w / 2 - w * 0.1, gx1 = G.f > 0 ? cx + w / 2 + w * 0.1 : cx; E.cabW.setAttribute("d", `M${f1(gx0)},${f1(y0 + h * 0.14)} L${f1(gx1 - G.f * w * 0.04)},${f1(y0 + h * 0.14)} L${f1(gx1)},${f1(y0 + h * 0.5)} L${f1(gx0)},${f1(y0 + h * 0.5)} Z`); }
      let ch = "", dg = "", walk = "";
      const k1 = Math.max(2, Math.round(k * G.bu)), k2 = Math.max(1, k - k1);
      const s1 = lattice(G.pv, G.pb, G.n1, d, k1, G.bu < 1 ? 1 : 0.4, true); ch += s1.ch; dg += s1.dg;
      if (G.bu < 1) { const s2 = lattice(G.pb, G.tip, G.n2, d, k2, 0.4, false); ch += " " + s2.ch; dg += " " + s2.dg; }
      if (o.catwalk !== false) { const up1 = [-G.n1[0] * E.lw * 1.2, -G.n1[1] * E.lw * 1.2], up2 = [-G.n2[0] * E.lw * 1.2, -G.n2[1] * E.lw * 1.2]; walk = `M${P2([G.pv[0] + up1[0], G.pv[1] + up1[1]])} L${P2([G.pb[0] + up1[0], G.pb[1] + up1[1]])} L${P2([G.tip[0] + up2[0], G.tip[1] + up2[1]])}`; }
      if (o.rail) { // handrail on posts above the catwalk
        const h = d * 0.55; let rp = ""; const top = (u) => { const p = jibAt(G, u), n = u <= G.bu ? G.n1 : G.n2; return [p[0] - n[0] * h, p[1] - n[1] * h]; };
        for (let i = 0; i <= k; i += 2) { const u = Math.min(1, i / k), p = jibAt(G, u), q = top(u); rp += `M${P2(p)} L${P2(q)} `; }
        rp += `M${P2(top(0))} L${P2(top(G.bu))} L${P2(top(1))}`; dg += " " + rp;
      }
      if (G.broken) { const r = G.root, b = [r[0] + G.e0[0] * d * 0.9, r[1] + G.e0[1] * d * 0.9], n0 = [-G.e0[1] * G.f, G.e0[0] * G.f]; ch += ` M${P2(r)} L${P2(b)} M${P2([r[0] + n0[0] * d, r[1] + n0[1] * d])} L${P2([b[0] + n0[0] * d * 0.6, b[1] + n0[1] * d * 0.6])}`; // the stub left on the mast
        const z = (p, n, a) => `M${P2(p)} l${f1(n[0] * a + 4)},${f1(n[1] * a - 3)} l${f1(-5)},${f1(4)} l${f1(n[0] * a * 0.6 + 3)},${f1(n[1] * a * 0.6 + 2)}`; E.torn.setAttribute("d", z(b, n0, d * 0.35) + " " + z(G.pv, G.n1, d * 0.4)); } else E.torn.setAttribute("d", "M0,0");
      // mast stub, counter-jib + weight, A-frame + pendants
      if (o.mast) { const w = o.mast.w ?? d * 1.1, cx = G.root[0] + G.f * (o.mast.dx ?? 0), y0 = G.root[1] + d, y1 = y0 + (o.mast.h ?? d * 4), m = lattice([cx - w / 2, y0], [cx - w / 2, y1], [1, 0], w, Math.max(2, Math.round((y1 - y0) / w)), 1, true); ch += " " + m.ch; dg += " " + m.dg; }
      let wt = "M0,0", pend = "";
      if (o.counter) { const cl = o.counter.len ?? o.len * 0.3, a = G.root, b = G.p3 ? [a[0] - cl * G.p3[0], a[1] - cl * G.p3[1]] : [a[0] - G.f * cl, a[1]], c = lattice(a, b, [0, 1], d * 0.8, Math.max(2, Math.round(cl / d)), 1, false); ch += " " + c.ch; dg += " " + c.dg;
        if (o.counter.weight !== false) { const wx = G.p3 ? b[0] : b[0] + G.f * d * 0.2, wy = G.p3 ? b[1] : a[1], ww = d * 1.6; wt = `M${f1(wx - ww / 2)},${f1(wy + d * 0.8)} L${f1(wx + ww / 2)},${f1(wy + d * 0.8)} L${f1(wx + ww / 2)},${f1(wy + d * 2.6)} L${f1(wx - ww / 2)},${f1(wy + d * 2.6)} Z`; }
        if (o.apex) pend += `M${f1(a[0])},${f1(a[1] - o.apex)} L${P2(b)} `; }
      if (o.apex) { const a = G.root, ap = [a[0], a[1] - o.apex]; dg += ` M${P2([a[0] - G.f * d * 0.5, a[1]])} L${P2(ap)} L${P2([a[0] + G.f * d * 0.5, a[1]])}`; if (!G.broken) pend += `M${P2(ap)} L${P2(jibAt(G, Math.min(0.75, G.bu)))} `; }
      E.cIk.setAttribute("d", ch); E.cCl.setAttribute("d", ch); E.dIk.setAttribute("d", dg); E.dCl.setAttribute("d", dg); E.walk.setAttribute("d", walk || "M0,0"); E.wt.setAttribute("d", wt); E.pend.setAttribute("d", pend || "M0,0");
      // trolley under the bottom chord
      if (o.trolley != null) { const u = clamp(kv(o.trolley, t, 0.5), 0.02, 0.98), p = jibAt(G, u, true), w = d * 0.9, h = d * 0.3; E.trol.setAttribute("d", `M${f1(p[0] - w / 2)},${f1(p[1])} L${f1(p[0] + w / 2)},${f1(p[1])} L${f1(p[0] + w / 2)},${f1(p[1] + h)} L${f1(p[0] - w / 2)},${f1(p[1] + h)} Z`); } else E.trol.setAttribute("d", "M0,0");
      // tip light
      const lit = o.tip_light ? ((t * (o.blink ?? 1)) % 1 < 0.5 || o.blink === 0) : false, r = Math.max(2.5, d * 0.16), tp = [G.tip[0] - G.n2[0] * r * 1.2, G.tip[1] - G.n2[1] * r * 1.2];
      E.lamp.setAttribute("cx", f1(tp[0])); E.lamp.setAttribute("cy", f1(tp[1])); E.lamp.setAttribute("r", f1(o.tip_light ? r : 0)); E.lamp.setAttribute("fill", lit ? "#ff4a32" : "#7a1410");
      E.halo.setAttribute("cx", f1(tp[0])); E.halo.setAttribute("cy", f1(tp[1])); E.halo.setAttribute("r", f1(r * 2.3)); E.halo.setAttribute("opacity", lit ? 0.3 : 0);
      // tear: sparks at the root as it goes, dust + sparks where the tip lands
      let spk = "", dust = ["", 0];
      if (o.tear) {
        const T = o.tear, dur = T.dur ?? 1.5, lt = T.at + dur, g0 = jibGeo(o, S, T.at), brk = [g0.root[0] + g0.e0[0] * d * 0.9, g0.root[1] + g0.e0[1] * d * 0.9];
        if (T.sparks !== false) {
          spk += sparkD(t, (tb) => (tb >= T.at && tb < T.at + 0.5 ? { on: true, x: brk[0], y: brk[1], dir: -Math.PI / 2, spread: 2.6 } : null), 24, 0.6, 280, "jt" + (o.id || ""), 900, 12);
          const gl = jibGeo(o, S, lt + 0.01); spk += sparkD(t, (tb) => (tb >= lt && tb < lt + 0.35 ? { on: true, x: gl.tip[0], y: gl.tip[1], dir: -Math.PI / 2, spread: 2.8 } : null), 30, 0.6, 360, "jl" + (o.id || ""), 1000, 12);
        }
        if (T.dust !== false && t >= lt) { const gl = jibGeo(o, S, lt + 0.01); dust = dustD(t, lt, gl.tip[0] - G.f * gl.L * 0.08, gl.tip[1] + d * 0.5, Math.max(120, gl.L * 0.35), 12, "jd" + (o.id || ""), 1.8); }
      }
      E.spk.setAttribute("d", spk || "M0,0"); E.spk2.setAttribute("d", spk || "M0,0"); E.dust.setAttribute("d", dust[0] || "M0,0"); E.dust.setAttribute("opacity", f3(dust[1]));
      o._z = o.z ?? (G.root[1] + d);
    }
    function jibPoint(o, name, t, S) { return leanPt(o.lean != null ? jibLean(o, S, t) : null, jibPoint0(o, name, t, S)); }
    function jibPoint0(o, name, t, S) {
      const G = jibGeo(o, S, t);
      if (name === "root") return G.root; if (name === "tip" || name === "end") return G.tip; if (name === "pivot") return G.pv;
      if (name === "trolley") return jibAt(G, clamp(kv(o.trolley, t, 0.5), 0.02, 0.98), true);
      if (name === "apex" && o.apex) return [G.root[0], G.root[1] - o.apex];
      if (name === "counter" && o.counter) return [G.root[0] - G.f * (o.counter.len ?? o.len * 0.3), G.root[1]];
      const m = /^(u|under|catwalk):?([\d.]+)$/.exec(String(name || "")); if (m) return jibAt(G, clamp(parseFloat(m[2]), 0, 1), m[1] === "under");
      return G.tip;
    }
    // ================================================================ mast_bend (fix X 2026-11-05)
    // A vertical lattice mast section with the caged ladder up its middle that BOWS sideways (the storm descent, E028 sh_s5_027):
    // { type: "mast_bend", x (centre), top, bottom (y), w (px, the mast width), bow: px | [[t, px]] (+ = bulges right), kink? (u 0..1
    // where it bulges most, 0.55), creak?: [t...] (a short shudder of the bow), creakAmp? (px, 10), shake?: [[t0, t1, px]], color?, lw?,
    // panels?, ladder?: false, cage?: false, climb?: [[t, u]] }. Top and bottom stay put; the lattice, ladder rails, rungs and cage
    // hoops follow the curve. Point / seat `u:0.4` = the ladder centre at u (0 top ... 1 bottom); seat "climb" follows the `climb` keys
    // (actor `ride: "<id>", seat: "climb"` + a `cycle` step). Pair with a `plate_patch` over the painted mast.
    function mbX(o, u, t) {
      let b = kv(o.bow, t, 0); for (const c of o.creak || []) { const q = t - c; if (q > 0 && q < 1.4) b += (o.creakAmp ?? 10) * Math.exp(-3 * q) * Math.sin(24 * q); }
      const k = o.kink ?? 0.55, sh = u < k ? Math.sin(Math.PI / 2 * u / k) : Math.sin(Math.PI / 2 * (1 - u) / (1 - k));
      let x = o.x + b * Math.pow(Math.max(0, sh), 1.4);
      for (const [a, c, amp] of o.shake || []) if (t >= a && t < c) x += (amp ?? 3) * Math.sin(t * 57.3 + u * 3) * Math.sin(Math.PI * u);
      return x;
    }
    const mbY = (o, u) => o.top + (o.bottom - o.top) * u;
    OBJ.mast_bend = {
      make(g, o) {
        const E = { G: el("g", {}, g) }, col = o.color || "#b8892c", lw = o.lw ?? 3.4;
        E.ik = mkP(E.G, { stroke: INK, "stroke-width": f1(lw * 3) }); E.cl = mkP(E.G, { stroke: col, "stroke-width": f1(lw * 1.5) });
        E.cage = mkP(E.G, { stroke: "#2a2d33", "stroke-width": f1(lw * 1.2) });
        E.lad = mkP(E.G, { stroke: INK, "stroke-width": f1(lw * 1.6) }); E.ladC = mkP(E.G, { stroke: "#6c7178", "stroke-width": f1(lw * 0.7) });
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const w = o.w ?? 220, H = o.bottom - o.top, N = 28, pts = (dx) => { let d = ""; for (let i = 0; i <= N; i++) { const u = i / N; d += `${i ? "L" : "M"}${f1(mbX(o, u, t) + dx)},${f1(mbY(o, u))} `; } return d; };
        let ch = pts(-w / 2) + pts(w / 2); const np = o.panels ?? Math.max(3, Math.round(H / (w * 0.8)));
        for (let i = 0; i < np; i++) { const u0 = i / np, u1 = (i + 1) / np, a = [mbX(o, u0, t), mbY(o, u0)], b = [mbX(o, u1, t), mbY(o, u1)], um = (u0 + u1) / 2, m = [mbX(o, um, t), mbY(o, um)];
          ch += `M${f1(a[0] - w / 2)},${f1(a[1])} L${f1(a[0] + w / 2)},${f1(a[1])} M${f1(a[0] - w / 2)},${f1(a[1])} L${f1(m[0])},${f1(m[1])} L${f1(b[0] + w / 2)},${f1(b[1])} M${f1(a[0] + w / 2)},${f1(a[1])} L${f1(m[0])},${f1(m[1])} L${f1(b[0] - w / 2)},${f1(b[1])} `; }
        const yb = mbY(o, 1), xb = mbX(o, 1, t); ch += `M${f1(xb - w / 2)},${f1(yb)} L${f1(xb + w / 2)},${f1(yb)}`;
        E.ik.setAttribute("d", ch); E.cl.setAttribute("d", ch);
        let lad = "", cage = "";
        if (o.ladder !== false) { const rw = w * 0.09; lad = pts(-rw) + pts(rw); const nr = Math.round(H / (w * 0.14)); for (let i = 1; i < nr; i++) { const u = i / nr, x = mbX(o, u, t), y = mbY(o, u); lad += `M${f1(x - rw)},${f1(y)} L${f1(x + rw)},${f1(y)} `; } }
        if (o.cage !== false) { const cw = w * 0.2, nh = Math.round(H / (w * 0.42)); cage = pts(-cw) + pts(cw); for (let i = 1; i < nh; i++) { const u = i / nh, x = mbX(o, u, t), y = mbY(o, u); cage += `M${f1(x - cw)},${f1(y)} Q${f1(x)},${f1(y + w * 0.07)} ${f1(x + cw)},${f1(y)} `; } }
        E.lad.setAttribute("d", lad || "M0,0"); E.ladC.setAttribute("d", lad || "M0,0"); E.cage.setAttribute("d", cage || "M0,0");
        o._z = o.z ?? yb;
      },
      point(E, o, name, t) { const m = /([\d.]+)/.exec(String(name || "")), u = m ? clamp(parseFloat(m[1]), 0, 1) : 0.5; return [mbX(o, u, t), mbY(o, u)]; },
      seat(o, sk, t, S) {
        const m = /u:?([\d.]+)/.exec(String(sk || "")), u = sk === "climb" ? clamp(kv(o.climb, t, 0.2), 0, 1) : m ? clamp(parseFloat(m[1]), 0, 1) : 0.5, y = mbY(o, u), x = mbX(o, u, t);
        const dx = mbX(o, Math.min(1, u + 0.02), t) - mbX(o, Math.max(0, u - 0.02), t), dy = mbY(o, Math.min(1, u + 0.02)) - mbY(o, Math.max(0, u - 0.02));
        return { x, y: y + (o.seatDy ?? 0), s: o.s || scaleAt(S.plate, o.bottom), rot: Math.atan2(-dx, dy) / D2R * 0.8, z: (o.z ?? o.bottom) + 1, face: 1, pose: o.seatPose };
      },
    };
    // ================================================================ rig_fall (fix X 2026-11-05)
    // A torn piece of the rig (grey steel deck slab + its grey mesh screen) tearing off and dropping onto a surface (E028 sh_s5_031):
    // { type: "rig_fall", from: [x, y] (its centre where it hangs), to: [x, y] (where its centre lands), rot0? (deg, 0), rot1? (deg, the
    // slope it ends at, e.g. -24), w? (px, 520), h? (deck thickness px, 30), mesh? (px screen height, 120; 0 = none), scale?, at (tears
    // off), hang? (s it sags and creaks before letting go, 0.6), dur? (fall s, 0.75), sag? (deg it tips while hanging, 8), bounce?,
    // dust?: false, sparks?: false, color? }. Lands with one bounce, a dust burst and sparks. Points `top` (high end), `low`, centre.
    function rfState(o, t) {
      const at = o.at ?? 0.3, hang = o.hang ?? 0.6, dur = o.dur ?? 0.75, r0 = o.rot0 ?? 0, r1 = o.rot1 ?? -24, sag = o.sag ?? 8;
      if (t < at) return { c: o.from, r: r0 };
      if (t < at + hang) { const u = (t - at) / hang; return { c: [o.from[0] + 4 * Math.sin(t * 41), o.from[1] + 6 * u], r: r0 + sag * u * u + 1.2 * Math.sin(t * 33) }; }
      const u = clamp((t - at - hang) / dur, 0, 1), e = u * u, c = [lerp(o.from[0], o.to[0], Math.sqrt(u)), lerp(o.from[1] + 6, o.to[1], e)];
      let r = lerp(r0 + sag, r1, Math.min(1, u * 1.15)); const q = t - at - hang - dur;
      if (q > 0) { r = r1 + (o.bounce ?? 3) * Math.exp(-6 * q) * Math.sin(16 * q); c[1] = o.to[1] - (o.bounceY ?? 10) * Math.exp(-7 * q) * Math.abs(Math.sin(12 * q)); }
      return { c, r };
    }
    OBJ.rig_fall = {
      make(g, o) {
        const E = { G: el("g", {}, g) }, col = o.color || "#8c9196", w = o.w ?? 520, h = o.h ?? 30, mh = o.mesh ?? 120;
        E.P = el("g", {}, E.G);
        if (mh) {
          el("path", { d: `M${-w / 2},${-mh} L${w / 2},${-mh} L${w / 2},0 L${-w / 2},0 Z`, fill: "#3b4047", "fill-opacity": 0.35, stroke: "none" }, E.P);
          let m = ""; for (let x = -w / 2 + 12; x < w / 2; x += 14) m += `M${x},${-mh} L${x + 10},0 M${x + 10},${-mh} L${x},0 `;
          el("path", { d: m, fill: "none", stroke: "#9aa1a8", "stroke-width": 1.2, opacity: 0.8 }, E.P);
          let po = ""; for (let x = -w / 2; x <= w / 2 + 1; x += w / 4) po += `M${x},0 L${x},${-mh} `;
          el("path", { d: po + `M${-w / 2},${-mh} L${w / 2},${-mh}`, fill: "none", stroke: INK, "stroke-width": 7, "stroke-linecap": "round" }, E.P);
          el("path", { d: po + `M${-w / 2},${-mh} L${w / 2},${-mh}`, fill: "none", stroke: "#a9aeb3", "stroke-width": 3.4, "stroke-linecap": "round" }, E.P);
        }
        el("path", { d: `M${-w / 2},0 L${w / 2},0 L${w / 2 - 6},${h} L${-w / 2 + 6},${h} Z`, fill: col, stroke: INK, "stroke-width": 4, "stroke-linejoin": "round" }, E.P);
        let tr = ""; for (let x = -w / 2 + 14; x < w / 2 - 8; x += 22) tr += `M${x},${h * 0.35} l8,${h * 0.3} M${x + 11},${h * 0.65} l8,${-h * 0.3} `;
        el("path", { d: tr, fill: "none", stroke: shade(col, 1.25), "stroke-width": 2 }, E.P);
        el("path", { d: `M${w / 2},${-6} l14,8 l-10,6 l16,10 l-14,6 M${-w / 2},${-4} l-12,10 l10,6 l-14,12`, fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linejoin": "round" }, E.P);
        E.fx = el("g", {}, g); E.dust = el("path", { d: "M0,0", fill: o.dustColor || "#9a958c", opacity: 0 }, E.fx);
        E.spk = mkP(E.fx, { stroke: "#ffd36a", "stroke-width": 2.6 }); E.spk2 = mkP(E.fx, { stroke: "#fffbe6", "stroke-width": 1.1 });
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); E.fx.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const st = rfState(o, t), sc = o.scale ?? 1; E.P.setAttribute("transform", `translate(${f1(st.c[0])},${f1(st.c[1])}) rotate(${f1(st.r)}) scale(${f3(sc)})`);
        const at = o.at ?? 0.3, hang = o.hang ?? 0.6, land = at + hang + (o.dur ?? 0.75), w = (o.w ?? 520) * sc;
        let spk = "";
        if (o.sparks !== false) {
          spk += sparkD(t, (tb) => (tb >= at && tb < at + hang + 0.1 ? { on: true, x: o.from[0] + w / 2 * Math.cos((o.rot0 ?? 0) * D2R), y: o.from[1], dir: -Math.PI / 2, spread: 2.4 } : null), 16, 0.5, 240, "rf1" + (o.id || ""), 900, 10);
          spk += sparkD(t, (tb) => (tb >= land && tb < land + 0.3 ? { on: true, x: o.to[0] - w * 0.4 * Math.cos((o.rot1 ?? -24) * D2R), y: o.to[1] + 20, dir: -Math.PI / 2, spread: 2.8 } : null), 26, 0.6, 330, "rf2" + (o.id || ""), 1000, 12);
        }
        E.spk.setAttribute("d", spk || "M0,0"); E.spk2.setAttribute("d", spk || "M0,0");
        const dd = o.dust === false ? ["", 0] : dustD(t, land, o.to[0], o.to[1] + 20, w * 1.1, 16, "rf" + (o.id || ""), 1.9);
        E.dust.setAttribute("d", dd[0] || "M0,0"); E.dust.setAttribute("opacity", f3(dd[1]));
        o._z = o.z ?? (st.c[1] + 40);
      },
      point(E, o, name, t) { const st = rfState(o, t), w = (o.w ?? 520) * (o.scale ?? 1) / 2, a = st.r * D2R, d = [Math.cos(a) * w, Math.sin(a) * w]; return name === "low" ? [st.c[0] - d[0], st.c[1] - d[1]] : name === "top" ? [st.c[0] + d[0], st.c[1] + d[1]] : st.c; },
    };
    OBJ.jib = { make: (g, o) => makeJib(g, o), draw: (E, o, t, on, S) => drawJib(E, o, t, on, S),
      point(E, o, name, t, S) { return jibPoint(o, name, t, S); },
      seat(o, sk, t, S) { // standing on the catwalk at u ("u:0.4"); rotates with the slope
        const G = jibGeo(o, S, t), m = /([\d.]+)/.exec(String(sk || "")), u = m ? clamp(parseFloat(m[1]), 0, 1) : 0.3, p = jibAt(G, u), n = u <= G.bu ? G.n1 : G.n2, a = u <= G.bu ? G.ang : G.ang - G.bk;
        const lw = clamp(G.d * 0.09, 1, 3.4) * 1.8, LN = o.lean != null ? jibLean(o, S, t) : null, pp = leanPt(LN, [p[0] - n[0] * lw, p[1] - n[1] * lw]);
        return { x: pp[0], y: pp[1], s: o.s || scaleAt(S.plate, p[1]), rot: -G.f * a + (LN ? LN.a : 0), z: (o.z ?? G.root[1] + G.d) + 1, face: G.f, pose: "stand" };
      } };

    // ================================================================ crane_tie: one wire between two points
    function makeTie(g, o) { const E = { G: el("g", {}, g) }; E.ink = mkP(E.G, { stroke: INK }); E.core = mkP(E.G, { stroke: o.color || "#a9b1b8" }); E.coil = mkP(E.G, { stroke: INK }); E.spk = mkP(E.G, { stroke: "#ffd36a", "stroke-width": 2.4 }); return E; }
    function drawTie(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const a = ptAt(S, o.from, t), b = ptAt(S, o.to, t); if (!a || !b) { E.G.setAttribute("opacity", 0); return; }
      const w = o.w ?? 3, dist = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, taut = clamp(kv(o.taut, t, 1), 0, 1), sag = (o.sag ?? 0.3 * dist) * Math.pow(1 - taut, 1.4) + dist * 0.004;
      let tw = 0; for (const tt of o.twang || []) { const q = t - tt; if (q >= 0 && q < 1.2) tw += (o.twangAmp ?? 7) * Math.exp(-5 * q) * Math.sin(42 * q); }
      const nx = -(b[1] - a[1]) / dist, ny = (b[0] - a[0]) / dist;
      let d;
      if (o.snap != null && t >= o.snap) { // snapped at the middle: each half whips and falls to hang from its end
        const q = t - o.snap, hl = dist / 2, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], half = (p0, dir) => { const a0 = Math.atan2(dir[1], dir[0]), u = 1 - Math.exp(-3.2 * q), target = Math.PI / 2, ang = a0 + (target - a0) * u + 0.5 * Math.exp(-2.5 * q) * Math.sin(10 * q), e = [p0[0] + Math.cos(ang) * hl * 0.98, p0[1] + Math.sin(ang) * hl * 0.98], c = [(p0[0] + e[0]) / 2 + Math.sin(q * 17) * 14 * Math.exp(-3 * q), (p0[1] + e[1]) / 2 + 10]; return `M${P2(p0)} Q${P2(c)} ${P2(e)} `; };
        d = half(a, [m[0] - a[0], m[1] - a[1]]) + half(b, [m[0] - b[0], m[1] - b[1]]);
        E.spk.setAttribute("d", sparkD(t, (tb) => (tb >= o.snap && tb < o.snap + 0.15 ? { on: true, x: m[0], y: m[1], dir: -Math.PI / 2, spread: 3 } : null), 18, 0.5, 300, "tie" + (o.id || ""), 900, 9));
      } else { const c = [(a[0] + b[0]) / 2 + nx * tw, (a[1] + b[1]) / 2 + sag * 2 + ny * tw]; d = `M${P2(a)} Q${P2(c)} ${P2(b)}`; E.spk.setAttribute("d", "M0,0"); }
      E.ink.setAttribute("d", d); E.core.setAttribute("d", d); E.ink.setAttribute("stroke-width", f1(w * 1.9)); E.core.setAttribute("stroke-width", f1(Math.max(0.6, w * 0.6)));
      if (o.wrap && !(o.snap != null && t >= o.snap)) { const r = o.wrapR ?? 9, n = o.wrap === true ? 3 : o.wrap; let c = ""; for (let i = 0; i < n; i++) { const cx = b[0] + (i - (n - 1) / 2) * r * 0.7, cy = b[1]; c += `M${f1(cx - r * 0.35)},${f1(cy - r)} a${f1(r * 0.35)},${f1(r)} 0 1,0 0.1,0 `; } E.coil.setAttribute("d", c); E.coil.setAttribute("stroke-width", f1(w * 1.2)); } else E.coil.setAttribute("d", "M0,0");
    }
    OBJ.crane_tie = { make: (g, o) => makeTie(g, o), draw: (E, o, t, on, S) => drawTie(E, o, t, on, S) };

    // ================================================================ mobile_crane (white truck crane, side view, rig units)
    // carrier ≈ 11 m (x −330 … 322), wheels r 30, boom pivot (−250, −230), base boom 600 (≈ 10.5 m)
    const MC = { pivot: [-250, -230], L0: 600, wheels: [270, 190, -130, -215], out: [120, -300] };
    function mcState(o, t) { const out = clamp(kv(o.outriggers, t, 0), 0, 1), lift = 7 * smooth(seg(out, 0.85, 1)), ang = kv(o.boom, t, 0), ext = clamp(kv(o.ext, t, 0), 0, 1), Lmax = (o.max ?? 40) * MU; return { out, lift, ang, ext, e: ext * Math.max(0, Lmax - MC.L0) / 3 }; }
    function mcPos(o, t) {
      let x = o.x, y = o.y, dist = 0;
      for (const m of o.moves || []) {
        if (t >= m.at) {
          const u = smooth(seg(t, m.at, m.at + Math.max(0.05, m.dur || 1)));
          const dx = (m.to[0] - x) * u, dy = (m.to[1] - y) * u;
          dist += Math.hypot(dx, dy); x += dx; y += dy;
        }
      }
      return [x, y, dist];
    }
    function mcLocal(o, t, p, S) { const [ox, oy] = mcPos(o, t), s = o.s || scaleAt(S.plate, oy) * (o.scale || 1), f = o.face || 1; return [ox + f * p[0] * s, oy + p[1] * s]; }
    function mcBoomPt(o, t, bx, by) { const st = mcState(o, t), q = rot2([bx, by], -st.ang * D2R); return [MC.pivot[0] + q[0], MC.pivot[1] - st.lift + q[1]]; }
    function makeMC(g, o) {
      const E = { G: el("g", {}, g) }, W = o.color || "#f2f2ee", GR = "#9aa1a7", glass = "#3c5a72";
      E.back = el("g", {}); if (g.parentNode) g.parentNode.insertBefore(E.back, g);
      E.bk = el("g", {}, E.back); el("path", { d: "M-160,-108 L-160,-192 L-84,-192 L-76,-108 Z", fill: "#23292f" }, E.bk); // the operator cab inside
      const G = E.G;
      el("ellipse", { cx: 0, cy: 1, rx: 330, ry: 5, fill: "#000", opacity: 0.2 }, G);
      E.body = el("g", {}, G);
      const P = (d, fill, w) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 3.2, "stroke-linejoin": "round" }, E.body);
      P("M-330,-40 L322,-40 L322,-62 L-330,-62 Z", "#3b3f44", 2.4); // chassis
      P("M-330,-60 L-330,-100 L226,-100 L226,-60 Z", W); // deck + fenders
      P("M-330,-82 L226,-82", "none", 2);
      for (const x of MC.out) P(`M${x - 13},-98 L${x + 13},-98 L${x + 13},-64 L${x - 13},-64 Z`, GR, 2.4); // outrigger boxes
      P("M226,-40 L226,-188 Q228,-198 241,-198 L292,-198 Q306,-195 311,-174 L320,-112 L322,-40 Z", W); // carrier cab
      P("M242,-185 L289,-185 Q298,-183 302,-168 L308,-126 L242,-126 Z", glass, 2.4);
      P("M226,-40 L326,-40 L326,-28 L226,-28 Z", GR, 2.4); P("M300,-70 L318,-70 L318,-58 L300,-58 Z", "#fff6c8", 2); // bumper, lamp
      // superstructure: turntable, slew house, counterweight, boom foot, operator cab (glass shows E.back's dark interior + the rider)
      P("M-300,-100 L-300,-110 L-80,-110 L-80,-100 Z", "#3b3f44", 2.2);
      P("M-322,-108 L-322,-158 L-170,-158 L-170,-108 Z", W);
      P("M-348,-104 L-348,-168 L-312,-168 L-312,-104 Z", "#8e959b");
      P("M-282,-158 L-252,-236 L-220,-158 Z", W);
      E.cyl = el("g", {}, G); E.cylB = mkP(E.cyl, { stroke: INK, "stroke-width": 20 }); E.cylBc = mkP(E.cyl, { stroke: "#cfd3d6", "stroke-width": 13 }); E.cylR = mkP(E.cyl, { stroke: INK, "stroke-width": 11 }); E.cylRc = mkP(E.cyl, { stroke: "#eef0f1", "stroke-width": 5 });
      E.boom = el("g", {}, G); E.sec = [];
      for (let k = 3; k >= 0; k--) { const h = 46 - 7 * k; E.sec[k] = el("path", { fill: k ? shade(W, 0.94 - 0.03 * k) : W, stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" }, E.boom); E.sec[k]._h = h; }
      E.head = el("g", {}, E.boom); el("path", { d: "M-6,-20 L22,-14 L22,16 L-6,20 Z", fill: GR, stroke: INK, "stroke-width": 2.8 }, E.head); el("circle", { cx: 16, cy: 8, r: 13, fill: "#3b3f44", stroke: INK, "stroke-width": 2.8 }, E.head); el("circle", { cx: 16, cy: 8, r: 4, fill: GR }, E.head);
      E.op = el("g", {}, G);
      el("path", { d: "M-168,-104 L-168,-196 Q-166,-205 -154,-205 L-96,-205 Q-84,-203 -80,-190 L-70,-114 L-70,-104 Z M-158,-194 L-98,-194 Q-90,-192 -88,-182 L-80,-124 L-158,-124 Z", fill: W, "fill-rule": "evenodd", stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" }, E.op);
      el("path", { d: "M-158,-194 L-98,-194 Q-90,-192 -88,-182 L-80,-124 L-158,-124 Z", fill: glass, opacity: o.glass ?? 0.42, stroke: INK, "stroke-width": 2.4 }, E.op);
      E.beacon = el("circle", { cx: -130, cy: -212, r: 7, fill: "#b8742a", stroke: INK, "stroke-width": 2.2 }, E.op);
      E.wh = MC.wheels.map((x) => { const w = el("g", {}, E.body); el("circle", { cx: 0, cy: 0, r: 30, fill: "#1d1e20", stroke: INK, "stroke-width": 3 }, w); el("circle", { cx: 0, cy: 0, r: 15, fill: "#8e959b", stroke: INK, "stroke-width": 2 }, w); el("circle", { cx: 0, cy: 0, r: 4, fill: "#3b3f44" }, w); return { x, w }; });
      E.legs = el("g", {}, G); E.legP = []; for (const x of MC.out) { const beam = el("path", { fill: GR, stroke: INK, "stroke-width": 3 }, E.legs), jack = mkP(E.legs, { stroke: INK, "stroke-width": 9 }), jc = mkP(E.legs, { stroke: "#c9ced2", "stroke-width": 5 }), pad = el("path", { fill: "#3b3f44", stroke: INK, "stroke-width": 2.6 }, E.legs); E.legP.push({ x, beam, jack, jc, pad }); }
      return E;
    }
    function drawMC(E, o, t, on, S) {
      adopt28(E, o, S);
      const [ox, oy, dist] = mcPos(o, t), s = o.s || scaleAt(S.plate, oy) * (o.scale || 1), f = o.face || 1, st = mcState(o, t);
      for (const gg of [E.G, E.back]) { gg.setAttribute("transform", `translate(${f1(ox)},${f1(oy)}) scale(${f3(f * s)},${f3(s)})`); gg.setAttribute("opacity", on ? 1 : 0); }
      const up = `translate(0,${f1(-st.lift)})`; E.body.setAttribute("transform", up); E.op.setAttribute("transform", up); E.bk.setAttribute("transform", up);
      const wrot = dist ? (dist / Math.max(1, 30 * s)) * (180 / Math.PI) : 0;
      E.wh.forEach((w) => w.w.setAttribute("transform", wrot ? `translate(${w.x},-30) rotate(${f1(wrot)})` : `translate(${w.x},-30)`));
      const u1 = smooth(seg(st.out, 0, 0.5)), u2 = smooth(seg(st.out, 0.5, 1));
      E.legP.forEach((L) => { const y0 = -64 - st.lift, yb = y0 + 16 * u1, padY = lerp(yb + 4, 5, u2); L.beam.setAttribute("d", `M${L.x - 12},${f1(y0 - 30)} L${L.x + 12},${f1(y0 - 30)} L${L.x + 12},${f1(yb)} L${L.x - 12},${f1(yb)} Z`); const jd = `M${L.x},${f1(yb)} L${L.x},${f1(padY)}`; L.jack.setAttribute("d", st.out > 0.5 ? jd : "M0,0"); L.jc.setAttribute("d", st.out > 0.5 ? jd : "M0,0"); L.pad.setAttribute("d", st.out > 0.02 ? `M${L.x - 18},${f1(padY)} L${L.x + 18},${f1(padY)} L${L.x + 18},${f1(padY + 6)} L${L.x - 18},${f1(padY + 6)} Z` : "M0,0"); });
      E.boom.setAttribute("transform", `translate(${MC.pivot[0]},${f1(MC.pivot[1] - st.lift)}) rotate(${f1(-st.ang)})`);
      for (let k = 0; k < 4; k++) { const h = E.sec[k]._h, x0 = -30 + k * 14 + k * st.e, x1 = MC.L0 + k * st.e; E.sec[k].setAttribute("d", `M${f1(x0)},${f1(-h / 2)} L${f1(x1)},${f1(-h / 2 + 2)} L${f1(x1)},${f1(h / 2 - 2)} L${f1(x0)},${f1(h / 2)} Z`); }
      E.head.setAttribute("transform", `translate(${f1(MC.L0 + 3 * st.e)},0)`);
      const base = [-150, -112 - st.lift], tgt = mcBoomPt(o, t, MC.L0 * 0.36, 24), mid = [lerp(base[0], tgt[0], 0.6), lerp(base[1], tgt[1], 0.6)];
      E.cylB.setAttribute("d", `M${P2(base)} L${P2(mid)}`); E.cylBc.setAttribute("d", `M${P2(base)} L${P2(mid)}`); E.cylR.setAttribute("d", `M${P2(mid)} L${P2(tgt)}`); E.cylRc.setAttribute("d", `M${P2(mid)} L${P2(tgt)}`);
      E.beacon.setAttribute("fill", ranges(o.beacon, t) && Math.sin(t * 12) > 0 ? "#ffb12a" : "#b8742a");
      o._z = o.z ?? o.y;
    }
    OBJ.mobile_crane = { make: (g, o) => makeMC(g, o), draw: (E, o, t, on, S) => drawMC(E, o, t, on, S),
      point(E, o, name, t, S) {
        if (name === "tip" || name === "head" || name == null) { const st = mcState(o, t); return mcLocal(o, t, mcBoomPt(o, t, MC.L0 + 3 * st.e + 16, 8 + 13), S); }
        if (name === "pivot") return mcLocal(o, t, mcBoomPt(o, t, 0, 0), S);
        if (name === "cab_door") return mcLocal(o, t, [-120, 0], S);
        if (name === "truck_door") return mcLocal(o, t, [270, 0], S);
        if (Array.isArray(name)) return mcLocal(o, t, name, S);
        return mcLocal(o, t, [0, 0], S);
      },
      seat(o, sk, t, S) { const [ox, oy] = mcPos(o, t), s = o.s || scaleAt(S.plate, oy) * (o.scale || 1), st = mcState(o, t), q = sk === "driver" ? [262, -70 - st.lift] : [-122, -112 - st.lift], p = mcLocal(o, t, q, S); return { x: p[0], y: p[1], s, z: (o.z ?? oy) - 1, face: o.face || 1, pose: "sit_chair" }; } };

    // ================================================================ hookcam: the cab monitor's view down the hook
    function makeHC(g, o, id) {
      const W = 400, Hh = o.h || 300, [p0, p1, p3] = o.quad;
      const M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]];
      const G = el("g", { opacity: 0, transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g), cid = id28("hc");
      el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6 }, el("clipPath", { id: cid }, el("defs", {}, G)));
      const C = el("g", { "clip-path": `url(#${cid})` }, G);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#0b1a22" }, C);
      const E = { G, W, Hh };
      E.img = el("g", {}, C);
      if (o.insidePlate) el("image", { href: (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", o.insidePlate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, E.img);
      el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "#9fd8ff", opacity: 0.08 }, C);
      E.hk = el("g", {}, C);
      if (o.hook !== false) { el("path", { d: "M-15,-11 L15,-11 L15,11 L-15,11 Z", fill: "#ec7a1e", stroke: INK, "stroke-width": 2.4 }, E.hk); el("path", { d: "M-15,-11 L-4,-11 L-15,2 Z M15,11 L4,11 L15,-2 Z", fill: "#1c1d1f" }, E.hk); el("circle", { cx: 0, cy: 0, r: 4, fill: "#1c1d1f" }, E.hk); }
      if (o.load) { const L = o.load; el("rect", { x: -(L.w || 70) / 2, y: 14, width: L.w || 70, height: L.h || 30, fill: L.color || "#8b939a", stroke: INK, "stroke-width": 2.4 }, E.hk); }
      const cr = "#7dff9a";
      if (o.cross !== false) el("path", { d: `M${W / 2},${Hh / 2 - 60} L${W / 2},${Hh / 2 - 22} M${W / 2},${Hh / 2 + 22} L${W / 2},${Hh / 2 + 60} M${W / 2 - 60},${Hh / 2} L${W / 2 - 22},${Hh / 2} M${W / 2 + 22},${Hh / 2} L${W / 2 + 60},${Hh / 2} M14,40 L14,14 L40,14 M${W - 40},14 L${W - 14},14 L${W - 14},40 M14,${Hh - 40} L14,${Hh - 14} L40,${Hh - 14} M${W - 40},${Hh - 14} L${W - 14},${Hh - 14} L${W - 14},${Hh - 40}`, fill: "none", stroke: cr, "stroke-width": 2.4, opacity: 0.9 }, C);
      for (let y = 0; y < Hh; y += 6) el("rect", { x: 0, y, width: W, height: 2, fill: "#000", opacity: 0.1 }, C);
      E.rows = (o.readouts || []).map((r, i) => { const bg = el("rect", { x: 10, y: Hh - 28 - (o.readouts.length - 1 - i) * 30 - 18, width: 168, height: 26, rx: 3, fill: "#000", opacity: 0.55 }, C); const tx = el("text", { x: 18, y: Hh - 28 - (o.readouts.length - 1 - i) * 30, "font-family": "IBM Plex Mono, monospace", "font-weight": 700, "font-size": 19, fill: cr }, C); return { r, bg, tx }; });
      E.frame = el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: "#141414", "stroke-width": 6, rx: 6 }, G);
      E.glow = el("rect", { x: -30, y: -30, width: W + 60, height: Hh + 60, rx: 40, fill: "#bfe9ff", opacity: 0 }, G); G.insertBefore(E.glow, G.firstChild);
      return E;
    }
    function drawHC(E, o, t, on) {
      const fl = o.flicker ? (Math.sin(t * 41) > 0.9 ? 0.55 : 1) : 1; E.G.setAttribute("opacity", on ? fl : 0); E.glow.setAttribute("opacity", on ? 0.12 * fl : 0); if (!on) return;
      const v = o.view ? (Array.isArray(o.view[0]) ? [0, 1, 2].map((i) => keyAt(o.view.map((k) => [k[0], k[1][i]]), t, 0)) : o.view) : [960, 540, 1];
      const sw = o.sway ?? 0, ox = sw * Math.sin(t * 0.9), oy = sw * 0.6 * Math.sin(t * 1.3 + 1), k = E.W * (v[2] || 1) / 1920;
      E.img.setAttribute("transform", `translate(${f1(E.W / 2 + ox)},${f1(E.Hh / 2 + oy)}) scale(${f3(k)}) translate(${f1(-v[0])},${f1(-v[1])})`);
      const hs = o.hookScale ?? 1; E.hk.setAttribute("transform", `translate(${f1(E.W / 2)},${f1(E.Hh / 2)}) scale(${f3(hs)})`);
      const alarm = ranges(o.alarm, t), blink = alarm && (t * 3) % 1 < 0.5;
      E.rows.forEach(({ r, bg, tx }, i) => { const val = Array.isArray(r.value) ? (r.value.filter((q) => q[0] <= t).pop() || r.value[0])[1] : r.value; tx.textContent = `${r.label || ""} ${val ?? ""}`.trim(); const red = alarm && (r.alarm ?? i === 0); tx.setAttribute("fill", red ? (blink ? "#ffffff" : "#ff4a3a") : "#7dff9a"); bg.setAttribute("fill", red && blink ? "#c0201a" : "#000"); });
      E.frame.setAttribute("stroke", alarm && blink ? "#ff3b2a" : "#141414");
    }
    OBJ.hookcam = { make: (g, o, id) => makeHC(g, o, id), draw: (E, o, t, on) => drawHC(E, o, t, on) };

    // ================================================================ plate_patch: hide a painted thing with nearby plate texture
    function makePatch(g, o) {
      const S = o._stage, mid = id28("pm"), defs = el("defs", {}, g), pts = o.region || (o.box ? [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[2], o.box[3]], [o.box[0], o.box[3]]] : []);
      const mk = el("mask", { id: mid, maskUnits: "userSpaceOnUse", x: -2000, y: -2000, width: 6000, height: 5000 }, defs);
      let filt = null; if (o.feather) { const fid = id28("pf"), fe = el("filter", { id: fid, x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: o.feather }, fe); filt = `url(#${fid})`; }
      const [dx, dy] = o.from || [0, -80];
      el("polygon", { points: pts.map((p) => `${f1(p[0] + dx)},${f1(p[1] + dy)}`).join(" "), fill: "#fff", ...(filt ? { filter: filt } : {}) }, mk);
      const G = el("g", { transform: `translate(${f1(-dx)},${f1(-dy)})` }, g);
      const img = plateImage(S, G, { mask: `url(#${mid})` }, o.insidePlate || S.plate);
      const bb = pts.length ? [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))] : [0, 0, 0, 0];
      return { img: G, base: `translate(${f1(-dx)},${f1(-dy)})`, pv: o.pivot || [(bb[0] + bb[2]) / 2, bb[3]] };
    }
    // fix X 2026-11-05: `rock: [[t0, t1, px], …]` heaves the patched piece (a painted bus rocked by the dead: lift + tilt about
    // `pivot`, default the bottom middle); use `from: [0, 0]` (the piece itself), `layer: "actors"` + `z` to sort it with the crowd.
    OBJ.plate_patch = { make: (g, o) => makePatch(g, o), draw: (E, o, t, on) => { const a = on ? (o.fade ? smooth(seg(t, o.at ?? 0, (o.at ?? 0) + o.fade)) : 1) : 0; E.img.setAttribute("opacity", f3(a));
      if (o.rock) { let dy = 0, r = 0; for (const [a0, b0, amp] of o.rock) if (t >= a0 && t < b0) { const q = t - a0, w = Math.sin(q * 2 * Math.PI * (o.rockHz ?? 1.6)), k = smooth(clamp(q / 0.3, 0, 1)) * smooth(clamp((b0 - t) / 0.2, 0, 1)); dy -= (amp ?? 6) * Math.abs(w) * k; r += (amp ?? 6) * 0.22 * w * k; }
        E.img.setAttribute("transform", `translate(0,${f1(dy)}) rotate(${f3(r)} ${f1(E.pv[0])} ${f1(E.pv[1])}) ${E.base}`); } } };

    // ================================================================ vehicle tip: a side-view vehicle rolls over onto its side
    // tip: { at, dur? (1.1), dir: "away" (default: the underside + wheels come to face the camera) | "toward" (the roof comes to
    //   face the camera), to? (deg, 90), depth? (rig units, the vehicle's width; default 0.85 × its height), push?: [[t0, t1]]
    //   (rocking before it goes), dust? (true) }
    if (OBJ.vehicle && !OBJ.vehicle.__e28) {
      const m0 = OBJ.vehicle.make, d0 = OBJ.vehicle.draw;
      OBJ.vehicle.make = (g, o, id) => {
        const V = m0(g, o, id); if (!o.tip) return V;
        const M = V.M, xs = [], ys = []; for (const m of String(M.body || "").matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) { xs.push(+m[1]); ys.push(+m[2]); }
        const T = { G: el("g", {}, g), H: ys.length ? -Math.min(...ys) : 150, x0: xs.length ? Math.min(...xs) : -M.L / 2, x1: xs.length ? Math.max(...xs) : M.L / 2 };
        T.D = o.tip.depth ?? T.H * 0.85; T.col = o.color || M.color || "#f4f4f0";
        const pj = { stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" };
        T.roof = el("path", { fill: shade(T.col, 0.86), ...pj }, T.G); T.far = el("path", { fill: shade(T.col, 1.04), ...pj }, T.G); T.win = el("path", { fill: "#2c3e4f", ...pj, "stroke-width": 2.2 }, T.G);
        T.bot = el("path", { fill: "#3b3f44", ...pj }, T.G); T.det = el("path", { fill: "none", stroke: INK, "stroke-width": 2.4 }, T.G); T.tyres = el("path", { fill: "#1d1e20", stroke: INK, "stroke-width": 2.6 }, T.G);
        T.dust = el("path", { fill: "#b9b3a8", opacity: 0 }, g); V.tip28 = T; return V;
      };
      OBJ.vehicle.draw = (V, o, t, on, S) => {
        d0(V, o, t, on, S); const T = V.tip28; if (!T || !o.tip) return;
        const tp = o.tip, dur = tp.dur ?? 1.1, to = (tp.to ?? 90) * D2R, u = clamp((t - tp.at) / dur, 0, 1), q = t - tp.at - dur;
        let th = to * Math.pow(u, 2.2); if (q > 0) th = to - 0.07 * Math.exp(-6 * q) * Math.abs(Math.sin(10 * q));
        for (const [a, b] of tp.push || []) if (t >= a && t < b && t < tp.at) th += 0.11 * (0.5 - 0.5 * Math.cos((t - a) * 2 * Math.PI * 1.1)) * smooth(seg(t, a, a + 0.4));
        const base = V.g.getAttribute("transform") || "", away = tp.dir !== "toward", D = T.D, H = T.H, x0 = T.x0, x1 = T.x1;
        // a box seen side-on from a camera ε above (ε fades in as it goes, so the standing vehicle draws exactly as before);
        // corners (up y, toward-camera z): A near-bottom, B near-top, C far-top, Dd far-bottom; pivot = the edge it rolls over
        const ep = (tp.view ?? 28) * D2R * smooth(clamp(th / 0.5, 0, 1)), ce = Math.cos(ep), se = Math.sin(ep);
        const R3 = (y, z) => { if (away) { const zr = z + D, yy = y * Math.cos(th) + zr * Math.sin(th), zz = -y * Math.sin(th) + zr * Math.cos(th) - D; return (yy * ce - zz * se) / ce; } const yy = y * Math.cos(th) - z * Math.sin(th), zz = y * Math.sin(th) + z * Math.cos(th); return (yy * ce - zz * se) / ce; };
        const uA = R3(0, 0), uB = R3(H, 0), uC = R3(H, -D), uD = R3(0, -D);
        const near = uB - uA > 0.5;
        V.g.setAttribute("transform", base + ` translate(0,${f1(-uA)}) scale(1,${f3(near ? (uB - uA) / H : 0.001)})`);
        if (!near) V.g.setAttribute("opacity", 0);
        T.G.setAttribute("transform", base.replace(/ rotate\([^)]*\)/, "")); T.G.setAttribute("opacity", on ? 1 : 0);
        const band = (u0, u1) => `M${x0},${f1(-u0)} L${x1},${f1(-u0)} L${x1},${f1(-u1)} L${x0},${f1(-u1)} Z `;
        let roof = "", far = "", win = "", bot = "", ty = "", det = "";
        if (th > 0.01) {
          if (uC - uB > 0.5) { roof = band(uB, uC); const h = uC - uB; if (h > 10) det += `M${f1(x0 + (x1 - x0) * 0.3)},${f1(-uB - h * 0.3)} l40,0 l0,${f1(-h * 0.4)} l-40,0 Z M${f1(x0 + (x1 - x0) * 0.62)},${f1(-uB - h * 0.25)} l60,0 l0,${f1(-h * 0.5)} l-60,0 Z `; }
          if (uD - uC > 0.5) { far = band(uC, uD); const h = uD - uC; for (let x = x0 + 18; x < x1 - 40; x += 62) win += `M${f1(x)},${f1(-uC - h * 0.42)} l50,0 l0,${f1(-h * 0.36)} l-50,0 Z `; det += `M${x0},${f1(-uC - h * 0.18)} L${x1},${f1(-uC - h * 0.18)} `; }
          if (!away && uD > uC + 0.5 && !tp.under) { const k = smooth(clamp((th - 0.6) / 0.6, 0, 1)); for (const [wx, wr] of V.M.wheels || []) ty += `M${f1(wx - wr)},${f1(-uD + 2)} a${f1(wr)},${f1(wr * 0.6 * k + 0.1)} 0 0,1 ${f1(2 * wr)},0 Z `; } // the far wheels stick up over the top edge
          if (!away && tp.under && uD > uC + 0.5) { // fix X 2026-11-05: `under: true` — the underside shows over the top edge: chassis rails, axles, wheels in the air
            const k = smooth(clamp((th - 0.5) / 0.7, 0, 1)), hc = H * 0.16 * k, y0 = -uD; if (hc > 0.5) { bot = `M${x0 + 8},${f1(y0)} L${x1 - 8},${f1(y0)} L${x1 - 14},${f1(y0 - hc)} L${x0 + 14},${f1(y0 - hc)} Z `;
              det += `M${x0 + 16},${f1(y0 - hc * 0.5)} L${x1 - 16},${f1(y0 - hc * 0.5)} `;
              for (const [wx, wr] of V.M.wheels || []) { const cy = y0 - hc - wr * 0.42 * k, ry = Math.max(0.5, wr * 0.55 * k); ty += `M${f1(wx - wr)},${f1(cy)} a${f1(wr)},${f1(ry)} 0 1,0 ${f1(2 * wr)},0 a${f1(wr)},${f1(ry)} 0 1,0 ${f1(-2 * wr)},0 Z `;
                det += `M${f1(wx)},${f1(y0 - hc * 0.2)} L${f1(wx)},${f1(cy)} M${f1(wx - wr * 0.35)},${f1(cy)} a${f1(wr * 0.35)},${f1(ry * 0.35)} 0 1,0 ${f1(wr * 0.7)},0 a${f1(wr * 0.35)},${f1(ry * 0.35)} 0 1,0 ${f1(-wr * 0.7)},0 `; }
              const xm = (x0 + x1) / 2; det += `M${f1(xm - 40)},${f1(y0 - hc * 0.15)} l80,0 l0,${f1(-hc * 0.7)} l-80,0 Z `; } }
          if (uA - uD > 0.5) { bot = band(uD, uA); const h = uA - uD; for (const [wx, wr] of V.M.wheels || []) { det += `M${wx},${f1(-uD - h * 0.15)} L${wx},${f1(-uD - h * 0.85)} `; for (const v of [0.14, 0.86]) ty += `M${f1(wx - wr)},${f1(-uD - h * v - h * 0.09)} L${f1(wx + wr)},${f1(-uD - h * v - h * 0.09)} L${f1(wx + wr)},${f1(-uD - h * v + h * 0.09)} L${f1(wx - wr)},${f1(-uD - h * v + h * 0.09)} Z `; } }
        }
        T.roof.setAttribute("d", roof || "M0,0"); T.far.setAttribute("d", far || "M0,0"); T.win.setAttribute("d", win || "M0,0"); T.bot.setAttribute("d", bot || "M0,0"); T.tyres.setAttribute("d", ty || "M0,0"); T.det.setAttribute("d", det || "M0,0");
        if (tp.dust !== false) { const dd = dustD(t, tp.at + dur * 0.92, (x0 + x1) / 2, 0, (x1 - x0) * 1.2, 14, "vt" + (o.id || ""), 1.8); T.dust.setAttribute("d", dd[0] || "M0,0"); T.dust.setAttribute("opacity", f3(on ? dd[1] : 0)); T.dust.setAttribute("transform", base.replace(/ rotate\([^)]*\)/, "")); }
      };
      Object.defineProperty(OBJ.vehicle, "__e28", { value: true, enumerable: false });
    }
  }
  // ==== H2-E028 CRANE KIT END