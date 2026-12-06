  // ================================================================ H2-E044 ENGINE PASS B · 1 · ARCHITECTURAL SKETCHES, QUAD CHALK PLANS & BLUEPRINT ROLLS
  // (stage, 2026-12-06, no motion level). Guide: pipeline/h2/guide/writing-text.md & set-pieces.md "H2-E044 pass B".
  // Strictly OPT-IN: `OBJ.sketch` without the new keys (`quad`, `preset`, `writer`, `highlight`, `surface`, `sheet`, `done`, `draw`)
  // delegates byte-identically to its base definition; `OBJ.arch_plan` is an explicit alias; `OBJ.blueprint_roll` is a new object type.
  {
    const E44 = (window.H2Stage && window.H2Stage.E044B) || {};
    if (window.H2Stage) window.H2Stage.E044B = E44;
    const a1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const a2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const a3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const aP = (p) => `${a1(p[0])},${a1(p[1])}`;
    const hidA = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const distA = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    const smA = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const kvA = (k, t, d0) => {
      if (k == null) return d0;
      if (typeof k === "number") return k;
      if (!Array.isArray(k) || !k.length) return d0;
      if (typeof k[0] === "number" && k.length === 2) return smA((t - k[0]) / Math.max(0.02, k[1] - k[0]));
      if (t <= k[0][0]) return k[0][1];
      for (let i = 0; i < k.length - 1; i++) {
        if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smA((t - k[i][0]) / Math.max(0.01, k[i + 1][0] - k[i][0])));
      }
      return k[k.length - 1][1];
    };
    const inRngA = (r, t) => r === true || (typeof r === "number" ? t >= r : Array.isArray(r) && r.some((w) => (Array.isArray(w) ? t >= w[0] && t <= (w[1] ?? 1e9) : t >= w)));

    // ---------------------------------------------------------------- Homography ([tl, tr, br, bl] -> projective map on [0..1, 0..1])
    function quadOfA(o) {
      if (Array.isArray(o.quad) && o.quad.length === 4) return o.quad.map((p) => [+p[0] || 0, +p[1] || 0]);
      const w = o.w ?? 420, h = o.h ?? 260, x0 = o.x ?? 750, y0 = o.y ?? 410;
      // When x,y is centre (`surface` / `arch_plan`) vs top-left (`sketch` legacy): arch_plan defaults to top-left if w,h given unless centered
      const cx = o.centered ? x0 : x0 + w / 2, cy = o.centered ? y0 : y0 + h / 2;
      const r = (o.rot || 0) * D2R, fl = clamp(o.flat ?? 0, 0, 0.88);
      const tw = 1 - 0.22 * fl, hh = h * (1 - 0.52 * fl);
      const L = [[-w * tw / 2, -hh / 2], [w * tw / 2, -hh / 2], [w / 2, hh / 2], [-w / 2, hh / 2]];
      return L.map(([px, py]) => [cx + px * Math.cos(r) - py * Math.sin(r), cy + px * Math.sin(r) + py * Math.cos(r)]);
    }
    function homogA(Q) {
      const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = Q;
      const dx3 = x0 - x1 + x2 - x3, dy3 = y0 - y1 + y2 - y3;
      if (Math.abs(dx3) < 1e-8 && Math.abs(dy3) < 1e-8) return [x1 - x0, x3 - x0, x0, y1 - y0, y3 - y0, y0, 0, 0];
      const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
      const det = dx1 * dy2 - dx2 * dy1 || 1e-9;
      const g = (dx3 * dy2 - dx2 * dy3) / det, h = (dx1 * dy3 - dx3 * dy1) / det;
      return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
    }
    const hmapA = (M, u, v) => {
      const w = M[6] * u + M[7] * v + 1 || 1e-6;
      return [(M[0] * u + M[1] * v + M[2]) / w, (M[3] * u + M[4] * v + M[5]) / w];
    };

    // ---------------------------------------------------------------- Architectural stroke helpers (unit [0..1, 0..1] space)
    const boxS = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1], [u0, v0]];
    const xMark = (u, v, r = 0.014) => [[[u - r, v - r * 1.2], [u + r, v + r * 1.2]], [[u + r, v - r * 1.2], [u - r, v + r * 1.2]]];
    const arrowS = (a, b, hl = 0.022) => {
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      return [
        [a, b],
        [[b[0] - hl * Math.cos(ang - 0.55), b[1] - hl * Math.sin(ang - 0.55)], b, [b[0] - hl * Math.cos(ang + 0.55), b[1] - hl * Math.sin(ang + 0.55)]],
      ];
    };
    const arcS = (cu, cv, ru, rv, a0, a1, n = 16) => {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const a = (a0 + ((a1 - a0) * i) / n) * D2R;
        P.push([cu + ru * Math.cos(a), cv + rv * Math.sin(a)]);
      }
      return P;
    };
    const dashLine = (a, b, segs = 9) => {
      const out = [];
      for (let i = 0; i < segs; i++) {
        const u0 = (i * 2) / (segs * 2 - 1), u1 = Math.min(1, (i * 2 + 1) / (segs * 2 - 1));
        out.push([[lerp(a[0], b[0], u0), lerp(a[1], b[1], u0)], [lerp(a[0], b[0], u1), lerp(a[1], b[1], u1)]]);
      }
      return out;
    };

    // ---------------------------------------------------------------- 7 E044 Architectural Presets (matching owner-approved v1 layout sheets)
    // Each preset returns { strokes: [{ pts, w?, op?, col? }], regions: { <name>: [u0, v0, u1, v1] } }
    function buildPreset(name) {
      const S = [], R = {};
      const add = (pts, w = 1, op = 1, col = null) => { if (pts && pts.length >= 2) S.push({ pts, w, op, col }); };
      const addAll = (list, w = 1, op = 1, col = null) => { for (const p of list) add(p, w, op, col); };

      if (name === "station_section") {
        // Long section through Hollow Cross (WEST on LEFT, EAST on RIGHT; matching H2-E044_section_hollow_cross_v1.png)
        R.surface = [0.04, 0.08, 0.96, 0.28];
        R.line1 = [0.18, 0.44, 0.58, 0.62];
        R.shaft = [0.58, 0.22, 0.80, 0.72];
        R.shelter = [0.06, 0.68, 0.62, 0.86];
        R.infill = [0.04, 0.66, 0.14, 0.82];
        // Surface ground line: Hollow Park rising left, pillbox at u=0.53, dip at Hollow Cross Square right
        add([[0.04, 0.18], [0.50, 0.18], [0.50, 0.11], [0.55, 0.11], [0.55, 0.18], [0.68, 0.18], [0.71, 0.22], [0.94, 0.22], [0.96, 0.18]], 1.25);
        // Ticket Hall (-1) under Square
        add(boxS(0.71, 0.22, 0.94, 0.31), 1.05);
        // Spiral stair vertical shaft (30 m from pillbox down to shelter, 2 landings)
        add([[0.515, 0.18], [0.515, 0.73]], 1.0);
        add([[0.538, 0.18], [0.538, 0.73]], 1.0);
        for (let v = 0.23; v <= 0.70; v += 0.045) add([[0.515, v], [0.538, v + 0.015]], 0.7, 0.85);
        // Line 2 (-2) box & dead escalator down to Line 1 island
        add(boxS(0.28, 0.34, 0.43, 0.43), 0.95);
        add([[0.33, 0.43], [0.30, 0.50]], 0.95);
        // West tunnel + Line 1 (-3) platform & 6-carriage train + corridor + bunk-frame gate tick
        add([[0.04, 0.51], [0.20, 0.51]], 0.85, 0.8);
        add([[0.04, 0.59], [0.20, 0.59]], 0.85, 0.8);
        add(boxS(0.20, 0.49, 0.49, 0.61), 1.15);
        // 17:46 train carriages inside Line 1
        add(boxS(0.22, 0.515, 0.475, 0.565), 0.85);
        for (let u = 0.26; u < 0.47; u += 0.042) add([[u, 0.52], [u, 0.56]], 0.7);
        // Corridor east + bunk-frame gate vertical double bar + stair down to lobby
        add([[0.49, 0.53], [0.57, 0.53], [0.60, 0.68]], 0.95);
        add([[0.49, 0.58], [0.56, 0.58], [0.59, 0.73]], 0.95);
        add([[0.51, 0.52], [0.51, 0.59]], 1.25);
        // 1938 Wooden Escalator Shaft (30 deg rising east from lobby [0.61,0.72] to ticket hall [0.73,0.26])
        add([[0.60, 0.73], [0.725, 0.25]], 1.2);
        add([[0.625, 0.74], [0.745, 0.28]], 1.2);
        for (let k = 1; k <= 8; k++) {
          const u = k / 9;
          add([[lerp(0.604, 0.725, u), lerp(0.73, 0.26, u)], [lerp(0.624, 0.744, u), lerp(0.738, 0.282, u)]], 0.65, 0.8);
        }
        // Blast door at east end of Shelter (-4) + Upper Deck & Lower Deck + Medical Bay + Sump (-37 m)
        add([[0.595, 0.67], [0.595, 0.76]], 1.4);
        add(boxS(0.09, 0.68, 0.595, 0.79), 1.15);
        add([[0.09, 0.735], [0.595, 0.735]], 0.95); // deck divider
        // 'the stairs' & medical bay 3 steps down at east end + sump below
        add([[0.55, 0.735], [0.53, 0.79]], 0.85);
        add(boxS(0.575, 0.77, 0.605, 0.82), 0.85);
        addAll(dashLine([0.45, 0.79], [0.45, 0.85], 3), 0.7, 0.8);
        add(boxS(0.42, 0.85, 0.48, 0.91), 0.9);
        // 1956 one-brick infill at west end + dashed Track Store
        add([[0.09, 0.68], [0.09, 0.735]], 1.3);
        addAll(dashLine([0.04, 0.67], [0.09, 0.67], 3), 0.8, 0.85);
        addAll(dashLine([0.04, 0.74], [0.09, 0.74], 3), 0.8, 0.85);
        add([[0.04, 0.67], [0.04, 0.74]], 0.8, 0.85);
        // Dead X markers in Line 1 & shaft top
        for (const [ux, vx] of [[0.25, 0.59], [0.35, 0.59], [0.44, 0.59], [0.76, 0.27], [0.83, 0.27]]) addAll(xMark(ux, vx, 0.011), 0.85);
      } else if (name === "valley_section") {
        // Day 29 Valley Cross-Section: NORTH ON THE LEFT, SOUTH ON THE RIGHT (matching H2-E044_section_valley_v1.png!)
        R.kell_hill = [0.04, 0.08, 0.20, 0.34];
        R.kellside = [0.20, 0.40, 0.35, 0.64];
        R.hollow_cross = [0.51, 0.62, 0.66, 0.94];
        R.brook = [0.42, 0.58, 0.88, 0.86];
        // Topographic profile: Kell Hill summit (+120 m, left) -> Old Town slope -> Kellside Bowl (+45 m) -> School ridge (+70 m)
        // -> Hollow Park slope -> Hollow Cross Square hollow (0 m, bottom) -> low centre rise (+8 m) -> River (-15 m, right)
        add([
          [0.04, 0.22], [0.09, 0.16], [0.15, 0.27], [0.21, 0.41],
          [0.25, 0.53], [0.29, 0.53], [0.33, 0.40], [0.40, 0.47],
          [0.48, 0.56], [0.56, 0.70], [0.60, 0.70], [0.69, 0.66],
          [0.80, 0.70], [0.93, 0.78], [0.97, 0.78],
        ], 1.35);
        // Summit reservoir vault & Terminus white clock tower tick on left
        add(boxS(0.075, 0.135, 0.105, 0.16), 0.9);
        add([[0.125, 0.225], [0.125, 0.175], [0.133, 0.16], [0.141, 0.175], [0.141, 0.245]], 0.9);
        // Kellside Bowl rink flat roof box + St Hilda's spire tick mid-slope
        add(boxS(0.255, 0.50, 0.288, 0.53), 0.95);
        add([[0.455, 0.535], [0.455, 0.49], [0.462, 0.468], [0.469, 0.49], [0.469, 0.548]], 0.85);
        // Dotted underground Line 1 tunnel from Terminus down to Hollow Cross low point
        addAll(dashLine([0.13, 0.24], [0.27, 0.58], 7), 0.75, 0.78);
        addAll(dashLine([0.27, 0.58], [0.58, 0.80], 8), 0.75, 0.78);
        addAll(dashLine([0.58, 0.80], [0.76, 0.76], 5), 0.75, 0.78);
        // Dashed buried Hollow Brook culvert into Hollow Cross & out under the rise to the river
        addAll(dashLine([0.42, 0.56], [0.57, 0.74], 5), 0.85, 0.85);
        addAll(dashLine([0.57, 0.74], [0.70, 0.71], 4), 0.85, 0.85);
        addAll(dashLine([0.70, 0.71], [0.93, 0.81], 6), 0.85, 0.85);
        // Hollow Cross station shaft & Deep Shelter (-30 m) at the very bottom of the valley
        add(boxS(0.568, 0.70, 0.594, 0.88), 1.05);
        add(boxS(0.548, 0.84, 0.594, 0.875), 1.15);
        // Downhill drift arrows + dead X clusters settled in BOTH hollows (Kellside Bowl & Hollow Cross)
        addAll(arrowS([0.18, 0.35], [0.242, 0.48], 0.018), 1.05);
        addAll(arrowS([0.33, 0.37], [0.292, 0.48], 0.018), 1.05);
        for (const u of [0.252, 0.268, 0.284]) addAll(xMark(u, 0.512, 0.009), 0.95);
        addAll(arrowS([0.49, 0.59], [0.555, 0.68], 0.018), 1.1);
        addAll(arrowS([0.66, 0.64], [0.605, 0.685], 0.018), 1.1);
        for (const u of [0.562, 0.576, 0.590, 0.604]) addAll(xMark(u, 0.684, 0.010), 1.0);
        // Datum baseline + N / S orientation ticks
        add([[0.04, 0.93], [0.96, 0.93]], 0.7, 0.65);
        add([[0.07, 0.11], [0.07, 0.06], [0.09, 0.11], [0.09, 0.06]], 1.0); // "N" on LEFT
      } else if (name === "rink_plan") {
        // Day 51 School Blackboard Plan: Ice Rink + Smashed West Doors + Centre Horn + South Gallery + East Burnt Warehouse Beams
        R.doors = [0.06, 0.30, 0.18, 0.64];
        R.horn = [0.33, 0.34, 0.49, 0.58];
        R.gallery = [0.28, 0.68, 0.68, 0.88];
        R.beams = [0.68, 0.38, 0.95, 0.82];
        // Rink hall outer box (WEST left, EAST right, NORTH top, SOUTH bottom)
        add(boxS(0.10, 0.18, 0.68, 0.78), 1.25);
        // Smashed WEST entrance doors + inflow arrows of the 400 dead
        add([[0.10, 0.36], [0.08, 0.33]], 1.1);
        add([[0.10, 0.56], [0.08, 0.59]], 1.1);
        addAll(arrowS([0.03, 0.43], [0.18, 0.43], 0.02), 1.05);
        addAll(arrowS([0.03, 0.50], [0.18, 0.50], 0.02), 1.05);
        // 60x30 m Ice Pad with rounded corners + dashed roof-sag contour ovals
        add(boxS(0.15, 0.25, 0.63, 0.67), 0.95);
        add(arcS(0.40, 0.46, 0.16, 0.14, 0, 360, 20), 0.65, 0.7);
        add(arcS(0.40, 0.46, 0.09, 0.08, 0, 360, 16), 0.75, 0.8);
        // Centre-ice Scoreboard + Goal Horn + sound wave arcs + dead X cluster
        add(boxS(0.37, 0.43, 0.43, 0.49), 1.25);
        add(arcS(0.40, 0.46, 0.055, 0.055, -55, 55, 8), 0.9);
        add(arcS(0.40, 0.46, 0.055, 0.055, 125, 235, 8), 0.9);
        for (const [ux, vx] of [[0.34, 0.41], [0.46, 0.41], [0.35, 0.52], [0.45, 0.52], [0.40, 0.37], [0.40, 0.55]]) addAll(xMark(ux, vx, 0.010), 0.85);
        // SOUTH Gallery (6 m high) + Gallery Stair + Control Room (battery + wire to horn) + Warehouse Door at east end
        add(boxS(0.30, 0.70, 0.68, 0.78), 1.1);
        add(boxS(0.41, 0.65, 0.45, 0.70), 0.9); // stair
        for (let v = 0.66; v < 0.70; v += 0.013) add([[0.41, v], [0.45, v]], 0.65);
        add(boxS(0.29, 0.78, 0.39, 0.87), 1.0); // control room
        addAll(dashLine([0.34, 0.78], [0.40, 0.49], 6), 0.75, 0.85); // horn wire
        // Adjoining Burnt Warehouse on EAST (grid of bare steel I-beams) + approach arrow from school on south slope
        add(boxS(0.68, 0.42, 0.95, 0.80), 1.15);
        for (let u = 0.735; u < 0.95; u += 0.055) add([[u, 0.42], [u, 0.80]], 0.8);
        add([[0.68, 0.58], [0.95, 0.58]], 0.8);
        add([[0.68, 0.74], [0.95, 0.74]], 1.25); // the beam line they walk
        addAll(arrowS([0.92, 0.93], [0.92, 0.77], 0.02), 1.05);
        addAll(arrowS([0.91, 0.74], [0.69, 0.74], 0.02), 1.1);
      } else if (name === "infill_arch") {
        // Day 27 Chalk Breach Diagram on 1956 Brick Infill: structural arch carrying load around non-load-bearing doorway rectangle
        R.arch = [0.10, 0.06, 0.90, 0.38];
        R.hole = [0.24, 0.32, 0.76, 0.96];
        add(arcS(0.50, 0.44, 0.40, 0.34, 195, 345, 20), 1.3);
        add(arcS(0.50, 0.44, 0.33, 0.27, 195, 345, 18), 1.05);
        for (let a = 205; a <= 335; a += 18) {
          const r = a * D2R;
          add([[0.50 + 0.33 * Math.cos(r), 0.44 + 0.27 * Math.sin(r)], [0.50 + 0.40 * Math.cos(r), 0.44 + 0.34 * Math.sin(r)]], 0.75);
        }
        // Load-transfer arrows flowing down the arch piers (showing infill carries zero load)
        addAll(arrowS([0.36, 0.14], [0.14, 0.34], 0.026), 1.0);
        addAll(arrowS([0.64, 0.14], [0.86, 0.34], 0.026), 1.0);
        // Chalked rectangular opening to knock out
        add([[0.25, 0.96], [0.25, 0.34], [0.75, 0.34], [0.75, 0.96]], 1.45);
        addAll(xMark(0.50, 0.62, 0.045), 0.95, 0.85);
      } else if (name === "rink_roof_load") {
        // Day 47 / 51 Wide-Span Flat Truss Snow-Load Sag & V-Fold Diagram
        R.sag = [0.30, 0.28, 0.70, 0.62];
        // Side walls
        add([[0.10, 0.88], [0.10, 0.28]], 1.3);
        add([[0.90, 0.88], [0.90, 0.28]], 1.3);
        add([[0.06, 0.88], [0.94, 0.88]], 1.0);
        // Snow load layer + downward load arrows
        add([[0.09, 0.28], [0.91, 0.28]], 1.0);
        add([[0.09, 0.19], [0.28, 0.17], [0.50, 0.20], [0.72, 0.17], [0.91, 0.19]], 1.05);
        for (const u of [0.22, 0.36, 0.50, 0.64, 0.78]) addAll(arrowS([u, 0.10], [u, 0.24], 0.022), 0.95);
        // Bowed steel Pratt truss (sagging 40 -> 60 cm in middle)
        const topC = [], botC = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8, u = lerp(0.10, 0.90, t), sag = Math.sin(Math.PI * t) * 0.09;
          topC.push([u, 0.28 + sag]);
          botC.push([u, 0.37 + sag * 1.15]);
        }
        add(topC, 1.2);
        add(botC, 1.2);
        for (let i = 0; i <= 8; i++) {
          add([topC[i], botC[i]], 0.8);
          if (i < 8) add([topC[i], botC[i + 1]], 0.75);
        }
        // Centre hanging scoreboard/horn + dashed V-collapse hinge lines
        add([[0.50, 0.47], [0.50, 0.54]], 1.0);
        add(boxS(0.46, 0.54, 0.54, 0.61), 1.15);
        addAll(dashLine([0.10, 0.34], [0.50, 0.82], 6), 0.85, 0.85);
        addAll(dashLine([0.90, 0.34], [0.50, 0.82], 6), 0.85, 0.85);
        addAll(arrowS([0.50, 0.64], [0.50, 0.80], 0.025), 1.15);
      } else if (name === "contours") {
        // Day 37 St Hilda's Bell Tower Sketchbook: Kell Hill contour lines + Kellside Bowl depression + summit clock tower
        R.summit = [0.38, 0.08, 0.64, 0.28];
        R.bowl = [0.28, 0.48, 0.72, 0.76];
        // Nested summit contours (top)
        add(arcS(0.52, 0.18, 0.34, 0.12, 10, 170, 18), 0.9);
        add(arcS(0.52, 0.18, 0.22, 0.08, 5, 175, 16), 0.95);
        add(arcS(0.52, 0.16, 0.10, 0.045, 0, 360, 16), 1.05);
        // Clock tower at summit edge
        add([[0.50, 0.16], [0.50, 0.08], [0.52, 0.05], [0.54, 0.08], [0.54, 0.16]], 1.15);
        // Kellside bowl depression contours (middle) with hachure ticks & inward drift arrows
        add(arcS(0.48, 0.61, 0.30, 0.15, 0, 360, 24), 1.0);
        add(arcS(0.48, 0.61, 0.18, 0.09, 0, 360, 20), 1.05);
        add(boxS(0.43, 0.58, 0.53, 0.64), 1.15); // rink in bowl floor
        addAll(arrowS([0.30, 0.47], [0.40, 0.55], 0.02), 0.95);
        addAll(arrowS([0.66, 0.48], [0.56, 0.55], 0.02), 0.95);
        addAll(arrowS([0.48, 0.80], [0.48, 0.69], 0.02), 0.95);
        // Ridge route bypassing bowl on east side up to summit
        addAll(dashLine([0.62, 0.90], [0.76, 0.62], 5), 1.15);
        addAll(dashLine([0.76, 0.62], [0.56, 0.20], 6), 1.15);
      } else if (name === "reservoir_door") {
        // Day 60 Sketchbook: Grassed 1942 Reservoir brick vault at summit, south-facing steel handle-door, hillside & clock tower below
        R.door = [0.54, 0.38, 0.74, 0.78];
        // Hillside falling away to the left + distant clock tower below
        add([[0.05, 0.78], [0.36, 0.58], [0.48, 0.42], [0.64, 0.34], [0.90, 0.38], [0.95, 0.50]], 1.2);
        add([[0.18, 0.70], [0.18, 0.56], [0.20, 0.51], [0.22, 0.56], [0.22, 0.68]], 0.95); // clock tower below
        // Brick retaining wall + recessed steel handle-door + bronze plaque rectangle
        add([[0.48, 0.42], [0.48, 0.76], [0.86, 0.76], [0.86, 0.38]], 1.25);
        for (let v = 0.48; v < 0.74; v += 0.065) add([[0.49, v], [0.85, v]], 0.6, 0.65);
        add(boxS(0.58, 0.45, 0.70, 0.76), 1.35);
        add([[0.67, 0.61], [0.69, 0.61]], 1.3); // lever handle!
        add(boxS(0.73, 0.52, 0.80, 0.58), 1.0); // 1942 bronze plate
        add([[0.06, 0.84], [0.94, 0.80]], 0.85);
      }
      return { strokes: S, regions: R };
    }
    const ARCH_NAMES = new Set(["station_section", "valley_section", "rink_plan", "infill_arch", "rink_roof_load", "contours", "reservoir_door"]);

    // Highlight strokes for a region [u0, v0, u1, v1] (double chalk loop + pointer tick)
    function regionHighlight(box) {
      const [u0, v0, u1, v1] = box, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, ru = (u1 - u0) * 0.54, rv = (v1 - v0) * 0.56;
      const P1 = [], P2 = [];
      for (let i = 0; i <= 28; i++) {
        const a = (-140 + (i * 395) / 28) * D2R;
        P1.push([cu + ru * Math.cos(a), cv + rv * Math.sin(a)]);
        P2.push([cu + ru * 1.06 * Math.cos(a + 0.12), cv + rv * 1.06 * Math.sin(a + 0.12)]);
      }
      return [P1, P2];
    }

    const partPoly = (pl, cum, len, jit) => {
      let d = `M${a1(pl[0][0] + (jit ? jit[0][0] : 0))},${a1(pl[0][1] + (jit ? jit[0][1] : 0))}`, end = pl[0];
      for (let i = 1; i < pl.length; i++) {
        if (cum[i] <= len) {
          end = pl[i];
          d += ` L${a1(pl[i][0] + (jit ? jit[i][0] : 0))},${a1(pl[i][1] + (jit ? jit[i][1] : 0))}`;
        } else {
          const u = (len - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
          end = [lerp(pl[i - 1][0], pl[i][0], u), lerp(pl[i - 1][1], pl[i][1], u)];
          d += ` L${a1(end[0])},${a1(end[1])}`;
          break;
        }
      }
      return { d, end };
    };

    const usesArch = (o) => !!(o && (o.type === "arch_plan" || o.quad || o.preset || o.writer || o.highlight || o.surface || o.sheet || o.done || o.draw !== undefined || ARCH_NAMES.has(o.art)));

    function prepArch(o) {
      if (o._ap44) return o._ap44;
      const Q = quadOfA(o), M = homogA(Q);
      const W = (distA(Q[0], Q[1]) + distA(Q[3], Q[2])) / 2, Hh = (distA(Q[0], Q[3]) + distA(Q[1], Q[2])) / 2;
      const pName = o.preset || (ARCH_NAMES.has(o.art) ? o.art : null);
      const P = pName ? buildPreset(pName) : { strokes: (o.strokes || []).map((pts) => ({ pts, w: 1, op: 1 })), regions: {} };
      const surf = o.surface || (o.sheet ? "paper" : "chalk_wall");
      const isPaper = surf === "paper" || surf === "sketchbook";
      const col = o.color || (isPaper ? "#262a30" : "#f2efe4");
      const w0 = o.width ?? Math.max(1.5, Math.min(W, Hh) * (isPaper ? 0.0085 : 0.0105));
      const r = rng(hash("ap44" + (o.id || "") + (pName || "") + (o.seed ?? 1)));
      const pad = o.pad ?? 0.04;
      const mapUV = ([u, v]) => hmapA(M, pad + u * (1 - 2 * pad), pad + v * (1 - 2 * pad));

      const S = P.strokes.map((st) => {
        const pl = st.pts.map(mapUV), cum = [0];
        for (let i = 1; i < pl.length; i++) cum.push(cum[i - 1] + distA(pl[i - 1], pl[i]));
        const jit = pl.map(() => [(r() - 0.5) * w0 * 1.35, (r() - 0.5) * w0 * 1.35]);
        return { pl, cum, L: cum[cum.length - 1] || 0.01, jit, w: st.w ?? 1, op: st.op ?? 1, col: st.col || col };
      });
      const totL = S.reduce((acc, q) => acc + q.L, 0) || 1;
      const done = o.done === true || o.draw === false;
      const t0 = Array.isArray(o.draw) ? o.draw[0] : typeof o.draw === "number" ? o.draw : o.at ?? 0;
      const t1 = Array.isArray(o.draw) ? o.draw[1] : t0 + (o.dur ?? 5.5);

      const HL = (o.highlight || []).map((h) => {
        const [ht, reg, hdur] = Array.isArray(h) ? h : [h.at ?? 0, h.region || h.box, h.dur];
        const box = Array.isArray(reg) && reg.length === 4 ? reg : P.regions[reg] || [0.35, 0.35, 0.65, 0.65];
        const pls = regionHighlight(box).map((pts) => {
          const pl = pts.map(mapUV), cum = [0];
          for (let i = 1; i < pl.length; i++) cum.push(cum[i - 1] + distA(pl[i - 1], pl[i]));
          return { pl, cum, L: cum[cum.length - 1] || 0.01 };
        });
        return { at: ht, dur: hdur ?? 0.55, col: (h && h.color) || (isPaper ? "#b8322a" : "#ffe082"), pls, tot: pls.reduce((x, y) => x + y.L, 0) || 1 };
      });

      const windows = [];
      if (!done && t1 > t0 + 0.02 && S.length) windows.push([t0, t1]);
      for (const h of HL) windows.push([h.at, h.at + h.dur]);

      return hidA(o, "_ap44", { Q, M, W, Hh, mapUV, regions: P.regions, S, totL, done, t0, t1, HL, windows, col, w0, isPaper, sheet: !!(o.sheet || isPaper), side: o.side ?? -1, hs: 1 });
    }

    function tipAtArch(L, t) {
      // Check active highlight window first
      for (const h of L.HL) {
        if (t >= h.at && t <= h.at + h.dur) {
          let left = h.tot * clamp((t - h.at) / Math.max(0.02, h.dur), 0, 1);
          for (const p of h.pls) {
            if (left <= p.L) return partPoly(p.pl, p.cum, left, null).end;
            left -= p.L;
          }
        }
      }
      if (!L.done && L.S.length) {
        const u = clamp((t - L.t0) / Math.max(0.02, L.t1 - L.t0), 0, 1);
        let left = L.totL * u;
        for (const q of L.S) {
          if (left <= q.L) return partPoly(q.pl, q.cum, left, null).end;
          left -= q.L;
        }
        return L.S[L.S.length - 1].pl[L.S[L.S.length - 1].pl.length - 1];
      }
      return hmapA(L.M, 0.5, 0.5);
    }

    function gripOfArch(o, t) {
      const L = prepArch(o), p = tipAtArch(L, t), hs = L.hs || 1, sd = L.side < 0 ? -1 : 1;
      // Chalk/pencil grip sits ~3.2 figure units back from tip toward writer
      return [p[0] + sd * 3.0 * hs, p[1] + 1.4 * hs];
    }

    function makeArch(g, o) {
      const S0 = o._stage;
      if (o.front && S0 && S0.front) S0.front.appendChild(g);
      const L = prepArch(o), E = { G: el("g", {}, g), items: [], hl: [] };
      if (L.sheet && o.bg !== false) {
        const shD = "M" + L.Q.map(aP).join(" L") + " Z";
        el("path", { d: `M${L.Q.map(([x, y]) => `${a1(x + 3)},${a1(y + 4)}`).join(" L")} Z`, fill: "#000", opacity: 0.24 }, E.G);
        el("path", { d: shD, fill: o.bg || "#f4efe1", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.G);
      }
      for (const q of L.S) {
        const sw = L.w0 * q.w;
        const a = el("path", { fill: "none", stroke: q.col, "stroke-width": a2(sw), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: a2(0.9 * q.op) }, E.G);
        const b = o.rough === false ? null : el("path", { fill: "none", stroke: q.col, "stroke-width": a2(sw * 0.52), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: a2(0.36 * q.op) }, E.G);
        E.items.push({ q, a, b });
      }
      for (const h of L.HL) {
        const paths = h.pls.map((p) => el("path", { fill: "none", stroke: h.col, "stroke-width": a2(L.w0 * 1.35), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.94 }, E.G));
        E.hl.push({ h, paths });
      }
      E.tip = el("circle", { r: a2(L.w0 * 1.25), fill: L.col, opacity: 0 }, E.G);
      // Small chalk/pencil stick drawn at writer tip while actively drawing
      E.tool = el("path", { fill: "none", stroke: L.isPaper ? "#d4a438" : "#f7f5ec", "stroke-width": a2(Math.max(2.2, L.w0 * 1.5)), "stroke-linecap": "round", opacity: 0 }, E.G);
      return E;
    }

    function drawArch(E, o, t, on, S) {
      if (!E || !E.G) return;
      E.G.setAttribute("opacity", on ? 1 : 0);
      if (!on) return;
      const L = prepArch(o);
      let activeTip = null;
      if (L.done) {
        for (const it of E.items) {
          const R = partPoly(it.q.pl, it.q.cum, it.q.L + 1, null);
          it.a.setAttribute("d", R.d);
          if (it.b) it.b.setAttribute("d", partPoly(it.q.pl, it.q.cum, it.q.L + 1, it.q.jit).d);
        }
      } else {
        const u = clamp((t - L.t0) / Math.max(0.02, L.t1 - L.t0), 0, 1);
        let left = L.totL * u;
        for (const it of E.items) {
          if (left <= 0.01) {
            it.a.setAttribute("d", "");
            if (it.b) it.b.setAttribute("d", "");
            continue;
          }
          const ln = Math.min(it.q.L, left), R = partPoly(it.q.pl, it.q.cum, ln, null);
          it.a.setAttribute("d", R.d);
          if (it.b) it.b.setAttribute("d", partPoly(it.q.pl, it.q.cum, ln, it.q.jit).d);
          if (ln < it.q.L && u > 0 && u < 1) activeTip = R.end;
          left -= it.q.L;
        }
      }
      for (const H of E.hl) {
        const { h, paths } = H;
        if (t < h.at) { paths.forEach((p) => p.setAttribute("d", "")); continue; }
        let left = h.tot * clamp((t - h.at) / Math.max(0.02, h.dur), 0, 1);
        h.pls.forEach((plObj, idx) => {
          if (left <= 0.01) { paths[idx].setAttribute("d", ""); return; }
          const ln = Math.min(plObj.L, left), R = partPoly(plObj.pl, plObj.cum, ln, null);
          paths[idx].setAttribute("d", R.d);
          if (ln < plObj.L && t <= h.at + h.dur) activeTip = R.end;
          left -= plObj.L;
        });
      }
      if (activeTip && o.tip !== false) {
        E.tip.setAttribute("cx", a1(activeTip[0]));
        E.tip.setAttribute("cy", a1(activeTip[1]));
        E.tip.setAttribute("opacity", 0.78);
        if (o.writer) {
          const gp = gripOfArch(o, t), ex = gp[0] + (gp[0] - activeTip[0]) * 0.55, ey = gp[1] + (gp[1] - activeTip[1]) * 0.55;
          E.tool.setAttribute("d", `M${aP(activeTip)} L${a1(ex)},${a1(ey)}`);
          E.tool.setAttribute("opacity", 0.95);
        } else E.tool.setAttribute("opacity", 0);
      } else {
        E.tip.setAttribute("opacity", 0);
        E.tool.setAttribute("opacity", 0);
      }
      if (o.z != null) o._z = o.z;
    }

    function pointArch(E, o, name, t) {
      const L = prepArch(o);
      if (name === "tip") return tipAtArch(L, t);
      if (name === "grip") return gripOfArch(o, t);
      if (name && L.regions && L.regions[name]) {
        const b = L.regions[name];
        return L.mapUV([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]);
      }
      return hmapA(L.M, 0.5, 0.5);
    }

    if (OBJ.sketch && !OBJ.sketch._e44b) {
      const baseSk = OBJ.sketch;
      OBJ.sketch = {
        ...baseSk,
        make: (g, o, id) => (usesArch(o) ? makeArch(g, o, id) : baseSk.make(g, o, id)),
        draw: (E, o, t, on, S) => (usesArch(o) ? drawArch(E, o, t, on, S) : baseSk.draw(E, o, t, on, S)),
        gripPt: (o, t) => (usesArch(o) ? gripOfArch(o, t) : [o.x ?? 0, o.y ?? 0]),
        point: (E, o, name, t) => (usesArch(o) ? pointArch(E, o, name, t) : [o.x ?? 0, o.y ?? 0]),
        _e44b: true,
      };
    }
    OBJ.arch_plan = {
      make: (g, o, id) => makeArch(g, o, id),
      draw: (E, o, t, on, S) => drawArch(E, o, t, on, S),
      gripPt: (o, t) => gripOfArch(o, t),
      point: (E, o, name, t) => pointArch(E, o, name, t),
    };

    // ================================================================ OBJ `blueprint_roll` — 1942 cyanotype sheet unrolling / passed through gap
    // { type: "blueprint_roll", id?, x, y (sheet centre when unrolled, stage px), w? (164), h? (102), s?, rot? (0), flat? (0.52),
    //   unroll?: [t0, t1] | number (0 = rolled cylinder, 1 = open flat), passGap?: { from: [x0, y0], to: [x1, y1], at? (0), dur? (1.1),
    //   clip?: [[x, y], ...] } | [x, y], color? ("#1c4476"), ink? ("#e8f3fc"), art?: "shelter_1942" | "tubes_infill" | "fan_shafts",
    //   title?: string, smoke?: bool | [[t0, t1]] (thin smoke wisp drifting across/near the sheet, Day 26/27), by?: "<actor>", hand?: 1,
    //   front?, layer?, z? }
    function bpArtStrokes(art) {
      const L = [];
      // Outer border + bottom-right 1942 title block
      L.push(boxS(0.04, 0.06, 0.96, 0.94), boxS(0.66, 0.76, 0.96, 0.94), [[0.66, 0.85], [0.96, 0.85]], [[0.80, 0.76], [0.80, 0.94]]);
      if (art === "tubes_infill") {
        // Zoomed 1942 west end of north tube + 1956 brick infill + track store + Line 1 tunnel door
        L.push(boxS(0.10, 0.24, 0.44, 0.68), [[0.44, 0.30], [0.90, 0.30]], [[0.44, 0.62], [0.90, 0.62]], [[0.44, 0.46], [0.90, 0.46]]);
        L.push([[0.44, 0.28], [0.44, 0.64]], ...xMark(0.44, 0.46, 0.03), ...arrowS([0.56, 0.38], [0.34, 0.38], 0.025));
        L.push([[0.10, 0.48], [0.05, 0.42]], boxS(0.14, 0.30, 0.28, 0.40));
      } else if (art === "fan_shafts") {
        // 1942 ventilation fan housing + intake shafts rising to station
        L.push(arcS(0.32, 0.56, 0.12, 0.16, 0, 360, 18), [[0.20, 0.56], [0.44, 0.56]], [[0.32, 0.40], [0.32, 0.72]]);
        L.push([[0.44, 0.48], [0.68, 0.48], [0.78, 0.16]], [[0.44, 0.60], [0.72, 0.60], [0.83, 0.16]]);
        L.push(...arrowS([0.79, 0.22], [0.70, 0.50], 0.024), ...arrowS([0.64, 0.54], [0.48, 0.54], 0.024));
      } else {
        // Default `shelter_1942`: parallel North & South tubes, cross-passage mid-span, spiral stair, blast door, west infill
        L.push(boxS(0.14, 0.22, 0.84, 0.38), boxS(0.14, 0.52, 0.84, 0.68));
        L.push(boxS(0.46, 0.38, 0.52, 0.52)); // mid cross-passage
        L.push(arcS(0.75, 0.45, 0.04, 0.055, 0, 360, 14)); // spiral stair between tubes
        L.push([[0.84, 0.50], [0.84, 0.70]], [[0.84, 0.56], [0.92, 0.20]]); // blast door + shaft
        L.push([[0.14, 0.22], [0.14, 0.38]], boxS(0.06, 0.24, 0.14, 0.36)); // 1956 infill + store
        for (let u = 0.22; u <= 0.76; u += 0.135) L.push([[u, 0.17], [u, 0.20]], [[u, 0.70], [u, 0.73]]);
      }
      return L;
    }

    function bpPosAt(o, t) {
      let cx = o.x ?? 960, cy = o.y ?? 680;
      const PG = o.passGap;
      if (PG && typeof PG === "object" && !Array.isArray(PG) && Array.isArray(PG.from) && Array.isArray(PG.to)) {
        const u = smA((t - (PG.at ?? o.at ?? 0)) / Math.max(0.05, PG.dur ?? 1.1));
        cx = lerp(PG.from[0], PG.to[0], u);
        cy = lerp(PG.from[1], PG.to[1], u);
      }
      let un = 1;
      if (o.unroll !== undefined) un = clamp(kvA(o.unroll, t, 0), 0, 1);
      else if (PG) un = 0;
      return { cx, cy, un };
    }

    OBJ.blueprint_roll = {
      make(g, o, id) {
        const S0 = o._stage, uid = String(id || "bp").replace(/[^a-zA-Z0-9_-]/g, "") + "bp";
        let host = g;
        if (o.front && S0 && S0.front) host = S0.front;
        const defs = el("defs", {}, host);
        let root = host;
        if (o.passGap && o.passGap.clip && o.passGap.clip.length >= 3) {
          const cp = el("clipPath", { id: uid + "gc" }, defs);
          el("path", { d: "M" + o.passGap.clip.map(aP).join(" L") + " Z" }, cp);
          root = el("g", { "clip-path": `url(#${uid}gc)` }, host);
        }
        const E = { G: el("g", {}, root), uid, art: bpArtStrokes(o.art || "shelter_1942") };
        E.shClip = el("path", { d: "M0,0" }, el("clipPath", { id: uid + "sc" }, defs));
        E.shadow = el("path", { fill: "#000", opacity: 0.28 }, E.G);
        E.sheetG = el("g", { "clip-path": `url(#${uid}sc)` }, E.G);
        E.paper = el("path", { fill: o.color || "#1c4476", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.sheetG);
        E.grid = el("path", { fill: "none", stroke: "#4c7ab0", "stroke-width": 0.65, opacity: 0.45 }, E.sheetG);
        E.lines = el("path", { fill: "none", stroke: o.ink || "#e8f3fc", "stroke-width": 1.45, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.sheetG);
        E.crease = el("path", { fill: "none", stroke: "#0f294a", "stroke-width": 1.0, opacity: 0.45 }, E.sheetG);
        if (o.title) {
          E.title = el("text", { "text-anchor": "middle", "font-family": "IBM Plex Mono, monospace", "font-weight": 700, fill: o.ink || "#e8f3fc", opacity: 0.92 }, E.sheetG);
          E.title.textContent = String(o.title);
        }
        // Left anchor curl + right rolling cylinder (cream paper backing + Prussian blue inner lip + spiral end)
        E.rollL = el("path", { fill: "#dfd7c2", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.G);
        E.rollR = el("path", { fill: "#e6dec8", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.G);
        E.rollEnd = el("path", { fill: "#28538a", stroke: INK, "stroke-width": 1.3 }, E.G);
        E.band = el("path", { fill: "none", stroke: "#8c3b2b", "stroke-width": 2.0, "stroke-linecap": "round" }, E.G);
        E.smoke = Array.from({ length: 5 }, () => el("circle", { fill: "#cfd6dc", opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on, S) {
        if (o.layer === "actors" && S && S.actL && E.G.parentNode !== S.actL) { o.sortable = true; S.actL.appendChild(E.G); }
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const { cx, cy, un } = bpPosAt(o, t);
        const sc = o.s ?? 1, w = (o.w ?? 164) * sc, h = (o.h ?? 102) * sc;
        const Q = quadOfA({ x: cx, y: cy, w, h, centered: true, rot: o.rot || 0, flat: o.flat ?? (o.front ? 0 : 0.52) });
        const M = homogA(Q);
        o._z = o.z ?? Math.max(Q[2][1], Q[3][1]);

        const uEdge = clamp(0.06 + 0.94 * un, 0.06, 1);
        const cQ = [hmapA(M, 0, 0), hmapA(M, uEdge, 0), hmapA(M, uEdge, 1), hmapA(M, 0, 1)];
        E.shClip.setAttribute("d", "M" + cQ.map(aP).join(" L") + " Z");

        if (un > 0.02) {
          E.shadow.setAttribute("d", "M" + cQ.map(([px, py]) => `${a1(px + 3 * sc)},${a1(py + 5 * sc)}`).join(" L") + " Z");
          E.paper.setAttribute("d", "M" + Q.map(aP).join(" L") + " Z");
          let gd = "", ld = "";
          for (let k = 1; k <= 5; k++) {
            const u = k / 6;
            gd += `M${aP(hmapA(M, u, 0.06))} L${aP(hmapA(M, u, 0.94))} `;
          }
          for (let k = 1; k <= 3; k++) {
            const v = k / 4;
            gd += `M${aP(hmapA(M, 0.04, v))} L${aP(hmapA(M, 0.96, v))} `;
          }
          for (const st of E.art) ld += "M" + st.map(([u, v]) => aP(hmapA(M, u, v))).join(" L") + " ";
          E.grid.setAttribute("d", gd);
          E.lines.setAttribute("d", ld);
          E.lines.setAttribute("stroke-width", a2(Math.max(1.1, 1.45 * sc)));
          E.crease.setAttribute("d", `M${aP(hmapA(M, 0.5, 0.04))} L${aP(hmapA(M, 0.5, 0.96))}`);
          if (E.title) {
            const tp = hmapA(M, 0.5, 0.14);
            E.title.setAttribute("x", a1(tp[0]));
            E.title.setAttribute("y", a1(tp[1]));
            E.title.setAttribute("font-size", a1(Math.max(8, h * 0.095)));
          }
          E.sheetG.setAttribute("opacity", 1);
          E.shadow.setAttribute("opacity", 0.28);
        } else {
          E.sheetG.setAttribute("opacity", 0);
          E.shadow.setAttribute("opacity", 0);
        }

        // Left small edge curl + right rolling tube (thick when rolled up, thin curl when fully open)
        const radR = Math.max(3.2, (11.5 - 7.2 * un) * sc), radL = Math.max(2.6, 4.2 * sc);
        const cylD = (uPos, rPx) => {
          const pT = hmapA(M, uPos, 0), pB = hmapA(M, uPos, 1);
          const dx = pB[0] - pT[0], dy = pB[1] - pT[1], ln = Math.hypot(dx, dy) || 1, nx = -dy / ln, ny = dx / ln;
          return {
            body: `M${a1(pT[0] - nx * rPx)},${a1(pT[1] - ny * rPx - rPx * 0.35)} L${a1(pT[0] + nx * rPx)},${a1(pT[1] + ny * rPx - rPx * 0.35)} L${a1(pB[0] + nx * rPx)},${a1(pB[1] + ny * rPx)} L${a1(pB[0] - nx * rPx)},${a1(pB[1] - ny * rPx)} Z`,
            end: `M${a1(pB[0] - nx * rPx)},${a1(pB[1] - ny * rPx)} a${a1(rPx)},${a1(rPx * 0.55)} 0 1,0 ${a1(2 * nx * rPx)},${a1(2 * ny * rPx)} a${a1(rPx)},${a1(rPx * 0.55)} 0 1,0 ${a1(-2 * nx * rPx)},${a1(-2 * ny * rPx)} Z`,
            mid: [(pT[0] + pB[0]) / 2, (pT[1] + pB[1]) / 2, nx, ny],
          };
        };
        const CR = cylD(un <= 0.02 ? 0.5 : uEdge, radR);
        E.rollR.setAttribute("d", CR.body);
        E.rollEnd.setAttribute("d", CR.end);
        if (un > 0.08) {
          E.rollL.setAttribute("d", cylD(0, radL).body);
          E.rollL.setAttribute("opacity", 1);
          E.band.setAttribute("opacity", 0);
        } else {
          E.rollL.setAttribute("opacity", 0);
          const [mx, my, nx, ny] = CR.mid;
          E.band.setAttribute("d", `M${a1(mx - nx * radR)},${a1(my - ny * radR)} L${a1(mx + nx * radR)},${a1(my + ny * radR)}`);
          E.band.setAttribute("opacity", 0.95);
        }

        // Optional smoke test wisp rising & bending across the sheet (Day 26/27 air-draft test!)
        const smOn = inRngA(o.smoke, t);
        E.smoke.forEach((c, i) => {
          if (!smOn) { c.setAttribute("opacity", 0); return; }
          const age = (t * 0.65 + i / 5) % 1, sp = hmapA(M, 0.25 + age * 0.38, 0.55 - age * 0.25);
          c.setAttribute("cx", a1(sp[0] + Math.sin(t * 2.4 + i) * 6 * sc));
          c.setAttribute("cy", a1(sp[1] - age * 38 * sc));
          c.setAttribute("r", a1((4 + age * 14) * sc));
          c.setAttribute("opacity", a3(0.36 * Math.sin(Math.PI * age)));
        });
      },
      gripPt(o, t) {
        const { cx, cy, un } = bpPosAt(o, t), sc = o.s ?? 1, w = (o.w ?? 164) * sc, h = (o.h ?? 102) * sc;
        const Q = quadOfA({ x: cx, y: cy, w, h, centered: true, rot: o.rot || 0, flat: o.flat ?? 0.52 });
        const M = homogA(Q);
        return hmapA(M, un <= 0.02 ? 0.5 : clamp(0.06 + 0.94 * un, 0.06, 1), 0.5);
      },
      point(E, o, name, t) {
        return OBJ.blueprint_roll.gripPt(o, t);
      },
    };

    // ---------------------------------------------------------------- Mount `pre` hook: writer hand-tracking + blueprint `by` grip
    function heldAtA(A, t, h) {
      let p = h === 0 ? A.prop2 : A.prop;
      for (const q of A.do || []) {
        if (typeof q.t !== "number" || q.t > t) continue;
        const v = h === 0 ? q.prop2 : q.prop;
        if (v !== undefined) p = v;
      }
      return p ?? null;
    }

    function preArch(S) {
      let seq = 0;
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (!o) continue;
        if ((o.type === "sketch" || o.type === "arch_plan") && usesArch(o) && o.writer) {
          const A = S.actors && S.actors[o.writer];
          if (!A) continue;
          if (!o.id) hidA(o, "id", `__ap44_${seq++}`);
          const L = prepArch(o);
          if (!L.windows.length) continue;
          let st0 = null;
          try { st0 = actorState(A, L.windows[0][0], S.plate); } catch (e) { st0 = null; }
          const hs = st0 && Number.isFinite(st0.sNow) ? st0.sNow * (A.spec.height || 1) : 1;
          L.hs = hs;
          const cx = (L.Q[0][0] + L.Q[1][0] + L.Q[2][0] + L.Q[3][0]) / 4;
          if (o.side == null && st0) L.side = st0.x < cx ? -1 : 1;
          const hand = o.hand ?? 1, pk = hand === 0 ? "prop2" : "prop";
          const merged = [];
          for (const w of L.windows.slice().sort((a, b) => a[0] - b[0])) {
            const lst = merged[merged.length - 1];
            if (lst && w[0] - lst[1] < 0.65) lst[1] = Math.max(lst[1], w[1]);
            else merged.push([w[0], w[1]]);
          }
          const add = [];
          for (const [a, b] of merged) {
            const keep = heldAtA(A, a - 0.26, hand);
            add.push({ t: Math.max(0, a - 0.25), grip: { obj: o.id, hand, blend: 0.25, elbow: "down" }, [pk]: null, _auto: true, _ap44: o.id });
            add.push({ t: b + 0.12, grip: null, [pk]: keep, _auto: true, _ap44: o.id });
          }
          if (st0 && o.follow !== false) {
            const face = L.side < 0 ? 1 : -1, off = (o.reachOff ?? 22) * hs, goes = (A.do || []).filter((q) => q.go);
            const free = (a, b) => !goes.some((q) => q.t < b && q.t + (q.go.dur || 1) > a);
            let cur = st0.x, last = -9;
            for (const [a, b] of merged) {
              if (!free(a - 0.4, b + 0.4)) continue;
              for (let ts = Math.max(0, a - 0.3); ts <= b; ts += 0.1) {
                const tip = tipAtArch(L, clamp(ts + 0.35, a, b)), want = tip[0] - face * off;
                if (Math.abs(want - cur) > 15 * hs && ts - last > 0.55) {
                  const to = want + 4 * hs * Math.sign(want - cur);
                  add.push({ t: ts, go: { to: [to, st0.y], dur: 0.38, gait: "walk" }, _auto: true, _ap44: o.id });
                  cur = to; last = ts;
                }
              }
            }
          }
          A.do = [...(A.do || []).filter((q) => q._ap44 !== o.id), ...add].sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
        } else if (o.type === "blueprint_roll" && o.by) {
          const A = S.actors && S.actors[o.by];
          if (!A) continue;
          if (!o.id) hidA(o, "id", `__bp44_${seq++}`);
          const hand = o.hand ?? 1;
          const a = Array.isArray(o.unroll) ? o.unroll[0] : (o.passGap && o.passGap.at) ?? o.at ?? 0;
          const b = Array.isArray(o.unroll) ? o.unroll[1] : a + ((o.passGap && o.passGap.dur) ?? 1.2);
          const add = [
            { t: Math.max(0, a - 0.2), grip: { obj: o.id, hand, blend: 0.25, elbow: "down" }, _auto: true, _bp44: o.id },
            { t: b + 0.15, grip: null, _auto: true, _bp44: o.id },
          ];
          A.do = [...(A.do || []).filter((q) => q._bp44 !== o.id), ...add].sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
        }
      }
    }
    HOOKS.onMount("e044b_arch", { pre: (S) => { try { preArch(S); } catch (e) { /* safe */ } } });
  }
