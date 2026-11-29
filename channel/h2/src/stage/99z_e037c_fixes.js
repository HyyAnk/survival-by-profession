  // ================================================================ H2-E037 ENGINE PASS C · 4–5. ROLL DOOR SLATS, SMALL BREAKER LEVERS (2026-11-29)
  // Guide: pipeline/h2/H2_SHOT_GUIDE.md "Doors that move" → guide/set-pieces.md "H2-E037 pass C". No motion level.
  // 4. rolldoor `slat?: "top" | n` (object key, or `src.slat` on the plates_meta door): the code curtain repeats THAT painted slat of
  //    `src.quad` (0 = the top one, counted down; "top" = 0) instead of the lowest one. The lowest painted slat is often hidden behind what
  //    stands in front of the door (Auto Care: the tyre rack, the car on its lift), and every moving slat used to copy that car / rack.
  //    `slat: "clean"` = the slat with the least change across it (the engine cannot see pixels, so "clean" = the top one unless the door
  //    gives `src.clean: n`). The curtain's travel (where it stops under the drum) is unchanged.
  // 5. breaker `box: false` (a handle on a painted panel): the grip / hub / lever width scale with the handle's length (a 12 px handle
  //    used to carry a 9 px black grip and a 4 px hub — a black blob); the grip takes the handle's colour, darkened, unless `grip` is set.
  {
    const RD = OBJ.rolldoor;
    if (RD && RD.make && RD.draw) {
      const slatOf = (o, D) => { const v = o.slat ?? (D.src && D.src.slat); if (v == null) return null; if (v === "top") return 0; if (v === "clean") return D.src.clean ?? 0; return Math.max(0, Math.floor(+v || 0)); };
      OBJ.rolldoor = {
        ...RD,
        make(g, o, id) {
          const E = RD.make(g, o, id);
          const D = E && E.plateDoor && E.D;
          if (!D || D.kind !== "roll" || !D.src || !Array.isArray(D.src.quad)) return E;
          const j = slatOf(o, D); if (j == null) return E;
          const n = D.src.slats || 1, k = Math.min(j, n - 1), SQ = D.src.quad, L = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
          const w0 = k / n, w1 = (k + 1) / n, band = [L(SQ[0], SQ[3], w0), L(SQ[1], SQ[2], w0), L(SQ[1], SQ[2], w1), L(SQ[0], SQ[3], w1)];
          // the draw maps slat pieces from D.src.quad split in `slats` bands and cycles the lowest `cycle`: one band, one slat
          E.D = { ...D, src: { ...D.src, quad: band, slats: 1, cycle: 1 } };
          return E;
        },
        // `paint: true | { color? ("#5d6a73" dark steel), line? }` — the moving curtain drawn in code: flat steel slats with an ink seam each, the
        // bottom rail darker, on exactly the pieces the plate copy would show (a door whose whole painted curtain is hidden behind a rack).
        draw(E, o, t, on, S) {
          const r = RD.draw(E, o, t, on, S);
          if (!o.paint || !E || !E.plateDoor || !E.pieces || !E.D || E.D.kind !== "roll") return r;
          const P = o.paint === true ? {} : o.paint, col = P.color || "#5d6a73";
          if (!E.pc37) { E.pc37 = el("g", {}, E.G); E.pcF = el("path", { fill: col, stroke: "none" }, E.pc37); E.pcR = el("path", { fill: shadeHex(col, 0.62), stroke: "none" }, E.pc37); E.pcL = el("path", { fill: "none", stroke: P.line || shadeHex(col, 0.45), "stroke-width": 1.4, "stroke-linecap": "round" }, E.pc37); E.pcE = el("path", { fill: "none", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.pc37); if (E.tint) E.G.appendChild(E.tint); }
          let fill = "", rail = "", seams = "", all = [];
          E.pieces.forEach((p, k) => {
            if (p.g.getAttribute("opacity") !== "1" && p.g.getAttribute("opacity") !== 1) return;
            const q = String(p.poly.getAttribute("points") || "").trim().split(/\s+/).map((s) => s.split(",").map(Number)); if (q.length < 4 || q.some((v) => !Number.isFinite(v[0]))) return;
            const d = `M${q.map((v) => v[0].toFixed(1) + "," + v[1].toFixed(1)).join(" L")} Z`;
            if (k === 0) rail += d; else { fill += d; seams += `M${q[3][0].toFixed(1)},${q[3][1].toFixed(1)} L${q[2][0].toFixed(1)},${q[2][1].toFixed(1)} `; }
            all.push(q); p.g.setAttribute("opacity", 0);
          });
          E.pcF.setAttribute("d", fill || "M0,0"); E.pcR.setAttribute("d", rail || "M0,0"); E.pcL.setAttribute("d", seams || "M0,0");
          if (all.length) { const xs = all.flat().map((v) => v[0]), ys = all.flat().map((v) => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); E.pcE.setAttribute("d", `M${x0.toFixed(1)},${y0.toFixed(1)} L${x0.toFixed(1)},${y1.toFixed(1)} M${x1.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} M${x0.toFixed(1)},${y1.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)}`); }
          else E.pcE.setAttribute("d", "M0,0");
          E.pc37.setAttribute("opacity", on && all.length ? 1 : 0);
          return r;
        },
      };
    }
    const BK = OBJ.breaker;
    if (BK && BK.draw) {
      const num = (s) => (s || "").match(/-?\d+(\.\d+)?/g)?.map(Number) || [];
      const pp2 = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
      OBJ.breaker = {
        ...BK,
        draw(E, o, t, on, S) {
          const r = BK.draw(E, o, t, on, S);
          if (o.box !== false || !on || !E || !E.rod) return r;
          const v = num(E.rod.getAttribute("d")); if (v.length < 4) return r;
          const P = [v[0], v[1]], T = [v[2], v[3]], L = Math.hypot(T[0] - P[0], T[1] - P[1]); if (L < 0.5) return r;
          // a handle long enough for its grip (the base grip 7·s ≤ 0.45 of the handle) draws exactly as before
          const s0 = (+E.hub.getAttribute("r") || 3.2) / 3.2; if (7 * s0 <= 0.45 * L) return r;
          const ux = (T[0] - P[0]) / L, uy = (T[1] - P[1]) / L, nx = -uy, ny = ux;
          const w2 = +E.rod2.getAttribute("stroke-width") || 3, lw = Math.min(w2, Math.max(1.2, 0.2 * L));
          E.rod2.setAttribute("stroke-width", lw.toFixed(2)); E.rod.setAttribute("stroke-width", (lw + Math.min(2.4, 0.12 * L + 0.8)).toFixed(2));
          const hr = Math.min(+E.hub.getAttribute("r") || 3, Math.max(1, 0.16 * L)); E.hub.setAttribute("r", hr.toFixed(2));
          const gl = Math.min(0.3 * L, 7), gw = Math.min(lw * 0.85, 2.6), g0 = [T[0] - ux * gl, T[1] - uy * gl];
          E.knob.setAttribute("d", `M${pp2([g0[0] + nx * gw, g0[1] + ny * gw])} L${pp2([T[0] + nx * gw, T[1] + ny * gw])} Q${pp2([T[0] + ux * gw * 1.6, T[1] + uy * gw * 1.6])} ${pp2([T[0] - nx * gw, T[1] - ny * gw])} L${pp2([g0[0] - nx * gw, g0[1] - ny * gw])} Z`);
          if (!o.grip) E.knob.setAttribute("fill", shadeHex(o.handle || "#c8322a", 0.55));
          E.knob.setAttribute("stroke-width", Math.min(1.4, 0.1 * L + 0.4).toFixed(2));
          return r;
        },
      };
    }
  }
  // ---- H2-E037 engine pass C · 4–5 END
