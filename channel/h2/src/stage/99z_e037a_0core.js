  // ================================================================ H2-E037 ENGINE PASS A — shared helpers (2026-11-29, no motion level)
  // The store pieces of H2-E037 (Electrician × Zombie, Walmart) live in the 99z_e037a_* modules; this one holds what they share:
  //   E37A  — the 3-D frame (the barricade pass's projection: one figure unit at a floor point = the plate scale there; 100 units = a figure
  //           ≈ 1.75 m), a back-to-front path pool, box / bar painters, keyed values, dust puffs, colour helpers.
  //   CODE37 — THE SIGNAL CODE shared by every light / needle / knock that "spells" something (pass A: the panel meter's needle; pass B:
  //           the streetlights, the church porch light, the knocks on the powerhouse door). Morse timing: a dot = 1 unit on, a dash = 3,
  //           1 unit off inside a letter, 3 between letters, 7 before the code repeats. S-O-L = "... --- .-.." (three short, three long,
  //           one short one long two short), H-E-R-E = ".... . .-. .".
  //   CODE37.seq(code, opt) → { on: [[t0, t1], …] (one pass, from 0), period }   ·   CODE37.at(code, t, opt) → 0..1 (1 = on; soft edges)
  //   CODE37.times(code, opt, t0, t1) → every on-window inside [t0, t1] (for foley: one tick per on)   ·   CODE37.morse(code) → ". . ." text
  //   code: "SOL" (letters → Morse) | "... --- .-.." (dots / dashes, spaces between letters, " / " between words)
  //   opt: { unit? (0.22 s), dash? (3), gap? (1), letter? (3), word? (7), rest? (7: units after the last letter before it repeats),
  //          at? (start time), until?, loop? (true), edge? (0.03 s: the soft on / off ramp) }
  const CODE37 = (() => {
    const MORSE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----." };
    const cache = new Map();
    function morse(code) {
      const s = String(code || "SOL").trim();
      if (/^[.\-\s/·—]+$/.test(s)) return s.replace(/·/g, ".").replace(/—/g, "-");
      return s.toUpperCase().split(/\s+/).map((w) => w.replace(/[^A-Z0-9]/g, "").split("").map((c) => MORSE[c] || "").filter(Boolean).join(" ")).join(" / ");
    }
    function seq(code, opt) {
      opt = opt || {};
      const key = JSON.stringify([code, opt.unit, opt.dash, opt.gap, opt.letter, opt.word, opt.rest]);
      if (cache.has(key)) return cache.get(key);
      const u = opt.unit ?? 0.22, D = opt.dash ?? 3, G = opt.gap ?? 1, Lg = opt.letter ?? 3, Wd = opt.word ?? 7, R = opt.rest ?? 7;
      const on = []; let t = 0;
      const words = morse(code).split("/").map((w) => w.trim()).filter(Boolean);
      words.forEach((w, wi) => {
        const letters = w.split(/\s+/).filter(Boolean);
        letters.forEach((L, li) => {
          [...L].forEach((ch, ci) => { const d = ch === "-" ? D : 1; on.push([t, t + d * u]); t += d * u; if (ci < L.length - 1) t += G * u; });
          if (li < letters.length - 1) t += Lg * u;
        });
        if (wi < words.length - 1) t += Wd * u;
      });
      const out = { on, period: t + R * u, len: t };
      cache.set(key, out); return out;
    }
    function at(code, t, opt) {
      opt = opt || {};
      const t0 = opt.at ?? 0; if (t < t0 || (opt.until != null && t >= opt.until)) return 0;
      const Q = seq(code, opt); let tt = t - t0;
      if (opt.loop === false) { if (tt > Q.period) return 0; } else tt = ((tt % Q.period) + Q.period) % Q.period;
      const e = opt.edge ?? 0.03;
      for (const [a, b] of Q.on) if (tt >= a - e && tt <= b + e) return Math.min(1, (tt - a + e) / (2 * e || 1), (b + e - tt) / (2 * e || 1));
      return 0;
    }
    function times(code, opt, t0, t1) {
      opt = opt || {}; const Q = seq(code, opt), st = opt.at ?? 0, out = [];
      const end = Math.min(t1, opt.until ?? 1e9);
      for (let c = 0; ; c++) { const base = st + c * Q.period; if (base > end) break; for (const [a, b] of Q.on) { if (base + a >= t0 && base + a < end) out.push([base + a, base + b]); } if (opt.loop === false) break; if (c > 500) break; }
      return out;
    }
    return { MORSE, morse, seq, at, times };
  })();

  const E37A = (() => {
    const hid = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), f2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString(), f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const sm = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    // keyed values: a number, or [[t, v], …] eased (smooth) between keys
    const kv = (k, t, d0) => { if (typeof k === "number") return k; if (!Array.isArray(k) || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) { const a = k[i], b = k[i + 1]; if (t < b[0]) return lerp(a[1], b[1], sm((t - a[0]) / Math.max(1e-3, b[0] - a[0]))); } return k[k.length - 1][1]; };
    // keyed values, linear (a level rising at a steady rate)
    const kvL = (k, t, d0) => { if (typeof k === "number") return k; if (!Array.isArray(k) || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) { const a = k[i], b = k[i + 1]; if (t < b[0]) return lerp(a[1], b[1], (t - a[0]) / Math.max(1e-3, b[0] - a[0])); } return k[k.length - 1][1]; };
    const win = (w, t) => { if (w == null) return true; if (w === true) return true; if (typeof w === "number") return t >= w; return w.some(([a, b]) => t >= a && t < (b ?? 1e9)); };
    const hex2 = (h) => { const c = parseInt(String(h || "#888888").slice(1), 16); return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; };
    const rgb = (r, g, b) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
    const shade = (hex, k) => { const [r, g, b] = hex2(hex), f = (v) => (k >= 0 ? v + (255 - v) * k : v * (1 + k)); return rgb(f(r), f(g), f(b)); };
    const mix = (a, b, u) => { const A = hex2(a), B = hex2(b); return rgb(lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)); };
    const UPM = 100 / 1.75; // figure units per metre
    // ---------------------------------------------------------------- the 3-D frame (the pair_carry / barricade projection)
    const F = 1700, CX = 960;
    function hz(S) {
      if (S._hz37a != null) return S._hz37a;
      const m = plateMeta(S.plate); let h = -2500;
      if (m.horizon != null) h = m.horizon;
      else { const g = m.ground; if (Array.isArray(g) && g.length >= 2 && Array.isArray(g[0])) { const [[y1, p1], [y2, p2]] = g; if (Math.abs(p2 - p1) > 0.5) h = y1 - (p1 * (y2 - y1)) / (p2 - p1); } }
      return hid(S, "_hz37a", h);
    }
    // a floor point (screen) → 3-D (units; y down, z = depth); pj: 3-D → screen; sAt: the figure scale at a 3-D point
    const g3 = (S, x, y) => { const k = scaleAt(S.plate, y, x); return [(x - CX) / k, (y - hz(S)) / k, F / k]; };
    const pj = (S, p) => { const k = F / Math.max(1, p[2]); return [CX + p[0] * k, hz(S) + p[1] * k]; };
    const sAt = (p) => F / Math.max(1, p[2]);
    // a local frame on the floor: origin = a floor point (screen), yaw (deg: 0 = the local x runs to screen right, 90 = toward the camera)
    // local (x along, y UP, z across: + = away from the camera at yaw 0) in METRES → 3-D units
    function frame(S, x, y, yaw) {
      const G0 = g3(S, x, y), c = Math.cos((yaw || 0) * D2R), s = Math.sin((yaw || 0) * D2R);
      const W = (p) => [G0[0] + (p[0] * c - p[2] * s) * UPM, G0[1] - p[1] * UPM, G0[2] + (p[0] * s + p[2] * c) * UPM];
      return { G0, c, s, W, P: (p) => pj(S, W(p)) };
    }
    const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const vnorm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const polyD = (Q) => "M" + Q.map((p) => f1(p[0]) + "," + f1(p[1])).join(" L") + " Z";
    // a pool of paths drawn back to front. cmd = { d, fill?, stroke?, sw?, z (bigger = farther), op?, cap? }
    function pool(E, G, cmds, key) {
      key = key || "P"; const L = E[key] || (E[key] = []);
      cmds.sort((a, b) => b.z - a.z);
      while (L.length < cmds.length) L.push(el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, G));
      L.forEach((p, i) => {
        const c = cmds[i]; if (!c) { p.setAttribute("d", "M0,0"); p.setAttribute("opacity", 0); return; }
        p.setAttribute("d", c.d); p.setAttribute("fill", c.fill || "none"); p.setAttribute("stroke", c.stroke || (c.stroke === null ? "none" : INK)); p.setAttribute("stroke-width", f2(c.sw ?? 1.4)); p.setAttribute("opacity", c.op ?? 1);
      });
    }
    // light: a face's shade from its 3-D normal (top lit, the camera-facing side a little darker, the far side darker)
    const lightK = (n) => (n[1] < -0.5 ? 0.14 : n[1] > 0.5 ? -0.4 : n[0] > 0.3 ? -0.18 : n[0] < -0.3 ? -0.05 : -0.08);
    // a box from local corner a to b (metres, via W) → its visible faces as cmds; col = colour or { top, side, front }
    function box(S, cmds, W, a, b, col, sw, zb, det) {
      const [x0, y0, z0] = a, [x1, y1, z1] = b;
      const L = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], V = L.map(W);
      const ctr = V.reduce((m, p) => vadd(m, vmul(p, 1 / 8)), [0, 0, 0]);
      const FACES = [["front", [0, 1, 2, 3]], ["back", [5, 4, 7, 6]], ["left", [4, 0, 3, 7]], ["right", [1, 5, 6, 2]], ["top", [3, 2, 6, 7]], ["bottom", [4, 5, 1, 0]]];
      const out = [];
      for (const [name, ix] of FACES) {
        const Fc = ix.map((k) => V[k]), fc = Fc.reduce((m, p) => vadd(m, vmul(p, 0.25)), [0, 0, 0]);
        let n = vnorm(vcross(vsub(Fc[1], Fc[0]), vsub(Fc[3], Fc[0])));
        if (vdot(n, vsub(fc, ctr)) < 0) n = vmul(n, -1);
        if (vdot(n, fc) >= -1e-6) continue;
        const base = typeof col === "string" ? col : (name === "top" ? col.top : name === "front" || name === "back" ? col.front : col.side) || col.front || "#888888";
        const Q = Fc.map((p) => pj(S, p)), z = Math.hypot(fc[0], fc[1], fc[2]) + (zb || 0);
        cmds.push({ d: polyD(Q), fill: shade(base, (col.flat ? 0 : lightK(n))), sw, z });
        out.push({ name, Q, z, n });
      }
      return out;
    }
    // a thick bar between two local points (metres): w = thickness in metres; drawn as a quad facing the camera + an ink edge
    function bar(S, cmds, W, a, b, w, col, sw, zb) {
      const A = W(a), B = W(b), PA = pj(S, A), PB = pj(S, B), sA = sAt(A), sB = sAt(B), dx = PB[0] - PA[0], dy = PB[1] - PA[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const hA = (w * UPM * sA) / 2, hB = (w * UPM * sB) / 2, z = (Math.hypot(...A) + Math.hypot(...B)) / 2 + (zb || 0);
      cmds.push({ d: polyD([[PA[0] + nx * hA, PA[1] + ny * hA], [PB[0] + nx * hB, PB[1] + ny * hB], [PB[0] - nx * hB, PB[1] - ny * hB], [PA[0] - nx * hA, PA[1] - ny * hA]]), fill: col, sw, z });
      return z;
    }
    // a line in 3-D (thin: a wire, a rail edge)
    function line3(S, cmds, W, pts, col, w, zb) {
      const P = pts.map((p) => W(p)), Q = P.map((p) => pj(S, p)), z = P.reduce((m, p) => m + Math.hypot(...p), 0) / P.length + (zb || 0);
      cmds.push({ d: "M" + Q.map((p) => f1(p[0]) + "," + f1(p[1])).join(" L"), fill: "none", stroke: col, sw: w, z });
      return z;
    }
    // dust puffs (a dry grey puff) — pooled circles, a pure function of t. P = { t, x, y, r, dur?, seed?, color? }
    function puffs(E, G, list, t, key) {
      key = key || "D"; const Lp = E[key] || (E[key] = []), live = [];
      for (const P of list) { const a = t - P.t; if (a < 0 || a > (P.dur ?? 0.7)) continue; live.push([P, a]); }
      const need = live.length * 5;
      while (Lp.length < need) Lp.push(el("circle", { r: 1, fill: "#bdb6a8", stroke: "none", opacity: 0 }, G));
      Lp.forEach((c, i) => {
        const Lv = live[Math.floor(i / 5)]; if (!Lv) { c.setAttribute("opacity", 0); return; }
        const [P, a] = Lv, j = i % 5, u = a / (P.dur ?? 0.7), an = (j / 5) * 6.283 + (P.seed || 0), r = (P.r || 8) * (0.5 + 0.9 * Math.sqrt(u));
        c.setAttribute("cx", f1(P.x + Math.cos(an) * r * 0.9)); c.setAttribute("cy", f1(P.y + Math.sin(an) * r * 0.5 - u * (P.r || 8) * (P.rise ?? 0.8))); c.setAttribute("r", f1(r * 0.7));
        c.setAttribute("fill", P.color || "#bdb6a8"); c.setAttribute("opacity", f3((P.op ?? 0.75) * (1 - u)));
      });
    }
    const objById = (S, id) => { const ob = S.objs.find((x) => x.o.id === id); return ob ? ob.o : null; };
    const withCur = (S, fn) => { const pc = CUR; CUR = S; try { return fn(); } finally { CUR = pc; } };
    // make an object sort with the actors (z = o._z), once
    const sortWith = (S, o, E) => { if (!S || E._srt37) return; E._srt37 = true; const ob = S.objs.find((x) => x.o === o); if (ob && !ob.sortable) { ob.sortable = true; if (ob.g.parentNode) try { ob.g.parentNode.removeChild(ob.g); } catch (e) { /* */ } } };
    const guard = (k) => { if (OBJ[k]) throw new Error("H2 stage: E037 pass A object name taken: " + k); };
    // events for foley (read by pipeline/h2/foley.mjs through H2Stage.E037A.events)
    const EV = [];
    const keys = (...k) => ["type", "id", "at", "until", "on", "front", "layer", "z", "hud", "fgOff", "seed", ...k];
    return { keys, hid, f1, f2, f3, sm, kv, kvL, win, shade, mix, hex2, UPM, F, CX, hz, g3, pj, sAt, frame, vsub, vadd, vmul, vdot, vcross, vnorm, polyD, pool, box, bar, line3, puffs, objById, withCur, sortWith, guard, lightK, EV };
  })();
