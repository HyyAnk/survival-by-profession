  // ================================================================ H2-E037 ENGINE PASS B · 1. THE ROAD: the power line + the code (stage, 2026-11-29)
  // Electrician × Zombie, Act 2 (Day 31–60). Guide: pipeline/h2/guide/set-pieces.md "H2-E037 pass B items". Opt-in by name only (no motion
  // level): NEW object types `power_line`, `code_light`, a NEW step `knock_code`, NEW keys `glow.morse`, `thuds.code`, `dead_sea.faces` /
  // `dead_sea.look`. A shot that names none of them draws exactly as before.
  //   The CODE (one helper for every light / knock / needle of the story): H2Stage.E037B.code = { marks(code, wpm), level(spec, t, delay?),
  //     duration(code, wpm), times(code, wpm, at) } — `code` = letters ("SOL", "HERE": real Morse, S = · · ·, O = — — —, L = · — · ·,
  //     H = · · · ·, E = ·, R = · — ·) or an explicit pattern (".../---/.-..": `.` short, `-` long, `/` or a space between letters, `//` between
  //     words). PARIS timing: dot = 1.2 / wpm s (wpm 5 → 0.24 s), dash 3 dots, 1 dot between marks, 3 between letters, 7 between words.
  //     spec = { code, wpm? (5), at? (0), until?, repeat? (gap s before it starts again, 2.4; false = once), attack? (0.04 s), decay? (0.12 s:
  //     a streetlight's glow dies a little slower than it comes), dim? (0: the level between marks) }.
  //   OBJ code_light { x, y | points: [[x, y], …] | line: "<power_line id>" (that line's lamp heads), code?: "SOL" | spec keys inline (wpm,
  //     at, until, repeat, chain), chain? (s per lamp: 0 = all together; > 0 = the code travels along the points), lit?: true | [[t0, t1]]
  //     (steady on outside the code), head?: "porch" | "street" | "none" ("none": the painted lamp is the head), color? ("#ffd59a" sodium
  //     warm), r? (core px at that lamp, 6 × its scale), halo? (px, 70 × scale), cone? (true for street heads: a soft cone down to the
  //     ground), drop? (m, the lamp's height over the ground for the pool: 7 street / 2.4 porch), pool? (true), reach? (px the light falls on
  //     the figures, 380) } — the lamps flicker the code over and over; figures nearby catch it (motion-29 light), `stage.dark` opens a pool
  //     at each lit lamp.
  //   OBJ power_line { id, poles: [[x, y], …] (each pole's FOOT on the ground, any order) | from: [x, y], to: [x, y], n? (6) (feet along a
  //     straight line, spaced evenly in depth), h? (m, 12: pole height), arm? (m, 2.6: crossarm), wires? (3), sag? (m, 1.1 at mid span),
  //     beyond?: true | [near, far] (the wires run on off the frame past the end poles; default true), color? (pole "#6a5034" creosote
  //     wood), wire? ("#16181b"), lamps?: true | [pole index…] (streetlight arms + heads on those poles), lampSide? (±1: the way the arms reach,
  //     toward the road; default toward the frame's middle), lampH? (m, 8), code?: spec (the lamps flash it: code / wpm / at / until / repeat /
  //     chain), lit?: true | [[t0, t1]] (lamps steady on), fallen?: { pole (index), wire? (0 left, 1 middle, 2 right), ground: [[x, y], …]
  //     (where it lies, the first point = where it touches down), live?: true | [[t0, t1]] (crackles + a blue glow at its end), gone?: true
  //     (that span's wire is missing: it is the one lying) }, wind? (0.4: the wires sway), z? } — wooden poles in perspective, a crossarm with
  //     three insulators, three thick sagging wires pole to pole (far poles first, near poles last). Drawn on the plate behind the cast
  //     (`front: true` = over them).
  //   glow { …, morse: "SOL" | spec } — any glow flashes the code (the visual only; a lamp that must light the figures = code_light).
  //   thuds { …, code: "SOL", wpm?, at? } — one bang per mark at its start (knocks on a door in the code).
  //   step knock_code: { code ("SOL"), wpm? (5), at?: [x, y] (the struck point on the door; default 0.42 m ahead of the hand at head
  //     height), hand? (1), answer?: { bolts?: n | [t…] (bolts sliding back inside: heard, default 2 s after the last knock, 0.45 s apart) } } —
  //     the actor raps the code on a door: knuckles up, a quick tap on each dot, a slow heavy knock on each dash; impact marks on the door.
  //   dead_sea { …, faces?: true (eye dots on every head), look?: [{ at, to: "up" | "camera", dur? (0.5), spread? (1.2 s: row by row) }] } —
  //     "thousands of faces turn up toward the bucket".
  //   H2Stage.E037B: { code, events(S) (foley), lampPts(S, id) } — the road block; the truck / dam blocks add to it.
  {
    const f1b = (v) => (Math.round(v * 10) / 10).toString(), f3b = (v) => (Math.round(v * 1000) / 1000).toString();
    const hidB = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const guardB = (k) => { if (OBJ[k]) throw new Error("H2 stage: E037B object name taken: " + k); };
    const ppmB = (S, x, y) => (scaleAt(S.plate, y, x) * 100) / 1.75;
    const winB = (w, t) => w === true || (Array.isArray(w) && w.some((r) => Array.isArray(r) && t >= r[0] && t < (r[1] ?? 1e9)));
    const isObjB = (v) => !!v && typeof v === "object" && !Array.isArray(v);
    const smB = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const rndB = (s) => (hash(String(s)) % 100003) / 100003;
    const E037B = (window.H2Stage.E037B = window.H2Stage.E037B || {});
    const EVB = E037B._ev || (E037B._ev = []); // event collectors (each block pushes a fn(S) → [{ T, g, x, vol, why, key }]; the modules load dam → road → truck)
    E037B.events = (S) => { const out = []; for (const fn of EVB) { try { out.push(...(fn(S) || [])); } catch (e) { /* one block's events must not stop the others */ } } return out; };

    // ---------------------------------------------------------------- 1. the code
    const MORSE37 = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----." };
    const MK = new Map();
    function codeMarks(code, wpm) {
      const key = String(code) + "|" + (wpm || 5); if (MK.has(key)) return MK.get(key);
      const d = 1.2 / (wpm || 5), s = String(code || "").trim();
      let words; // [[letter codes…], …]
      if (/^[.\-\s/|·—]+$/.test(s)) words = s.replace(/·/g, ".").replace(/—/g, "-").split(/\/\/|\|\||\s{2,}/).map((w) => w.split(/[\s/|]+/).filter(Boolean));
      else words = s.toUpperCase().split(/\s+/).filter(Boolean).map((w) => [...w.replace(/[^A-Z0-9]/g, "")].map((c) => MORSE37[c]).filter(Boolean));
      const marks = []; let t = 0;
      words.forEach((wd, wi) => { wd.forEach((cd, ci) => { [...cd].forEach((m, mi) => { const len = m === "-" ? 3 * d : d; marks.push([t, t + len, m === "-" ? 1 : 0]); t += len + (mi < cd.length - 1 ? d : 0); }); if (ci < wd.length - 1) t += 3 * d; }); if (wi < words.length - 1) t += 7 * d; });
      const R = { marks, dur: t, d }; MK.set(key, R); return R;
    }
    const specB = (c, o) => (c == null ? null : typeof c === "string" ? { code: c, wpm: o && o.wpm, at: o && o.at, until: o && o.until, repeat: o && o.repeat, chain: o && o.chain } : isObjB(c) ? c : null);
    function codeLevel(C, t, delay) {
      if (!C || !C.code) return 0;
      if (C.until != null && t >= C.until) return 0;
      const M = codeMarks(C.code, C.wpm), dim = C.dim ?? 0, at = (C.at ?? 0) + (delay || 0); let a = t - at;
      if (a < 0) return 0;
      if (C.repeat !== false) { const per = M.dur + (+C.repeat > 0 ? +C.repeat : 2.4); a %= per; } else if (a > M.dur + 0.5) return dim;
      const atk = C.attack ?? 0.04, dec = C.decay ?? 0.12;
      for (const [m0, m1] of M.marks) { if (a < m0) break; if (a <= m1 + dec) { const up = clamp((a - m0) / atk, 0, 1), dn = a > m1 ? 1 - (a - m1) / dec : 1; return Math.max(dim, Math.min(up, dn)); } }
      return dim;
    }
    E037B.code = {
      marks: (code, wpm) => codeMarks(code, wpm).marks.map((m) => [m[0], m[1]]),
      duration: (code, wpm) => codeMarks(code, wpm).dur,
      level: (spec, t, delay) => codeLevel(typeof spec === "string" ? { code: spec } : spec, t, delay),
      times: (code, wpm, at) => codeMarks(code, wpm).marks.map((m) => ({ t: (at || 0) + m[0], long: !!m[2], end: (at || 0) + m[1] })),
      MORSE: MORSE37,
    };

    // ---------------------------------------------------------------- 2. code_light — a porch light / streetlights flashing the code
    function lampsOf(S, o) {
      if (o.line) { const L = S && S.objs.find((q) => q.o.type === "power_line" && q.o.id === o.line); if (L && L.E && L.E.lamps) return L.E.lamps.map((p) => ({ x: p.x, y: p.y, s: p.s, foot: p.foot, i: p.i })); return []; }
      const P = Array.isArray(o.points) ? o.points : o.x != null ? [[o.x, o.y]] : [];
      const drop = o.drop ?? (o.head === "street" ? 7 : 2.4);
      return P.map((p, i) => {
        if (Array.isArray(p) && p[2] != null) return { x: p[0], y: p[1], s: Math.max(0.05, p[2]), i };
        if (o.s != null) return { x: p[0], y: p[1], s: o.s, i };
        let yg = p[1] + 60; if (S) for (let k = 0; k < 8; k++) yg = p[1] + drop * ((scaleAt(S.plate, yg, p[0]) * 100) / 1.75); // the ground under the lamp: drop metres below it
        return { x: p[0], y: p[1], s: Math.max(0.05, S ? scaleAt(S.plate, yg, p[0]) : 1), foot: [p[0], yg], i };
      });
    }
    function lampLv(o, t, i, n) {
      const C = specB(o.code, o), ch = o.chain ?? (C && C.chain) ?? 0;
      let lv = 0;
      if (C) { const inWin = t >= (C.at ?? 0) && (C.until == null || t < C.until); if (inWin) lv = codeLevel(C, t, ch * i); else if (winB(o.lit, t)) lv = 1; }
      else if (o.lit == null || winB(o.lit, t)) lv = 1;
      if (lv > 0 && o.buzz !== false) lv *= 0.92 + 0.08 * Math.sin(t * 61 + i * 1.7);
      return clamp(lv, 0, 1);
    }
    guardB("code_light");
    OBJ.code_light = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "cl", L: [] }, defs = el("defs", {}, E.G), col = o.color || "#ffd59a";
        const rg = el("radialGradient", { id: E.id + "h" }, defs);
        [[0, 0.95], [0.2, 0.55], [0.55, 0.16], [1, 0]].forEach(([u, a]) => el("stop", { offset: u, "stop-color": col, "stop-opacity": a }, rg));
        const cg = el("linearGradient", { id: E.id + "c", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        el("stop", { offset: 0, "stop-color": col, "stop-opacity": 0.42 }, cg); el("stop", { offset: 1, "stop-color": col, "stop-opacity": 0 }, cg);
        const pg = el("radialGradient", { id: E.id + "p" }, defs);
        el("stop", { offset: 0, "stop-color": col, "stop-opacity": 0.5 }, pg); el("stop", { offset: 1, "stop-color": col, "stop-opacity": 0 }, pg);
        E.pools = el("g", {}, E.G); E.cones = el("g", {}, E.G); E.heads = el("g", {}, E.G); E.halos = el("g", {}, E.G);
        E.make1 = () => ({
          pool: el("ellipse", { fill: `url(#${E.id}p)`, opacity: 0 }, E.pools), cone: el("path", { fill: `url(#${E.id}c)`, opacity: 0 }, E.cones),
          head: el("path", { fill: "#2a2d30", stroke: INK, "stroke-linejoin": "round", opacity: 0 }, E.heads), lens: el("path", { fill: "#e9e2c8", opacity: 0 }, E.heads),
          halo: el("circle", { fill: `url(#${E.id}h)`, opacity: 0 }, E.halos), core: el("circle", { fill: "#fffaf0", opacity: 0 }, E.halos),
        });
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const L = lampsOf(S, o), head = o.head || (o.line ? "none" : "porch");
        while (E.L.length < L.length) E.L.push(E.make1());
        E.L.forEach((q, k) => {
          const p = L[k]; if (!p) { for (const e of Object.values(q)) e.setAttribute("opacity", 0); return; }
          const lv = lampLv(o, t, p.i ?? k, L.length), sc = p.s, ppm = (sc * 100) / 1.75;
          const drop = (o.drop ?? (head === "street" || o.line ? 7 : 2.4)) * ppm, fy = p.foot ? p.foot[1] : p.y + drop;
          if (head === "porch") { const w = 0.16 * ppm, h = 0.24 * ppm; q.head.setAttribute("d", `M${f1b(p.x - w)},${f1b(p.y - h)} L${f1b(p.x + w)},${f1b(p.y - h)} L${f1b(p.x + w * 0.7)},${f1b(p.y + h * 0.5)} L${f1b(p.x - w * 0.7)},${f1b(p.y + h * 0.5)} Z`); q.head.setAttribute("stroke-width", f1b(Math.max(0.8, 0.03 * ppm))); q.head.setAttribute("opacity", 1); q.lens.setAttribute("d", `M${f1b(p.x - w * 0.55)},${f1b(p.y - h * 0.55)} L${f1b(p.x + w * 0.55)},${f1b(p.y - h * 0.55)} L${f1b(p.x + w * 0.45)},${f1b(p.y + h * 0.3)} L${f1b(p.x - w * 0.45)},${f1b(p.y + h * 0.3)} Z`); q.lens.setAttribute("fill", lv > 0.05 ? "#fff6dc" : "#8d8a7a"); q.lens.setAttribute("opacity", 1); }
          else if (head === "street") { const w = 0.38 * ppm, h = 0.12 * ppm; q.head.setAttribute("d", `M${f1b(p.x - w)},${f1b(p.y)} Q${f1b(p.x)},${f1b(p.y - h * 2.4)} ${f1b(p.x + w)},${f1b(p.y)} Z`); q.head.setAttribute("stroke-width", f1b(Math.max(0.8, 0.03 * ppm))); q.head.setAttribute("opacity", 1); q.lens.setAttribute("d", `M${f1b(p.x - w * 0.7)},${f1b(p.y)} Q${f1b(p.x)},${f1b(p.y + h * 1.1)} ${f1b(p.x + w * 0.7)},${f1b(p.y)} Z`); q.lens.setAttribute("fill", lv > 0.05 ? "#fff6dc" : "#77786e"); q.lens.setAttribute("opacity", 1); }
          else { q.head.setAttribute("opacity", 0); q.lens.setAttribute("opacity", 0); }
          if (lv <= 0.01) { for (const e of [q.pool, q.cone, q.halo, q.core]) e.setAttribute("opacity", 0); return; }
          const hR = (o.halo ?? 70) * sc * (0.75 + 0.25 * lv), r = Math.max(1.4, (o.r ?? 6) * sc);
          q.halo.setAttribute("cx", f1b(p.x)); q.halo.setAttribute("cy", f1b(p.y)); q.halo.setAttribute("r", f1b(hR)); q.halo.setAttribute("opacity", f3b(lv));
          q.core.setAttribute("cx", f1b(p.x)); q.core.setAttribute("cy", f1b(p.y + (head === "street" || o.line ? r * 0.3 : 0))); q.core.setAttribute("r", f1b(r)); q.core.setAttribute("opacity", f3b(lv));
          const cone = o.cone ?? (head === "street" || !!o.line);
          if (cone) { const hw = 0.3 * ppm, bw = Math.max(0.8 * ppm, (fy - p.y) * 0.42); q.cone.setAttribute("d", `M${f1b(p.x - hw)},${f1b(p.y)} L${f1b(p.x + hw)},${f1b(p.y)} L${f1b(p.x + bw)},${f1b(fy)} L${f1b(p.x - bw)},${f1b(fy)} Z`); q.cone.setAttribute("opacity", f3b(0.75 * lv)); } else q.cone.setAttribute("opacity", 0);
          if (o.pool !== false) { const px = p.foot ? p.foot[0] : p.x, rx = Math.max(1.2 * ppm, (fy - p.y) * (cone ? 0.6 : 0.9)); q.pool.setAttribute("cx", f1b(px)); q.pool.setAttribute("cy", f1b(fy)); q.pool.setAttribute("rx", f1b(rx)); q.pool.setAttribute("ry", f1b(rx * 0.28)); q.pool.setAttribute("opacity", f3b(0.8 * lv)); } else q.pool.setAttribute("opacity", 0);
        });
      },
      light29(o, t, S) {
        const L = lampsOf(S, o), out = [];
        L.forEach((p, k) => { const lv = lampLv(o, t, p.i ?? k, L.length); if (lv > 0.05) out.push({ x: p.x, y: p.y, c: o.color || "#ffd59a", r: o.reach ?? 380 * clamp(p.s * 1.4, 0.4, 1.6), k: 0.95 * lv }); });
        return out.sort((a, b) => b.k - a.k).slice(0, 8);
      },
    };
    E037B.lampPts = (S, id) => { const L = S && S.objs.find((q) => q.o.type === "power_line" && q.o.id === id); return L && L.E && L.E.lamps ? L.E.lamps.map((p) => [p.x, p.y]) : []; };

    // ---------------------------------------------------------------- 3. power_line — tall poles, three thick wires, streetlight arms
    function feetOf(S, o) {
      if (Array.isArray(o.poles) && o.poles.length) return o.poles.map((p) => [p[0], p[1]]);
      const a = o.from, b = o.to, n = Math.max(2, o.n ?? 6); if (!a || !b) return [];
      const xAt = (y) => (Math.abs(b[1] - a[1]) < 1e-3 ? lerp(a[0], b[0], 0.5) : lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])));
      const sA = scaleAt(S.plate, a[1], a[0]), sB = scaleAt(S.plate, b[1], b[0]); if (!(sA > 0) || !(sB > 0)) return [a, b];
      const out = [];
      for (let i = 0; i < n; i++) { // even steps in depth = even steps in 1 / scale
        const target = 1 / lerp(1 / sA, 1 / sB, i / (n - 1)); let lo = a[1], hi = b[1];
        for (let k = 0; k < 28; k++) { const m = (lo + hi) / 2, sm = scaleAt(S.plate, m, xAt(m)); if ((sm > target) === (sA > sB)) lo = m; else hi = m; }
        const y = (lo + hi) / 2; out.push([xAt(y), y]);
      }
      return out;
    }
    function lineGeo(S, o) {
      const feet = feetOf(S, o).map((f, i) => ({ f, i, s: Math.max(0.05, scaleAt(S.plate, f[1], f[0])) }));
      const midX = 960, H = o.h ?? 12, ARM = o.arm ?? 2.6;
      const P = feet.map((q) => {
        const ppm = (q.s * 100) / 1.75, top = [q.f[0], q.f[1] - H * ppm], side = o.lampSide ?? (q.f[0] < midX ? 1 : -1);
        const ins = [[-ARM * 0.42, -0.08], [0, -0.55], [ARM * 0.42, -0.08]].map(([dx, dy]) => [top[0] + dx * ppm, top[1] + 0.3 * ppm + dy * ppm]);
        return { ...q, ppm, top, ins, side };
      });
      return P;
    }
    guardB("power_line");
    OBJ.power_line = {
      make(g, o, id) {
        const S = o._stage, E = { G: el("g", {}, g), id: String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "pl" };
        if (o.front && S && S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ }
        E.P = S ? lineGeo(S, o) : [];
        const order = E.P.slice().sort((a, b) => a.f[1] - b.f[1]); // far (small y) first
        const wcol = o.wire || "#16181b", pcol = o.color || "#6a5034";
        E.wiresBack = el("g", {}, E.G); E.poles = el("g", {}, E.G); E.wiresFront = el("g", {}, E.G);
        // poles + crossarms + insulators (static)
        E.lamps = [];
        const lampOn = (i) => o.lamps === true || (Array.isArray(o.lamps) && o.lamps.includes(i));
        for (const q of order) {
          const { f, top, ppm, ins } = q, w0 = 0.17 * ppm, w1 = 0.11 * ppm, sw = Math.max(0.9, 0.035 * ppm);
          const pg = el("g", {}, E.poles);
          el("path", { d: `M${f1b(f[0] - w0)},${f1b(f[1])} L${f1b(top[0] - w1)},${f1b(top[1])} L${f1b(top[0] + w1)},${f1b(top[1])} L${f1b(f[0] + w0)},${f1b(f[1])} Z`, fill: pcol, stroke: INK, "stroke-width": f1b(sw), "stroke-linejoin": "round" }, pg);
          el("path", { d: `M${f1b(f[0] + w0 * 0.3)},${f1b(f[1] - 0.2 * ppm)} L${f1b(top[0] + w1 * 0.35)},${f1b(top[1] + 0.4 * ppm)}`, stroke: shadeHex(pcol, 1.35), "stroke-width": f1b(Math.max(0.6, 0.03 * ppm)), opacity: 0.6 }, pg);
          const ay = top[1] + 0.3 * ppm, ax = (o.arm ?? 2.6) / 2 * ppm;
          el("path", { d: `M${f1b(top[0] - ax)},${f1b(ay - 0.06 * ppm)} L${f1b(top[0] + ax)},${f1b(ay - 0.06 * ppm)} L${f1b(top[0] + ax)},${f1b(ay + 0.08 * ppm)} L${f1b(top[0] - ax)},${f1b(ay + 0.08 * ppm)} Z`, fill: shadeHex(pcol, 0.9), stroke: INK, "stroke-width": f1b(sw * 0.8) }, pg);
          el("path", { d: `M${f1b(top[0] - ax * 0.55)},${f1b(ay + 0.08 * ppm)} L${f1b(top[0] - w1)},${f1b(ay + 0.7 * ppm)} M${f1b(top[0] + ax * 0.55)},${f1b(ay + 0.08 * ppm)} L${f1b(top[0] + w1)},${f1b(ay + 0.7 * ppm)}`, stroke: INK, "stroke-width": f1b(Math.max(0.6, sw * 0.5)) }, pg);
          for (const p of ins) el("path", { d: `M${f1b(p[0] - 0.05 * ppm)},${f1b(p[1])} L${f1b(p[0] + 0.05 * ppm)},${f1b(p[1])} L${f1b(p[0] + 0.07 * ppm)},${f1b(p[1] + 0.26 * ppm)} L${f1b(p[0] - 0.07 * ppm)},${f1b(p[1] + 0.26 * ppm)} Z`, fill: "#9db3b8", stroke: INK, "stroke-width": f1b(Math.max(0.5, sw * 0.5)) }, pg);
          // a dark ground line at the foot (where it goes into the verge)
          el("ellipse", { cx: f1b(f[0]), cy: f1b(f[1]), rx: f1b(w0 * 2.2), ry: f1b(w0 * 0.6), fill: "#000", opacity: 0.25 }, pg);
          if (lampOn(q.i)) {
            const lh = (o.lampH ?? 8) * ppm, side = q.side, by = f[1] - lh, reach = 1.9 * ppm, hx = f[0] + side * reach, hy = by - 0.35 * ppm;
            el("path", { d: `M${f1b(f[0])},${f1b(by + 0.5 * ppm)} Q${f1b(f[0] + side * reach * 0.2)},${f1b(by - 0.5 * ppm)} ${f1b(hx)},${f1b(hy)}`, fill: "none", stroke: INK, "stroke-width": f1b(Math.max(1.2, 0.09 * ppm)), "stroke-linecap": "round" }, pg);
            el("path", { d: `M${f1b(f[0])},${f1b(by + 0.5 * ppm)} Q${f1b(f[0] + side * reach * 0.2)},${f1b(by - 0.5 * ppm)} ${f1b(hx)},${f1b(hy)}`, fill: "none", stroke: "#8a9096", "stroke-width": f1b(Math.max(0.5, 0.05 * ppm)), "stroke-linecap": "round" }, pg);
            const hw = 0.42 * ppm;
            el("path", { d: `M${f1b(hx - side * hw * 0.2)},${f1b(hy)} Q${f1b(hx + side * hw * 0.6)},${f1b(hy - 0.28 * ppm)} ${f1b(hx + side * hw * 1.1)},${f1b(hy + 0.04 * ppm)} L${f1b(hx - side * hw * 0.2)},${f1b(hy + 0.1 * ppm)} Z`, fill: "#3a3e42", stroke: INK, "stroke-width": f1b(Math.max(0.6, 0.03 * ppm)), "stroke-linejoin": "round" }, pg);
            const lens = [hx + side * hw * 0.45, hy + 0.08 * ppm];
            E.lamps.push({ x: lens[0], y: lens[1], s: q.s, foot: [lens[0], f[1] + 0.2 * ppm], i: q.i, lens: el("ellipse", { cx: f1b(lens[0]), cy: f1b(lens[1]), rx: f1b(hw * 0.55), ry: f1b(0.06 * ppm), fill: "#77786e", stroke: INK, "stroke-width": f1b(Math.max(0.4, 0.015 * ppm)) }, pg) });
          }
        }
        E.lamps.sort((a, b) => a.i - b.i);
        // wires: one path per wire per span (+ the runs off the frame)
        E.W = [];
        const nW = Math.min(3, o.wires ?? 3), byIdx = E.P.slice().sort((a, b) => a.i - b.i);
        const spans = []; for (let i = 0; i < byIdx.length - 1; i++) spans.push([byIdx[i], byIdx[i + 1]]);
        const bey = o.beyond ?? true, first = byIdx[0], last = byIdx[byIdx.length - 1];
        const ext = (q, r) => { const k = 1.15; return { ins: q.ins.map((p, w) => [p[0] + (p[0] - r.ins[w][0]) * k, p[1] + (p[1] - r.ins[w][1]) * k]), ppm: q.ppm * 1.4, off: true }; };
        if (bey && byIdx.length >= 2) { if (bey === true || bey[0]) spans.unshift([ext(first, byIdx[1]), first]); if (bey === true || bey[1]) spans.push([last, ext(last, byIdx[byIdx.length - 2])]); }
        for (const [a, b] of spans) for (let w = 0; w < nW; w++) {
          const wi = nW === 3 ? w : w === 0 ? 0 : 2;
          if (o.fallen && o.fallen.gone !== false && a.i === o.fallen.pole && (o.fallen.wire ?? 1) === wi) continue;
          const nearer = Math.max(a.ppm, b.ppm), sw = Math.max(1, 0.045 * nearer);
          E.W.push({ a: a.ins[wi], b: b.ins[wi], sag: (o.sag ?? 1.1) * (a.ppm + b.ppm) / 2, ph: rndB(E.id + w + a.i) * 6.283, e: el("path", { fill: "none", stroke: wcol, "stroke-width": f1b(sw), "stroke-linecap": "round" }, E.wiresBack) });
        }
        // the fallen wire
        if (o.fallen && Array.isArray(o.fallen.ground) && o.fallen.ground.length) {
          const q = byIdx.find((p) => p.i === o.fallen.pole) || byIdx[0], wi = o.fallen.wire ?? 1, a = q.ins[wi], gr = o.fallen.ground, sw = Math.max(1.3, 0.05 * q.ppm);
          const g0 = gr[0], c1 = [a[0] + (g0[0] - a[0]) * 0.15, a[1] + (g0[1] - a[1]) * 0.55];
          let d = `M${f1b(a[0])},${f1b(a[1])} Q${f1b(c1[0])},${f1b(c1[1])} ${f1b(g0[0])},${f1b(g0[1])}`;
          const r = (k) => rndB(E.id + "fl" + k);
          for (let k = 1; k < gr.length; k++) { const p0 = gr[k - 1], p1 = gr[k], m = [(p0[0] + p1[0]) / 2 + (r(k) - 0.5) * 18, (p0[1] + p1[1]) / 2 + (r(k + 9) - 0.5) * 6]; d += ` Q${f1b(m[0])},${f1b(m[1])} ${f1b(p1[0])},${f1b(p1[1])}`; }
          const end = gr[gr.length - 1], prev = gr.length > 1 ? gr[gr.length - 2] : a, dir = Math.atan2(end[1] - prev[1], end[0] - prev[0]), cr = 0.35 * ((scaleAt(S.plate, end[1], end[0]) * 100) / 1.75);
          d += ` q${f1b(Math.cos(dir) * cr)},${f1b(Math.sin(dir) * cr * 0.4)} ${f1b(Math.cos(dir + 2) * cr * 0.6)},${f1b(Math.sin(dir + 2) * cr * 0.3)}`; // a curl at the end
          E.fallGlow = el("path", { d, fill: "none", stroke: "#7fd3ff", "stroke-width": f1b(sw * 4), "stroke-linecap": "round", opacity: 0 }, E.wiresFront);
          E.fallShadow = el("path", { d, fill: "none", stroke: "#000", "stroke-width": f1b(sw * 1.6), opacity: 0.3, transform: `translate(${f1b(sw * 0.8)},${f1b(sw * 0.9)})` }, E.wiresFront);
          E.fall = el("path", { d, fill: "none", stroke: o.wire || "#141618", "stroke-width": f1b(sw), "stroke-linecap": "round", "stroke-linejoin": "round" }, E.wiresFront);
          E.fallEnd = [end[0] + Math.cos(dir) * cr * 0.4, end[1]]; E.fallSw = sw;
          E.spark = el("path", { fill: "none", stroke: "#e8f8ff", "stroke-width": f1b(Math.max(1, sw * 0.7)), "stroke-linecap": "round", opacity: 0 }, E.wiresFront);
          E.sparkG = el("circle", { fill: "#7fd3ff", opacity: 0 }, E.wiresFront);
        }
        // the lamps' light (a code_light of this line's heads, drawn by this object)
        if (E.lamps.length && (o.code || o.lit)) { E.cl = { type: "code_light", line: null, points: E.lamps.map((p) => [p.x, p.y, p.s]), head: "none", code: o.code, lit: o.lit, chain: isObjB(o.code) ? o.code.chain : o.chain, color: o.lampColor, cone: true, drop: o.lampH ?? 8, _stage: S }; E.clE = OBJ.code_light.make(el("g", {}, E.G), E.cl, id + "c"); E.cl.points = E.lamps.map((p) => [p.x, p.y, p.s]); }
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const wind = o.wind ?? 0.4;
        for (const w of E.W) {
          const sway = Math.sin(t * 0.9 + w.ph) * 0.12 * w.sag * wind, m = [(w.a[0] + w.b[0]) / 2 + sway * 0.3, (w.a[1] + w.b[1]) / 2 + w.sag + sway];
          // quadratic through the mid sag point: control = 2m − (a + b) / 2
          const c = [2 * m[0] - (w.a[0] + w.b[0]) / 2, 2 * m[1] - (w.a[1] + w.b[1]) / 2];
          w.e.setAttribute("d", `M${f1b(w.a[0])},${f1b(w.a[1])} Q${f1b(c[0])},${f1b(c[1])} ${f1b(w.b[0])},${f1b(w.b[1])}`);
        }
        if (E.fall) {
          const live = o.fallen.live != null && winB(o.fallen.live === true ? true : o.fallen.live, t);
          const fl = live ? 0.55 + 0.45 * Math.abs(Math.sin(t * 37) * Math.sin(t * 13 + 1)) : 0;
          E.fallGlow.setAttribute("opacity", f3b(0.35 * fl));
          if (live) {
            const [x, y] = E.fallEnd, k = Math.floor(t * 18), r = (j) => rndB("fs" + k + ":" + j); let d = "";
            for (let j = 0; j < 7; j++) { const a = -Math.PI * r(j), L = E.fallSw * (4 + 9 * r(j + 20)); d += `M${f1b(x)},${f1b(y)} L${f1b(x + Math.cos(a) * L)},${f1b(y + Math.sin(a) * L)} `; }
            E.spark.setAttribute("d", d); E.spark.setAttribute("opacity", f3b(fl)); E.sparkG.setAttribute("cx", f1b(x)); E.sparkG.setAttribute("cy", f1b(y)); E.sparkG.setAttribute("r", f1b(E.fallSw * 7)); E.sparkG.setAttribute("opacity", f3b(0.45 * fl));
          } else { E.spark.setAttribute("opacity", 0); E.sparkG.setAttribute("opacity", 0); }
        }
        for (const p of E.lamps) { const lv = E.cl ? lampLv(E.cl, t, p.i, E.lamps.length) : 0; p.lens.setAttribute("fill", lv > 0.05 ? "#fff6dc" : "#77786e"); }
        if (E.clE) OBJ.code_light.draw(E.clE, E.cl, t, on, S);
      },
      light29(o, t, S) {
        const ob = S && S.objs.find((q) => q.o === o); if (!ob || !ob.E || !ob.E.cl) { if (ob && ob.E && ob.E.fall && o.fallen.live != null && winB(o.fallen.live, t)) return [{ x: ob.E.fallEnd[0], y: ob.E.fallEnd[1], c: "#9fdcff", r: 260, k: 0.5 }]; return null; }
        const L = OBJ.code_light.light29(ob.E.cl, t, S) || [];
        if (ob.E.fall && o.fallen.live != null && winB(o.fallen.live, t)) L.push({ x: ob.E.fallEnd[0], y: ob.E.fallEnd[1], c: "#9fdcff", r: 260, k: 0.5 });
        return L;
      },
    };

    // ---------------------------------------------------------------- 4. glow `morse`, thuds `code`
    { const g0 = OBJ.glow.draw; OBJ.glow.draw = (E, o, t, on, S) => { g0(E, o, t, on, S); if (o.morse && on && E && E.e) { const C = specB(o.morse, o.morseAt != null ? { at: o.morseAt } : o); const k = codeLevel({ ...C, at: C.at ?? o.at ?? 0 }, t, 0), op = parseFloat(E.e.getAttribute("opacity")) || 0; E.e.setAttribute("opacity", f3b(op * k)); } }; }
    if (OBJ.thuds) { const t0 = OBJ.thuds; OBJ.thuds = { ...t0, make: (g, o, id) => { if (o.code && o.times == null) hidB(o, "times", E037B.code.times(o.code, o.wpm, o.at ?? 0).map((m) => m.t)); return t0.make(g, o, id); } }; }

    // ---------------------------------------------------------------- 5. step knock_code (+ the bolts answering)
    const KNOCK = new WeakMap();
    HOOKS.onMount("e037b_knock", {
      pre(S) {
        if (!S.list.some((A) => (A.do || []).some((q) => q && q.knock_code))) return;
        const ev = hidB(S, "_kc37", []);
        for (const A of S.list) {
          const L = A.do || []; if (!L.some((q) => q && q.knock_code)) continue;
          const add = [];
          for (const q of L) {
            if (!q || !q.knock_code || typeof q.t !== "number") continue;
            const K = typeof q.knock_code === "string" ? { code: q.knock_code } : q.knock_code, code = K.code || "SOL", wpm = K.wpm ?? 5;
            const pc = CUR; CUR = S; let c0; try { c0 = actorState(A, q.t, S.plate); } finally { CUR = pc; }
            const hs = (A.s || scaleAt(S.plate, c0.y, c0.x)) * ((A.spec && A.spec.height) || 1), f = c0.face || 1;
            const pt = Array.isArray(K.at) ? K.at : [c0.x + f * 34 * hs, c0.y - 84 * hs];
            const marks = E037B.code.times(code, wpm, q.t + 0.35);
            add.push({ t: +(q.t).toFixed(3), pose: "knock_up", blend: 0.25 });
            for (const m of marks) {
              const c = m.t, hold = m.long ? 0.26 : 0.1;
              add.push({ t: +(c - (m.long ? 0.22 : 0.09)).toFixed(3), pose: "knock_up", blend: m.long ? 0.16 : 0.08 }, { t: +c.toFixed(3), pose: "knock_hit", blend: m.long ? 0.07 : 0.05 }, { t: +(c + hold).toFixed(3), pose: "knock_up", blend: 0.12 });
              ev.push({ T: c, g: m.long ? "knock-heavy" : "knock-tap", x: pt[0], vol: m.long ? 0.85 : 0.6, why: "knock " + code + (m.long ? " long" : " short"), key: `kc37_${A.key}_${Math.round(c * 100)}` });
            }
            const lastT = marks.length ? marks[marks.length - 1].t : q.t;
            add.push({ t: +(lastT + 0.5).toFixed(3), pose: K.endPose || "stand", blend: 0.35 });
            // impact marks on the door at each knock
            const th = { type: "thuds", points: [pt], times: marks.map((m) => m.t), size: Math.max(10, 16 * hs * (K.size ?? 1)), dents: false, color: "#fff6e0", _stage: S };
            const g = el("g", {}, S.front); S.objs.push({ o: th, g, E: OBJ.thuds.make(g, th, (S.shot.id || "s") + "kc" + A.key), sortable: false });
            const ans = K.answer; if (ans) { const n = typeof ans.bolts === "number" ? ans.bolts : Array.isArray(ans.bolts) ? ans.bolts.length : 2; const ts = Array.isArray(ans.bolts) ? ans.bolts : Array.from({ length: n }, (_, i) => lastT + (ans.after ?? 2) + i * 0.45); ts.forEach((tb, i) => ev.push({ T: tb, g: "lk-bolt", x: pt[0], vol: 0.7, why: "bolt slides back", key: `kc37b_${A.key}_${i}` })); }
          }
          A.do = [...L, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        }
      },
    });
    EVB.push((S) => (S._kc37 || []).slice());

    // ---------------------------------------------------------------- 6. dead_sea faces / looking up
    if (OBJ.dead_sea) {
      const d0 = OBJ.dead_sea;
      const lookAt = (o, t, y01) => { let up = 0, cam = o.faces ? 1 : 0; for (const L of o.look || []) { const st = (L.at ?? 0) + (L.spread ?? 1.2) * (1 - y01), u = smB((t - st) / (L.dur ?? 0.5)); if (u <= 0) continue; if (L.to === "up") { up = Math.max(up, u); cam = Math.max(cam, u); } else { cam = Math.max(cam, u); up *= 1 - u; } } return { up, cam }; };
      OBJ.dead_sea = {
        ...d0,
        make(g, o, id) { const E = d0.make(g, o, id); if (o.faces || o.look) { E.faceUp = el("path", { fill: "#b5c3a2", stroke: "none", opacity: 0.9 }, E.G); E.eyes = el("path", { fill: "#141414", stroke: "none" }, E.G); } return E; },
        draw(E, o, t, on, S) {
          d0.draw(E, o, t, on, S);
          if (!E.eyes || !on) return;
          const tw = o.toward, sp = o.speed ?? 14, tt = Math.max(0, t - (o.at ?? 0)), ys = E.P.map((P) => P.y), y0 = Math.min(...ys), y1 = Math.max(...ys);
          let ed = "", fd = "";
          for (const P of E.P) {
            if (o.shock && P._tk != null && t >= P._tk) continue;
            const s = P.sz; let x = P.x, y = P.y;
            if (tw) { const dx = tw[0] - x, dy = tw[1] - y, L = Math.hypot(dx, dy) || 1, d = Math.min(L * 0.9, sp * (s / ((o.size && o.size[1]) || s)) * tt * (0.7 + 0.6 * P.w)); x += (dx / L) * d; y += (dy / L) * d * 0.5; }
            const sway = Math.sin(t * 2.4 + P.ph) * s * 0.025, bob = Math.abs(Math.sin(t * 2.4 + P.ph)) * s * 0.02, hd = s * 0.62, hr = s * 0.1;
            const top = [x + sway, y - bob - hd];
            const L = lookAt(o, t, y1 > y0 ? (P.y - y0) / (y1 - y0) : 1); if (L.cam <= 0.02) continue;
            const er = Math.max(0.35, hr * 0.17), dy = -hr * 0.42 * L.up, gap = hr * 0.36;
            if (L.up > 0.35) { const fy = top[1] - hr * 0.38 * L.up, fx = hr * 0.66, fyR = hr * 0.36; fd += `M${f1b(top[0] - fx)},${f1b(fy)}a${f1b(fx)},${f1b(fyR)} 0 1,1 ${f1b(2 * fx)},0a${f1b(fx)},${f1b(fyR)} 0 1,1 ${f1b(-2 * fx)},0`; } // the face tipped up: a paler oval on the crown
            for (const sx of [-1, 1]) ed += `M${f1b(top[0] + sx * gap - er)},${f1b(top[1] + dy)}a${f1b(er)},${f1b(er)} 0 1,0 ${f1b(2 * er)},0a${f1b(er)},${f1b(er)} 0 1,0 ${f1b(-2 * er)},0`;
          }
          E.faceUp.setAttribute("d", fd); E.eyes.setAttribute("d", ed);
        },
      };
    }
  }
  // ---- H2-E037 engine pass B · 1. the road END
