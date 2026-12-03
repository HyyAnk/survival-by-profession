
  // ================================================================ WRITING + SIGNS (2026-11-23, text pass — new types / keys only, no motion level)
  // Rig side: src/rig/99c_writing.js (poses write_desk / write_sit_desk / write_low / write_wall / hold_sign / hold_sign_high).
  // Guide: pipeline/h2/guide/writing-text.md.
  //  · OBJ writing — hand writing laid on a surface (whiteboard, blackboard, wall, door, page on a desk, cardboard, dusty window …),
  //    stroke by stroke in a SINGLE-STROKE hand font drawn by code (no font file: the same in Node, in preview and on any render PC),
  //    wrapped + fitted to the surface, in its perspective (`quad` = 4 corners → a homography); tools pen / pencil / marker / chalk /
  //    brush / spray / finger / scratch drawn at the tip; `writer` = the actor whose hand holds the tool (grip steps added at mount, the
  //    prop in that hand hidden while it writes, side steps along a long board); `marks` underline / strike / scribble / circle / box /
  //    tick / cross / arrow on a line or a word; `erase` (a duster wipe that leaves a ghost, chalk dust). `gripPt` = the tool's grip.
  //  · OBJ sign — a card / cardboard sign held in both hands (chest / high / face / low), raised, turned round to the camera; drawn in
  //    stage space, so its words never read backwards whichever way the holder faces.
  //  · OBJ word `quad` — the one-line `word` laid in perspective (drawn by wall_paint's per-letter layout).
  {
    const WR_INK = "#141414";
    const w1 = (v) => (Math.round(v * 10) / 10).toString(), w2 = (v) => (Math.round(v * 100) / 100).toString(), wP = (p) => `${w1(p[0])},${w1(p[1])}`;
    const hidW = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };

    // ---------------------------------------------------------------- the single-stroke hand font
    // glyph space: y down, 0 = cap top, 1 = baseline; x from 0 to the glyph width w. A stroke = one pen-down polyline.
    const WA = (cx, cy, rx, ry, a0, a1, n) => { n = n || Math.max(4, Math.round(Math.abs(a1 - a0) / 14)); const P = []; for (let i = 0; i <= n; i++) { const a = (a0 + ((a1 - a0) * i) / n) * D2R; P.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return P; };
    const WS = (...it) => { const P = []; for (const x of it) { if (typeof x[0] === "number") P.push(x); else P.push(...x); } return P; };
    const GL = {};
    const gl = (chs, w, ...s) => { for (const c of chs) GL[c] = { w, s }; };
    const DOT = (x, y) => WS([x - 0.012, y - 0.04], [x + 0.012, y]);
    gl("A", 0.68, WS([0, 1], [0.34, 0], [0.68, 1]), WS([0.12, 0.64], [0.56, 0.64]));
    gl("B", 0.58, WS([0, 1], [0, 0]), WS([0, 0], [0.32, 0], WA(0.32, 0.25, 0.22, 0.25, -90, 90), [0.06, 0.5], [0.36, 0.5], WA(0.36, 0.75, 0.24, 0.25, -90, 90), [0, 1]));
    gl("C", 0.64, WS(WA(0.37, 0.5, 0.36, 0.5, -40, -320)));
    gl("D", 0.62, WS([0, 0], [0, 1]), WS([0, 0], [0.24, 0], WA(0.24, 0.5, 0.38, 0.5, -90, 90), [0, 1]));
    gl("E", 0.54, WS([0.54, 0], [0, 0], [0, 1], [0.54, 1]), WS([0, 0.5], [0.42, 0.5]));
    gl("F", 0.52, WS([0.52, 0], [0, 0], [0, 1]), WS([0, 0.5], [0.4, 0.5]));
    gl("G", 0.68, WS(WA(0.37, 0.5, 0.36, 0.5, -40, -345), [0.72, 0.54], [0.42, 0.54]));
    gl("H", 0.6, WS([0, 0], [0, 1]), WS([0.6, 0], [0.6, 1]), WS([0, 0.5], [0.6, 0.5]));
    gl("I", 0.3, WS([0.15, 0], [0.15, 1]), WS([0, 0], [0.3, 0]), WS([0, 1], [0.3, 1]));
    gl("J", 0.5, WS([0.5, 0], [0.5, 0.7], WA(0.27, 0.7, 0.23, 0.3, 0, 180)));
    gl("K", 0.58, WS([0, 0], [0, 1]), WS([0.56, 0], [0, 0.62]), WS([0.17, 0.48], [0.58, 1]));
    gl("L", 0.48, WS([0, 0], [0, 1], [0.48, 1]));
    gl("M", 0.78, WS([0, 1], [0, 0], [0.39, 0.64], [0.78, 0], [0.78, 1]));
    gl("N", 0.62, WS([0, 1], [0, 0], [0.62, 1], [0.62, 0]));
    gl("O", 0.72, WS(WA(0.36, 0.5, 0.36, 0.5, -90, -450)));
    gl("P", 0.56, WS([0, 1], [0, 0], [0.3, 0], WA(0.3, 0.26, 0.26, 0.26, -90, 90), [0, 0.52]));
    gl("Q", 0.72, WS(WA(0.36, 0.5, 0.36, 0.5, -90, -450)), WS([0.44, 0.68], [0.76, 1.06]));
    gl("R", 0.58, WS([0, 1], [0, 0], [0.3, 0], WA(0.3, 0.26, 0.26, 0.26, -90, 90), [0, 0.52]), WS([0.22, 0.52], [0.58, 1]));
    gl("S", 0.56, WS(WA(0.29, 0.26, 0.27, 0.26, -25, -270), WA(0.29, 0.76, 0.28, 0.24, -90, 155)));
    gl("T", 0.6, WS([0, 0], [0.6, 0]), WS([0.3, 0], [0.3, 1]));
    gl("U", 0.6, WS([0, 0], [0, 0.68], WA(0.3, 0.68, 0.3, 0.32, 180, 0), [0.6, 0]));
    gl("V", 0.64, WS([0, 0], [0.32, 1], [0.64, 0]));
    gl("W", 0.9, WS([0, 0], [0.22, 1], [0.45, 0.36], [0.68, 1], [0.9, 0]));
    gl("X", 0.6, WS([0, 0], [0.6, 1]), WS([0.6, 0], [0, 1]));
    gl("Y", 0.62, WS([0, 0], [0.31, 0.52], [0.62, 0]), WS([0.31, 0.52], [0.31, 1]));
    gl("Z", 0.58, WS([0, 0], [0.58, 0], [0, 1], [0.58, 1]));
    gl("0", 0.54, WS(WA(0.27, 0.5, 0.27, 0.5, -90, -450)));
    gl("1", 0.42, WS([0.04, 0.2], [0.22, 0], [0.22, 1]), WS([0.02, 1], [0.42, 1]));
    gl("2", 0.56, WS(WA(0.27, 0.28, 0.26, 0.28, -165, 30), [0, 1], [0.56, 1]));
    gl("3", 0.54, WS(WA(0.26, 0.25, 0.25, 0.25, -155, 90), WA(0.26, 0.75, 0.28, 0.25, -90, 155)));
    gl("4", 0.6, WS([0.46, 1], [0.46, 0], [0, 0.7], [0.6, 0.7]));
    gl("5", 0.56, WS([0.52, 0], [0.09, 0], [0.05, 0.45], WA(0.27, 0.7, 0.29, 0.3, -125, 150)));
    gl("6", 0.56, WS([0.5, 0.02], [0.3, 0.1], [0.12, 0.3], [0.02, 0.6], WA(0.28, 0.72, 0.27, 0.28, 190, 550)));
    gl("7", 0.56, WS([0, 0], [0.56, 0], [0.2, 1]));
    gl("8", 0.54, WS(WA(0.27, 0.25, 0.22, 0.25, 90, 450)), WS(WA(0.27, 0.74, 0.27, 0.26, -90, 270)));
    gl("9", 0.56, WS(WA(0.28, 0.3, 0.27, 0.3, 0, 360), [0.55, 0.62], [0.46, 0.84], [0.3, 1]));
    gl(".", 0.16, DOT(0.08, 1));
    gl(",", 0.16, WS([0.1, 0.9], [0.05, 1.12]));
    gl("!", 0.16, WS([0.08, 0], [0.08, 0.68]), DOT(0.08, 1));
    gl("?", 0.5, WS(WA(0.25, 0.25, 0.24, 0.25, -165, 70), [0.27, 0.62], [0.27, 0.72]), DOT(0.27, 1));
    gl("'’", 0.12, WS([0.06, 0], [0.05, 0.24]));
    gl("\"“”", 0.24, WS([0.06, 0], [0.05, 0.24]), WS([0.18, 0], [0.17, 0.24]));
    gl("-–", 0.4, WS([0.04, 0.55], [0.36, 0.55]));
    gl("—", 0.7, WS([0.04, 0.55], [0.66, 0.55]));
    gl(":", 0.16, DOT(0.08, 0.42), DOT(0.08, 1));
    gl(";", 0.16, DOT(0.08, 0.42), WS([0.1, 0.9], [0.05, 1.12]));
    gl("/", 0.44, WS([0.44, 0], [0, 1]));
    gl("+", 0.5, WS([0.25, 0.3], [0.25, 0.8]), WS([0, 0.55], [0.5, 0.55]));
    gl("=", 0.5, WS([0, 0.42], [0.5, 0.42]), WS([0, 0.68], [0.5, 0.68]));
    gl("(", 0.26, WS(WA(0.36, 0.5, 0.32, 0.58, -120, -240)));
    gl(")", 0.26, WS(WA(-0.1, 0.5, 0.32, 0.58, -60, 60)));
    gl("#", 0.6, WS([0.2, 0], [0.12, 1]), WS([0.46, 0], [0.38, 1]), WS([0, 0.33], [0.6, 0.33]), WS([0, 0.67], [0.6, 0.67]));
    gl("%", 0.6, WS([0.6, 0], [0, 1]), WS(WA(0.12, 0.15, 0.11, 0.15, -90, -450)), WS(WA(0.48, 0.85, 0.11, 0.15, -90, -450)));
    gl("*", 0.4, WS([0.2, 0.08], [0.2, 0.5]), WS([0.02, 0.18], [0.38, 0.4]), WS([0.38, 0.18], [0.02, 0.4]));
    gl("°", 0.24, WS(WA(0.12, 0.14, 0.1, 0.13, -90, -450)));
    gl("$", 0.54, WS(WA(0.27, 0.3, 0.24, 0.2, -25, -270), WA(0.27, 0.7, 0.25, 0.2, -90, 155)), WS([0.27, -0.06], [0.27, 1.06]));
    gl("&", 0.62, WS([0.62, 1], [0.14, 0.42], WA(0.24, 0.2, 0.14, 0.2, 140, -150), [0.36, 0.38], [0.04, 0.68], WA(0.24, 0.78, 0.2, 0.22, 180, 60), [0.6, 0.55]));
    gl("→", 0.7, WS([0, 0.55], [0.7, 0.55]), WS([0.5, 0.38], [0.7, 0.55], [0.5, 0.72]));
    gl("←", 0.7, WS([0.7, 0.55], [0, 0.55]), WS([0.2, 0.38], [0, 0.55], [0.2, 0.72]));
    gl("↑", 0.4, WS([0.2, 1], [0.2, 0]), WS([0.03, 0.2], [0.2, 0], [0.37, 0.2]));
    gl("↓", 0.4, WS([0.2, 0], [0.2, 1]), WS([0.03, 0.8], [0.2, 1], [0.37, 0.8]));
    gl("×", 0.44, WS([0, 0.32], [0.44, 0.82]), WS([0.44, 0.32], [0, 0.82]));
    gl("✓", 0.6, WS([0, 0.6], [0.2, 0.86], [0.6, 0.18]));
    const ADV = 0.22, SPACE = 0.36, SC_X = 0.86, SC_Y = 0.74; // tracking, space, small caps (lower case) width / height
    const lowerOf = (c) => c !== c.toUpperCase() && GL[c.toUpperCase()] != null;
    const glyphOf = (c) => GL[c] || GL[c.toUpperCase()] || null;
    const advOf = (c) => { if (c === " ") return SPACE; const g = glyphOf(c); if (!g) return SPACE * 0.8; return g.w * (lowerOf(c) ? SC_X : 1) + ADV; };
    const wordW = (s) => [...s].reduce((a, c) => a + advOf(c), 0) - ADV;

    // ---------------------------------------------------------------- surfaces, tools
    // presets by `surface`: tool, ink, layout defaults
    const SURF = {
      whiteboard: { tool: "marker", ink: "#1b2a4a", align: "left", valign: "top" },
      blackboard: { tool: "chalk", ink: "#f1efe6", align: "left", valign: "top" },
      paper: { tool: "pen", ink: "#1f3d7a", align: "left", valign: "top", bg: "#f6f1e2", ruled: true, shadow: true },
      notebook: { tool: "pen", ink: "#1f3d7a", align: "left", valign: "top", bg: "#f3eedf", ruled: true, margin: true, shadow: true },
      card: { tool: "marker", ink: "#141414", align: "center", valign: "middle", bg: "#fbfaf4", shadow: true },
      cardboard: { tool: "marker", ink: "#141414", align: "center", valign: "middle", bg: "#c9a46e", shadow: true },
      wall: { tool: "brush", ink: "#c8322b", align: "center", valign: "middle" },
      door: { tool: "chalk", ink: "#f4f1e8", align: "center", valign: "middle" },
      window: { tool: "finger", ink: "#eef4f6", align: "center", valign: "middle" },
      ground: { tool: "brush", ink: "#f1ede2", align: "center", valign: "middle" },
    };
    // tools: width (× letter height), slant (deg), default ink, length (figure units), grip (fraction of the length from the tip),
    // writing speed (letters / s), tool tilt from the surface (deg)
    const TOOL = {
      pen: { w: 0.075, slant: 8, ink: "#1f3d7a", L: 7, grip: 0.36, cps: 7 },
      pencil: { w: 0.07, slant: 8, ink: "#55575b", L: 8, grip: 0.38, cps: 7 },
      marker: { w: 0.11, slant: 4, ink: "#141414", L: 7.6, grip: 0.62, cps: 6 },
      chalk: { w: 0.115, slant: 4, ink: "#f1efe6", L: 4.2, grip: 0.72, cps: 6 },
      brush: { w: 0.16, slant: 0, ink: "#c8322b", L: 12, grip: 0.7, cps: 3 },
      spray: { w: 0.15, slant: 0, ink: "#c8322b", L: 12, grip: 0.72, cps: 4 },
      finger: { w: 0.13, slant: 2, ink: "#eef4f6", L: 2, grip: 0.5, cps: 4 },
      scratch: { w: 0.05, slant: 6, ink: "#f4efe2", L: 6, grip: 0.7, cps: 4 },
      paint_stick: { w: 0.15, slant: 0, ink: "#f4f3ee", L: 8, grip: 0.6, cps: 3.5 }, // H2-E043 pass A: a solid paint marker (white crosses on doors)
    };
    const toolOf = (o) => (TOOL[o.tool] ? o.tool : (SURF[o.surface] || {}).tool || "marker");
    const optOf = (o, k, d) => (o[k] !== undefined ? o[k] : (SURF[o.surface] || {})[k] !== undefined ? SURF[o.surface][k] : d);

    // ---------------------------------------------------------------- the surface: quad → homography
    function quadOf(o) {
      if (Array.isArray(o.quad) && o.quad.length === 4) return o.quad.map((p) => [+p[0], +p[1]]);
      const w = o.w ?? 400, h = o.h ?? 260, cx = o.x ?? 960, cy = o.y ?? 540, r = (o.rot || 0) * D2R, fl = clamp(o.flat ?? 0, 0, 0.9);
      const tw = 1 - 0.22 * fl, hh = h * (1 - 0.55 * fl); // flat: the sheet lies on a desk — the far edge shrinks, the height foreshortens
      const L = [[-w * tw / 2, -hh / 2], [w * tw / 2, -hh / 2], [w / 2, hh / 2], [-w / 2, hh / 2]];
      return L.map(([x, y]) => [cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
    }
    function homog(Q) { // unit square (0,0) (1,0) (1,1) (0,1) → Q[0] Q[1] Q[2] Q[3] (Heckbert)
      const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = Q, dx3 = x0 - x1 + x2 - x3, dy3 = y0 - y1 + y2 - y3;
      if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) return [x1 - x0, x3 - x0, x0, y1 - y0, y3 - y0, y0, 0, 0];
      const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, det = dx1 * dy2 - dx2 * dy1 || 1e-9;
      const g = (dx3 * dy2 - dx2 * dy3) / det, h = (dx1 * dy3 - dx3 * dy1) / det;
      return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
    }
    const hmap = (M, s, t) => { const w = M[6] * s + M[7] * t + 1; return [(M[0] * s + M[1] * t + M[2]) / w, (M[3] * s + M[4] * t + M[5]) / w]; };
    const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    function surfOf(o) {
      const Q = quadOf(o), W = (dist(Q[0], Q[1]) + dist(Q[3], Q[2])) / 2, Hh = (dist(Q[0], Q[3]) + dist(Q[1], Q[2])) / 2, M = homog(Q);
      return { Q, W, Hh, M, map: (u, v) => hmap(M, u / W, v / Hh) };
    }
    const polyLen = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += dist(P[i - 1], P[i]); return L; };
    const dOf = (P) => "M" + P.map(wP).join("L");
    function alongP(P, cum, s) { // the point at length s along a polyline (cum = cumulative lengths)
      if (s <= 0) return P[0]; const n = P.length - 1; if (s >= cum[n]) return P[n];
      let i = 1; while (i < n && cum[i] < s) i++; const k = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)];
    }
    const cumOf = (P) => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + dist(P[i - 1], P[i])); return c; };

    // ---------------------------------------------------------------- layout: wrap + fit + glyph strokes in surface space
    function wrapLines(text, maxW) { // maxW in letter-height units
      const out = [];
      for (const para of String(text).split("\n")) {
        const words = para.split(/ +/).filter((w, i, a) => w !== "" || a.length === 1);
        let cur = "";
        for (const w of words) {
          const cand = cur ? cur + " " + w : w;
          if (!cur || wordW(cand) <= maxW) cur = cand; else { out.push(cur); cur = w; }
        }
        out.push(cur);
      }
      return out;
    }
    function layout(o, SF, key) {
      const tool = toolOf(o), T = TOOL[tool], W = SF.W, Hh = SF.Hh;
      const pad = (o.pad ?? 0.08) * Math.min(W, Hh), lead = o.lead ?? 1.55, aW = W - 2 * pad, aH = Hh - 2 * pad;
      const text = String(o.text ?? "");
      let size = o.size, lines;
      if (size) lines = wrapLines(text, aW / size);
      else {
        size = Math.max(4, o.maxSize ?? aH * 0.34);
        for (let k = 0; k < 80; k++) { lines = wrapLines(text, aW / size); const wMax = Math.max(0, ...lines.map(wordW)); if (wMax * size <= aW + 0.5 && ((lines.length - 1) * lead + 1) * size <= aH + 0.5) break; size *= 0.95; }
      }
      const align = optOf(o, "align", "center"), valign = optOf(o, "valign", "middle");
      const blockH = ((lines.length - 1) * lead + 1) * size;
      const top = valign === "top" ? pad : valign === "bottom" ? Hh - pad - blockH : (Hh - blockH) / 2;
      const r = rng(hash("wr" + key + text)), tanS = Math.tan((o.slant ?? T.slant) * D2R), jit = o.jitter ?? 1;
      const strokes = [], words = [], lineBoxes = [];
      lines.forEach((ln, li) => {
        const lw = wordW(ln) * size, base = top + size + li * lead * size;
        let u = align === "left" ? pad : align === "right" ? W - pad - lw : (W - lw) / 2;
        const lb = { u0: u, u1: u + lw, v0: base - size, v1: base, li, words: [] };
        let wcur = null;
        [...ln].forEach((c, ci) => {
          if (c === " ") { if (wcur) { lb.words.push(wcur); words.push(wcur); wcur = null; } u += SPACE * size; return; }
          const g = glyphOf(c), lo = lowerOf(c), fx = lo ? SC_X : 1, fy = lo ? SC_Y : 1;
          if (!wcur) wcur = { text: "", u0: u, u1: u, v0: base - size, v1: base, li, i0: strokes.length };
          if (!g) { u += advOf(c) * size; wcur.u1 = u; wcur.text += c; return; }
          const dy = (r() - 0.5) * 0.06 * jit, rot = (r() - 0.5) * 5 * jit * D2R, sc = 1 + (r() - 0.5) * 0.08 * jit, cr = Math.cos(rot), sr = Math.sin(rot), gw = g.w * fx;
          g.s.forEach((sP, si) => {
            const P = sP.map(([gx, gy]) => {
              let px = (gx * fx - gw / 2) * sc, py = (gy - 1) * fy * sc;
              px += -py * tanS;
              const qx = px * cr - py * sr, qy = px * sr + py * cr;
              return [u + (gw / 2 + qx + (r() - 0.5) * 0.014 * jit) * size, base + (qy + dy + (r() - 0.5) * 0.014 * jit) * size];
            });
            strokes.push({ P, ci, li, first: si === 0, wordStart: si === 0 && wcur.text === "" });
          });
          u += advOf(c) * size; wcur.u1 = u - ADV * size; wcur.text += c;
        });
        if (wcur) { lb.words.push(wcur); words.push(wcur); }
        lineBoxes.push(lb);
      });
      return { strokes, words, lines: lineBoxes, size, pad, tool, T, nChars: [...text.replace(/\s/g, "")].length };
    }

    // ---------------------------------------------------------------- marks in surface space (on a line / a word / the whole text)
    function markBox(Lay, m) {
      let B = null;
      const add = (b) => { B = B ? { u0: Math.min(B.u0, b.u0), u1: Math.max(B.u1, b.u1), v0: Math.min(B.v0, b.v0), v1: Math.max(B.v1, b.v1) } : { ...b }; };
      if (m.word != null) { const want = String(m.word).toUpperCase(), hits = Lay.words.filter((w) => w.text.toUpperCase().replace(/[^\w]/g, "") === want.replace(/[^\w]/g, "")); const w = hits[m.n ?? 0] || Lay.words.find((x) => x.text.toUpperCase().includes(want)); if (w) add(w); }
      else if (m.line != null) { const lb = Lay.lines[m.line]; if (lb) add(lb); }
      else if (Array.isArray(m.box)) add({ u0: m.box[0], v0: m.box[1], u1: m.box[2], v1: m.box[3] });
      else for (const lb of Lay.lines) add(lb);
      return B;
    }
    function markStrokes(Lay, m, r) {
      const B = markBox(Lay, m); if (!B && m.kind !== "arrow") return [];
      const s = Lay.size, k = m.kind || "underline";
      const wav = (a, b, n, amp) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n; P.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * 9 + r() * 6) * amp * s]); } return P; };
      if (k === "underline") return [wav([B.u0 - 0.08 * s, B.v1 + 0.2 * s], [B.u1 + 0.1 * s, B.v1 + 0.16 * s], 10, 0.025)].concat(m.double ? [wav([B.u0, B.v1 + 0.36 * s], [B.u1 + 0.06 * s, B.v1 + 0.33 * s], 10, 0.02)] : []);
      if (k === "strike") return [wav([B.u0 - 0.1 * s, B.v1 - 0.42 * s], [B.u1 + 0.1 * s, B.v1 - 0.5 * s], 8, 0.02)];
      if (k === "scribble") { const P = [], n = Math.max(4, Math.round((B.u1 - B.u0) / (0.22 * s))); for (let i = 0; i <= n; i++) P.push([lerp(B.u0 - 0.05 * s, B.u1 + 0.05 * s, i / n), i % 2 ? B.v0 + 0.1 * s : B.v1 - 0.05 * s]); return [P]; }
      if (k === "cross") return [[[B.u0 - 0.1 * s, B.v0 - 0.1 * s], [B.u1 + 0.1 * s, B.v1 + 0.1 * s]], [[B.u1 + 0.1 * s, B.v0 - 0.1 * s], [B.u0 - 0.1 * s, B.v1 + 0.1 * s]]];
      if (k === "circle") { const cx = (B.u0 + B.u1) / 2, cy = (B.v0 + B.v1) / 2, rx = (B.u1 - B.u0) / 2 + 0.35 * s, ry = (B.v1 - B.v0) / 2 + 0.35 * s, P = []; for (let i = 0; i <= 30; i++) { const a = (-150 + i * (392 / 30)) * D2R, wob = 1 + (r() - 0.5) * 0.05; P.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]); } return [P]; }
      if (k === "box") { const a = 0.22 * s; return [[[B.u0 - a, B.v0 - a], [B.u1 + a, B.v0 - a * 0.8], [B.u1 + a * 0.9, B.v1 + a], [B.u0 - a * 0.9, B.v1 + a * 0.9], [B.u0 - a, B.v0 - a * 0.6]]]; }
      if (k === "tick") { const x = B.u1 + 0.35 * s, y = B.v1; return [[[x, y - 0.4 * s], [x + 0.22 * s, y - 0.1 * s], [x + 0.7 * s, y - 0.95 * s]]]; }
      if (k === "arrow") {
        const fr = m.from || (B ? null : [0.1, 0.5]), to = m.to;
        const a = fr ? [fr[0] * Lay.W, fr[1] * Lay.H] : [B.u0 - 1.6 * s, (B.v0 + B.v1) / 2], b = to ? [to[0] * Lay.W, to[1] * Lay.H] : B ? [B.u0 - 0.25 * s, (B.v0 + B.v1) / 2] : [0.9 * Lay.W, 0.5 * Lay.H];
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hl = 0.38 * s;
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.12 * s];
        return [[a, mid, b], [[b[0] - hl * Math.cos(ang - 0.5), b[1] - hl * Math.sin(ang - 0.5)], b, [b[0] - hl * Math.cos(ang + 0.5), b[1] - hl * Math.sin(ang + 0.5)]]];
      }
      return [];
    }

    // ---------------------------------------------------------------- the timeline: strokes, pen-up hops, windows (pure function of t)
    function buildTimeline(o, SF, Lay) {
      const s = Lay.size, T = Lay.T, ST = [], items = [], windows = [];
      const mapP = (P) => P.map(([u, v]) => SF.map(u, v));
      const kAt = (p) => (dist(SF.map(p[0], p[1]), SF.map(p[0] + 1, p[1])) + dist(SF.map(p[0], p[1]), SF.map(p[0], p[1] + 1))) / 2; // px per surface px there
      const push = (P, kind, extra) => { const SP = mapP(P), cum = cumOf(SP); const st = { P: SP, cum, len: cum[cum.length - 1], k: kAt(P[Math.floor(P.length / 2)]), kind, local: P, ...extra }; ST.push(st); return st; };
      // the text
      const W0 = o.write === false || o.done ? null : Array.isArray(o.write) ? o.write : null;
      const w0 = W0 ? W0[0] : typeof o.write === "number" ? o.write : o.at ?? 0;
      const cps = o.cps ?? T.cps, D = W0 ? Math.max(0.05, W0[1] - W0[0]) : o.dur ?? Math.max(0.6, Lay.nChars / cps);
      const txt = Lay.strokes.map((g) => push(g.P, "text", { g }));
      const sched = (list, a, b, gapOf) => { // spread pen-down strokes + pen-up hops over [a, b] by length
        const cost = [], hop = [];
        list.forEach((st, i) => { cost.push(st.local ? polyLen(st.local) / s + 0.18 : 1); hop.push(i ? gapOf(list[i - 1], st) : 0); });
        const C = cost.reduce((x, y) => x + y, 0) + hop.reduce((x, y) => x + y, 0) || 1, k = (b - a) / C; let t = a;
        list.forEach((st, i) => { if (i) { const h = hop[i] * k; items.push({ kind: "hop", from: list[i - 1].P[list[i - 1].P.length - 1], to: st.P[0], t0: t, t1: t + h }); t += h; } st.t0 = t; st.t1 = t + cost[i] * k; items.push({ kind: "draw", st, t0: st.t0, t1: st.t1 }); t = st.t1; });
      };
      if (o.write === false || o.done) txt.forEach((st) => { st.t0 = st.t1 = -1e9; });
      else if (txt.length) {
        sched(txt, w0, w0 + D, (p, q) => dist(p.local[p.local.length - 1], q.local[0]) / s * 0.1 + 0.06 + (q.g.li !== p.g.li ? 0.5 : q.g.wordStart ? 0.22 : 0));
        windows.push([w0, w0 + D, "write"]);
      }
      // marks: each in its own window, in the same tool and ink unless it says otherwise
      const rm = rng(hash("wrm" + (o.text || "")));
      (o.marks || []).forEach((m, mi) => {
        const L = markStrokes({ ...Lay, W: SF.W, H: SF.Hh }, m, rm); if (!L.length) return;
        const list = L.map((P) => push(P, "mark", { m, mi })), a = m.at ?? w0 + D + 0.4 + mi * 0.8, b = a + (m.dur ?? 0.3 + 0.25 * L.length);
        if (m.at === "done" || m.done) { list.forEach((st) => { st.t0 = st.t1 = -1e9; }); return; }
        sched(list, a, b, (p, q) => dist(p.local[p.local.length - 1], q.local[0]) / s * 0.1 + 0.08);
        windows.push([a, b, "mark"]);
      });
      // erase: a zig-zag wipe over the written area
      let E = null;
      if (o.erase) {
        const er = o.erase === true ? {} : o.erase, ea = er.at ?? w0 + D + 1, ed = er.dur ?? 1.2;
        const all = []; for (const st of ST) all.push(...st.local);
        const u0 = Math.min(...all.map((p) => p[0])) - 0.3 * s, u1 = Math.max(...all.map((p) => p[0])) + 0.3 * s, v0 = Math.min(...all.map((p) => p[1])) - 0.12 * s, v1 = Math.max(...all.map((p) => p[1])) + 0.12 * s;
        // up-and-down wipes stepping along the words (the hand keeps within reach while the writer steps along, like writing)
        const rowH = er.row ?? 1.0 * s, cols = Math.max(1, Math.ceil((u1 - u0) / rowH)), Z = [], ltr = (er.dir || "right") !== "left";
        for (let i = 0; i < cols; i++) { const u = ltr ? u0 + rowH * (i + 0.5) : u1 - rowH * (i + 0.5), up = i % 2; Z.push([u - 0.15 * rowH, up ? v1 : v0], [u + 0.15 * rowH, up ? v0 : v1]); }
        const P = Z.map(([u, v]) => SF.map(u, v)), cum = cumOf(P);
        E = { P, cum, len: cum[cum.length - 1], t0: ea, t1: ea + ed, rowPx: rowH * kAt([(u0 + u1) / 2, (v0 + v1) / 2]) * 1.15, ghost: er.ghost ?? (Lay.tool === "chalk" ? 0.1 : 0.04), tool: er.tool || "duster" };
        windows.push([ea, ea + ed, "erase"]);
        items.push({ kind: "erase", t0: ea, t1: ea + ed });
      }
      items.sort((a, b) => a.t0 - b.t0);
      return { ST, items, windows: windows.sort((a, b) => a[0] - b[0]), E, w0, D };
    }
    // the tool tip at t: { p (stage px), lift 0..1, mode "write" | "erase" | null (outside every window) }
    function tipAt(L, t) {
      const it = L.TL.items; if (!it.length) return { p: [L.SF.Q[0][0], L.SF.Q[0][1]], lift: 1, mode: null };
      const endOf = (x) => (x.kind === "draw" ? x.st.P[x.st.P.length - 1] : x.kind === "hop" ? x.to : alongP(L.TL.E.P, L.TL.E.cum, L.TL.E.len));
      const startOf = (x) => (x.kind === "draw" ? x.st.P[0] : x.kind === "hop" ? x.from : L.TL.E.P[0]);
      if (t < it[0].t0) return { p: startOf(it[0]), lift: 1, mode: it[0].kind === "erase" ? "erase" : "write" };
      for (let i = 0; i < it.length; i++) {
        const x = it[i];
        if (t >= x.t0 && t <= x.t1) {
          const u = clamp((t - x.t0) / Math.max(1e-6, x.t1 - x.t0), 0, 1);
          if (x.kind === "draw") return { p: alongP(x.st.P, x.st.cum, x.st.len * u), lift: 0, mode: "write" };
          if (x.kind === "hop") { const e = smooth(u); return { p: [lerp(x.from[0], x.to[0], e), lerp(x.from[1], x.to[1], e)], lift: Math.min(1, 0.35 + dist(x.from, x.to) / (L.Lay.size * 4)) * Math.sin(Math.PI * u), mode: "write" }; }
          return { p: alongP(L.TL.E.P, L.TL.E.cum, L.TL.E.len * u), lift: 0, mode: "erase" };
        }
        const nx = it[i + 1];
        if (nx && t > x.t1 && t < nx.t0) { const a = endOf(x), b = startOf(nx), u = smooth((t - x.t1) / (nx.t0 - x.t1)), gap = nx.t0 - x.t1; return { p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], lift: gap > 0.3 ? 1 : Math.sin(Math.PI * u), mode: nx.kind === "erase" ? "erase" : "write" }; }
      }
      const last = it[it.length - 1];
      return { p: endOf(last), lift: smooth(clamp((t - last.t1) / 0.18, 0, 1)), mode: last.kind === "erase" ? "erase" : "write" };
    }
    // the tool's direction (unit vector from the tip toward the hand) and its grip point
    function toolDir(L) { const a = (L.o.toolAngle ?? ((L.o.flat ?? 0) > 0.3 ? 68 : 50)) * D2R; return [L.side * Math.cos(a), -Math.sin(a)]; }
    function gripAt(L, t) {
      const q = tipAt(L, t), d = toolDir(L), hs = L.hs || 1;
      const T = q.mode === "erase" ? { L: 0, grip: 0 } : L.Lay.T, lift = q.lift * 2.4 * hs;
      if (q.mode === "erase") return { ...q, tipD: q.p, grip: [q.p[0] + d[0] * 1.6 * hs, q.p[1] - 1.2 * hs] };
      const tipD = [q.p[0] + d[0] * lift, q.p[1] + d[1] * lift];
      return { ...q, tipD, grip: [tipD[0] + d[0] * T.L * T.grip * hs, tipD[1] + d[1] * T.L * T.grip * hs] };
    }

    // ---------------------------------------------------------------- drawing the tools (tip at 0, along +x, figure units)
    function drawTool(g, tool, ink) {
      const P = (d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: WR_INK, "stroke-width": w ?? 0.35, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
      if (tool === "marker") { P("M0,0 L1.3,-0.45 L1.3,0.45 Z", ink, 0.25); P("M1.3,-0.7 L7.6,-0.7 L7.6,0.7 L1.3,0.7 Z", "#22252a"); P("M5.6,-0.78 L7.7,-0.78 L7.7,0.78 L5.6,0.78 Z", ink); }
      else if (tool === "chalk") P("M0,-0.45 L4.2,-0.5 L4.2,0.5 L0,0.45 Z", ink);
      else if (tool === "pen") { P("M0,0 L1.1,-0.3 L1.1,0.3 Z", "#3a3c42", 0.2); P("M1.1,-0.36 L7,-0.36 L7,0.36 L1.1,0.36 Z", "#2a2d33", 0.25); P("M4.6,-0.4 L4.6,-0.75 L6.6,-0.75", null, 0.2); }
      else if (tool === "pencil") { P("M0,0 L1.5,-0.45 L1.5,0.45 Z", "#e9d2a6", 0.2); P("M0,0 L0.5,-0.15 L0.5,0.15 Z", "#3c3c3a", 0.1); P("M1.5,-0.45 L7,-0.45 L7,0.45 L1.5,0.45 Z", "#e7b33a", 0.25); P("M7,-0.45 L8,-0.45 L8,0.45 L7,0.45 Z", "#e48a9a", 0.25); }
      else if (tool === "brush") { P("M0,0 C0.6,-0.5 1.6,-0.7 2.2,-0.6 L2.2,0.6 C1.6,0.7 0.6,0.5 0,0 Z", ink, 0.25); P("M2.2,-0.6 L3.4,-0.55 L3.4,0.55 L2.2,0.6 Z", "#9aa0a6", 0.25); P("M3.4,-0.45 L12,-0.35 L12,0.35 L3.4,0.45 Z", "#8a5a32", 0.3); }
      else if (tool === "spray") { el("path", { d: "M0,0 L5,-1.2 L5,1.2 Z", fill: ink, opacity: 0.18 }, g); P("M5,-0.5 L5.8,-0.5 L5.8,0.5 L5,0.5 Z", "#f4f4f0", 0.2); P("M5.8,-1.6 L12,-1.6 L12,1.6 L5.8,1.6 Z", ink, 0.3); P("M5.8,-1.6 C6.2,-1.9 6.2,1.9 5.8,1.6", null, 0.25); }
      else if (tool === "scratch") { P("M0,0 L3,-0.35 L3,0.35 Z", "#c9ced3", 0.2); P("M3,-0.5 L6,-0.5 L6,0.5 L3,0.5 Z", "#4a3a2a", 0.25); }
      else if (tool === "paint_stick") { P("M0,-0.95 C-0.5,-0.6 -0.5,0.6 0,0.95 L2.2,0.95 L2.2,-0.95 Z", ink, 0.3); P("M2.2,-0.95 L8,-0.95 L8,0.95 L2.2,0.95 Z", "#7d8388", 0.3); P("M3.4,-0.95 L3.4,0.95 M6.6,-0.95 L6.6,0.95", null, 0.2); }
      else if (tool === "duster") { P("M-3.6,-1.6 L3.6,-1.6 L3.6,0.2 L-3.6,0.2 Z", "#8a5a32", 0.3); P("M-3.6,0.2 L3.6,0.2 L3.6,1.3 L-3.6,1.3 Z", "#5a5d62", 0.3); }
      else if (tool === "cloth") P("M-3,-1.4 C-1,-2 1.4,-1.8 3.2,-1 C3.6,0 3,1.2 1,1.5 C-1,1.8 -3,1.2 -3.4,0 Z", "#d8d4c6", 0.3);
    }

    // ---------------------------------------------------------------- OBJ writing
    function makeWriting(g, o, id) {
      const sid = String(id || "w").replace(/[^\w-]/g, ""), SF = surfOf(o), Lay = layout(o, SF, sid), TL = buildTimeline(o, SF, Lay);
      const tool = Lay.tool, ink = o.ink || optOf(o, "ink", null) || Lay.T.ink, s = Lay.size;
      const L = { o, SF, Lay, TL, side: o.side ?? 1, hs: o.s ?? null, ink, tool };
      hidW(o, "_wr", L);
      const E = { G: el("g", {}, g), L };
      const defs = el("defs", {}, E.G);
      // the surface itself (a sheet on a desk, a card): only when it has a colour
      const bg = optOf(o, "bg", null);
      if (bg) {
        const Q = SF.Q, poly = Q.map(wP).join(" ");
        if (optOf(o, "shadow", false)) el("polygon", { points: Q.map((p) => wP([p[0] + 0.012 * SF.W, p[1] + 0.02 * SF.Hh])).join(" "), fill: "#000", opacity: 0.22 }, E.G);
        el("polygon", { points: poly, fill: bg, stroke: WR_INK, "stroke-width": w2(Math.max(1.2, 0.006 * SF.W)), "stroke-linejoin": "round" }, E.G);
        if (optOf(o, "ruled", false)) { let d = ""; const lead = (o.lead ?? 1.55) * s; const v1 = Lay.lines[0] ? Lay.lines[0].v1 : Lay.pad + s; for (let v = v1 - lead * Math.floor((v1 - Lay.pad * 0.6) / lead); v < SF.Hh - 0.3 * s; v += lead) d += `M${wP(SF.map(Lay.pad * 0.5, v + 0.12 * s))}L${wP(SF.map(SF.W - Lay.pad * 0.5, v + 0.12 * s))}`; if (d) el("path", { d, fill: "none", stroke: "#b9c9dc", "stroke-width": w2(Math.max(0.8, s * 0.035)) }, E.G); }
        if (optOf(o, "margin", false)) el("path", { d: `M${wP(SF.map(Lay.pad * 0.7, 0))}L${wP(SF.map(Lay.pad * 0.7, SF.Hh))}`, fill: "none", stroke: "#e39a9a", "stroke-width": w2(Math.max(0.8, s * 0.035)) }, E.G);
      }
      // the ink: one path per stroke, revealed by its dash; chalk = grainy, spray = soft, scratch = a light line + dark lip
      const IG = el("g", { "data-layout-allow-overlap": "" }, E.G); E.IG = IG;
      if (tool === "chalk") { const fid = sid + "wch", F = el("filter", { id: fid, x: "-10%", y: "-30%", width: "120%", height: "160%" }, defs); el("feTurbulence", { type: "fractalNoise", baseFrequency: w2(clamp(30 / Math.max(6, s), 0.3, 1.8)), numOctaves: 2, seed: 5, result: "n" }, F); el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.75", result: "a" }, F); el("feComposite", { in: "SourceGraphic", in2: "a", operator: "in" }, F); IG.setAttribute("filter", `url(#${fid})`); }
      if (tool === "spray") { const fid = sid + "wsp", F = el("filter", { id: fid, x: "-20%", y: "-40%", width: "140%", height: "180%" }, defs); el("feGaussianBlur", { stdDeviation: w2(Math.max(0.6, s * 0.025)) }, F); IG.setAttribute("filter", `url(#${fid})`); }
      const alpha = o.alpha ?? (tool === "finger" ? 0.6 : tool === "pencil" ? 0.85 : 0.94);
      E.paths = TL.ST.map((st) => {
        const mInk = (st.m && st.m.ink) || ink, wpx = Math.max(0.8, (o.width ?? Lay.T.w) * s * st.k * (st.m && st.m.width ? st.m.width : 1)), d = dOf(st.P), dash = `${w1(st.len + 2)} ${w1(st.len + 2)}`;
        const extra = [];
        if (tool === "spray") extra.push(el("path", { d, fill: "none", stroke: mInk, "stroke-width": w2(wpx * 2.4), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.22, "stroke-dasharray": dash, "stroke-dashoffset": w1(st.len + 2) }, IG));
        if (tool === "scratch") extra.push(el("path", { d, fill: "none", stroke: "#2a2622", "stroke-width": w2(wpx * 0.8), "stroke-linecap": "round", transform: `translate(${w2(wpx * 0.5)},${w2(wpx * 0.6)})`, opacity: 0.45, "stroke-dasharray": dash, "stroke-dashoffset": w1(st.len + 2) }, IG));
        const p = el("path", { d, fill: "none", stroke: mInk, "stroke-width": w2(wpx), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: alpha, "stroke-dasharray": dash, "stroke-dashoffset": w1(st.len + 2) }, IG);
        return { p, extra, st };
      });
      // paint drips under some long down-strokes (brush / spray)
      E.drips = [];
      if ((tool === "brush" || tool === "spray") && o.drips !== false) {
        const r = rng(hash("wrd" + sid));
        TL.ST.forEach((st) => { const a = st.P[0], b = st.P[st.P.length - 1], low = a[1] > b[1] ? a : b; if (Math.abs(b[1] - a[1]) > 0.5 * s * st.k && r() < 0.45) { const len = (0.15 + r() * 0.35) * s * st.k, w = Math.max(0.8, Lay.T.w * s * st.k * 0.45); E.drips.push({ st, x: low[0] + (r() - 0.5) * w, y: low[1], len, e: el("path", { d: "M0,0", fill: "none", stroke: ink, "stroke-width": w2(w), "stroke-linecap": "round", opacity: alpha * 0.9 }, IG) }); } });
      }
      // erase: a mask over the ink (white = kept; the wipe path in grey = the ghost left behind)
      if (TL.E) {
        const mid = sid + "wer", Mk = el("mask", { id: mid, maskUnits: "userSpaceOnUse", x: -4000, y: -4000, width: 12000, height: 12000 }, defs);
        el("rect", { x: -4000, y: -4000, width: 12000, height: 12000, fill: "#ffffff" }, Mk);
        const gv = Math.round(clamp(TL.E.ghost, 0, 1) * 255), gc = `rgb(${gv},${gv},${gv})`;
        E.wipe = el("path", { d: dOf(TL.E.P), fill: "none", stroke: gc, "stroke-width": w1(TL.E.rowPx), "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": `${w1(TL.E.len + 2)} ${w1(TL.E.len + 2)}`, "stroke-dashoffset": w1(TL.E.len + 2) }, Mk);
        IG.setAttribute("mask", `url(#${mid})`);
      }
      // chalk dust (writing + erasing)
      E.dust = [];
      if (tool === "chalk" || (TL.E && tool !== "pen" && tool !== "pencil")) {
        const r = rng(hash("wrdust" + sid)), n = tool === "chalk" ? Math.min(26, 6 + Math.round(TL.ST.length * 0.6)) : 0, ne = TL.E ? 26 : 0;
        const wins = TL.items.filter((x) => x.kind === "draw");
        for (let i = 0; i < n && wins.length; i++) { const x = wins[Math.floor(r() * wins.length)]; E.dust.push({ ts: lerp(x.t0, x.t1, r()), vx: (r() - 0.5) * 30, r: 0.5 + r(), life: 0.7 + r() * 0.5, e: el("circle", { r: 1, fill: ink, opacity: 0 }, E.G) }); }
        for (let i = 0; i < ne; i++) E.dust.push({ ts: lerp(TL.E.t0, TL.E.t1, r()), vx: (r() - 0.5) * 70, r: 0.7 + r() * 1.4, life: 0.9 + r() * 0.6, erase: true, e: el("circle", { r: 1, fill: tool === "chalk" ? ink : "#e8e6df", opacity: 0 }, E.G) });
      }
      // the tool (only when a hand holds it: `writer`, or `pen: true` for an insert)
      E.TG = el("g", { opacity: 0 }, E.G); drawTool(E.TG, tool, ink);
      if (TL.E) { E.EG = el("g", { opacity: 0 }, E.G); drawTool(E.EG, TL.E.tool === "cloth" || TL.E.tool === "hand" || TL.E.tool === "sleeve" ? "cloth" : "duster", ink); }
      return E;
    }
    function drawWriting(E, o, t, on, S) {
      E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const L = E.L, TL = L.TL;
      if (!L.hs) L.hs = o.s ?? (L.Lay.size * (TL.ST[0] ? TL.ST[0].k : 1)) / 1.5; // no writer (an insert, `pen: true`): the tool ≈ 4–5 letters long
      for (const P of E.paths) { const st = P.st, u = st.t1 <= st.t0 ? (t >= st.t0 ? 1 : 0) : clamp((t - st.t0) / (st.t1 - st.t0), 0, 1), off = w1((st.len + 2) - (st.len + 2) * u); P.p.setAttribute("stroke-dashoffset", off); for (const x of P.extra) x.setAttribute("stroke-dashoffset", off); }
      for (const D of E.drips) { const u = clamp((t - D.st.t1) / 0.9, 0, 1); D.e.setAttribute("d", u > 0 ? `M${w1(D.x)},${w1(D.y)}L${w1(D.x)},${w1(D.y + D.len * Math.sqrt(u))}` : "M0,0"); }
      if (E.wipe) { const u = clamp((t - TL.E.t0) / (TL.E.t1 - TL.E.t0), 0, 1); E.wipe.setAttribute("stroke-dashoffset", w1((TL.E.len + 2) * (1 - u))); }
      for (const p of E.dust) {
        const tau = t - p.ts; if (tau < 0 || tau > p.life) { p.e.setAttribute("opacity", 0); continue; }
        const q = gripAt(L, p.ts), k = L.Lay.size * 0.05, x = q.p[0] + p.vx * tau * k * 0.1, y = q.p[1] + 0.5 * 260 * tau * tau * k * 0.12 + (p.erase ? L.Lay.size * 0.2 : 0);
        p.e.setAttribute("cx", w1(x)); p.e.setAttribute("cy", w1(y)); p.e.setAttribute("r", w2(Math.max(0.5, p.r * k))); p.e.setAttribute("opacity", w2((p.erase ? 0.55 : 0.75) * (1 - tau / p.life)));
      }
      const show = (o.writer || o.pen) && o.pen !== false, W = TL.windows;
      const act = show && W.length && t >= W[0][0] - 0.35 && t <= W[W.length - 1][1] + 0.3;
      if (!act) { E.TG.setAttribute("opacity", 0); if (E.EG) E.EG.setAttribute("opacity", 0); return; }
      const q = gripAt(L, t), d = toolDir(L), hs = L.hs || 1;
      if (q.mode === "erase" && E.EG) {
        E.TG.setAttribute("opacity", 0); const a = Math.atan2(L.SF.Q[1][1] - L.SF.Q[0][1], L.SF.Q[1][0] - L.SF.Q[0][0]) / D2R;
        E.EG.setAttribute("transform", `translate(${wP(q.p)}) rotate(${w1(a)}) scale(${w2(hs)})`); E.EG.setAttribute("opacity", 1);
      } else {
        if (E.EG) E.EG.setAttribute("opacity", 0);
        if (L.tool === "finger") { E.TG.setAttribute("opacity", 0); return; }
        E.TG.setAttribute("transform", `translate(${wP(q.tipD)}) rotate(${w1(Math.atan2(d[1], d[0]) / D2R)}) scale(${w2(hs)})`); E.TG.setAttribute("opacity", 1);
      }
    }
    OBJ.writing = {
      make: (g, o, id) => makeWriting(g, o, id),
      draw: (E, o, t, on, S) => drawWriting(E, o, t, on, S),
      gripPt: (o, t) => (o._wr ? gripAt(o._wr, t).grip : [o.x ?? 0, o.y ?? 0]),
      point: (E, o, name, t) => (o._wr ? (name === "tip" ? gripAt(o._wr, t).p : gripAt(o._wr, t).grip) : [o.x ?? 0, o.y ?? 0]),
    };

    // ---------------------------------------------------------------- OBJ sign: a card held in both hands
    const HOLD = { // the card's centre and hand places in the holder's frame (units; x forward, y up = negative), by the card size
      chest: (w, h) => ({ c: [15, -60 - h / 2 + 1.5], hands: [[15 - w * 0.3, -60], [15 + w * 0.3, -60]] }),
      high: (w, h) => ({ c: [5, -98 - h / 2 + 1.5], hands: [[5 - w * 0.24, -98], [5 + w * 0.24, -98]] }),
      face: (w, h) => ({ c: [13, -74 - h / 2 + 1.5], hands: [[13 - w * 0.3, -74], [13 + w * 0.3, -74]] }),
      low: (w, h) => ({ c: [13, -46 + h / 2 - 1.5], hands: [[13 - w * 0.3, -46], [13 + w * 0.3, -46]], top: true }),
    };
    const holdAt = (o, t) => { let k = o.hold || "chest"; for (const [tt, v] of o.raise || []) if (t >= tt) k = v; return HOLD[k] ? k : "chest"; };
    function makeSign(g, o, id) {
      const sid = String(id || "s").replace(/[^\w-]/g, ""), w = o.w ?? 30, h = o.h ?? 20, c = o.color || "#c9a46e";
      const E = { G: el("g", { opacity: 0 }, g), w, h };
      E.FR = el("g", {}, E.G); E.BK = el("g", {}, E.G);
      const card = (G, fill) => { el("path", { d: `M${-w / 2},${-h / 2} L${w / 2},${-h / 2 + 0.4} L${w / 2 - 0.3},${h / 2} L${-w / 2 + 0.2},${h / 2 - 0.3} Z`, fill, stroke: WR_INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, G); };
      card(E.FR, c);
      // the words: the hand font, fitted to the card (marker by default), always the front face
      const SF = surfOf({ quad: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] }), Lay = layout({ text: o.text || "", tool: o.tool || "marker", align: o.align || "center", valign: "middle", pad: o.pad ?? 0.1, size: o.size, slant: o.slant, jitter: o.jitter }, SF, sid);
      const wpx = Math.max(0.3, (o.width ?? Lay.T.w) * Lay.size);
      const TG = el("g", { "data-layout-allow-overlap": "" }, E.FR);
      for (const st of Lay.strokes) el("path", { d: dOf(st.P.map(([u, v]) => SF.map(u, v))), fill: "none", stroke: o.ink || "#141414", "stroke-width": w2(wpx), "stroke-linecap": "round", "stroke-linejoin": "round" }, TG);
      card(E.BK, o.back || shadeW(c, 0.86));
      el("path", { d: `M${-w * 0.32},${-h * 0.1} L${w * 0.28},${-h * 0.16} M${-w * 0.2},${h * 0.18} L${w * 0.3},${h * 0.12}`, fill: "none", stroke: shadeW(c, 0.7), "stroke-width": 0.5, opacity: 0.6 }, E.BK); // the plain back: a couple of fold lines
      return E;
    }
    const shadeW = (hex, k) => { const n = parseInt(String(hex).replace("#", ""), 16); if (!Number.isFinite(n)) return hex; const r = Math.round(clamp(((n >> 16) & 255) * k, 0, 255)), g2 = Math.round(clamp(((n >> 8) & 255) * k, 0, 255)), b = Math.round(clamp((n & 255) * k, 0, 255)); return "#" + ((1 << 24) + (r << 16) + (g2 << 8) + b).toString(16).slice(1); };
    function drawSign(E, o, t, on, S) {
      const A = S && S.actors[o.holder];
      if (!on || !A || !A.cur || !A.handPx || !A.hsNow) { E.G.setAttribute("opacity", 0); return; }
      const hs = A.hsNow, k = holdAt(o, t), H0 = HOLD[k](E.w, E.h);
      const mid = [(A.handPx[0][0] + A.handPx[1][0]) / 2, (A.handPx[0][1] + A.handPx[1][1]) / 2];
      const cx = mid[0], cy = mid[1] + (H0.top ? 1 : -1) * (E.h / 2 - 1.5) * hs;
      let tilt = Math.atan2(A.handPx[1][1] - A.handPx[0][1], Math.abs(A.handPx[1][0] - A.handPx[0][0]) + 1e-3) / D2R * Math.sign(A.handPx[1][0] - A.handPx[0][0] || 1);
      tilt = clamp(tilt, -9, 9) + (o.sway ? Math.sin(t * 2.1) * o.sway : 0);
      // turn: [[t, "front" | "back"]] — the card turns round about its upright axis in 0.4 s
      let fx = 1; const T = o.turn == null ? [] : typeof o.turn === "number" ? [[0, "back"], [o.turn, "front"]] : o.turn;
      if (T.length) { let from = T[0][1] === "back" ? -1 : 1, to = from, t0 = -9; for (const [tt, v] of T) { if (t >= tt) { from = to; to = v === "back" ? -1 : 1; t0 = tt; } } const u = smooth(clamp((t - t0) / 0.4, 0, 1)); const ang = lerp(from > 0 ? 0 : Math.PI, to > 0 ? 0 : Math.PI, u); fx = Math.cos(ang); }
      E.FR.setAttribute("opacity", fx >= 0 ? 1 : 0); E.BK.setAttribute("opacity", fx < 0 ? 1 : 0);
      E.G.setAttribute("transform", `translate(${w1(cx)},${w1(cy)}) rotate(${w1(tilt)}) scale(${w2(Math.max(0.02, Math.abs(fx)) * hs)},${w2(hs)})`);
      E.G.setAttribute("opacity", 1);
      o._z = (A.cur.z ?? A.cur.y) + 0.5;
    }
    OBJ.sign = { make: (g, o, id) => makeSign(g, o, id), draw: (E, o, t, on, S) => drawSign(E, o, t, on, S) };

    // ---------------------------------------------------------------- OBJ word `quad`: the one-line word in perspective (wall_paint layout)
    if (OBJ.word && OBJ.wall_paint) {
      const w0 = OBJ.word, WP = OBJ.wall_paint;
      const wq = (o) => o._wq || hidW(o, "_wq", { quad: o.quad, text: o.text, color: o.color || "#c8322b", font: o.font === "hand" ? "H2Hand, 'Segoe Print', cursive" : undefined, fill: o.fill, at: o.at || 0, dur: o.dur ?? 1.5, drips: o.drips ?? false, alpha: o.alpha, align: o.anchor === "start" ? "left" : undefined });
      OBJ.word = { ...w0, make: (g, o, id) => (Array.isArray(o.quad) ? { q: WP.make(g, wq(o), id) } : w0.make(g, o, id)), draw: (E, o, t, on, S) => (E && E.q ? WP.draw(E.q, wq(o), t, on, S) : w0.draw(E, o, t, on, S)) };
    }

    // ---------------------------------------------------------------- mount: the writer's grip + hidden prop + side steps; the holder's hands
    const tyW = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    function heldAtW(A, t, h) { let p = h === 0 ? A.prop2 : A.prop; for (const q of A.do || []) { if (typeof q.t !== "number" || q.t > t) continue; const v = h === 0 ? q.prop2 : q.prop; if (v !== undefined) p = v; } return p ?? null; }
    const inPolyW = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
    // the shot's occluders in S.fg order (30_shot_runtime.js builds S.fg from the same list)
    const fgList = (S) => { const st = S.shot.stage || {}, off = new Set(st.fgOff || []); return ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []); };
    function preW(S) {
      const warn = (S._wrwarn = S._wrwarn || []);
      let n = 0;
      const byA = new Map(); // writer → its added steps (several writing objects may share one writer)
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "writing" && o._wr && !o.front && !o.layer && o.z == null) {
          const c = o._wr.SF.Q.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]); let zf = null;
          fgList(S).forEach((f, k) => { if (f && Array.isArray(f.poly) && S.fg[k] && inPolyW(c, f.poly) && (zf == null || f.z > zf)) zf = f.z; });
          if (zf != null) { hidW(o, "_z", zf + 0.5); ob.sortable = true; if (S.actL && ob.g.parentNode !== S.actL) S.actL.appendChild(ob.g); }
        }
        if (o.type === "writing" && o._wr && o.z != null && !o.front) { ob.sortable = true; if (S.actL && ob.g.parentNode !== S.actL) S.actL.appendChild(ob.g); }
        if (o.type === "writing" && o._wr) {
          const L = o._wr, cam = (S.shot.stage && S.shot.stage.cam) || {}, zMax = Math.max(1, ...[cam.z, cam.from && cam.from[2], cam.to && cam.to[2], cam.frame ? ({ wide: 1, full: 1.4, medium: 2, close: 2.8 })[cam.size || "full"] || 1.4 : null].filter((v) => Number.isFinite(v)));
          const capPx = L.Lay.size * (L.TL.ST[0] ? L.TL.ST[0].k : 1);
          if (L.Lay.strokes.length && capPx * zMax < 16) warn.push(`"${String(o.text).slice(0, 24)}": letters ${capPx.toFixed(0)} px tall at zoom ${zMax.toFixed(1)} — under 16 px on screen is not legible (bigger surface / fewer words / a closer camera)`);
          if (!o.writer) continue;
          const A = S.actors[o.writer];
          if (!A) { warn.push(`writer "${o.writer}" is not an actor in this shot`); continue; }
          if (!o.id) hidW(o, "id", `__wr${n++}`);
          const W = L.TL.windows; if (!W.length) continue;
          let st0; try { st0 = actorState(A, W[0][0], S.plate); } catch (e) { st0 = null; }
          const hs = st0 && Number.isFinite(st0.sNow) ? st0.sNow * (A.spec.height || 1) : null;
          if (hs && o.s == null) L.hs = hs;
          const cx = (L.SF.Q[0][0] + L.SF.Q[1][0] + L.SF.Q[2][0] + L.SF.Q[3][0]) / 4;
          if (o.side == null && st0) L.side = st0.x < cx ? -1 : 1;
          const hand = o.hand ?? 1, pk = hand === 0 ? "prop2" : "prop";
          // merge windows closer than 0.7 s (the hand stays on the tool between them)
          const M = []; for (const w of W) { const lst = M[M.length - 1]; if (lst && w[0] - lst[1] < 0.7) lst[1] = Math.max(lst[1], w[1]); else M.push([w[0], w[1]]); }
          const add = [];
          for (const [a, b] of M) {
            const keep = heldAtW(A, a - 0.31, hand);
            add.push({ t: Math.max(0, a - 0.3), grip: { obj: o.id, hand, blend: 0.28, elbow: o.elbow || "down" }, [pk]: null, _auto: true, _wr: o.id });
            add.push({ t: b + 0.12, grip: null, [pk]: keep, _auto: true, _wr: o.id });
          }
          // side steps along a long text: keep the writer ≈ 22 units behind the tip (only where the plan has no go of its own); an erase
          // wipes the same way; when done, a step aside if the body stands over the words (`reveal: false` = none)
          if (st0 && hs) {
            const face = L.side < 0 ? 1 : -1, off = (o.reachOff ?? 22) * hs, goes = (A.do || []).filter((q) => q.go);
            const free = (a, b) => !goes.some((q) => q.t < b && q.t + (q.go.dur || 1) > a);
            let cur = st0.x, last = -9;
            if (o.follow !== false) for (const [a, b, kind] of W) {
              if (!free(a - 0.5, b + 0.5)) continue;
              for (let ts = Math.max(0, a - 0.45); ts <= b; ts += 0.05) { // aim where the tip will be 0.4 s on (a step takes 0.38 s)
                const tip = gripAt(L, clamp(ts + 0.4, a, b)).p, want = tip[0] - face * off;
                if (Math.abs(want - cur) > (kind === "erase" ? 9 : 13) * hs && ts - last > 0.5) { const to = want + 5 * hs * Math.sign(want - cur); add.push({ t: ts, go: { to: [to, st0.y], dur: 0.38, gait: "walk" }, _auto: true, _wr: o.id }); cur = to; last = ts; }
              }
            }
            const xs = L.TL.ST.filter((q) => !L.TL.E || q.kind !== "text" || !o.erase).flatMap((q) => q.P.map((p) => p[0]));
            const end = W[W.length - 1][1];
            if (o.reveal !== false && xs.length && !L.TL.E && free(end, end + 1.6)) {
              const x0 = Math.min(...xs), x1 = Math.max(...xs), body = 13 * hs;
              if (cur > x0 - body && cur < x1 + body) { const to = face > 0 ? x0 - body - 4 * hs : x1 + body + 4 * hs; if (Math.abs(to - cur) < 90 * hs) add.push({ t: end + 0.3, go: { to: [to, st0.y], dur: Math.min(1.2, 0.35 + Math.abs(to - cur) / (160 * hs)), gait: "walk" }, _auto: true, _wr: o.id }); }
            }
          }
          (byA.get(A) || byA.set(A, []).get(A)).push(...add);
        }
        if (o.type === "sign" && o.holder) {
          const A = S.actors[o.holder]; if (!A) { warn.push(`sign holder "${o.holder}" is not an actor in this shot`); continue; }
          ob.sortable = true; if (S.actL && ob.g.parentNode !== S.actL) S.actL.appendChild(ob.g);
          const w = o.w ?? 30, h = o.h ?? 20, a0 = o.at ?? 0, add = [];
          const hk = (k) => HOLD[k] ? HOLD[k](w, h).hands : HOLD.chest(w, h).hands;
          add.push({ t: a0, hands: hk(o.hold || "chest"), _auto: true, _wrs: true });
          let prev = o.hold || "chest";
          for (const [tt, v] of o.raise || []) { const A0 = hk(prev), B0 = hk(v); for (let i = 1; i <= 6; i++) { const u = smooth(i / 6); add.push({ t: tt + (i - 1) * 0.07, hands: A0.map((p, j) => [lerp(p[0], B0[j][0], u), lerp(p[1], B0[j][1], u)]), _auto: true, _wrs: true }); } prev = v; }
          if (o.until != null) add.push({ t: o.until, hands: null, _auto: true, _wrs: true });
          A.do = [...(A.do || []).filter((q) => !q._wrs), ...add].sort((p, q) => p.t - q.t);
        }
      }
      // one writer, several objects: a release right before the next grip is dropped (the hand moves straight to the next tool)
      for (const [A, add] of byA) {
        add.sort((p, q) => p.t - q.t);
        const keep = add.filter((r) => !(r.grip === null && add.some((g) => g.grip && g.t >= r.t - 0.3 && g.t <= r.t + 0.35)));
        A.do = [...(A.do || []).filter((q) => !q._wr), ...keep].sort((p, q) => p.t - q.t);
      }
    }
    HOOKS.onMount("writing", { pre: (S) => { try { preW(S); } catch (e) { (S._wrwarn = S._wrwarn || []).push("writing mount: " + (e && e.message)); } } });
  }
  // ---- writing + signs END (stage)
