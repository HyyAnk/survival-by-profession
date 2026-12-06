  // ================================================================ H2-E044 ENGINE PASS B · 4 · CHAINED 6-BUNK-FRAME CORRIDOR GATE &
  // BLAST-DOOR `hand_wheel` CROWBAR JAM (`jamBar`) (stage, 2026-12-06, no motion level).
  // Guide: pipeline/h2/guide/barricades.md & locks.md "H2-E044 pass B".
  // Strictly OPT-IN: `OBJ.bunk_gate` is a new object type; `OBJ.hand_wheel` without `jamBar` renders byte-identically.
  {
    const E44 = (window.H2Stage && window.H2Stage.E044B) || {};
    if (window.H2Stage) window.H2Stage.E044B = E44;
    const g1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const g2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const g3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const gP = (p) => `${g1(p[0])},${g1(p[1])}`;
    const polyG = (pts) => "M" + pts.map(gP).join(" L") + " Z";
    const hidG = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const smG = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const kvG = (k, t, d0) => {
      if (k == null) return d0;
      if (typeof k === "number") return k;
      if (!Array.isArray(k) || !k.length) return d0;
      if (t <= k[0][0]) return k[0][1];
      for (let i = 0; i < k.length - 1; i++) {
        if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smG((t - k[i][0]) / Math.max(0.01, k[i + 1][0] - k[i][0])));
      }
      return k[k.length - 1][1];
    };

    // ================================================================ OBJ `bunk_gate` — 6 Chained Steel Bunk Frames across 1.5 m Corridor
    // { type: "bunk_gate", id?, quad: [tl, tr, br, bl] (the gate across the narrow corridor; Camera G: seen edge-on / 3/4, dead LEFT, defenders RIGHT),
    //   gap?: [x0, y0, x1, y1] (40 cm chest-high fighting slot; default centered chest-high slot inside `quad`),
    //   frames? (6), chains?: [[x, y], ...], lean?: deg | [[t, deg]] (+deg leans toward defenders on RIGHT against taut chains, Day 13),
    //   tear?: { at, dur? (0.65), hingeSide?: "far" | "R" | "L", swingDeg?: 72, dir?: 1, spall?: true } (Day 17: near south-wall bolts tear out
    //   with tile spall & the whole gate swings inward around its far north-wall end!),
    //   cover?: "<plate>" | { plate, poly? } (corridor_open_* / _breached twin hiding painted closed gate), color? ("#4a525c"), z? }
    function bgBaseQuad(o) {
      if (Array.isArray(o.quad) && o.quad.length === 4) return o.quad.map((p) => [+p[0] || 0, +p[1] || 0]);
      const b = o.box || [880, 220, 990, 880];
      return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]];
    }

    function bgState(o, t) {
      const Q0 = bgBaseQuad(o);
      const leanDeg = kvG(o.lean, t, 0);
      const T = o.tear || null;
      let swing = 0, torn = false, tau = -1;
      if (T && Number.isFinite(T.at) && t >= T.at) {
        torn = true;
        tau = t - T.at;
        const dur = Math.max(0.12, T.dur ?? 0.65), u = clamp(tau / dur, 0, 1);
        const swMax = T.swingDeg ?? 72;
        const reb = tau > dur ? -swMax * 0.06 * Math.exp(-5 * (tau - dur)) * Math.abs(Math.sin(14 * (tau - dur))) : 0;
        swing = swMax * (1 - Math.pow(1 - u, 2.6)) + reb;
      }
      // Map normalized `(u across gate width 0=far/north .. 1=near/south or left..right, v height 0=top .. 1=floor)` -> stage `[x, y]`
      // In Camera G (side view looking north across corridor): `Q0[0]..Q0[1]` is top/far-north end, `Q0[3]..Q0[2]` is bottom/near-south bolted end!
      // Also supports `hingeSide: "L" | "R"` when a gate is seen face-on.
      const hSide = (T && T.hingeSide) || "far";
      const swDir = (T && T.dir) ?? 1; // +1 = swings RIGHT into the defenders' corridor
      const mapUV = (u, v) => {
        const top = [lerp(Q0[0][0], Q0[1][0], u), lerp(Q0[0][1], Q0[1][1], u)];
        const bot = [lerp(Q0[3][0], Q0[2][0], u), lerp(Q0[3][1], Q0[2][1], u)];
        let px = lerp(top[0], bot[0], v), py = lerp(top[1], bot[1], v);
        // Lean under dead pressure: upper/middle bows rightward (+x) while floor/wall bolts hold
        if (Math.abs(leanDeg) > 0.01) {
          const bow = Math.sin(Math.PI * clamp(v, 0, 1) * 0.85) * leanDeg * 2.1;
          px += bow;
          py += Math.abs(bow) * 0.08;
        }
        if (swing > 0.01) {
          const th = swing * D2R;
          if (hSide === "L" || hSide === "R") {
            const hx = hSide === "L" ? (Q0[0][0] + Q0[3][0]) / 2 : (Q0[1][0] + Q0[2][0]) / 2;
            const dx = px - hx;
            px = hx + dx * Math.cos(th) + swDir * Math.abs(dx) * Math.sin(th) * 0.45;
            py -= Math.abs(dx) * Math.sin(th) * 0.14;
          } else {
            // `hingeSide: "far"` (default Camera G layout rule!): far north wall (`v = 0..0.18` / `Q0[0]..Q0[1]`) stays hinged,
            // while near south wall (`v -> 1`, bolted by camera) tears loose and swings RIGHT (`+swDir`) into the corridor!
            const arm = Math.max(0, v - 0.06) * Math.hypot(Q0[3][0] - Q0[0][0], Q0[3][1] - Q0[0][1]);
            px += swDir * arm * Math.sin(th) * 0.72;
            py -= arm * (1 - Math.cos(th)) * 0.28;
          }
        }
        return [px, py];
      };

      // Chest-high 40 cm fighting slot in normalized `[u0, v0, u1, v1]`
      let gu0 = 0.18, gv0 = 0.34, gu1 = 0.82, gv1 = 0.50;
      if (Array.isArray(o.gap) && o.gap.length === 4) {
        const bx = [Math.min(Q0[0][0], Q0[3][0]), Math.min(Q0[0][1], Q0[1][1]), Math.max(Q0[1][0], Q0[2][0]), Math.max(Q0[2][1], Q0[3][1])];
        const bw = Math.max(10, bx[2] - bx[0]), bh = Math.max(10, bx[3] - bx[1]);
        gu0 = clamp((o.gap[0] - bx[0]) / bw, 0.08, 0.75);
        gu1 = clamp((o.gap[2] - bx[0]) / bw, gu0 + 0.12, 0.92);
        gv0 = clamp((o.gap[1] - bx[1]) / bh, 0.15, 0.72);
        gv1 = clamp((o.gap[3] - bx[1]) / bh, gv0 + 0.08, 0.86);
      }
      const gapPts = [mapUV(gu0, gv0), mapUV(gu1, gv0), mapUV(gu1, gv1), mapUV(gu0, gv1)];
      const gapBox = [
        Math.min(...gapPts.map((p) => p[0])),
        Math.min(...gapPts.map((p) => p[1])),
        Math.max(...gapPts.map((p) => p[0])),
        Math.max(...gapPts.map((p) => p[1])),
      ];
      return { Q0, leanDeg, swing, torn, tau, mapUV, gu0, gv0, gu1, gv1, gapPts, gapBox };
    }

    // Chain link path between two stage points `a` and `b` (`sag` = 0 when taut!)
    function chainLinksD(a, b, sag = 0) {
      const n = Math.max(3, Math.min(18, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)));
      let d = `M${gP(a)}`;
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        const px = lerp(a[0], b[0], u), py = lerp(a[1], b[1], u) + Math.sin(Math.PI * u) * sag;
        d += ` L${g1(px)},${g1(py)}`;
      }
      return d;
    }

    OBJ.bunk_gate = {
      gapBox: (o, t) => bgState(o, t ?? 0).gapBox,
      make(g, o, id) {
        const S = o._stage, uid = String(id || "bg").replace(/[^a-zA-Z0-9_-]/g, "") + "bg44";
        const r = rng(hash("bg44" + uid + (o.seed ?? 0)));
        const E = { G: el("g", {}, g), uid, spall: [] };
        if (o.cover && S && S.back) {
          const C = typeof o.cover === "string" ? { plate: o.cover } : o.cover, cg = el("g", { opacity: 0 }, null);
          if (C.poly && C.poly.length > 2) {
            const d = el("defs", {}, cg), cp = el("clipPath", { id: uid + "cv" }, d);
            el("path", { d: polyG(C.poly) }, cp);
            cg.setAttribute("clip-path", `url(#${uid}cv)`);
          }
          plateImage(S, cg, {}, C.plate);
          S.back.insertBefore(cg, S.back.firstChild);
          E.cov = cg;
        }
        const steel = o.color || "#4a525c", steelHi = "#697380", chCol = o.chainColor || "#7d8690";
        // Shadow + welded wire-mesh slats + 6 heavy tubular steel bunk frames (cut clear around the 40 cm chest-high fighting slot!)
        E.mesh = el("path", { fill: "none", stroke: "#2d333b", "stroke-width": 2.4, "stroke-linecap": "round" }, E.G);
        E.framesInk = el("path", { fill: "none", stroke: INK, "stroke-width": 10.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
        E.frames = el("path", { fill: "none", stroke: steel, "stroke-width": 6.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
        E.framesHi = el("path", { fill: "none", stroke: steelHi, "stroke-width": 2.0, "stroke-linecap": "round" }, E.G);
        // Chest-high fighting slot reinforced steel collar
        E.slotRimInk = el("path", { fill: "none", stroke: INK, "stroke-width": 8.4, "stroke-linejoin": "round" }, E.G);
        E.slotRim = el("path", { fill: "none", stroke: "#68727e", "stroke-width": 4.4, "stroke-linejoin": "round" }, E.G);
        // Heavy iron chains + wall anchor bolts
        E.chInk = el("path", { fill: "none", stroke: INK, "stroke-width": 7.4, "stroke-linecap": "round", "stroke-dasharray": "8 4" }, E.G);
        E.ch = el("path", { fill: "none", stroke: chCol, "stroke-width": 4.0, "stroke-linecap": "round", "stroke-dasharray": "8 4" }, E.G);
        E.bolts = el("path", { fill: "#2c3138", stroke: INK, "stroke-width": 1.6 }, E.G);
        // Near-wall bolt tear-out scar + flying cream tile shards & dust puffs (Day 17)
        E.scar = el("path", { fill: "#2b2622", stroke: INK, "stroke-width": 1.8, opacity: 0 }, E.G);
        if (o.tear && o.tear.spall !== false) {
          for (let k = 0; k < 16; k++) {
            const tile = k % 3 !== 0;
            E.spall.push({
              v: 0.55 + 0.42 * r(),
              vx: 90 + 260 * r(),
              vy: -140 - 220 * r(),
              sz: tile ? 5 + 7 * r() : 3.5 + 4 * r(),
              rot: (r() - 0.5) * 520,
              dly: r() * 0.08,
              e: el("path", { fill: tile ? "#e6dfd0" : "#454c54", stroke: INK, "stroke-width": 1.2, opacity: 0 }, E.G),
            });
          }
          E.puffs = Array.from({ length: 8 }, (_, i) => ({
            v: 0.58 + 0.38 * (i / 7),
            r0: 14 + 20 * r(),
            dx: 20 + 75 * r(),
            dy: (r() - 0.5) * 45,
            e: el("circle", { fill: "#cfc8ba", opacity: 0 }, E.G),
          }));
        } else E.puffs = [];
        return E;
      },
      draw(E, o, t, on, S) {
        if (S && S.actL && E.G.parentNode !== S.actL && o.front !== true) { o.sortable = true; S.actL.appendChild(E.G); }
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (E.cov) E.cov.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const St = bgState(o, t), M = St.mapUV, nf = Math.max(3, o.frames ?? 6);
        o._z = o.z ?? Math.max(St.Q0[2][1], St.Q0[3][1]);

        const inSlot = (u, v) => u > St.gu0 + 0.01 && u < St.gu1 - 0.01 && v > St.gv0 + 0.01 && v < St.gv1 - 0.01;
        let fd = "", md = "";
        // Outer perimeter + 6 vertical/cross bunk-frame rails, cleanly interrupted by the 40 cm chest-high fighting slot!
        for (let i = 0; i < nf; i++) {
          const u = i / (nf - 1);
          if (u > St.gu0 && u < St.gu1) {
            fd += `M${gP(M(u, 0))} L${gP(M(u, St.gv0))} M${gP(M(u, St.gv1))} L${gP(M(u, 1))} `;
          } else {
            fd += `M${gP(M(u, 0))} L${gP(M(u, 1))} `;
          }
        }
        // Horizontal bunk cross-members (top, above slot, below slot, knee, bottom)
        for (const v of [0.02, 0.18, St.gv0, St.gv1, 0.68, 0.85, 0.98]) {
          if (v > St.gv0 + 0.01 && v < St.gv1 - 0.01) {
            fd += `M${gP(M(0, v))} L${gP(M(St.gu0, v))} M${gP(M(St.gu1, v))} L${gP(M(1, v))} `;
          } else {
            fd += `M${gP(M(0, v))} L${gP(M(1, v))} `;
          }
        }
        // Bunk spring mesh grid inside upper & lower bays (keeping the fighting slot 100% open!)
        for (let k = 1; k <= 11; k++) {
          const v = k / 12;
          if (Math.abs(v - St.gv0) < 0.02 || Math.abs(v - St.gv1) < 0.02) continue;
          if (v > St.gv0 && v < St.gv1) {
            md += `M${gP(M(0.03, v))} L${gP(M(St.gu0, v))} M${gP(M(St.gu1, v))} L${gP(M(0.97, v))} `;
          } else {
            md += `M${gP(M(0.03, v))} L${gP(M(0.97, v))} `;
          }
        }
        for (let k = 1; k <= 8; k++) {
          const u = k / 9;
          if (u > St.gu0 && u < St.gu1) {
            md += `M${gP(M(u, 0.03))} L${gP(M(u, St.gv0))} M${gP(M(u, St.gv1))} L${gP(M(u, 0.97))} `;
          } else {
            md += `M${gP(M(u, 0.03))} L${gP(M(u, 0.97))} `;
          }
        }
        E.mesh.setAttribute("d", md);
        E.framesInk.setAttribute("d", fd);
        E.frames.setAttribute("d", fd);
        E.framesHi.setAttribute("d", fd);

        const sr = polyG(St.gapPts);
        E.slotRimInk.setAttribute("d", sr);
        E.slotRim.setAttribute("d", sr);

        // Chains: taut when leaning (`leanDeg > 0`), snapped & hanging from the near edge after `tear.at`!
        const Cpts = Array.isArray(o.chains) && o.chains.length
          ? o.chains
          : [[St.Q0[1][0] + 22, lerp(St.Q0[1][1], St.Q0[2][1], 0.22)], [St.Q0[2][0] + 26, lerp(St.Q0[1][1], St.Q0[2][1], 0.74)]];
        let cd = "", bd = "";
        Cpts.forEach((anc, idx) => {
          const v = idx === 0 ? 0.22 : 0.74, gPt = M(0.85, v);
          if (St.torn && idx > 0) {
            // Torn near chain hangs down swinging from the swinging gate!
            const sw = Math.sin(St.tau * 9) * Math.exp(-St.tau * 1.4) * 14;
            cd += chainLinksD(gPt, [gPt[0] + sw, gPt[1] + 54], 6) + " ";
          } else {
            const sag = St.leanDeg > 1 ? 0.5 : 8;
            cd += chainLinksD(gPt, anc, sag) + " ";
          }
          const rB = 4.5;
          bd += `M${g1(anc[0] - rB)},${g1(anc[1])} a${rB},${rB} 0 1,0 ${2 * rB},0 a${rB},${rB} 0 1,0 ${-2 * rB},0 Z `;
        });
        // Wrap-chains lashing the 6 bunk frames together around the chest-high slot
        cd += chainLinksD(M(0.08, St.gv0 - 0.03), M(0.92, St.gv0 - 0.03), 3) + " ";
        cd += chainLinksD(M(0.08, St.gv1 + 0.03), M(0.92, St.gv1 + 0.03), 3);
        E.chInk.setAttribute("d", cd);
        E.ch.setAttribute("d", cd);
        E.bolts.setAttribute("d", bd);

        // Near south-wall bolt tear-out scar + tile spall & dust puffs!
        if (St.torn) {
          const bA = [lerp(St.Q0[0][0], St.Q0[3][0], 0.65), lerp(St.Q0[0][1], St.Q0[3][1], 0.65)];
          const bB = [St.Q0[3][0] + 10, St.Q0[3][1] - 8];
          E.scar.setAttribute("d", `M${g1(bA[0] - 8)},${g1(bA[1])} L${g1(bA[0] + 12)},${g1(bA[1] + 18)} L${g1(bB[0] + 10)},${g1(bB[1])} L${g1(bB[0] - 10)},${g1(bB[1] - 12)} Z`);
          E.scar.setAttribute("opacity", 0.9);
          const floorY = Math.max(St.Q0[2][1], St.Q0[3][1]) + 10;
          E.spall.forEach((sp) => {
            const dt = St.tau - sp.dly;
            if (dt < 0 || dt > 1.35) { sp.e.setAttribute("opacity", 0); return; }
            const p0 = [lerp(St.Q0[0][0], St.Q0[3][0], sp.v), lerp(St.Q0[0][1], St.Q0[3][1], sp.v)];
            const x = p0[0] + sp.vx * dt, y = Math.min(floorY, p0[1] + sp.vy * dt + 0.5 * 1350 * dt * dt);
            const s = sp.sz, a = (sp.rot * dt) * D2R, ca = Math.cos(a), sa = Math.sin(a);
            const pts = [[-s, -s * 0.6], [s, -s * 0.5], [s * 0.8, s * 0.7], [-s * 0.7, s * 0.6]].map(([qx, qy]) => [x + qx * ca - qy * sa, y + qx * sa + qy * ca]);
            sp.e.setAttribute("d", polyG(pts));
            sp.e.setAttribute("opacity", g3(1 - smG((dt - 0.85) / 0.5)));
          });
          E.puffs.forEach((pf) => {
            if (St.tau > 1.1) { pf.e.setAttribute("opacity", 0); return; }
            const u = clamp(St.tau / 1.1, 0, 1), p0 = [lerp(St.Q0[0][0], St.Q0[3][0], pf.v), lerp(St.Q0[0][1], St.Q0[3][1], pf.v)];
            pf.e.setAttribute("cx", g1(p0[0] + pf.dx * Math.sqrt(u)));
            pf.e.setAttribute("cy", g1(p0[1] + pf.dy * u - 18 * u));
            pf.e.setAttribute("r", g1(pf.r0 * (0.4 + 0.95 * Math.sqrt(u))));
            pf.e.setAttribute("opacity", g3(0.75 * (1 - u)));
          });
        } else {
          E.scar.setAttribute("opacity", 0);
          E.spall.forEach((sp) => sp.e.setAttribute("opacity", 0));
          E.puffs.forEach((pf) => pf.e.setAttribute("opacity", 0));
        }
      },
      gripPt(o, t) {
        const St = bgState(o, t ?? 0);
        return St.mapUV(0.85, 0.48);
      },
      point(E, o, name, t) {
        const St = bgState(o, t ?? 0);
        if (name === "gap" || name === "slot") {
          const B = St.gapBox;
          return [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2];
        }
        return St.mapUV(0.5, 0.5);
      },
    };

    // ================================================================ `OBJ.hand_wheel` opt-in `jamBar` (Dorota's crowbar wedged in spokes, Day 30)
    // `jamBar: { at, by?: "<actor>", angle?: deg (-28), creep?: [[t, deg]], len?: px (2.4 * r), barColor?: "#3b4149" }`
    function jbAngle(o, t) {
      const J = o.jamBar;
      if (!J) return 0;
      const tJam = J.at ?? 0, tClamp = Math.min(t, tJam);
      let a = kvG(J.creep, tClamp, 0);
      if (t < tJam && J.creep) a += Math.sin(t * 42) * 0.9; // straining judder while creeping
      if (t >= tJam) {
        const dt = t - tJam;
        // Sharp metallic stop-jolt as the crowbar locks against the spokes & door frame
        a += -2.8 * Math.exp(-9 * dt) * Math.sin(28 * dt);
      }
      return a;
    }

    function jbBarPts(o, t) {
      const J = o.jamBar || {}, R = o.r || 42, ang = (J.angle ?? -28) * D2R;
      const L = J.len ?? Math.max(96, R * 2.85);
      // Tip wedged past opposite spoke (`-1.08 R`), handle extending out (`+L - 0.45 R`) where Dorota leans her weight
      const pTip = [o.x - Math.cos(ang) * R * 1.08, o.y - Math.sin(ang) * R * 1.08];
      const pEnd = [o.x + Math.cos(ang) * (L - R * 0.45), o.y + Math.sin(ang) * (L - R * 0.45)];
      const pGrip = [lerp(pTip[0], pEnd[0], 0.80), lerp(pTip[1], pEnd[1], 0.80)];
      return { pTip, pEnd, pGrip, ang, R };
    }

    if (OBJ.hand_wheel && !OBJ.hand_wheel._e44bJam) {
      const baseHW = OBJ.hand_wheel;
      OBJ.hand_wheel = {
        ...baseHW,
        make(g, o, id) {
          const E = baseHW.make(g, o, id);
          if (o && o.jamBar && E && E.G) {
            E.jbG = el("g", { opacity: 0 }, E.G);
            E.jbInk = el("path", { fill: "none", stroke: INK, "stroke-width": Math.max(9.0, (o.r || 40) * 0.24), "stroke-linecap": "round", "stroke-linejoin": "round" }, E.jbG);
            E.jbBar = el("path", { fill: "none", stroke: o.jamBar.barColor || "#56606c", "stroke-width": Math.max(5.2, (o.r || 40) * 0.14), "stroke-linecap": "round", "stroke-linejoin": "round" }, E.jbG);
            E.jbHi = el("path", { fill: "none", stroke: "#9aa5b2", "stroke-width": 1.8, "stroke-linecap": "round" }, E.jbG);
            E.jbSpark = el("path", { fill: "none", stroke: "#ffe082", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.jbG);
          }
          return E;
        },
        draw(E, o, t, on, S) {
          baseHW.draw(E, o, t, on, S);
          if (!on || !o || !o.jamBar || !E || !E.W) return;
          // Apply creep + lock rotation on top of base wheel rotation
          const curTr = E.W.getAttribute("transform") || "";
          const mRot = /rotate\(([-\d.]+)/.exec(curTr);
          const baseAng = mRot ? +mRot[1] : 0;
          const totAng = baseAng + jbAngle(o, t);
          E.W.setAttribute("transform", `rotate(${g2(totAng)} ${g1(o.x)} ${g1(o.y)})`);

          const J = o.jamBar, tJam = J.at ?? 0;
          if (t < tJam - 0.14) {
            E.jbG.setAttribute("opacity", 0);
            return;
          }
          // Slide crowbar smoothly through the spokes over 0.14 s into `tJam`
          const uIn = smG((t - (tJam - 0.14)) / 0.14);
          const { pTip, pEnd, ang } = jbBarPts(o, t);
          const slide = (1 - uIn) * 34;
          const sx = Math.cos(ang) * slide, sy = Math.sin(ang) * slide;
          const a = [pTip[0] + sx, pTip[1] + sy], b = [pEnd[0] + sx, pEnd[1] + sy];
          // Forged curved pry-claw at the wedged tip!
          const nx = -Math.sin(ang), ny = Math.cos(ang);
          const claw = [a[0] - Math.cos(ang) * 9 + nx * 8, a[1] - Math.sin(ang) * 9 + ny * 8];
          const d = `M${gP(claw)} Q${gP(a)} ${g1(lerp(a[0], b[0], 0.12))},${g1(lerp(a[1], b[1], 0.12))} L${gP(b)}`;
          E.jbInk.setAttribute("d", d);
          E.jbBar.setAttribute("d", d);
          E.jbHi.setAttribute("d", `M${g1(lerp(a[0], b[0], 0.15))},${g1(lerp(a[1], b[1], 0.15))} L${gP(b)}`);
          E.jbG.setAttribute("opacity", 1);

          const dt = t - tJam;
          if (dt >= 0 && dt <= 0.18) {
            E.jbSpark.setAttribute("d", `M${g1(o.x - 10)},${g1(o.y - 8)} L${g1(o.x - 20)},${g1(o.y - 16)} M${g1(o.x + 8)},${g1(o.y - 10)} L${g1(o.x + 18)},${g1(o.y - 18)}`);
            E.jbSpark.setAttribute("opacity", g3(1 - dt / 0.18));
          } else E.jbSpark.setAttribute("opacity", 0);
        },
        gripPt(o, t) {
          if (o && o.jamBar && (t ?? 0) >= (o.jamBar.at ?? 0) - 0.2) return jbBarPts(o, t ?? 0).pGrip;
          return baseHW.gripPt(o, t);
        },
        point(E, o, name, t) {
          if (o && o.jamBar && (name === "bar" || name === "jam")) return jbBarPts(o, t ?? 0).pGrip;
          return baseHW.point(E, o, name, t);
        },
        _e44bJam: true,
      };
    }

    // Mount pre hook:
    //  1) `gap_arms` with `gate: "<bunk_gate id>"` inherits `bunk_gate`'s fighting-slot `box` automatically if `box` is omitted.
    //  2) `hand_wheel` with `jamBar.by` grips the wedged crowbar and hides the actor's duplicate held `track_bar` once wedged!
    HOOKS.onMount("e044b_gate", {
      pre(S) {
        let seq = 0;
        for (const ob of S.objs || []) {
          const o = ob.o;
          if (!o) continue;
          if (o.type === "gap_arms" && o.gate && !o.box) {
            const gb = (S.objs || []).find((q) => q.o.type === "bunk_gate" && q.o.id === o.gate);
            if (gb) o.box = bgState(gb.o, 0).gapBox;
          }
          if (o.type === "hand_wheel" && o.jamBar && o.jamBar.by) {
            const A = S.actors && S.actors[o.jamBar.by];
            if (!A) continue;
            if (!o.id) hidG(o, "id", `__hw44_${seq++}`);
            const tj = o.jamBar.at ?? 0;
            const add = [
              { t: Math.max(0, tj - 0.18), grip: { obj: o.id, hand: 1, blend: 0.22, elbow: "down" }, prop: null, _auto: true, _jb44: o.id },
            ];
            A.do = [...(A.do || []).filter((q) => q._jb44 !== o.id), ...add].sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
          }
        }
      },
    });

    E44.gate = { bgState, jbBarPts };
  }
