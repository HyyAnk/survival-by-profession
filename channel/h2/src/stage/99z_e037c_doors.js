  // ================================================================ H2-E037 ENGINE PASS C · 3. HINGED LEAVES THAT HAD NO EFFECT (2026-11-29)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E037 pass C · doors and windows" (+ H2_SHOT_GUIDE "Doors that move" points there). No motion
  // level: a door that worked before draws exactly as before; only the cases that drew NOTHING (or a broken leaf) change, plus opt-in keys.
  // Before: a measured `leaf` without `open` corners (the lodge window, any door measured with quad + hinge only) threw in the draw, and a leaf
  // painted OPEN without `open` / `patch` threw in make — the `hinge` object silently had no effect. A shutter painted open FLAT against the
  // wall (180°) had no model at all.
  // Now `hinge { door, open, … }` also takes:
  //   swing?: "in" | "out" — the side the free edge swings to when the door has no measured `open` corners (default "in" = away from the
  //     camera: a door into a building; "out" = toward the camera: a casement window, a shutter, a gate toward us). The 90° corners are
  //     estimated from the closed quad (edge-on beside the hinge, a little smaller / bigger).
  //   fix?: { quad?, hinge?, open?, painted?: "closed" | "open", flat?: true, painted_quad?, patch?: { poly?, from? }, swing? } — merged over
  //     the plates_meta door for this shot (a door measured wrong, or a planner's corrected numbers until plates_meta is fixed).
  //     flat: the leaf is painted standing open FLAT against the wall (180°, a shutter folded back): `painted_quad` = where it is painted
  //     (default: the closed quad mirrored about the hinge edge); `open` then runs 0 … 2 (0 = shut over the opening, 1 = 90°, 2 = flat as
  //     painted), and the painted leaf's place is covered with the wall beside it (`patch.from`, default: one leaf width further out) while
  //     the leaf is away from it.
  //   paint?: { color?, style?: "boards" | "panels" | "glass" | "plain" (default boards), frame?: colour, knob?: true } — the leaf drawn in
  //     code (a flat painted leaf with ink edges + planks / panels / panes) instead of the plate's pixels: a painted-open leaf seen edge-on
  //     has no usable texture to stretch over the opening.
  {
    const H0 = OBJ.hinge;
    if (H0 && H0.make && H0.draw) {
      const P2x = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
      const HOF = { left: [0, 0, 3, 3], right: [1, 1, 2, 2], top: [0, 1, 1, 0], bottom: [3, 2, 2, 3] };
      const affX = (src, dst) => { // the matrix taking three src points onto three dst points
        const [[x1, y1], [x2, y2], [x3, y3]] = src, det = x1 * (y2 - y3) - x2 * (y1 - y3) + x3 * (y1 - y2) || 1e-9;
        const inv = [[(y2 - y3) / det, (y3 - y1) / det, (y1 - y2) / det], [(x3 - x2) / det, (x1 - x3) / det, (x2 - x1) / det], [(x2 * y3 - x3 * y2) / det, (x3 * y1 - x1 * y3) / det, (x1 * y2 - x2 * y1) / det]];
        const row = (k) => [0, 1, 2].map((r) => dst[0][k] * inv[r][0] + dst[1][k] * inv[r][1] + dst[2][k] * inv[r][2]);
        const X = row(0), Y = row(1);
        return `matrix(${X[0].toFixed(5)} ${Y[0].toFixed(5)} ${X[1].toFixed(5)} ${Y[1].toFixed(5)} ${X[2].toFixed(2)} ${Y[2].toFixed(2)})`;
      };
      const growX = (pts, px) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); return pts.map((p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + ((p[0] - c[0]) / d) * px, p[1] + ((p[1] - c[1]) / d) * px]; }); };
      // the 90° corners when none were measured: the free edge comes edge-on beside the hinge; "out" (toward the camera) a little bigger
      function estOpen(Q, hinge, swing) {
        const hc = HOF[hinge || "left"], out = swing === "out", k = out ? 0.09 : -0.07, side = 0.2;
        const mid = Q.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]);
        return Q.map((q, i) => {
          const H = Q[hc[i]]; if (hc[i] === i) return q.slice();
          const v = /left|right/.test(hinge || "left") ? [H[0] + (q[0] - H[0]) * side, q[1] + (q[1] - mid[1]) * k * 2] : [q[0] + (q[0] - mid[0]) * k * 2, H[1] + (q[1] - H[1]) * side];
          return v;
        });
      }
      const mirror = (Q, hinge) => { const hc = HOF[hinge || "left"]; return Q.map((q, i) => { const H = Q[hc[i]]; return hc[i] === i ? q.slice() : [2 * H[0] - q[0], 2 * H[1] - q[1]]; }); };
      const needX = (D, o) => D && D.kind === "leaf" && (!Array.isArray(D.open) || (D.painted === "open" && !Array.isArray(D.open) && !(D.patch && D.patch.poly)) || o.fix || o.paint || o.swing || D.flat);
      function effDoor(D0, o) {
        const D = { ...D0, ...(o.fix || {}) }, Q = D.quad;
        if (D.flat) { D.painted = "open"; D.painted_quad = D.painted_quad || mirror(Q, D.hinge); }
        if (!Array.isArray(D.open) || (o.fix && o.fix.quad && !(o.fix.open))) D.open = estOpen(Q, D.hinge, o.swing || D.swing || (D.flat ? "out" : "in"));
        if (D.painted === "open") {
          const pq = D.flat ? D.painted_quad : D.open, hc = HOF[D.hinge || "left"], hi = [0, 1, 2, 3].filter((i) => hc[i] === i), fr = [0, 1, 2, 3].filter((i) => hc[i] !== i);
          const H = pq[hi[0]], Fp = pq[fr[0]], w = [Fp[0] - H[0], Fp[1] - H[1]];
          D.patch = { poly: (D.patch && D.patch.poly) || pq, from: (D.patch && D.patch.from) || (D.flat ? [-(w[0] * 1.05), -(w[1] * 1.05)].map((v) => Math.round(v)) : [0, 40]) };
        }
        return D;
      }
      OBJ.hinge = {
        ...H0,
        make(g, o, id) {
          const S = o._stage, doors = o.door && S ? plateMeta(S.plate).doors || null : null, D0 = doors && doors[o.door];
          if (!needX(D0, o)) return H0.make(g, o, id);
          const D = effDoor(D0, o);
          doors[o.door] = D; let E;
          try { E = H0.make(g, o, id); } finally { doors[o.door] = D0; }
          if (!E) return E;
          E.D = D; E._x37 = true;
          if (o.paint) { const P = o.paint === true ? {} : o.paint; E.pc = el("g", {}, E.G); E.pcPanel = el("path", { fill: P.color || "#6b5137", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, E.pc); E.pcLines = el("path", { fill: "none", stroke: shadeHex(P.color || "#6b5137", 0.6), "stroke-width": 1, "stroke-linecap": "round" }, E.pc); E.pcGlass = el("path", { fill: "#2a3440", stroke: "none", opacity: 0.85 }, E.pc); E.pcKnob = el("path", { fill: "none", stroke: "#202020", "stroke-width": 2.2, "stroke-linecap": "round" }, E.pc); if (E.tint) E.G.appendChild(E.tint); }
          return E;
        },
        draw(E, o, t, on, S) {
          const r = H0.draw(E, o, t, on, S);
          if (!E || !E._x37 || !E.D || !E.pieces) return r;
          const D = E.D, Q = D.quad, O = D.open, hc = HOF[D.hinge || "left"], vmax = D.flat ? 2 : 1;
          let dx = 0; for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 58) * (amp ?? 2) * (1 - (t - a) / d);
          const v = clamp(keyAt(o.open, t, D.painted === "open" ? vmax : 0), 0, vmax), th = (v * Math.PI) / 2, c = Math.cos(th), sn = Math.sin(th);
          const cur = Q.map((q, i) => { const H = Q[hc[i]]; if (hc[i] === i) return [q[0] + dx, q[1]]; return [H[0] + (q[0] - H[0]) * c + (O[i][0] - H[0]) * sn + dx, H[1] + (q[1] - H[1]) * c + (O[i][1] - H[1]) * sn]; });
          if (!cur.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) return r;
          const src = D.painted === "open" ? (D.flat ? D.painted_quad : O) : Q, tris = [[0, 1, 3], [1, 2, 3]];
          E.pieces.forEach((p, k) => { const T = tris[k]; p.poly.setAttribute("points", growX(T.map((i) => cur[i]), 0.7).map(P2x).join(" ")); p.img.setAttribute("transform", affX(T.map((i) => src[i]), T.map((i) => cur[i]))); p.g.setAttribute("opacity", on && !o.paint ? 1 : 0); });
          if (E.tint) E.tint.setAttribute("points", on ? cur.map(P2x).join(" ") : "0,0");
          if (E.under) E.under.setAttribute("opacity", on && !E.seeThrough && (D.painted === "open" ? v < vmax - 0.001 : v > 0.001) ? 1 : 0);
          if (E.pc) {
            const P = o.paint === true ? {} : o.paint, st = P.style || "boards", L = (u, w) => { const a = [lerp(cur[0][0], cur[1][0], u), lerp(cur[0][1], cur[1][1], u)], b = [lerp(cur[3][0], cur[2][0], u), lerp(cur[3][1], cur[2][1], u)]; return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)]; };
            E.pc.setAttribute("opacity", on ? 1 : 0);
            E.pcPanel.setAttribute("d", `M${cur.map(P2x).join(" L")} Z`);
            const wpx = Math.hypot(cur[1][0] - cur[0][0], cur[1][1] - cur[0][1]); let ln = "", gl = "";
            if (st === "boards") for (let k = 1; k < 5; k++) ln += `M${P2x(L(k / 5, 0.03))} L${P2x(L(k / 5, 0.97))} `;
            else if (st === "panels") ln = `M${P2x(L(0.15, 0.08))} L${P2x(L(0.85, 0.08))} L${P2x(L(0.85, 0.45))} L${P2x(L(0.15, 0.45))} Z M${P2x(L(0.15, 0.55))} L${P2x(L(0.85, 0.55))} L${P2x(L(0.85, 0.92))} L${P2x(L(0.15, 0.92))} Z`;
            else if (st === "glass") { gl = `M${P2x(L(0.12, 0.08))} L${P2x(L(0.88, 0.08))} L${P2x(L(0.88, 0.92))} L${P2x(L(0.12, 0.92))} Z`; ln = `M${P2x(L(0.5, 0.08))} L${P2x(L(0.5, 0.92))} M${P2x(L(0.12, 0.5))} L${P2x(L(0.88, 0.5))}`; }
            E.pcLines.setAttribute("d", wpx > 3 ? ln || "M0,0" : "M0,0"); E.pcGlass.setAttribute("d", gl || "M0,0");
            const free = hc[1] === 1 ? 0.12 : 0.88; E.pcKnob.setAttribute("d", P.knob === false || st === "glass" ? "M0,0" : `M${P2x(L(free, 0.5))} L${P2x(L(free + 0.01, 0.5))}`);
          }
          return r;
        },
      };
      // planners' helper (and doc check): the effective door this shot draws
      if (window.H2Stage) window.H2Stage.DOOR37 = { effDoor, estOpen };
    }
  }
  // ---- H2-E037 engine pass C · 3. doors END
