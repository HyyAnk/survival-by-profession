  // ================================================================ H2-E042 ENGINE PASS D · 3-D GUNFIGHT COVER & GUARDRAIL BEAM (stage, 2026-12-06)
  // Mile 90 tollbooth gunfight cover & Bay Bridge salvaged W-beam planks — guide/set-pieces.md & docs/h2-engine-passes.md.
  // Strictly additive / 100% opt-in (new OBJ types only, auto-sorted last without manifest edit — zero diff on existing shots):
  //   · OBJ `guardrail_beam`: `{ type: "guardrail_beam", id?, x, y, len? (3.6), w? (18), rot? (-8), s? (1), color? ("#8f98a3"), at?, until?, go?: { to: [x2, y2], at, dur, rotTo?, ease? }, z? }`
  //   · OBJ `concrete_pillar`: `{ type: "concrete_pillar", id?, x, y, w? (58), h? (230), d? (30), side? (-1|1), top_cap? (true), pedestal? (true), hazard? (false), color? ("#787f87"), s? (1), chips?: [{ t, rx?, ry?, sz? }], at?, until?, z? }`
  //   · OBJ `concrete_barrier`: `{ type: "concrete_barrier", id?, x, y, len? (175), h? (86), d? (36), yaw? (-12), side? (-1|1), hazard? (false), color? ("#7c838b"), s? (1), chips?: [{ t, u?, ry?, sz? }], at?, until?, z? }`
  {
    const C_INK = "#101317";
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const f2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const hidD = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const rndD = (s) => {
      let h = 2166136261; s = String(s);
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
      return (h >>> 0) / 4294967296;
    };
    const parseHexD = (hex, fb = [120, 127, 135]) => {
      const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(hex || "").trim());
      if (!m) return fb;
      const s = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
      const n = parseInt(s, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const toHexD = (rgb) => "#" + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
    const shadeD = (hex, k) => toHexD(parseHexD(hex).map((c) => c * k));
    const mixD = (hexA, hexB, u) => {
      const a = parseHexD(hexA), b = parseHexD(hexB), k = clamp(u, 0, 1);
      return toHexD([lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]);
    };
    const qD = (pts) => (pts.length ? `M${pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" L")} Z` : "");
    const openD = (pts) => (pts.length ? `M${pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" L")}` : "");
    const segD = (a, b) => `M${f1(a[0])},${f1(a[1])} L${f1(b[0])},${f1(b[1])} `;
    const p2Lerp = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

    // Sutherland-Hodgman 1-D diagonal stripe clipper inside any 2-D quad [B0, B1, T1, T0] (zero <clipPath> DOM overhead)
    const clipHalf = (poly, fn) => {
      const out = [], n = poly.length;
      if (!n) return out;
      for (let i = 0; i < n; i++) {
        const A = poly[i], B = poly[(i + 1) % n], va = fn(A), vb = fn(B);
        if (va >= 0) out.push(A);
        if ((va >= 0) !== (vb >= 0)) {
          const k = va / (va - vb || 1e-6);
          out.push([lerp(A[0], B[0], k), lerp(A[1], B[1], k)]);
        }
      }
      return out;
    };
    const hazardStripesD = (B0, B1, T1, T0, nStripes, tilt = 0.32) => {
      const mapUV = ([u, v]) => p2Lerp(p2Lerp(B0, B1, u), p2Lerp(T0, T1, u), v);
      const step = 1 / Math.max(2, nStripes), w = step * 0.52;
      let d = "";
      for (let k = -2; k <= nStripes + 2; k++) {
        const a0 = k * step, a1 = a0 + w;
        let poly = [[0, 0], [1, 0], [1, 1], [0, 1]];
        poly = clipHalf(poly, ([u, v]) => (u - tilt * v) - a0);
        poly = clipHalf(poly, ([u, v]) => a1 - (u - tilt * v));
        if (poly.length >= 3) d += qD(poly.map(mapUV)) + " ";
      }
      return d;
    };

    // Fused-take clock helper: if a shot was fused into a master take (o.at shifted > 0 while sub-events stay shot-local), align sub-times
    const baseTimeD = (o, S, minSubT) => {
      const inTake = !!(S && S.shot && (S.shot.take || (S.shot.stage && S.shot.stage.take)));
      if (inTake && (o.at || 0) > 0 && Number.isFinite(minSubT) && minSubT < o.at - 1e-3) return o.at;
      return 0;
    };

    // Shared concrete bullet-chip pool builder & renderer (permanent jagged crater + 0.28s concrete dust/spall burst)
    const makeChipsD = (root, list, tag) => (list || []).map((c, i) => ({
      c,
      i,
      seed: `${tag}_${i}_${c && c.t}`,
      scar: el("path", { d: "M0,0", fill: "#b2bac3", stroke: "#3a4047", "stroke-width": 1.1, "stroke-linejoin": "round", opacity: 0 }, root),
      pit: el("path", { d: "M0,0", fill: "#1e2227", stroke: C_INK, "stroke-width": 0.9, "stroke-linejoin": "round", opacity: 0 }, root),
      cracks: el("path", { d: "M0,0", fill: "none", stroke: "#23282e", "stroke-width": 1.05, "stroke-linecap": "round", opacity: 0 }, root),
      puff1: el("circle", { cx: 0, cy: 0, r: 1, fill: "#e9eef2", opacity: 0 }, root),
      puff2: el("circle", { cx: 0, cy: 0, r: 1, fill: "#c6cdd5", opacity: 0 }, root),
      frags: Array.from({ length: 6 }, (_, k) => el("path", { d: "M0,0", fill: k % 2 ? "#8e969f" : "#434950", stroke: C_INK, "stroke-width": 0.9, "stroke-linejoin": "round", opacity: 0 }, root)),
      streaks: el("path", { d: "M0,0", fill: "none", stroke: "#eef3f7", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, root),
    }));

    const drawChipItemD = (it, shotTime, cx, cy, outX, outY, sc) => {
      const t0 = it.c && it.c.t != null ? it.c.t : 0;
      if (shotTime < t0) {
        it.scar.setAttribute("opacity", 0); it.pit.setAttribute("opacity", 0); it.cracks.setAttribute("opacity", 0);
        it.puff1.setAttribute("opacity", 0); it.puff2.setAttribute("opacity", 0);
        it.frags.forEach((e) => e.setAttribute("opacity", 0)); it.streaks.setAttribute("opacity", 0);
        return;
      }
      const sz = (it.c.sz ?? 1) * sc, tau = shotTime - t0;
      // 1) Permanent jagged concrete spall crater & hairline cracks
      const scarPts = [], pitPts = [];
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + rndD(it.seed + "sa" + k) * 0.45;
        const rS = (6.4 + 4.4 * rndD(it.seed + "sr" + k)) * sz;
        scarPts.push([cx + Math.cos(a) * rS, cy + Math.sin(a) * rS * 0.88]);
        if (k < 5) {
          const aP = (k / 5) * Math.PI * 2 + rndD(it.seed + "pa" + k) * 0.5;
          const rP = (2.8 + 2.2 * rndD(it.seed + "pr" + k)) * sz;
          pitPts.push([cx + Math.cos(aP) * rP, cy + Math.sin(aP) * rP * 0.85]);
        }
      }
      let crk = "";
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.35 + rndD(it.seed + "ca" + k) * 0.7;
        const r0 = 3.5 * sz, r1 = (10 + 8 * rndD(it.seed + "cr" + k)) * sz;
        const mx = cx + Math.cos(a + 0.14) * ((r0 + r1) * 0.52), my = cy + Math.sin(a + 0.14) * ((r0 + r1) * 0.52);
        crk += `M${f1(cx + Math.cos(a) * r0)},${f1(cy + Math.sin(a) * r0)} L${f1(mx)},${f1(my)} L${f1(cx + Math.cos(a - 0.08) * r1)},${f1(cy + Math.sin(a - 0.08) * r1)} `;
      }
      it.scar.setAttribute("d", qD(scarPts)); it.scar.setAttribute("stroke-width", f1(Math.max(0.8, 1.1 * sc))); it.scar.setAttribute("opacity", "0.92");
      it.pit.setAttribute("d", qD(pitPts)); it.pit.setAttribute("stroke-width", f1(Math.max(0.7, 0.9 * sc))); it.pit.setAttribute("opacity", "0.96");
      it.cracks.setAttribute("d", crk); it.cracks.setAttribute("stroke-width", f1(Math.max(0.75, 1.05 * sc))); it.cracks.setAttribute("opacity", "0.85");

      // 2) Short 0.28s burst of flying concrete dust & angular spall chips right at impact t
      const dur = 0.28;
      if (tau > dur) {
        it.puff1.setAttribute("opacity", 0); it.puff2.setAttribute("opacity", 0);
        it.frags.forEach((e) => e.setAttribute("opacity", 0)); it.streaks.setAttribute("opacity", 0);
        return;
      }
      const u = tau / dur;
      const p1x = cx + outX * (4 + 22 * u) * sz, p1y = cy + outY * (4 + 16 * u) * sz - 8 * u * sz;
      const p2x = cx + outX * (10 + 36 * u) * sz, p2y = cy + outY * (6 + 22 * u) * sz - 14 * u * sz;
      it.puff1.setAttribute("cx", f1(p1x)); it.puff1.setAttribute("cy", f1(p1y));
      it.puff1.setAttribute("r", f1((6 + 18 * u) * sz)); it.puff1.setAttribute("opacity", f2((tau < 0.06 ? 0.9 : 0.72) * (1 - u)));
      it.puff2.setAttribute("cx", f1(p2x)); it.puff2.setAttribute("cy", f1(p2y));
      it.puff2.setAttribute("r", f1((4 + 14 * u) * sz)); it.puff2.setAttribute("opacity", f2(0.58 * (1 - u)));

      let stD = "";
      const baseAng = Math.atan2(outY - 0.35, outX || -1);
      it.frags.forEach((fe, k) => {
        const rA = rndD(it.seed + "fa" + k), rS = rndD(it.seed + "fs" + k);
        const ang = baseAng + (rA - 0.5) * 1.55;
        const spd = (95 + 145 * rS) * sz;
        const fx = cx + Math.cos(ang) * spd * tau;
        const fy = cy + Math.sin(ang) * spd * tau + 0.5 * 560 * sc * tau * tau;
        const fs = (2.2 + 2.8 * rS) * sz * (1 - u * 0.35);
        const rot = tau * (12 + 18 * rA) + k;
        const c0 = [fx + Math.cos(rot) * fs, fy + Math.sin(rot) * fs];
        const c1 = [fx + Math.cos(rot + 2.1) * fs * 1.15, fy + Math.sin(rot + 2.1) * fs * 1.15];
        const c2 = [fx + Math.cos(rot + 4.2) * fs * 0.9, fy + Math.sin(rot + 4.2) * fs * 0.9];
        fe.setAttribute("d", qD([c0, c1, c2]));
        fe.setAttribute("stroke-width", f1(Math.max(0.65, 0.85 * sc)));
        fe.setAttribute("opacity", f2(0.95 * (1 - u * 0.75)));
        if (k < 4) {
          const tx0 = fx - Math.cos(ang) * 11 * sz * (1 - u * 0.4), ty0 = fy - Math.sin(ang) * 11 * sz * (1 - u * 0.4);
          stD += segD([tx0, ty0], [fx, fy]);
        }
      });
      it.streaks.setAttribute("d", stD);
      it.streaks.setAttribute("stroke-width", f1(Math.max(0.9, 1.5 * sz * (1 - u * 0.5))));
      it.streaks.setAttribute("opacity", f2(0.85 * (1 - u)));
    };

    // ================================================================ 1. OBJ `guardrail_beam` (salvaged wide corrugated W-beam steel plank)
    if (!OBJ.guardrail_beam) {
      OBJ.guardrail_beam = {
        make(g, o) {
          const root = el("g", {}, g);
          const S = o._stage; if (S) { const ob = S.objs.find((x) => x.o === o); if (ob) ob.sortable = true; }
          const xform = el("g", {}, root);
          const edge = el("path", { d: "M0,0", fill: "#484f57", stroke: C_INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, xform);
          const face = el("path", { d: "M0,0", fill: "#8f98a3", stroke: C_INK, "stroke-width": 2.1, "stroke-linejoin": "round" }, xform);
          const topRoll = el("path", { d: "M0,0", fill: "#abb4bf", stroke: "none" }, xform);
          const valley = el("path", { d: "M0,0", fill: "#6c7580", stroke: "none" }, xform);
          const creases = el("path", { d: "M0,0", fill: "none", stroke: "#3e454d", "stroke-width": 1.35, "stroke-linecap": "round" }, xform);
          const ridgeHi = el("path", { d: "M0,0", fill: "none", stroke: "#c4cdd7", "stroke-width": 1.0, "stroke-linecap": "round" }, xform);
          const slots = el("path", { d: "M0,0", fill: "#1d2126", stroke: C_INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, xform);
          const outline = el("path", { d: "M0,0", fill: "none", stroke: C_INK, "stroke-width": 2.1, "stroke-linejoin": "round" }, xform);
          return { root, xform, edge, face, topRoll, valley, creases, ridgeHi, slots, outline };
        },
        draw(E, o, t, on, S) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          let cx = o.x ?? 960, cy = o.y ?? 720, rot = o.rot ?? -8;
          if (o.go && Array.isArray(o.go.to)) {
            const bT = baseTimeD(o, S, o.go.at ?? 0);
            const ga = (o.go.at ?? 0) + bT, gd = Math.max(0.01, o.go.dur ?? 1.2);
            const u = (EASE[o.go.ease || "inOut"] || EASE.inOut)(clamp((t - ga) / gd, 0, 1));
            cx = lerp(cx, o.go.to[0], u); cy = lerp(cy, o.go.to[1], u);
            if (o.go.rotTo != null) rot = lerp(rot, o.go.rotTo, u);
          } else if (Array.isArray(o.moves) && o.moves.length) {
            const bT = baseTimeD(o, S, o.moves[0] && o.moves[0].at);
            for (const m of o.moves) {
              if (!m || !Array.isArray(m.to)) continue;
              const ma = (m.at ?? 0) + bT, md = Math.max(0.01, m.dur ?? 1.2);
              if (t < ma) break;
              const u = (EASE[m.ease || "inOut"] || EASE.inOut)(clamp((t - ma) / md, 0, 1));
              cx = lerp(cx, m.to[0], u); cy = lerp(cy, m.to[1], u);
              if (m.rotTo != null) rot = lerp(rot, m.rotTo, u);
              if (u < 1) break;
            }
          }
          const sc = o.s ?? 1;
          const ppm = 55.6 * sc;
          const L = Math.max(28, (o.len ?? 3.6) * ppm), hL = L * 0.5;
          const rawW = o.w ?? 18;
          const W = Math.max(8, (rawW <= 2.5 ? rawW * ppm : rawW * sc)), hW = W * 0.5;
          const th = Math.max(3.5, W * 0.28), dxE = 2.4 * sc;
          const col = o.color || "#8f98a3";
          const ch = Math.min(6 * sc, hW * 0.48);

          const mainPts = [
            [-hL + ch, -hW], [hL - ch, -hW], [hL, -hW + ch],
            [hL, hW - ch], [hL - ch, hW], [-hL + ch, hW],
            [-hL, hW - ch], [-hL, -hW + ch],
          ];
          const edgePts = mainPts.map(([px, py]) => [px + dxE, py + th]);

          E.edge.setAttribute("d", qD(edgePts));
          E.edge.setAttribute("fill", shadeD(col, 0.54));
          E.edge.setAttribute("stroke-width", f1(Math.max(1.2, 1.8 * sc)));

          const faceD = qD(mainPts);
          E.face.setAttribute("d", faceD);
          E.face.setAttribute("fill", col);
          E.face.setAttribute("stroke", "none");

          // Rolled top flange + central W-beam recessed groove
          E.topRoll.setAttribute("d", qD([[-hL + ch, -hW + 0.8], [hL - ch, -hW + 0.8], [hL - ch * 0.4, -hW * 0.42], [-hL + ch * 0.4, -hW * 0.42]]));
          E.topRoll.setAttribute("fill", shadeD(col, 1.16));
          E.valley.setAttribute("d", qD([[-hL + ch * 0.3, -hW * 0.26], [hL - ch * 0.3, -hW * 0.26], [hL - ch * 0.3, hW * 0.28], [-hL + ch * 0.3, hW * 0.28]]));
          E.valley.setAttribute("fill", shadeD(col, 0.78));

          const xIn = Math.max(4, hL - ch * 1.1);
          E.creases.setAttribute("d", segD([-xIn, -hW * 0.28], [xIn, -hW * 0.28]) + segD([-xIn, hW * 0.28], [xIn, hW * 0.28]) + segD([-xIn, hW * 0.68], [xIn, hW * 0.68]));
          E.creases.setAttribute("stroke", shadeD(col, 0.48));
          E.creases.setAttribute("stroke-width", f1(Math.max(0.9, 1.3 * sc)));

          E.ridgeHi.setAttribute("d", segD([-xIn * 0.96, 0], [xIn * 0.96, 0]) + segD([-xIn * 0.96, -hW * 0.66], [xIn * 0.96, -hW * 0.66]));
          E.ridgeHi.setAttribute("stroke", mixD(col, "#eef4fa", 0.45));
          E.ridgeHi.setAttribute("stroke-width", f1(Math.max(0.75, 1.05 * sc)));

          // Slotted splice bolt holes at both ends + center post slot
          const sw = Math.max(2.2, 3.6 * sc), sh = Math.max(1.2, 1.7 * sc);
          const slotBox = (sx, sy) => qD([[sx - sw, sy - sh], [sx + sw, sy - sh], [sx + sw, sy + sh], [sx - sw, sy + sh]]) + " ";
          let slD = slotBox(0, 0);
          for (const sgn of [-1, 1]) {
            const e1 = sgn * (hL - Math.min(hL * 0.3, 11 * sc)), e2 = sgn * (hL - Math.min(hL * 0.48, 22 * sc));
            slD += slotBox(e1, -hW * 0.48) + slotBox(e1, hW * 0.48) + slotBox(e2, -hW * 0.48) + slotBox(e2, hW * 0.48);
          }
          E.slots.setAttribute("d", slD);
          E.slots.setAttribute("stroke-width", f1(Math.max(0.5, 0.75 * sc)));

          E.outline.setAttribute("d", faceD);
          E.outline.setAttribute("stroke-width", f1(Math.max(1.4, 2.1 * sc)));
          E.xform.setAttribute("transform", `translate(${f1(cx)},${f1(cy)}) rotate(${f2(rot)})`);
          hidD(o, "_z", o.z ?? cy);
        },
      };
    }

    // ================================================================ 2. OBJ `concrete_pillar` (3-D two-face concrete column / crash pier)
    if (!OBJ.concrete_pillar) {
      OBJ.concrete_pillar = {
        make(g, o, id) {
          const root = el("g", {}, g);
          const S = o._stage; if (S) { const ob = S.objs.find((x) => x.o === o); if (ob) ob.sortable = true; }
          const sideShaft = el("path", { d: "M0,0", fill: "#8c9196", stroke: "none" }, root);
          const frontShaft = el("path", { d: "M0,0", fill: "#727981", stroke: "none" }, root);
          const topCap = el("path", { d: "M0,0", fill: "#9da4ac", stroke: "none", opacity: 0 }, root);
          const pedSide = el("path", { d: "M0,0", fill: "#82888e", stroke: "none", opacity: 0 }, root);
          const pedFront = el("path", { d: "M0,0", fill: "#697078", stroke: "none", opacity: 0 }, root);
          const pedBevS = el("path", { d: "M0,0", fill: "#9aa0a6", stroke: "none", opacity: 0 }, root);
          const pedBevF = el("path", { d: "M0,0", fill: "#828991", stroke: "none", opacity: 0 }, root);
          const hazBg = el("path", { d: "M0,0", fill: "#1b1e22", stroke: C_INK, "stroke-width": 1.1, "stroke-linejoin": "round", opacity: 0 }, root);
          const hazStripes = el("path", { d: "M0,0", fill: "#e2b325", stroke: "none", opacity: 0 }, root);
          const grime = el("path", { d: "M0,0", fill: "#2c3137", opacity: 0.34 }, root);
          const joints = el("path", { d: "M0,0", fill: "none", stroke: "#4f565e", "stroke-width": 1.15, "stroke-linecap": "round" }, root);
          const tieDots = el("path", { d: "M0,0", fill: "#383d44", stroke: "none", opacity: 0.85 }, root);
          const cornerHi = el("path", { d: "M0,0", fill: "none", stroke: "#bcc4cd", "stroke-width": 1.3, "stroke-linecap": "round", opacity: 0.55 }, root);
          const creases = el("path", { d: "M0,0", fill: "none", stroke: C_INK, "stroke-width": 1.45, "stroke-linejoin": "round", "stroke-linecap": "round" }, root);
          const contour = el("path", { d: "M0,0", fill: "none", stroke: C_INK, "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, root);
          const chipLayer = el("g", {}, root);
          const chipItems = makeChipsD(chipLayer, o.chips, id || o.id || "cp");
          return { root, sideShaft, frontShaft, topCap, pedSide, pedFront, pedBevS, pedBevF, hazBg, hazStripes, grime, joints, tieDots, cornerHi, creases, contour, chipItems };
        },
        draw(E, o, t, on, S) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const x = o.x ?? 960, y = o.y ?? 760, sc = o.s ?? 1;
          const W = Math.max(16, (o.w ?? 58) * sc), hW = W * 0.5;
          const H = Math.max(24, (o.h ?? 230) * sc);
          const D = Math.max(8, (o.d ?? 30) * sc);
          const sd = o.side === 1 ? 1 : -1;
          const dxS = sd * D, dyS = -D * 0.34;
          const hasCap = o.top_cap !== false;
          const hasPed = o.pedestal !== false;
          const baseCol = o.color || "#787f87";

          // Side = -1 left face lit warmer/brighter when facing floodlights; shaded front face
          const warmLit = sd === -1 || o.lit_side === true;
          const colSide = warmLit ? mixD(shadeD(baseCol, 1.16), "#f3e2c3", 0.14) : shadeD(baseCol, 0.78);
          const colFront = warmLit ? shadeD(baseCol, 0.92) : shadeD(baseCol, 1.03);
          const colTop = mixD(shadeD(baseCol, 1.24), "#eef3f8", 0.14);

          const xL = x - hW, xR = x + hW, xMid = sd < 0 ? xL : xR, xOpp = sd < 0 ? xR : xL;
          const xBack = xMid + dxS, yBack = y + dyS;
          const yTop = y - H, yTopBack = yTop + dyS;

          const pedH = hasPed ? Math.min(H * 0.20, 34 * sc) : 0;
          const bevH = hasPed ? pedH * 0.28 : 0;
          const flW = hasPed ? 6.0 * sc : 0, flD = hasPed ? 4.2 * sc : 0;
          const ySh0 = y - pedH, ySh0Back = yBack - pedH;

          // Main column front & 3-D side faces
          E.sideShaft.setAttribute("d", qD([[xMid, ySh0], [xBack, ySh0Back], [xBack, yTopBack], [xMid, yTop]]));
          E.sideShaft.setAttribute("fill", colSide);
          E.frontShaft.setAttribute("d", qD([[xL, ySh0], [xR, ySh0], [xR, yTop], [xL, yTop]]));
          E.frontShaft.setAttribute("fill", colFront);

          // Top 3-D cap plane (omitted when extending up into an overhead canopy)
          if (hasCap) {
            const topPts = sd < 0
              ? [[xL, yTop], [xR, yTop], [xR + dxS, yTopBack], [xBack, yTopBack]]
              : [[xL, yTop], [xR, yTop], [xBack, yTopBack], [xL + dxS, yTopBack]];
            E.topCap.setAttribute("d", qD(topPts));
            E.topCap.setAttribute("fill", colTop);
            E.topCap.setAttribute("opacity", "1");
          } else E.topCap.setAttribute("opacity", "0");

          // Flared bevelled concrete base pedestal
          const pXL = xL - flW, pXR = xR + flW;
          const pMid = sd < 0 ? pXL : pXR, pOpp = sd < 0 ? pXR : pXL;
          const pBack = xBack + sd * flD, pYBack = yBack - flD * 0.34;
          const yPlinth = y - (pedH - bevH), yPlinthBack = pYBack - (pedH - bevH);
          if (hasPed) {
            E.pedSide.setAttribute("d", qD([[pMid, y], [pBack, pYBack], [pBack, yPlinthBack], [pMid, yPlinth]]));
            E.pedSide.setAttribute("fill", shadeD(colSide, 0.92)); E.pedSide.setAttribute("opacity", "1");
            E.pedFront.setAttribute("d", qD([[pXL, y], [pXR, y], [pXR, yPlinth], [pXL, yPlinth]]));
            E.pedFront.setAttribute("fill", shadeD(colFront, 0.90)); E.pedFront.setAttribute("opacity", "1");
            E.pedBevS.setAttribute("d", qD([[pMid, yPlinth], [pBack, yPlinthBack], [xBack, ySh0Back], [xMid, ySh0]]));
            E.pedBevS.setAttribute("fill", shadeD(colSide, 1.08)); E.pedBevS.setAttribute("opacity", "1");
            E.pedBevF.setAttribute("d", qD([[pXL, yPlinth], [pXR, yPlinth], [xR, ySh0], [xL, ySh0]]));
            E.pedBevF.setAttribute("fill", shadeD(colFront, 1.06)); E.pedBevF.setAttribute("opacity", "1");
          } else {
            E.pedSide.setAttribute("opacity", "0"); E.pedFront.setAttribute("opacity", "0");
            E.pedBevS.setAttribute("opacity", "0"); E.pedBevF.setAttribute("opacity", "0");
          }

          // Optional diagonal yellow/black highway hazard warning band
          if (o.hazard) {
            const hbY0 = hasPed ? y - 2 * sc : y - 10 * sc;
            const hbY1 = hasPed ? yPlinth + 1 * sc : y - Math.min(H * 0.22, 34 * sc);
            const hbXL = hasPed ? pXL : xL, hbXR = hasPed ? pXR : xR;
            const hbMid = hasPed ? pMid : xMid, hbBack = hasPed ? pBack : xBack;
            const hbYB0 = hasPed ? pYBack - 2 * sc : yBack - 10 * sc;
            const hbYB1 = hasPed ? yPlinthBack + 1 * sc : yBack - Math.min(H * 0.22, 34 * sc);
            const fQuad = [[hbXL, hbY0], [hbXR, hbY0], [hbXR, hbY1], [hbXL, hbY1]];
            const sQuad = sd < 0
              ? [[hbBack, hbYB0], [hbMid, hbY0], [hbMid, hbY1], [hbBack, hbYB1]]
              : [[hbMid, hbY0], [hbBack, hbYB0], [hbBack, hbYB1], [hbMid, hbY1]];
            E.hazBg.setAttribute("d", qD(fQuad) + " " + qD(sQuad));
            E.hazBg.setAttribute("stroke-width", f1(Math.max(0.9, 1.15 * sc)));
            E.hazBg.setAttribute("opacity", "1");
            E.hazStripes.setAttribute("d", hazardStripesD(fQuad[0], fQuad[1], fQuad[2], fQuad[3], 4, 0.34) + hazardStripesD(sQuad[0], sQuad[1], sQuad[2], sQuad[3], 3, 0.34));
            E.hazStripes.setAttribute("opacity", "1");
          } else {
            E.hazBg.setAttribute("opacity", "0"); E.hazStripes.setAttribute("opacity", "0");
          }

          // Weathered base grime band
          const grH = Math.min(8 * sc, H * 0.1);
          const gXL = hasPed ? pXL : xL, gXR = hasPed ? pXR : xR, gMid = hasPed ? pMid : xMid, gBack = hasPed ? pBack : xBack, gYB = hasPed ? pYBack : yBack;
          E.grime.setAttribute("d", qD([[gXL, y], [gXR, y], [gXR, y - grH], [gXL, y - grH]]) + " " + qD([[gMid, y], [gBack, gYB], [gBack, gYB - grH], [gMid, y - grH]]));

          // Concrete form-board joints & tie-rod dots
          const shaftH = H - pedH, nPanels = Math.max(1, Math.round(shaftH / (58 * sc)));
          let jD = "", dotD = "";
          const dotR = Math.max(1.1, 1.65 * sc);
          const addDot = (dx, dy) => { dotD += `M${f1(dx - dotR)},${f1(dy)} a${f1(dotR)},${f1(dotR)} 0 1,0 ${f1(dotR * 2)},0 a${f1(dotR)},${f1(dotR)} 0 1,0 ${f1(-dotR * 2)},0 `; };
          for (let k = 1; k < nPanels; k++) {
            const u = k / nPanels, jy = lerp(ySh0, yTop, u), jyB = lerp(ySh0Back, yTopBack, u);
            jD += segD([xL + 1.5 * sc, jy], [xR - 1.5 * sc, jy]) + segD([xMid, jy], [xBack, jyB]);
          }
          for (let k = 0; k < nPanels; k++) {
            const yc = lerp(ySh0, yTop, (k + 0.5) / nPanels);
            if (Math.abs(yc - yTop) > 10 * sc && Math.abs(yc - ySh0) > 10 * sc) {
              addDot(xL + W * 0.22, yc); addDot(xR - W * 0.22, yc);
              addDot(lerp(xMid, xBack, 0.5), yc + dyS * 0.5);
            }
          }
          E.joints.setAttribute("d", jD); E.joints.setAttribute("stroke-width", f1(Math.max(0.8, 1.15 * sc)));
          E.tieDots.setAttribute("d", dotD);

          // Corner bevel highlight + crisp inner 3-D creases + bold #101317 outer contour
          E.cornerHi.setAttribute("d", segD([xMid - sd * 1.2 * sc, ySh0 - 2 * sc], [xMid - sd * 1.2 * sc, yTop + 2 * sc]));
          E.cornerHi.setAttribute("stroke-width", f1(Math.max(0.9, 1.35 * sc)));

          let crD = segD([xMid, ySh0], [xMid, yTop]);
          if (hasCap) crD += segD([xL, yTop], [xR, yTop]) + segD([xMid, yTop], [xBack, yTopBack]);
          if (hasPed) {
            crD += segD([xL, ySh0], [xR, ySh0]) + segD([xMid, ySh0], [xBack, ySh0Back]);
            crD += segD([pXL, yPlinth], [pXR, yPlinth]) + segD([pMid, yPlinth], [pBack, yPlinthBack]) + segD([pMid, y], [pMid, yPlinth]) + segD([pMid, yPlinth], [xMid, ySh0]);
          }
          E.creases.setAttribute("d", crD);
          E.creases.setAttribute("stroke-width", f1(Math.max(1.0, 1.45 * sc)));

          // Outer silhouette contour
          let outPts;
          if (hasPed) {
            outPts = [
              [xOpp, yTop], [xOpp, ySh0], [pOpp, yPlinth], [pOpp, y],
              [pMid, y], [pBack, pYBack], [pBack, yPlinthBack], [xBack, ySh0Back], [xBack, yTopBack],
            ];
            if (hasCap) outPts.push([xOpp + dxS, yTopBack]);
          } else {
            outPts = [[xOpp, yTop], [xOpp, y], [xMid, y], [xBack, yBack], [xBack, yTopBack]];
            if (hasCap) outPts.push([xOpp + dxS, yTopBack]);
          }
          E.contour.setAttribute("d", hasCap ? qD(outPts) : openD(outPts));
          E.contour.setAttribute("stroke-width", f1(Math.max(1.6, 2.4 * sc)));

          // Bullet craters + 0.28s concrete spall bursts
          if (E.chipItems.length) {
            const minT = Math.min(...E.chipItems.map((it) => it.c.t ?? 0));
            const shotTime = t - baseTimeD(o, S, minT);
            for (const it of E.chipItems) {
              const c = it.c || {};
              let cy;
              if (c.ry == null) cy = y - H * (0.44 + 0.36 * rndD(it.seed + "ry"));
              else if (Math.abs(c.ry) <= 1.5) cy = c.ry >= 0 ? y - H * c.ry : y - H * clamp(0.5 + c.ry * 0.5, 0.08, 0.92);
              else cy = y + c.ry * sc;
              cy = clamp(cy, yTop + 8 * sc, y - 8 * sc);

              let cx, outX = sd;
              const rx = c.rx != null ? c.rx : sd * (0.58 + 0.34 * rndD(it.seed + "rx"));
              if (Math.abs(rx) <= 1.6) {
                if (rx * sd > 1.0) {
                  const uSide = clamp(rx * sd - 1.0, 0.05, 0.85);
                  cx = xMid + dxS * uSide; cy += dyS * uSide; outX = sd;
                } else {
                  cx = x + rx * hW;
                  outX = Math.abs(rx) > 0.25 ? Math.sign(rx) : sd;
                }
              } else {
                cx = x + rx * sc;
                outX = Math.sign(rx) || sd;
              }
              drawChipItemD(it, shotTime, cx, cy, outX, -0.22, sc);
            }
          }
          hidD(o, "_z", o.z ?? y);
        },
      };
    }

    // ================================================================ 3. OBJ `concrete_barrier` (3-D highway Jersey K-rail concrete barrier)
    if (!OBJ.concrete_barrier) {
      // Authentic 8-vertex Jersey K-rail cross-section: (zFrac of D in [-0.5, +0.5], yFrac of H in [0, 1])
      const K_PROF = [
        [0.50, 0.00], [0.50, 0.13], [0.27, 0.34], [0.14, 1.00],
        [-0.14, 1.00], [-0.27, 0.34], [-0.50, 0.13], [-0.50, 0.00],
      ];
      const zNearAt = (ry) => {
        if (ry <= 0.13) return 0.50;
        if (ry <= 0.34) return lerp(0.50, 0.27, (ry - 0.13) / 0.21);
        return lerp(0.27, 0.14, clamp((ry - 0.34) / 0.66, 0, 1));
      };
      OBJ.concrete_barrier = {
        make(g, o, id) {
          const root = el("g", {}, g);
          const S = o._stage; if (S) { const ob = S.objs.find((x) => x.o === o); if (ob) ob.sortable = true; }
          const topFace = el("path", { d: "M0,0", fill: "#9da4ac", stroke: "none" }, root);
          const upperWall = el("path", { d: "M0,0", fill: "#7c838b", stroke: "none" }, root);
          const toeSlope = el("path", { d: "M0,0", fill: "#8c939b", stroke: "none" }, root);
          const lowerCurb = el("path", { d: "M0,0", fill: "#676e76", stroke: "none" }, root);
          const endCap = el("path", { d: "M0,0", fill: "#92989e", stroke: "none" }, root);
          const hazBg = el("path", { d: "M0,0", fill: "#1b1e22", stroke: C_INK, "stroke-width": 1.0, "stroke-linejoin": "round", opacity: 0 }, root);
          const hazStripes = el("path", { d: "M0,0", fill: "#e2b325", stroke: "none", opacity: 0 }, root);
          const slots = el("path", { d: "M0,0", fill: "#181c20", stroke: C_INK, "stroke-width": 1.0, "stroke-linejoin": "round" }, root);
          const grime = el("path", { d: "M0,0", fill: "#2b3036", opacity: 0.30 }, root);
          const details = el("path", { d: "M0,0", fill: "none", stroke: "#525961", "stroke-width": 1.1, "stroke-linecap": "round" }, root);
          const bevelHi = el("path", { d: "M0,0", fill: "none", stroke: "#c0c8d1", "stroke-width": 1.25, "stroke-linecap": "round", opacity: 0.62 }, root);
          const creases = el("path", { d: "M0,0", fill: "none", stroke: C_INK, "stroke-width": 1.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, root);
          const contour = el("path", { d: "M0,0", fill: "none", stroke: C_INK, "stroke-width": 2.35, "stroke-linejoin": "round", "stroke-linecap": "round" }, root);
          const chipLayer = el("g", {}, root);
          const chipItems = makeChipsD(chipLayer, o.chips, id || o.id || "cb");
          return { root, topFace, upperWall, toeSlope, lowerCurb, endCap, hazBg, hazStripes, slots, grime, details, bevelHi, creases, contour, chipItems };
        },
        draw(E, o, t, on, S) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const x = o.x ?? 960, y = o.y ?? 780, sc = o.s ?? 1;
          const L = Math.max(36, (o.len ?? 175) * sc);
          const H = Math.max(24, (o.h ?? 86) * sc);
          const D = Math.max(14, (o.d ?? 36) * sc);
          const sd = o.side === 1 ? 1 : -1;
          const baseCol = o.color || "#7c838b";

          // Axis A along barrier yaw (always screen-left u=-0.5 to screen-right u=+0.5) & oblique cross-depth axis B
          const rad = (o.yaw ?? -12) * D2R;
          let ax = Math.cos(rad), ay = Math.sin(rad);
          if (ax < 0) { ax = -ax; ay = -ay; }
          const nx = -ay, ny = ax; // points down-near
          const bx = -sd * ax * 0.58 + nx * 0.48;
          const by = -sd * ay * 0.58 + ny * 0.58;

          // Project local (u in [-0.5, +0.5], zf in [-0.5, +0.5], yf in [0, 1]) -> screen [px, py]
          const P = (u, zf, yf) => [
            x + u * L * ax + zf * D * bx,
            y + u * L * ay + zf * D * by - yf * H,
          ];
          const uCap = sd < 0 ? -0.5 : 0.5, uFar = -uCap;

          const warmCap = sd === -1 || o.lit_side === true;
          const colTop = mixD(shadeD(baseCol, 1.22), "#eef3f8", 0.14);
          const colToe = shadeD(baseCol, 1.07);
          const colWall = shadeD(baseCol, 0.96);
          const colCurb = shadeD(baseCol, 0.80);
          const colCap = warmCap ? mixD(shadeD(baseCol, 1.14), "#f3e2c4", 0.14) : shadeD(baseCol, 0.76);

          // 4 longitudinal planes + iconic 8-point 3-D Jersey K-rail end-cap profile
          E.topFace.setAttribute("d", qD([P(-0.5, -0.14, 1), P(0.5, -0.14, 1), P(0.5, 0.14, 1), P(-0.5, 0.14, 1)]));
          E.topFace.setAttribute("fill", colTop);

          E.upperWall.setAttribute("d", qD([P(-0.5, 0.27, 0.34), P(0.5, 0.27, 0.34), P(0.5, 0.14, 1), P(-0.5, 0.14, 1)]));
          E.upperWall.setAttribute("fill", colWall);

          E.toeSlope.setAttribute("d", qD([P(-0.5, 0.50, 0.13), P(0.5, 0.50, 0.13), P(0.5, 0.27, 0.34), P(-0.5, 0.27, 0.34)]));
          E.toeSlope.setAttribute("fill", colToe);

          E.lowerCurb.setAttribute("d", qD([P(-0.5, 0.50, 0), P(0.5, 0.50, 0), P(0.5, 0.50, 0.13), P(-0.5, 0.50, 0.13)]));
          E.lowerCurb.setAttribute("fill", colCurb);

          const capPts = K_PROF.map(([zf, yf]) => P(uCap, zf, yf));
          E.endCap.setAttribute("d", qD(capPts));
          E.endCap.setAttribute("fill", colCap);

          // Optional yellow/black diagonal hazard stripes at the exposed corner
          if (o.hazard) {
            const uH0 = uCap, uH1 = uCap - sd * 0.18;
            const uL = Math.min(uH0, uH1), uR = Math.max(uH0, uH1);
            const hQ = [P(uL, 0.27, 0.34), P(uR, 0.27, 0.34), P(uR, 0.14, 1.0), P(uL, 0.14, 1.0)];
            E.hazBg.setAttribute("d", qD(hQ));
            E.hazBg.setAttribute("stroke-width", f1(Math.max(0.8, 1.05 * sc)));
            E.hazBg.setAttribute("opacity", "1");
            E.hazStripes.setAttribute("d", hazardStripesD(hQ[0], hQ[1], hQ[2], hQ[3], 3, 1.15));
            E.hazStripes.setAttribute("opacity", "1");
          } else {
            E.hazBg.setAttribute("opacity", "0"); E.hazStripes.setAttribute("opacity", "0");
          }

          // Two dark drainage / forklift scupper slots along the lower base curb
          let slD = "";
          for (const uc of [-0.24, 0.24]) {
            const duB = 0.065, duT = 0.050;
            slD += qD([P(uc - duB, 0.50, 0), P(uc + duB, 0.50, 0), P(uc + duT, 0.50, 0.105), P(uc - duT, 0.50, 0.105)]) + " ";
          }
          E.slots.setAttribute("d", slD);
          E.slots.setAttribute("stroke-width", f1(Math.max(0.75, 1.0 * sc)));

          // Weathered road grime along toe & end-cap foot
          E.grime.setAttribute("d", qD([P(-0.5, 0.50, 0), P(0.5, 0.50, 0), P(0.5, 0.50, 0.08), P(-0.5, 0.50, 0.08)]) + " " + qD([P(uCap, -0.50, 0), P(uCap, 0.50, 0), P(uCap, 0.50, 0.08), P(uCap, -0.50, 0.08)]));

          // Center concrete panel seam + lifting pin recesses
          let detD = segD(P(0, 0.27, 0.34), P(0, 0.14, 1.0)) + segD(P(0, 0.50, 0.13), P(0, 0.27, 0.34));
          detD += segD(P(-0.30, 0, 1.0), P(-0.24, 0, 1.0)) + segD(P(0.24, 0, 1.0), P(0.30, 0, 1.0));
          E.details.setAttribute("d", detD);
          E.details.setAttribute("stroke-width", f1(Math.max(0.8, 1.1 * sc)));

          // Specular concrete bevel highlights along knee & top ridge
          E.bevelHi.setAttribute("d", segD(P(-0.49, 0.14, 1.0), P(0.49, 0.14, 1.0)) + segD(P(-0.49, 0.27, 0.34), P(0.49, 0.27, 0.34)));
          E.bevelHi.setAttribute("stroke-width", f1(Math.max(0.85, 1.25 * sc)));

          // Clean inner 3-D bevel creases + bold #101317 outer contour silhouette
          let crD = segD(P(-0.5, 0.14, 1.0), P(0.5, 0.14, 1.0)) + segD(P(-0.5, 0.27, 0.34), P(0.5, 0.27, 0.34)) + segD(P(-0.5, 0.50, 0.13), P(0.5, 0.50, 0.13));
          crD += openD([P(uCap, 0.50, 0), P(uCap, 0.50, 0.13), P(uCap, 0.27, 0.34), P(uCap, 0.14, 1.0)]);
          E.creases.setAttribute("d", crD);
          E.creases.setAttribute("stroke-width", f1(Math.max(0.95, 1.4 * sc)));

          // Outer silhouette wrapping visible end-cap + top ridge + far end profile
          const silPts = sd < 0
            ? [
              P(-0.5, -0.50, 0), P(-0.5, -0.50, 0.13), P(-0.5, -0.27, 0.34), P(-0.5, -0.14, 1.0),
              P(0.5, -0.14, 1.0), P(0.5, 0.14, 1.0), P(0.5, 0.27, 0.34), P(0.5, 0.50, 0.13), P(0.5, 0.50, 0),
              P(-0.5, 0.50, 0),
            ]
            : [
              P(-0.5, 0.50, 0), P(-0.5, 0.50, 0.13), P(-0.5, 0.27, 0.34), P(-0.5, 0.14, 1.0),
              P(-0.5, -0.14, 1.0), P(0.5, -0.14, 1.0), P(0.5, -0.27, 0.34), P(0.5, -0.50, 0.13), P(0.5, -0.50, 0),
              P(0.5, 0.50, 0),
            ];
          void uFar;
          E.contour.setAttribute("d", qD(silPts));
          E.contour.setAttribute("stroke-width", f1(Math.max(1.6, 2.35 * sc)));

          // Bullet craters + 0.28s concrete spall bursts
          if (E.chipItems.length) {
            const minT = Math.min(...E.chipItems.map((it) => it.c.t ?? 0));
            const shotTime = t - baseTimeD(o, S, minT);
            for (const it of E.chipItems) {
              const c = it.c || {};
              let u01;
              if (c.u == null) u01 = 0.16 + 0.68 * rndD(it.seed + "u");
              else if (c.u < 0) u01 = clamp(0.5 + c.u, 0.04, 0.96);
              else u01 = clamp(c.u, 0.04, 0.96);
              const ry = clamp(c.ry != null ? c.ry : 0.62 + 0.30 * rndD(it.seed + "ry"), 0.16, 0.98);
              const hp = P(u01 - 0.5, zNearAt(ry), ry);
              drawChipItemD(it, shotTime, hp[0], hp[1], nx * 0.5 + (ry > 0.85 ? 0 : sd * 0.3), -0.75, sc);
            }
          }
          hidD(o, "_z", o.z ?? y);
        },
      };
    }

    // ================================================================ 4. AUTO FOLEY (`H2Stage.E042B._ev`)
    function events42D(S) {
      const out = [];
      if (!S || !S.objs || (S.shot && S.shot.stage && S.shot.stage.cold && S.shot.stage.cold.rw)) return out;
      const chipEvs = [];
      for (const ob of S.objs) {
        const o = ob.o; if (!o) continue;
        if (o.type === "guardrail_beam" && o.go && Array.isArray(o.go.to)) {
          const bT = baseTimeD(o, S, o.go.at ?? 0);
          out.push({ T: (o.go.at ?? 0) + bT, g: "cp-scrape-metal", vol: 0.72, why: "salvaged steel guardrail plank dragged", key: `gb_${o.id || o.x}_${(o.go.at ?? 0).toFixed(2)}`, x: o.x ?? 960 });
        }
        if ((o.type === "concrete_pillar" || o.type === "concrete_barrier") && Array.isArray(o.chips) && o.chips.length) {
          const minT = Math.min(...o.chips.map((c) => (c && c.t != null ? c.t : 0)));
          const bT = baseTimeD(o, S, minT);
          for (const c of o.chips) {
            if (!c || typeof c.t !== "number") continue;
            chipEvs.push({ T: c.t + bT, x: o.x ?? 960, id: o.id || o.type });
          }
        }
      }
      chipEvs.sort((a, b) => a.T - b.T);
      let lastChip = -9;
      for (let i = 0; i < chipEvs.length; i++) {
        const e = chipEvs[i];
        if (e.T - lastChip < 0.14) continue;
        lastChip = e.T;
        const g = i % 2 === 0 ? "stone-crack-cobbles" : "lk-ricochet";
        out.push({ T: e.T, g, vol: 0.76, why: "bullet chips concrete cover", key: `cc42_${i}_${e.T.toFixed(2)}`, x: e.x });
      }
      return out;
    }
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E042B = window.H2Stage.E042B || { _ev: [] };
    window.H2Stage.E042B._ev.push(events42D);
    if (!window.H2Stage.E042B.events) {
      window.H2Stage.E042B.events = (S) => (window.H2Stage.E042B._ev || []).flatMap((fn) => { try { return fn(S) || []; } catch (e) { return []; } });
    }
  }
  // ---- H2-E042 engine pass D · 3-D Gunfight Cover & Guardrail Beam END
