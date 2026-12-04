  // ---- boats 3-D pass (motion 49) START (stage, 2026-11-24) — guide/boats.md "Boats 3-D (motion 49)".
  // Boats as real 3-D volumes in the PLATE's perspective (the motion-24 camera: horizon + camera height from plates_meta.ground, focal
  // plates_meta.focal ?? 1800), built from the motion-24 kit (V24.kit): a lofted hull (stations stern → bow, flat-shaded faces, one bold ink
  // silhouette per part) CUT AT THE WATER PLANE in 3-D (each face clipped at world y = 0, so a hull heading into depth is cut along its own
  // perspective water line, with a foam line where it meets the water), cabins / wheelhouses / masts / sails / containers as solids. The
  // heading follows the path (moves / path curves / circle, smoothed), the hull pitches / rolls / heaves on the sea (`sea`), rises onto the
  // plane at speed, slams into waves (spray sheets), heels into turns, drifts with no power, capsizes / sinks in stages (bubbles, debris), burns.
  // The wake is a perspective Kelvin V + prop wash laid on the water plane behind the stern's own track (drawn in the stage's back layer:
  // under every figure). Riders: the seat in 3-D; each part of the boat is sorted against each rider by its nearest point, so a rider stands
  // INSIDE (behind the near gunwale / a wheelhouse front, in front of the far side, the interior and the deck). People: paddling (kayak
  // double paddle, canoe single paddle switching sides), rowing oars, the outboard's tiller + pull-start cord, the helm wheel turning with the
  // steer, standing balance on a moving deck (knees bend, a hand to the rail), jumping aboard / ashore. The dead: hanging at the gunwale,
  // hauling themselves over, struck off (falling back, going under), run down by the hull (they go under, never gore). Lines: mooring ropes to
  // a bollard (taut / slack, cast off), the anchor (drop / haul), a lifebuoy thrown on a line. Events → pipeline/h2/foley.mjs (FOLEY_V 15),
  // checks → pipeline/h2/boat-check.mjs. GATED: a boat of an EXISTING kind is redrawn only at motion ≥ 49 (cast or shot) or with its own
  // `mesh: true` (never `mesh: false`; a davit `hang` and a houseboat line `count` > 1 keep the old drawing); the NEW kinds (canoe, kayak,
  // speedboat, rib, jetski, sailboat, yacht, tug, barge, patrol_boat, cargo_ship, container_ship) exist only in 3-D. Hooks outside this
  // block: one line in 30_shot_runtime.js's boat-ride branch (`B49.rider`), OBJ.boat make / draw wrapped here (outermost).
  let B49 = null;
  {
    const V = V24 && V24.kit;
    if (V && OBJ.boat) {
      const { v3, MV, MM, TPt, PJ, toW, loft, circ, mkM, polyD, circD, hid, flush } = V;
      const hull2 = H2_E032B && H2_E032B.kit && H2_E032B.kit.hull2;
      const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);
      const DT = 1 / 30, I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
      const fr49 = (s) => (hash(String(s)) % 10007) / 10007;
      const M49cast = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 49); };
      const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
      const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }; // + = bow up
      const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }; // + = starboard (+z) down
      const T2 = (A, B) => ({ R: MM(A.R, B.R), t: v3.add(MV(A.R, B.t), A.t), k: (A.k || 1) * (B.k || 1) });
      const TL = (t, R) => ({ R: R || I3, t: t || [0, 0, 0], k: 1 });
      const newell = (poly) => { const n = [0, 0, 0]; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return n; };
      const cen = (P) => { let x = 0, y = 0, z = 0; for (const p of P) { x += p[0]; y += p[1]; z += p[2]; } const n = P.length || 1; return [x / n, y / n, z / n]; };
      const LIT = v3.norm([-0.42, 0.84, -0.5]);
      const ease = (u) => u * u * (3 - 2 * u);
      const tlAt = (A, t) => { const u = clamp(t / DT, 0, A.length - 1), i = Math.min(A.length - 2, Math.floor(u)), k = u - i; return A.length < 2 ? A[0] || 0 : A[i] + (A[i + 1] - A[i]) * k; };
      const rangesOf = (v) => (v === true ? [[-1, 1e9]] : Array.isArray(v) ? (v.length && !Array.isArray(v[0]) ? [v] : v) : []);
      const inR = (v, t) => rangesOf(v).some(([a, b]) => t >= a && t < b);

      // ================================================================ clipping (the water plane y = wl, the near plane z = dmin)
      function clipPlane(poly, f) { // f(p) ≥ 0 = kept; returns the kept polygon + the cut points (on the plane)
        const out = [], cut = []; const n = poly.length;
        for (let i = 0; i < n; i++) {
          const a = poly[i], b = poly[(i + 1) % n], fa = f(a), fb = f(b);
          if (fa >= 0) out.push(a);
          if ((fa >= 0) !== (fb >= 0)) { const u = fa / (fa - fb), p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; out.push(p); cut.push(p); }
        }
        return { out, cut };
      }

      // ================================================================ the renderer (a copy of motion 24's addPart with the two clips)
      // mat: { fill, keys: { key: { fill?, glass? } }, skip: [keys], skipRe, inner, innerFill, smooth, flat, ink (false = none), lw, seam, amb,
      //   noClip (above the water anyway), glassFill, glassA, layer: "back" (always behind every rider: decks, soles, interiors) }
      function addPartW(D, M, T, mat, decs, tag) {
        const C = D.C, P = M.v.map((p) => TPt(T, p)), cw = TPt(T, M.c), wl = D.wl;
        const pxu = (T.k * C.F) / Math.max(C.dmin, cw[2]);
        const fr = { z: cw[2] + (mat.z || 0) * T.k, dMin: 1e9, cmds: [], verts: [], tag }, bk = { z: cw[2], dMin: 1e9, cmds: [], verts: [], back: true, tag };
        const toBack = mat.layer === "back", out = toBack ? bk : fr, swS = Math.max(0.35, (mat.seam ?? 0.55) * pxu);
        for (let fi = 0; fi < M.f.length; fi++) {
          const key = M.fk ? M.fk[fi] : null;
          if (key && ((mat.skip && mat.skip.includes(key)) || (mat.skipRe && mat.skipRe.test(key)))) continue;
          const poly0 = M.f[fi].map((i) => P[i]);
          let n = newell(poly0); const fc = cen(poly0);
          const open = mat.open || M.twoSided; if (v3.dot(n, v3.sub(fc, cw)) < 0 && !open) n = v3.mul(n, -1);
          const ln = v3.len(n); if (ln < 1e-9) continue; n = v3.mul(n, 1 / ln);
          let poly = poly0, cut = null;
          { const r = clipPlane(poly, (p) => p[1] - wl); poly = r.out; cut = mat.noClip ? null : r.cut; if (poly.length < 3) continue; }
          if (poly.some((p) => p[2] < C.dmin)) { poly = clipPlane(poly, (p) => p[2] - C.dmin).out; if (poly.length < 3) continue; }
          const vd = v3.norm(v3.sub(D.cam, fc)), dv = v3.dot(n, vd), km = (key && mat.keys && mat.keys[key]) || null, q = poly.map((p) => PJ(C, p));
          const front = open ? true : dv > 0.002;
          if (front) {
            let tgt = out;
            if (D.split && !toBack) { tgt = { z: v3.dot(fc, [0, 0, 1]), dMin: 1e9, cmds: [], verts: [], tag }; D.front.push(tgt); }
            if (km && km.glass) tgt.cmds.push({ d: polyD(q), fill: mat.glassFill || "#9cc3d3", fo: mat.glassA ?? 0.45, stroke: INK, sw: Math.max(0.6, 1.1 * pxu) });
            else { const base = (km && km.fill) || mat.fill, nn = open && dv < 0 ? v3.mul(n, -1) : n, k = mat.flat ? 1 : (mat.amb ?? 0.62) + 0.46 * Math.max(0, v3.dot(nn, LIT)) + 0.08 * Math.abs(dv), fill = shadeHex(base, k); tgt.cmds.push({ d: polyD(q), fill, stroke: tgt !== out ? INK : mat.smooth ? fill : M.soft ? shadeHex(base, k * 0.9) : shadeHex(base, k * 0.62), sw: tgt !== out ? Math.max(0.6, 0.9 * pxu) : mat.smooth ? 0.4 : M.soft ? Math.max(0.3, 0.32 * pxu) : swS, op: mat.op }); }
            for (const p of q) tgt.verts.push(p);
            for (const p of poly) if (p[2] < tgt.dMin) { tgt.dMin = p[2]; tgt.dPt = p; }
            if (tgt !== out) for (const p of poly) if (p[2] < out.dMin) { out.dMin = p[2]; out.dPt = p; }
            if (cut && cut.length === 2 && !toBack && !mat.noFoam) D.foam.push([PJ(C, cut[0]), PJ(C, cut[1]), pxu]);
          } else if (mat.inner) {
            const base = (km && km.inFill) || mat.innerFill || "#2c3035", k = 0.74 + 0.3 * Math.max(0, -v3.dot(n, LIT));
            bk.cmds.push({ d: polyD(q), fill: shadeHex(base, k), stroke: shadeHex(base, 0.62), sw: Math.max(0.35, 0.5 * pxu) });
            for (const p of q) bk.verts.push(p);
            for (const p of poly) if (p[2] < bk.dMin) bk.dMin = p[2];
          }
        }
        if (decs) for (const dc of decs) if (dc) decalW(D, T, dc, dc.back ? bk : out, pxu);
        if (mat.ink !== false && hull2 && !D.split) {
          if (out.verts.length > 2) out.cmds.push({ d: polyD(hull2(out.verts)), fill: "none", stroke: mat.inkCol || INK, sw: Math.max(0.9, (mat.lw ?? 2.2) * pxu) });
          if (out !== bk && bk.verts.length > 2 && mat.inkInner !== false) { const all = bk.verts.concat(out.verts); bk.cmds.push({ d: polyD(hull2(all)), fill: "none", stroke: mat.inkCol || INK, sw: Math.max(0.9, (mat.lw ?? 2.2) * pxu) }); }
        }
        if (fr.cmds.length) D.front.push(fr);
        if (bk.cmds.length) D.back.push(bk);
        return pxu;
      }
      // decal: { p: [local pts], n?: local normal (drawn only when it faces the camera), fill?, stroke?, sw? (local units), fo?, op?, open?: polyline,
      //   lamp?: colour (a lit lamp: + halo), lit?: fn(t) }
      function decalW(D, T, dc, part, pxu) {
        let P = dc.p.map((p) => TPt(T, p));
        if (!dc.noClip) { if (dc.open) { if (P.some((p) => p[1] < D.wl)) return; } else { P = clipPlane(P, (p) => p[1] - D.wl).out; if (P.length < 3) return; } }
        if (P.some((p) => p[2] < D.C.dmin)) return;
        if (dc.n) { const nn = v3.norm(MV(T.R, dc.n)), c = cen(P); if (v3.dot(nn, v3.norm(v3.sub(D.cam, c))) <= (dc.vmin ?? 0.02)) return; }
        const q = P.map((p) => PJ(D.C, p));
        if (dc.lamp) { const c = cen(q.map((p) => [p[0], p[1], 0])); D.fx.push({ d: circD([c[0], c[1]], Math.max(2, (dc.halo ?? 10) * pxu)), fill: dc.lamp, op: 0.4, stroke: "none", sw: 0 }); }
        part.cmds.push({ d: polyD(q, !dc.open), fill: dc.open ? "none" : dc.fill || "none", stroke: dc.stroke || (dc.open ? INK : "none"), sw: dc.sw != null ? Math.max(dc.min ?? 0.35, dc.sw * pxu) : Math.max(0.35, 0.5 * pxu), op: dc.op, fo: dc.fo });
        if (part.verts && dc.ink) for (const p of q) part.verts.push(p);
      }
      // lines (rails, masts, rigging, oars, paddles): polylines in local units, ink under colour, clipped at the water; sorted by their own depth
      function linesW(D, T, lines, st, tag) {
        const segs = [];
        for (const L of lines) {
          if (!L || L.length < 2) continue; let cur = [];
          for (let i = 0; i < L.length; i++) {
            const p = TPt(T, L[i]), ok = p[1] >= D.wl;
            if (i > 0) { const a = TPt(T, L[i - 1]), oka = a[1] >= D.wl; if (ok !== oka) { const u = (a[1] - D.wl) / (a[1] - p[1]), m = v3.lerp(a, p, u); if (oka) { cur.push(m); segs.push(cur); cur = []; } else cur = [m]; } }
            if (ok) cur.push(p);
          }
          if (cur.length > 1) segs.push(cur);
        }
        const ok = segs.filter((s) => s.length > 1 && s.every((p) => p[2] >= D.C.dmin)); if (!ok.length) return;
        let zs = 0, nz = 0, dMin = 1e9, dPt = null; for (const L of ok) for (const p of L) { zs += p[2]; nz++; if (p[2] < dMin) { dMin = p[2]; dPt = p; } }
        const zm = zs / nz, pxu = (T.k * D.C.F) / zm; let d = "";
        for (const L of ok) d += polyD(L.map((p) => PJ(D.C, p)), false) + " ";
        if (D.split && st.layer !== "back") { // deck scenes: each segment of a rail / a line sorts on its own
          for (const L of ok) for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], pt = a[2] < b[2] ? a : b, dd = polyD([PJ(D.C, a), PJ(D.C, b)], false), px2 = (T.k * D.C.F) / Math.max(D.C.dmin, (a[2] + b[2]) / 2); D.front.push({ z: (a[2] + b[2]) / 2, dMin: pt[2], dPt: pt, tag, cmds: [...(st.ink !== false ? [{ d: dd, fill: "none", stroke: INK, sw: Math.max(0.9, (st.w + (st.inkW ?? 1.5)) * px2), op: st.op }] : []), { d: dd, fill: "none", stroke: st.col, sw: Math.max(0.5, st.w * px2), op: st.op }] }); }
          return;
        }
        const part = { z: zm + (st.z || 0) * T.k, dMin: st.dMin != null ? st.dMin : dMin, dPt, cmds: [], tag, back: st.layer === "back" };
        if (st.ink !== false) part.cmds.push({ d, fill: "none", stroke: INK, sw: Math.max(0.9, (st.w + (st.inkW ?? 1.5)) * pxu), op: st.op });
        part.cmds.push({ d, fill: "none", stroke: st.col, sw: Math.max(0.5, st.w * pxu), op: st.op });
        (part.back ? D.back : D.front).push(part);
      }

      // ================================================================ hulls
      // H: { L, B, fs (freeboard amidships), sb / ss (sheer rise at bow / stern), D (draft), tr (transom half-width, 0 = pointed), bs (bow taper
      //   start, 0..1), se (stern taper end), bp (bow taper power), rake (stem overhang, local units), flare (0..0.3), cw (chine width),
      //   ch (chine depth fraction), n (stations), flat (barge ends) }
      function hullRings(H) {
        const n = H.n || 18, rings = [], sheer = [];
        for (let i = 0; i <= n; i++) {
          const u = i / n, x = -H.L / 2 + u * H.L, bs = H.bs ?? 0.52, se = H.se ?? 0.18, tr = H.tr ?? 0.86;
          let bw = 1;
          if (u > bs) { const q = (u - bs) / (1 - bs); bw = Math.pow(Math.max(0, 1 - q * q), H.bp ?? 0.7); }
          else if (u < se) { const q = (se - u) / se; bw = lerp(1, tr, tr > 0 ? q * q : Math.pow(q, 1.6)); }
          if (H.flat) bw = 1;
          const b = Math.max(i === n || (i === 0 && !(tr > 0)) ? 0.4 : 0.6, (bw * H.B) / 2);
          const hs = H.fs + (H.sb || 0) * Math.pow(Math.max(0, (u - 0.4) / 0.6), 2) + (H.ss || 0) * Math.pow(Math.max(0, (0.35 - u) / 0.35), 2);
          let d = H.D; if (u > 0.82 && !H.flat) d *= lerp(1, H.fore ?? 0.12, (u - 0.82) / 0.18); if (u < 0.04 && !(tr > 0)) d *= 0.4 + 15 * u;
          if (H.flat && (u > 0.9 || u < 0.06)) d *= u > 0.9 ? lerp(1, 0.05, (u - 0.9) / 0.1) : lerp(0.3, 1, u / 0.06);
          const rk = u > 0.78 ? (H.rake || 0) * Math.pow((u - 0.78) / 0.22, 1.4) : 0, rs = u < 0.06 && H.srake ? H.srake * (1 - u / 0.06) : 0;
          const X = (y) => x + rk * clamp((y + d) / (hs + d), 0, 1) - rs * clamp((y + d) / (hs + d), 0, 1);
          const fl = H.flare ?? 0.06, hk = Math.min(hs * 0.4, H.fs * 0.45), cw = H.cw ?? 0.8, ch = H.ch ?? 0.45;
          const R = [[X(hs), hs, b], [X(hk), hk, b * (1 - fl)], [X(-d * ch), -d * ch, b * cw * (1 - fl)], [x, -d, 0], [X(-d * ch), -d * ch, -b * cw * (1 - fl)], [X(hk), hk, -b * (1 - fl)], [X(hs), hs, -b]];
          if (H.flat) { R[2] = [X(-d * 0.95), -d * 0.95, b * 0.97]; R[4] = [X(-d * 0.95), -d * 0.95, -b * 0.97]; }
          rings.push(R); sheer.push({ x, hs, b, u, X });
        }
        return { rings, sheer, H };
      }
      const HN = ["sS", "kS", "cS", "cP", "kP", "sP", "deck"];
      const hullM = (HR) => { const M = loft(HR.rings, HN, true); M.soft = true; return M; }; // soft seams: the station lines read as panels, not a cage
      // the deck over the sheer (decked boats): a crowned surface; a cockpit hole { x0, x1, w (half width) } leaves the open well
      function deckM(HR, crown = 6, hole = null, lift = 0) {
        const v = [], f = [], fk = [], S = HR.sheer, n = S.length;
        for (const s of S) { v.push([s.X(s.hs), s.hs + lift, s.b]); v.push([s.x, s.hs + lift + crown * Math.min(1, s.b / 30), 0]); v.push([s.X(s.hs), s.hs + lift, -s.b]); }
        for (let i = 0; i < n - 1; i++) {
          const a = i * 3, b = (i + 1) * 3, xm = (S[i].x + S[i + 1].x) / 2;
          if (hole && xm > hole.x0 && xm < hole.x1) continue;
          f.push([a, b, b + 1, a + 1]); fk.push("dS" + i); f.push([a + 1, b + 1, b + 2, a + 2]); fk.push("dP" + i);
        }
        const M = mkM(v, f, fk); M.twoSided = true; return M; // a thin surface: drawn whichever side the camera sees
      }
      // the inside of an open boat: a flat sole (floor) at y between the stations' chines
      function soleM(HR, y, k = 0.72, x0 = -1e9, x1 = 1e9) {
        const v = [], f = [], fk = [], S = HR.sheer.filter((s) => s.x >= x0 && s.x <= x1);
        S.forEach((s) => { v.push([s.x, y, s.b * k]); v.push([s.x, y, -s.b * k]); });
        for (let i = 0; i < S.length - 1; i++) { f.push([i * 2, (i + 1) * 2, (i + 1) * 2 + 1, i * 2 + 1]); fk.push("sole" + i); }
        const M = mkM(v, f, fk); M.twoSided = true; return M;
      }
      const sheerAt = (HR, x) => { const S = HR.sheer; for (let i = 0; i < S.length - 1; i++) if (x >= S[i].x && x <= S[i + 1].x) { const u = (x - S[i].x) / (S[i + 1].x - S[i].x || 1); return { y: lerp(S[i].hs, S[i + 1].hs, u), b: lerp(S[i].b, S[i + 1].b, u) }; } const e = x < S[0].x ? S[0] : S[S.length - 1]; return { y: e.hs, b: e.b }; };
      // the sheer line on one side (+1 starboard / −1 port) lifted by dy, inset by dz (rails, rubbing strakes, tubes)
      const sheerLine = (HR, side, dy = 0, dz = 0, x0 = -1e9, x1 = 1e9) => HR.sheer.filter((s) => s.x >= x0 && s.x <= x1).map((s) => [s.X(s.hs), s.hs + dy, side * Math.max(0, s.b - dz)]);
      // a cabin / wheelhouse: a box from x0 (aft) to x1 (fore), y0 (base) to y1 (roof), half width w at the base (wt at the roof), the front
      // raked back by rk at the roof; glass: windows on the front + sides (decals)
      function house(x0, x1, y0, y1, w, o = {}) {
        const wt = o.wt ?? w * 0.92, rk = o.rk ?? 0, ra = o.ra ?? 0, cf = o.cf ?? 0;
        const R0 = [[x1, y0, w - cf], [x1, y0, -w + cf], [x1 - cf, y0, -w], [x0, y0, -w], [x0, y0, w], [x1 - cf, y0, w]];
        const R1 = [[x1 - rk, y1, wt - cf], [x1 - rk, y1, -wt + cf], [x1 - rk - cf, y1, -wt], [x0 + ra, y1, -wt], [x0 + ra, y1, wt], [x1 - rk - cf, y1, wt]];
        return loft([R0, R1], ["F", "FP", "P", "B", "S", "FS"]);
      }
      // window decals of a house: n windows down each side between y (fraction) a..b, + the front glass
      function houseWin(x0, x1, y0, y1, w, o = {}) {
        const wt = o.wt ?? w * 0.92, rk = o.rk ?? 0, ra = o.ra ?? 0, a = o.a ?? 0.42, b = o.b ?? 0.86, n = o.n ?? 2, col = o.glass || "#8fb3c4", D = [];
        const Y = (k) => y0 + (y1 - y0) * k, Wz = (k) => lerp(w, wt, k) + 0.3, Xf = (k) => x1 - rk * k + 0.3, Xa = (k) => x0 + ra * k;
        if (o.front !== false) D.push({ p: [[Xf(a), Y(a), -Wz(a) * 0.82], [Xf(a), Y(a), Wz(a) * 0.82], [Xf(b), Y(b), Wz(b) * 0.82], [Xf(b), Y(b), -Wz(b) * 0.82]], n: [y1 - y0, rk, 0], fill: col, stroke: INK, sw: 0.9, glass: true });
        if (o.back) D.push({ p: [[Xa(a) - 0.3, Y(a), -Wz(a) * 0.7], [Xa(a) - 0.3, Y(a), Wz(a) * 0.7], [Xa(b) - 0.3, Y(b), Wz(b) * 0.7], [Xa(b) - 0.3, Y(b), -Wz(b) * 0.7]], n: [-1, 0, 0], fill: col, stroke: INK, sw: 0.9, glass: true });
        for (const side of [1, -1]) for (let i = 0; i < n; i++) {
          const g = o.gap ?? 0.12, span = (x1 - x0 - (o.fm ?? 8) - (o.am ?? 8)), wd = span / n, xa = x0 + (o.am ?? 8) + i * wd + wd * g * 0.5, xb = xa + wd * (1 - g);
          D.push({ p: [[xa, Y(a), side * Wz(a)], [xb, Y(a), side * Wz(a)], [xb - rk * (b - a) * 0.3, Y(b), side * Wz(b)], [xa, Y(b), side * Wz(b)]], n: [0, 0, side], fill: col, stroke: INK, sw: 0.8, glass: true });
        }
        return D;
      }
      const portholes = (x0, x1, y, side, n, r, col = "#8fb3c4") => { const D = []; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5); D.push({ p: circ(10, (a) => [x + r * Math.cos(a), y + r * Math.sin(a), side * 1]), n: [0, 0, side], fill: col, stroke: INK, sw: 0.7, glass: true, rel: true }); } return D; };
      // a band (boot stripe / sheer stripe) along the hull side between heights ya..yb (decals on each station's side face)
      function bandDec(HR, ya, yb, col, x0 = -1e9, x1 = 1e9, out = 0.35) {
        const D = [], S = HR.sheer;
        for (const side of [1, -1]) for (let i = 0; i < S.length - 1; i++) {
          const A = S[i], B = S[i + 1]; if (B.x < x0 || A.x > x1) continue;
          const zA = (y) => side * (Math.max(0.3, A.b * (1 - (HR.H.flare ?? 0.06) * clamp((A.hs - y) / Math.max(1, A.hs), 0, 1))) + out), zB = (y) => side * (Math.max(0.3, B.b * (1 - (HR.H.flare ?? 0.06) * clamp((B.hs - y) / Math.max(1, B.hs), 0, 1))) + out);
          const ya2 = Math.min(ya, A.hs - 0.5), yb2 = Math.min(yb, A.hs - 0.2), ya3 = Math.min(ya, B.hs - 0.5), yb3 = Math.min(yb, B.hs - 0.2);
          D.push({ p: [[A.X(ya2), ya2, zA(ya2)], [B.X(ya3), ya3, zB(ya3)], [B.X(yb3), yb3, zB(yb3)], [A.X(yb2), yb2, zA(yb2)]], n: [0, 0.05, side], fill: col, stroke: "none", sw: 0 });
        }
        return D;
      }
      // a tube along a polyline (RIB tubes, fenders): n-gon rings swept along the points
      function tubeM(pts, r, n = 8) {
        const rings = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = v3.norm(v3.sub(b, a)), up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = v3.norm(v3.cross(t, up)), u = v3.cross(s, t);
          rings.push(circ(n, (q) => v3.add(pts[i], v3.add(v3.mul(s, r * Math.cos(q)), v3.mul(u, r * Math.sin(q))))));
        }
        return loft(rings, Array(n).fill("t"), true);
      }
      const boxM = (x0, x1, y0, y1, z0, z1) => loft([[[x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [x0, y0, z1]], [[x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0, y1, z1]]], ["F", "P", "B", "S"]);
      const cylYM = (r, y0, y1, n = 10, r2) => loft([circ(n, (a) => [r * Math.cos(a), y0, r * Math.sin(a)]), circ(n, (a) => [(r2 ?? r) * Math.cos(a), y1, (r2 ?? r) * Math.sin(a)])], Array(n).fill("t"));
      const cylZM = (r, z0, z1, n = 12) => loft([circ(n, (a) => [r * Math.cos(a), r * Math.sin(a), z0]), circ(n, (a) => [r * Math.cos(a), r * Math.sin(a), z1])], Array(n).fill("t"));
      const shiftM = (M, d) => mkM(M.v.map((p) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]]), M.f, M.fk);
      const triM = (a, b, c, th = 0.8) => { const n = v3.norm(v3.cross(v3.sub(b, a), v3.sub(c, a))), o = v3.mul(n, th / 2); return mkM([v3.add(a, o), v3.add(b, o), v3.add(c, o), v3.sub(a, o), v3.sub(b, o), v3.sub(c, o)], [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], ["fa", "fb", "e1", "e2", "e3"]); };

      // ================================================================ kinds
      // K: { L, B, H (hull params), vMax (local units / s at full speed), plane (planes at speed), tau (heading lag s), sway (sea response),
      //   heelK, build(o, K) → { parts, lines, extra? }, seats: { name: [x, y, z, type, opts?] } (y = the floor / seat under the figure's feet;
      //   type stand | sit | floor | kayak | helm | tiller | row | jetski | lean), wheel?: [x, y, z, r] (helm wheel centre, facing aft), motor?:
      //   { x, y } (outboard on the transom), exhaust?: [x, y, z], cleats: { bow, stern, mid }, hawse?, ladder?, colors }
      const KB = {};
      const SEA = { calm: { a: 0.35, w: 1.5, slam: 0 }, chop: { a: 1, w: 3.1, slam: 1 }, swell: { a: 1.7, w: 0.85, slam: 0.6 }, storm: { a: 3.2, w: 1.2, slam: 1.4 } };
      const HULLC = { white: "#f1f2ee", navy: "#1f2f5a", grey: "#8a949b", dark: "#24292d", red: "#b5432c", orange: "#f26b1d", alu: "#a9b2ba", green: "#1f3a30", black: "#1d2124", wood: "#9a6b43", teak: "#b98a5a", yellow: "#f2b822", cream: "#e8dcc0" };
      const glassC = "#8fb3c4";

      // --- small open boats
      function openBoat(o, K, X = {}) {
        const HR = hullRings(K.H), col = o.color || K.color, inner = o.inner || K.inner || shadeHex(col, 0.82);
        const parts = [{ M: hullM(HR), mat: { fill: col, inner: true, innerFill: inner, skipRe: /^deck|^top$/, lw: 2.4, keys: { bot: { fill: shadeHex(col, 0.9) } } }, dec: (X.dec || []).concat(K.boot ? bandDec(HR, -2, 3.5, o.boot || K.boot) : []).concat(K.stripe ? bandDec(HR, K.H.fs - 8, K.H.fs - 4, o.stripe || K.stripe) : []) }];
        parts.push({ M: soleM(HR, X.sole ?? 3, 0.72, X.solex0, X.solex1), mat: { fill: X.soleCol || shadeHex(inner, 0.92), layer: "back", ink: false, noClip: true } });
        const lines = [];
        for (const side of [1, -1]) lines.push({ pts: [sheerLine(HR, side, 0.6, 0.5)], st: { w: X.gunW ?? 2.4, col: X.gunCol || shadeHex(col, 1.18), inkW: 1.3 } });
        for (const tw of X.thwarts || []) { const sa = sheerAt(HR, tw); parts.push({ M: boxM(tw - 6, tw + 6, sa.y - 9, sa.y - 5, -sa.b * 0.9, sa.b * 0.9), mat: { fill: X.thwartCol || "#c9a06a", lw: 1.4, layer: "back", noClip: true } }); }
        return { parts, lines, HR };
      }
      // an outboard on the transom: cowling, leg into the water, tiller arm; yaw by the steer (deg)
      function outboard(K, col, xT, yT, tiller = true) {
        const M1 = house(-24, 2, yT + 10, yT + 34, 9, { wt: 7, cf: 4, rk: 5, ra: 3 }), M2 = house(-15, -3, yT - 30, yT + 11, 4, { wt: 4.5, rk: -3 }), cav = boxM(-19, 1, yT - 32, yT - 27, -5.5, 5.5), brk = boxM(-4, 3, yT - 2, yT + 12, -4, 4);
        const T = (o, t, P) => ({ R: RY(-(P.steer || 0) * 0.9 * D2R), t: [xT, 0, 0], k: 1 });
        const parts = [{ M: M1, mat: { fill: col, lw: 1.8, noClip: true }, T, dec: [{ p: [[-23, yT + 26, 9.2], [1, yT + 26, 9.2], [1, yT + 29, 9.2], [-23, yT + 29, 9.2]], n: [0, 0, 1], fill: "#c8ccd0" }, { p: [[-23, yT + 26, -9.2], [1, yT + 26, -9.2], [1, yT + 29, -9.2], [-23, yT + 29, -9.2]], n: [0, 0, -1], fill: "#c8ccd0" }] }, { M: M2, mat: { fill: "#3a3f44", lw: 1.4 }, T }, { M: cav, mat: { fill: "#3a3f44", lw: 1.2 }, T }, { M: brk, mat: { fill: "#2b2f33", lw: 1.2, noClip: true }, T }];
        const lines = tiller ? [{ pts: [[[0, yT + 18, 0], [38, yT + 22, 0]]], st: { w: 3, col: "#2e3236", inkW: 1.2 }, T }] : [];
        return { parts, lines };
      }
      KB.rowboat = { L: 240, B: 88, vMax: 70, tau: 0.35, sway: 1.3, color: HULLC.alu, H: { L: 240, B: 88, fs: 30, sb: 12, ss: 2, D: 12, tr: 0.62, bs: 0.5, rake: 8, cw: 0.75 },
        seats: { row: [-4, 4, 0, "row", { aft: true }], bow: [72, 4, 0, "sit"], stern: [-80, 4, 0, "sit"], sit1: [72, 4, 0, "sit"] }, alias: { helm: "stern" },
        locks: [-22, 30], cleats: { bow: [116, 32, 0], stern: [-114, 28, 0] },
        build(o, K) { const B = openBoat(o, K, { thwarts: [-4, 70, -84] }); if (o.motor) { const ob = outboard(K, o.motor === true ? "#2b2f33" : o.motor, -120, 20); B.parts.push(...ob.parts); B.lines.push(...ob.lines); } return B; } };
      KB.canoe = { L: 280, B: 52, vMax: 90, tau: 0.35, sway: 1.4, color: "#b5432c", H: { L: 280, B: 52, fs: 22, sb: 18, ss: 18, D: 11, tr: 0, bs: 0.55, se: 0.45, bp: 0.65, rake: 10, srake: 10, cw: 0.6, ch: 0.6, flare: 0.02 },
        seats: { bow: [84, 3, 0, "floor"], stern: [-88, 3, 0, "floor"], mid: [0, 3, 0, "floor"], sit1: [0, 3, 0, "floor"] }, alias: { helm: "stern" }, cleats: { bow: [136, 40, 0], stern: [-136, 40, 0] },
        build(o, K) { return openBoat(o, K, { thwarts: [0, 92, -96], sole: 2, gunCol: "#c9a06a", gunW: 2.6 }); } };
      KB.kayak = { L: 240, B: 36, vMax: 95, tau: 0.3, sway: 1.5, color: "#f2b822", H: { L: 240, B: 36, fs: 13, sb: 5, ss: 4, D: 8, tr: 0, bs: 0.5, se: 0.42, bp: 0.6, rake: 6, srake: 4, cw: 0.7, ch: 0.6, flare: 0.02 },
        seats: { seat: [-12, 2, 0, "kayak"], front: [30, 2, 0, "kayak"], back: [-48, 2, 0, "kayak"] }, alias: { helm: "seat", sit1: "seat", bow: "front", stern: "back" }, cleats: { bow: [118, 16, 0], stern: [-118, 16, 0] },
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, tandem = !!o.tandem, hole = tandem ? { x0: -70, x1: 52 } : { x0: -40, x1: 16 };
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 2.2 } }, { M: deckM(HR, 5, hole), mat: { fill: shadeHex(col, 1.06), lw: 2.2, noClip: true } }];
          const lines = [], cp = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 2 * Math.PI, cx = (hole.x0 + hole.x1) / 2, rx = (hole.x1 - hole.x0) / 2 + 2; cp.push([cx + rx * Math.cos(a), sheerAt(HR, cx).y + 4, 15 * Math.sin(a)]); }
          lines.push({ pts: [cp], st: { w: 2.4, col: "#2b2f33", inkW: 1 } });
          parts.push({ M: soleM(HR, 3, 0.7, hole.x0, hole.x1), mat: { fill: "#2c3035", layer: "back", ink: false, noClip: true } });
          return { parts, lines, HR };
        } };
      KB.skiff = { L: 270, B: 104, vMax: 260, plane: true, tau: 0.25, sway: 1.25, color: "#f2f3f1", boot: "#3a4148", H: { L: 270, B: 104, fs: 34, sb: 12, ss: 0, D: 14, tr: 0.84, bs: 0.5, rake: 12, cw: 0.82, flare: 0.08 },
        seats: { helm: [-30, 6, 8, "helm"], bow: [92, 8, 0, "stand"], sit1: [24, 6, 0, "sit"], stern: [-104, 6, 0, "sit"], tiller: [-104, 6, 8, "tiller"] }, alias: { sit2: "sit1", mid1: "sit1" },
        wheel: [-8, 50, 8, 9], cleats: { bow: [128, 46, 0], stern: [-130, 34, 0] }, exhaust: [-150, 30, 0], motor: { x: -136, y: 26 },
        build(o, K) {
          const B = openBoat(o, K, { thwarts: [24, -104] });
          B.parts.push({ M: house(-24, 6, 6, 46, 14, { wt: 12, rk: 6 }), mat: { fill: "#e8e9e5", lw: 1.8, noClip: true } });
          B.parts.push({ M: triM([4, 46, -14], [4, 46, 14], [-4, 66, 0], 0.5), mat: { fill: glassC, flat: true, op: 0.55, lw: 1.2, noClip: true, open: true } });
          const ob = outboard(K, o.motor || "#2b2f33", -136, 26, false); B.parts.push(...ob.parts);
          B.lines.push({ pts: [sheerLine(B.HR, 1, 8, 4, 70, 140), sheerLine(B.HR, -1, 8, 4, 70, 140)], st: { w: 1.4, col: "#cfd5da", inkW: 1 } });
          return B;
        } };
      KB.launch = { L: 380, B: 130, vMax: 220, plane: true, tau: 0.3, sway: 1, color: "#1f2f5a", stripe: "#f4f4f0", H: { L: 380, B: 130, fs: 42, sb: 16, ss: 2, D: 18, tr: 0.82, bs: 0.5, rake: 16, cw: 0.8, flare: 0.08 },
        seats: { helm: [-30, 8, 14, "helm"], bow: [126, 14, 0, "stand"], stern: [-150, 8, 0, "stand"], sit1: [-96, 8, -20, "sit"], sit2: [16, 8, 0, "sit"] },
        wheel: [-8, 62, 14, 10], cleats: { bow: [182, 58, 0], stern: [-186, 42, 0] }, exhaust: [-188, 20, 30],
        build(o, K) {
          const B = openBoat(o, K, { thwarts: [16, -96] });
          B.parts.push({ M: house(-26, 0, 8, 60, 18, { wt: 16 }), mat: { fill: "#f4f4f0", lw: 1.8, noClip: true } });
          B.parts.push({ M: triM([2, 60, -18], [2, 60, 18], [-8, 84, 0], 0.5), mat: { fill: glassC, flat: true, op: 0.55, lw: 1.2, noClip: true, open: true } });
          // the aft canopy on four posts
          const cz = 52; B.lines.push({ pts: [[[-176, 40, cz], [-174, 112, cz]], [[-176, 40, -cz], [-174, 112, -cz]], [[-112, 40, cz], [-114, 116, cz]], [[-112, 40, -cz], [-114, 116, -cz]]], st: { w: 2, col: "#cfd5da", inkW: 1.1 } });
          B.parts.push({ M: boxM(-182, -106, 112, 118, -cz - 4, cz + 4), mat: { fill: "#f4f4f0", lw: 1.8, noClip: true } });
          B.lines.push({ pts: [sheerLine(B.HR, 1, 12, 4, 80, 200), sheerLine(B.HR, -1, 12, 4, 80, 200)], st: { w: 1.6, col: "#cfd5da", inkW: 1 } });
          return B;
        } };
      KB.cruiser = { L: 460, B: 160, vMax: 200, plane: true, tau: 0.4, sway: 0.9, color: "#f4f4f0", boot: "#1f2f5a", stripe: "#c8322a", H: { L: 460, B: 160, fs: 50, sb: 20, ss: 4, D: 22, tr: 0.84, bs: 0.48, rake: 22, cw: 0.82, flare: 0.1 },
        seats: { helm: [-50, 10, 22, "helm"], bow: [160, 74, 0, "stand"], stern: [-180, 10, 0, "stand"], sit1: [-130, 10, -30, "sit"] },
        wheel: [-28, 66, 22, 10], cleats: { bow: [222, 72, 0], stern: [-226, 52, 0] }, exhaust: [-232, 22, 40], rail: [[-150, 70, 64], [-150, 70, -64]],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color;
          const parts = [{ M: hullM(HR), mat: { fill: col, inner: true, innerFill: "#d9dad5", skipRe: /^deck|^top$/, lw: 2.4 }, dec: bandDec(HR, -2, 5, o.boot || K.boot).concat(bandDec(HR, K.H.fs - 9, K.H.fs - 5, o.stripe || K.stripe)) }];
          parts.push({ M: deckM(HR, 4, { x0: -260, x1: 10 }), mat: { fill: "#e9e9e4", layer: "back", noClip: true, lw: 1.6 } });
          parts.push({ M: soleM(HR, 8, 0.8, -230, 10), mat: { fill: HULLC.teak, layer: "back", ink: false, noClip: true } });
          parts.push({ M: house(10, 150, 50, 92, 58, { wt: 50, rk: 34 }), mat: { fill: "#f4f4f0", lw: 2 }, dec: houseWin(10, 150, 50, 92, 58, { wt: 50, rk: 34, n: 2, a: 0.3, b: 0.8 }) });
          const cz = 66; const lines = [{ pts: [[[-200, 52, cz], [-198, 134, cz]], [[-200, 52, -cz], [-198, 134, -cz]], [[-40, 52, cz], [-42, 134, cz]], [[-40, 52, -cz], [-42, 134, -cz]]], st: { w: 2, col: "#cfd5da", inkW: 1.1 } }];
          parts.push({ M: boxM(-206, -34, 134, 140, -cz - 4, cz + 4), mat: { fill: o.canopy || "#1f2f5a", lw: 1.8, noClip: true } });
          lines.push({ pts: [sheerLine(HR, 1, 16, 4, 140, 240), sheerLine(HR, -1, 16, 4, 140, 240)], st: { w: 1.6, col: "#cfd5da", inkW: 1 } });
          return { parts, lines, HR };
        } };
      KB.lifeboat = { L: 450, B: 150, vMax: 120, tau: 0.45, sway: 1, color: "#f26b1d", H: { L: 450, B: 150, fs: 44, sb: 10, ss: 8, D: 24, tr: 0.2, bs: 0.52, se: 0.3, rake: 8, cw: 0.75, ch: 0.55, flare: 0.04 },
        seats: { helm: [-160, 8, 0, "helm"], mid1: [-100, 6, -30, "sit"], mid2: [-58, 6, 30, "sit"], mid3: [-16, 6, -30, "sit"], row1: [36, 6, 0, "row", { aft: true }], row2: [82, 6, 0, "row", { aft: true }], lean: [20, 6, 50, "lean"] },
        alias: { hatch: "helm", hatch2: "mid1", inside1: "mid2", inside2: "mid3" }, locks: [16, 62], wheel: [-142, 56, 0, 10], cleats: { bow: [222, 56, 0], stern: [-222, 54, 0] }, exhaust: [-224, 50, 20],
        build(o, K) {
          const B = openBoat(o, K, { thwarts: [36, 82, -16, -58, -100], dec: [] });
          const W = "#f4f4f0";
          B.parts.push({ M: house(140, 210, 30, 78, 54, { wt: 40, rk: 30, ra: 6 }), mat: { fill: W, lw: 2 }, dec: houseWin(140, 210, 30, 78, 54, { wt: 40, rk: 30, ra: 6, n: 1, front: false }) });
          B.parts.push({ M: house(-220, -150, 30, 96, 56, { wt: 44, rk: 8, ra: 10 }), mat: { fill: W, lw: 2 }, dec: houseWin(-220, -150, 30, 96, 56, { wt: 44, rk: 8, ra: 10, n: 1 }) });
          B.parts.push({ M: house(-150, -130, 6, 50, 10, { wt: 8 }), mat: { fill: "#d9dad5", lw: 1.6, noClip: true } });
          B.lines.push({ pts: [sheerLine(B.HR, 1, -10, -1.5), sheerLine(B.HR, -1, -10, -1.5)], st: { w: 3, col: W, inkW: 1.2 } });
          return B;
        } };
      // H2-E043 pass A (2026-12-04, opt-in: a new kind): the ENCLOSED cruise-ship tender — orange hull, orange canopy walls, a row of windows all
      // round (glass band: the riders inside show through it), a white crowned roof, an open foredeck + a short stern deck. `searchlight` (99zp_e043a)
      // mounts its lamp on the roof (o.searchlight: a lamp part here). Seats: helm (standing aft inside, head in the window band), sit1..sit8 inside,
      // bow (foredeck), stern (stern deck). Only in 3-D (NEWK).
      KB.tender = { L: 560, B: 190, vMax: 150, tau: 0.6, sway: 0.85, color: "#f26b1d", H: { L: 560, B: 190, fs: 44, sb: 14, ss: 6, D: 26, tr: 0.55, bs: 0.5, se: 0.22, bp: 0.7, rake: 18, cw: 0.78, ch: 0.55, flare: 0.05 },
        seats: { helm: [-206, 6, 0, "helm"], sit1: [-150, 6, -44, "sit"], sit2: [-150, 6, 44, "sit"], sit3: [-80, 6, -44, "sit"], sit4: [-80, 6, 44, "sit"], sit5: [-10, 6, -44, "sit"], sit6: [-10, 6, 44, "sit"], sit7: [60, 6, -44, "sit"], sit8: [60, 6, 44, "sit"], bow: [222, 50, 0, "stand"], stern: [-262, 44, 0, "stand"] },
        alias: { hatch: "stern", mid1: "sit1", mid2: "sit2", inside1: "sit3", inside2: "sit4", lean: "bow" }, cleats: { bow: [276, 60, 0], stern: [-278, 50, 0] }, exhaust: [-282, 46, 34], roofY: 120,
        exits: { bow: [[150, 6, 0], [176, 30, 0], [196, 50, 0]], stern: [[-226, 6, 0], [-246, 28, 0], [-252, 44, 0]] }, // H2-E043 pass D: ashore `via` (the canopy door → the open deck)
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, W = o.roof || "#f4f4f0", gl = o.glass || "#9cc3d3", x0 = -244, x1 = 168;
          const parts = [{ M: hullM(HR), mat: { fill: col, inner: true, innerFill: shadeHex(col, 0.8), skipRe: /^deck|^top$/, lw: 2.4 }, dec: bandDec(HR, -2, 4, o.boot || "#23272b") }];
          parts.push({ M: deckM(HR, 4, { x0: x0 - 30, x1 }), mat: { fill: "#e9e9e4", layer: "back", noClip: true, lw: 1.5 } });
          parts.push({ M: soleM(HR, 6, 0.8, x0, x1), mat: { fill: "#6f757a", layer: "back", ink: false, noClip: true } });
          const sa = (x) => sheerAt(HR, x), wA = Math.min(sa(x0).b, sa(x1).b) - 4;
          // the canopy walls + the window band as open rings (no lids: a lid would paint over the riders standing inside)
          const ring = (x0, x1, y0, y1, w, o) => { const wt = o.wt ?? w * 0.92, rk = o.rk ?? 0, ra = o.ra ?? 0; return loft([[[x1, y0, w], [x1, y0, -w], [x0, y0, -w], [x0, y0, w]], [[x1 - rk, y1, wt], [x1 - rk, y1, -wt], [x0 + ra, y1, -wt], [x0 + ra, y1, wt]]], ["F", "P", "B", "S"], false); };
          // H2-E043 pass E3: each wall / window face is its OWN part (same centre → same depth sort, same order). One part per open ring drew
          // its ink as the convex hull of every face seen — the forward bulkhead's far corner joined to the near wall's aft corner, so the
          // canopy read as a second, offset orange hull and black diagonals ran through the windows; now every face is outlined on its own edges
          // — and the canopy walls take the roof's white (key `wall` = another colour): orange walls on the inset ring read as a second hull above
          // the real one whatever the yaw; orange = the hull only, white = the cabin
          const faces = (M) => M.f.map((f, i) => ({ v: M.v, f: [f], fk: [M.fk[i]], c: M.c }));
          for (const M of faces(ring(x0, x1, 40, 72, wA, { wt: wA - 2, rk: 6, ra: 4 }))) parts.push({ M, mat: { fill: o.wall || W, lw: 2.2, noClip: true } });
          for (const M of faces(ring(x0 + 4, x1 - 6, 72, 104, wA - 2, { wt: wA - 8, rk: 18, ra: 6 }))) parts.push({ M, mat: { fill: gl, flat: true, op: 0.38, lw: 1.6, noClip: true } });
          parts.push({ M: house(x0 + 10, x1 - 24, 104, K.roofY, wA - 8, { wt: wA - 22, rk: 14, ra: 12 }), mat: { fill: W, lw: 2.2, noClip: true } });
          const lines = [], posts = [];
          for (let i = 0; i <= 7; i++) { const x = lerp(x0 + 14, x1 - 20, i / 7); for (const sd of [1, -1]) posts.push([[x, 72, sd * (wA - 1.5)], [x + 4, 104, sd * (wA - 7.5)]]); }
          lines.push({ pts: posts, st: { w: 2.2, col: W, inkW: 0.9 } });
          lines.push({ pts: [sheerLine(HR, 1, 1, 0.2, x0 - 30, x1 + 4), sheerLine(HR, -1, 1, 0.2, x0 - 30, x1 + 4)], st: { w: 3, col: W, inkW: 1.1 } });
          // H2-E043 pass E2: the foredeck rails lie ON the deck edge (a toe rail, 1.5 up, 3 in) — raised 8 with no stanchions they floated as two
          // grey rods past the bow's outline when the boat was angled; one line per side, so each sorts by its own depth (the far one never over the hull)
          for (const sd of [1, -1]) lines.push({ pts: [sheerLine(HR, sd, 1.5, 3, x1 + 6, 270)], st: { w: 1.6, col: "#cfd5da", inkW: 1 } });
          if (o.searchlight) { parts.push({ M: shiftM(cylYM(5, K.roofY, K.roofY + 10, 8), [-150, 0, 0]), mat: { fill: "#2b2f33", lw: 1.2, noClip: true } }); parts.push({ M: shiftM(cylZM(8, -9, 9, 10), [-150, K.roofY + 18, 0]), mat: { fill: "#3a3f44", lw: 1.3, noClip: true } }); }
          return { parts, lines, HR };
        } };
      KB.speedboat = { L: 390, B: 140, vMax: 420, plane: true, tau: 0.25, sway: 1, heelK: 1.4, color: "#f1f2ee", stripe: "#c8322a", boot: "#23272b", H: { L: 390, B: 140, fs: 40, sb: 10, ss: 0, D: 18, tr: 0.88, bs: 0.46, bp: 0.6, rake: 34, cw: 0.84, flare: 0.1 },
        seats: { helm: [-20, 8, 30, "helm"], sit1: [-20, 8, -30, "sit"], sit2: [-120, 8, 34, "sit"], sit3: [-120, 8, -34, "sit"], bow: [130, 44, 0, "stand"], stern: [-160, 8, 0, "stand"] },
        wheel: [6, 54, 30, 9], cleats: { bow: [196, 52, 0], stern: [-192, 42, 0] }, exhaust: [-200, 14, 0], motor: { x: -196, y: 30, twin: true },
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color;
          const parts = [{ M: hullM(HR), mat: { fill: col, inner: true, innerFill: "#e3ded4", skipRe: /^deck|^top$/, lw: 2.4 }, dec: bandDec(HR, -2, 6, o.boot || K.boot).concat(bandDec(HR, 14, 22, o.stripe || K.stripe, -200, 120)) }];
          parts.push({ M: deckM(HR, 7, { x0: -200, x1: 40 }), mat: { fill: shadeHex(col, 0.98), layer: "back", noClip: true, lw: 1.6 } });
          parts.push({ M: soleM(HR, 6, 0.82, -190, 40), mat: { fill: "#d7cfc2", layer: "back", ink: false, noClip: true } });
          for (const z of [30, -30, 34, -34]) { const x = Math.abs(z) === 30 ? -24 : -124; parts.push({ M: boxM(x - 14, x + 14, 6, 26, z - 14, z + 14), mat: { fill: "#e9e2d4", lw: 1.4, layer: "back", noClip: true } }); }
          parts.push({ M: triM([40, 48, -60], [40, 48, 60], [26, 72, 0], 0.6), mat: { fill: glassC, flat: true, op: 0.5, lw: 1.3, noClip: true, open: true } });
          parts.push({ M: boxM(-6, 18, 8, 46, 18, 42), mat: { fill: "#e9e2d4", lw: 1.4, noClip: true } });
          const lines = [];
          for (const z of o.motors === 1 ? [0] : [-22, 22]) { const ob = outboard(K, o.motor || "#1d2124", -196, 30, false); for (const p of ob.parts) parts.push({ ...p, T: (o2, t, P) => { const q = p.T(o2, t, P); return { ...q, t: [q.t[0], 0, z] }; } }); }
          return { parts, lines, HR };
        } };
      KB.rib = { L: 305, B: 136, vMax: 340, plane: true, tau: 0.25, sway: 1.2, heelK: 1.2, color: "#3a3f44", H: { L: 305, B: 116, fs: 26, sb: 8, ss: 0, D: 14, tr: 0.86, bs: 0.5, rake: 10, cw: 0.82, flare: 0.04 },
        seats: { helm: [-30, 6, 0, "helm"], bow: [100, 8, 0, "stand"], sit1: [50, 6, 0, "sit"], stern: [-110, 6, 0, "sit"], side: [20, 30, 56, "sit"], side2: [-40, 30, -56, "sit"] },
        wheel: [-8, 52, 0, 9], cleats: { bow: [150, 44, 0], stern: [-150, 36, 0] }, exhaust: [-170, 26, 0], motor: { x: -160, y: 24 },
        build(o, K) {
          const HR = hullRings(K.H), tube = o.tube || "#e2632a", col = o.color || K.color;
          const parts = [{ M: hullM(HR), mat: { fill: col, inner: true, innerFill: "#3a3f44", skipRe: /^deck|^top$/, lw: 2 } }];
          parts.push({ M: soleM(HR, 6, 0.8), mat: { fill: "#4a5056", layer: "back", ink: false, noClip: true } });
          // the tube: one sweep round the sheer (stern ends open), a separate part per side so each sorts on its own
          const r = 13, pts = (side) => HR.sheer.map((s) => [s.X(s.hs), s.hs + r * 0.6, side * (s.b + r * 0.15)]);
          const bowArc = []; const sB = HR.sheer[HR.sheer.length - 2]; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI; bowArc.push([sB.X(sB.hs) + 8 * Math.cos(a) + 6, sB.hs + r * 0.6 + 2, (sB.b + r) * Math.sin(a) * -1]); }
          for (const side of [1, -1]) { const P0 = pts(side).slice(0, -1); parts.push({ M: tubeM(P0, r, 9), mat: { fill: tube, smooth: true, lw: 2.2, noClip: false } }); }
          parts.push({ M: tubeM(bowArc, r, 9), mat: { fill: tube, smooth: true, lw: 2.2 } });
          parts.push({ M: house(-26, 6, 6, 44, 14, { wt: 12, rk: 6 }), mat: { fill: "#5a6066", lw: 1.6, noClip: true } });
          const ob = outboard(K, o.motor || "#1d2124", -160, 24, false); parts.push(...ob.parts);
          return { parts, lines: [{ pts: [[[-140, 30, 30], [-140, 110, 30], [-140, 110, -30], [-140, 30, -30]]], st: { w: 2.2, col: "#cfd5da", inkW: 1.1 } }], HR };
        } };
      KB.jetski = { L: 180, B: 66, vMax: 380, plane: true, tau: 0.2, sway: 1.5, heelK: 2.2, color: "#f1f2ee", H: { L: 180, B: 66, fs: 22, sb: 8, ss: 0, D: 10, tr: 0.7, bs: 0.45, bp: 0.6, rake: 20, cw: 0.85 },
        seats: { saddle: [-18, 34, 0, "jetski"], pillion: [-48, 34, 0, "jetski"] }, alias: { helm: "saddle", driver: "saddle", sit1: "pillion" }, cleats: { bow: [88, 26, 0], stern: [-90, 22, 0] },
        bars: [[26, 70, 18], [26, 70, -18]],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, acc = o.trim || "#1d6fb8";
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 2 }, dec: bandDec(HR, 6, 14, acc) }, { M: deckM(HR, 6), mat: { fill: shadeHex(col, 0.96), noClip: true, lw: 2 } }];
          parts.push({ M: shiftM(loft([[[40, 0, 10], [40, 0, -10], [-70, 0, -14], [-70, 0, 14]], [[36, 12, 9], [36, 12, -9], [-66, 10, -12], [-66, 10, 12]]], ["F", "P", "B", "S"]), [0, 26, 0]), mat: { fill: "#23272b", lw: 1.6, noClip: true } });
          parts.push({ M: house(10, 60, 26, 50, 20, { wt: 10, rk: 30 }), mat: { fill: acc, lw: 1.8, noClip: true } });
          return { parts, lines: [{ pts: [[[22, 50, 0], [26, 70, 0]], [[26, 70, -20], [26, 70, 20]]], st: { w: 2.4, col: "#2b2f33", inkW: 1.1 } }], HR };
        } };
      KB.sailboat = { L: 500, B: 165, vMax: 140, tau: 0.6, sway: 0.9, color: "#f1f2ee", boot: "#1f2f5a", H: { L: 500, B: 165, fs: 46, sb: 14, ss: 6, D: 24, tr: 0.7, bs: 0.46, rake: 30, srake: 14, cw: 0.7, ch: 0.55, flare: 0.05 },
        seats: { helm: [-200, 22, 0, "tiller"], sit1: [-150, 22, 46, "sit"], sit2: [-150, 22, -46, "sit"], bow: [190, 60, 0, "stand"], mast: [70, 64, 26, "stand"] }, alias: { stern: "helm", tiller: "helm" },
        cleats: { bow: [244, 64, 0], stern: [-248, 54, 0] }, mast: [70, 650], rail: [[-150, 70, 74], [-150, 70, -74]],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color;
          const parts = [{ M: hullM(HR), mat: { fill: col, inner: true, innerFill: "#dcd8cc", skipRe: /^deck|^top$/, lw: 2.4 }, dec: bandDec(HR, -2, 5, o.boot || K.boot) }];
          parts.push({ M: deckM(HR, 5, { x0: -240, x1: -100 }), mat: { fill: "#e6e2d6", layer: "back", noClip: true, lw: 1.6 } });
          parts.push({ M: soleM(HR, 22, 0.6, -232, -100), mat: { fill: HULLC.teak, layer: "back", ink: false, noClip: true } });
          parts.push({ M: house(-100, 60, 50, 80, 50, { wt: 44, rk: 20, ra: 4 }), mat: { fill: "#ecebe5", lw: 2 }, dec: houseWin(-100, 60, 50, 80, 50, { wt: 44, rk: 20, ra: 4, n: 2, a: 0.35, b: 0.75, front: false }) });
          // the mast, the boom (swings by the wind: P.boom deg), the mainsail (luff on the mast, foot on the boom, a belly to leeward), the jib
          const mx = 70, mh = 650, bh = 96, bl = 230;
          const lines = [{ pts: [[[mx, 50, 0], [mx, mh, 0]]], st: { w: 3, col: "#cfd5da", inkW: 1.4 } }, { pts: [[[mx, mh, 0], [236, 60, 0]], [[mx, mh, 0], [-238, 52, 0]], [[mx, 0.55 * mh, 0], [mx, 60, 72], [mx, 60, -72]]], st: { w: 0.9, col: "#9aa1a7", inkW: 0.5 } }];
          const boomT = (o2, t, P) => ({ R: RY((P.boom || 0) * D2R), t: [mx, 0, 0], k: 1 });
          lines.push({ pts: [[[0, bh, 0], [-bl, bh, 0]]], st: { w: 2.6, col: "#cfd5da", inkW: 1.3 }, T: boomT });
          if (o.sail !== false) {
            parts.push({ when: (o2, t, P) => !P.sailDown, M: null, sail: true, mat: { fill: o.sailColor || "#f7f4ea", lw: 1.8, open: true, noClip: true, amb: 0.8, smooth: true }, T: boomT });
            parts.push({ jib: true, M: null, mat: { fill: o.sailColor || "#f7f4ea", lw: 1.6, open: true, noClip: true, amb: 0.8, smooth: true } });
          }
          return { parts, lines, HR };
        } };
      KB.yacht = { L: 1000, B: 300, vMax: 260, plane: true, tau: 0.8, sway: 0.55, color: "#f4f4f0", boot: "#2a3440", H: { L: 1000, B: 300, fs: 92, sb: 26, ss: 4, D: 44, tr: 0.86, bs: 0.45, bp: 0.62, rake: 90, cw: 0.8, flare: 0.1, n: 14 },
        seats: { bridge: [-60, 214, 0, "helm"], aft: [-430, 92, 0, "stand"], bow: [380, 118, 0, "stand"], deck1: [-330, 92, 60, "stand"], deck2: [-330, 92, -60, "stand"], deck3: [180, 104, 80, "stand"] }, alias: { helm: "bridge" },
        wheel: [-30, 250, 0, 12], cleats: { bow: [480, 118, 0], stern: [-496, 96, 0] }, exhaust: [-500, 40, 90],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, dark = "#26313b";
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 3 }, dec: bandDec(HR, -2, 8, o.boot || K.boot).concat(bandDec(HR, 52, 64, dark, -380, 300)) }];
          parts.push({ M: deckM(HR, 6), mat: { fill: "#e9e7df", layer: "back", noClip: true, lw: 2 } });
          parts.push({ M: house(-400, 260, 92, 170, 128, { wt: 116, rk: 90, ra: 10 }), mat: { fill: col, lw: 2.6 }, dec: houseWin(-400, 260, 92, 170, 128, { wt: 116, rk: 90, ra: 10, n: 3, a: 0.3, b: 0.78, glass: dark }) });
          parts.push({ M: house(-300, 80, 170, 214, 96, { wt: 90, rk: 40, ra: 30 }), mat: { fill: col, lw: 2.4 }, dec: houseWin(-300, 80, 170, 214, 96, { wt: 90, rk: 40, ra: 30, n: 2, a: 0.25, b: 0.8, glass: dark }) });
          const lines = [{ pts: [sheerLine(HR, 1, 26, 6, -480, 470), sheerLine(HR, -1, 26, 6, -480, 470)], st: { w: 2, col: "#cfd5da", inkW: 1.1 } }, { pts: [[[-120, 214, 0], [-130, 320, 0]], [[-150, 300, -40], [-110, 300, 40]]], st: { w: 2.4, col: "#cfd5da", inkW: 1.1 } }];
          return { parts, lines, HR };
        } };
      KB.tug = { L: 1390, B: 460, vMax: 160, tau: 1.0, sway: 0.5, color: "#1d2124", H: { L: 1390, B: 460, fs: 110, sb: 70, ss: 10, D: 90, tr: 0.55, bs: 0.5, se: 0.3, rake: 40, cw: 0.7, ch: 0.5, flare: 0.08, n: 14 },
        seats: { wheel: [190, 340, 0, "helm"], deck1: [-420, 110, 90, "stand"], deck2: [-520, 110, -90, "stand"], bow: [560, 170, 0, "stand"] }, alias: { helm: "wheel" },
        wheel: [250, 390, 0, 14], cleats: { bow: [660, 180, 0], stern: [-690, 120, 0] }, exhaust: [20, 640, 0],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, W = "#f1f2ee", red = "#a8352e";
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 3.2 }, dec: bandDec(HR, 92, 104, W) }];
          parts.push({ M: deckM(HR, 6), mat: { fill: "#3a3f44", layer: "back", noClip: true, lw: 2 } });
          parts.push({ M: house(-160, 360, 110, 300, 170, { wt: 160, rk: 10, ra: 6 }), mat: { fill: W, lw: 2.8 }, dec: houseWin(-160, 360, 110, 300, 170, { wt: 160, rk: 10, n: 4, a: 0.5, b: 0.85 }) });
          parts.push({ M: house(140, 330, 300, 430, 140, { wt: 128, rk: 24, ra: 6 }), mat: { fill: W, lw: 2.6 }, dec: houseWin(140, 330, 300, 430, 140, { wt: 128, rk: 24, n: 2, a: 0.3, b: 0.85, back: true }) });
          parts.push({ M: shiftM(cylYM(42, 300, 560, 12, 38), [20, 0, 0]), mat: { fill: red, smooth: true, lw: 2.4 } });
          parts.push({ M: shiftM(cylYM(39, 540, 600, 12), [20, 0, 0]), mat: { fill: "#1d2124", smooth: true, lw: 2 } });
          // tyre fenders hung along both sides
          for (const side of [1, -1]) for (let i = 0; i < 6; i++) { const x = -560 + i * 220, sa = sheerAt(HR, x); parts.push({ M: shiftM(cylZM(30, -8, 8, 12), [x, sa.y - 46, side * (sa.b + 10)]), mat: { fill: "#202224", smooth: true, lw: 1.6, noClip: true } }); }
          return { parts, lines: [{ pts: [sheerLine(HR, 1, 34, 8, -700, 400), sheerLine(HR, -1, 34, 8, -700, 400)], st: { w: 3, col: "#cfd5da", inkW: 1.2 } }], HR };
        } };
      KB.barge = { L: 3300, B: 620, vMax: 90, tau: 1.6, sway: 0.25, color: "#2b2f33", H: { L: 3300, B: 620, fs: 70, sb: 30, ss: 10, D: 110, tr: 1, bs: 0.97, se: 0.02, bp: 1, cw: 0.98, flat: true, n: 10 },
        seats: { deck1: [-1300, 70, 270, "stand"], deck2: [-600, 70, 270, "stand"], deck3: [400, 70, -270, "stand"], bow: [1560, 100, 0, "stand"], wheel: [-1500, 290, 0, "helm"] }, alias: { helm: "wheel" },
        cleats: { bow: [1640, 100, 0], stern: [-1640, 80, 0] }, exhaust: [-1520, 420, 0],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, rust = "#7a4a33";
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 3.4 }, dec: bandDec(HR, 40, 60, rust) }];
          // side decks + the open hold (coaming) + the cargo heap
          parts.push({ M: deckM(HR, 0, { x0: -1350, x1: 1450 }), mat: { fill: "#3a3f44", layer: "back", noClip: true, lw: 2 } });
          parts.push({ M: soleM(HR, 20, 0.82, -1360, 1460), mat: { fill: "#1f2225", layer: "back", ink: false, noClip: true } });
          for (const side of [1, -1]) parts.push({ M: boxM(-1360, 1460, 70, 110, side > 0 ? 240 : -260, side > 0 ? 260 : -240), mat: { fill: shadeHex(col, 1.15), lw: 2.4, noClip: true } });
          const cg = o.cargo || "coal";
          if (cg === "coal" || cg === "sand" || cg === "gravel") { const cc = { coal: "#232425", sand: "#c9a86a", gravel: "#8a8780" }[cg]; for (let i = 0; i < 4; i++) { const x = -1000 + i * 680; parts.push({ M: loft([[[x + 300, 40, 230], [x + 300, 40, -230], [x - 300, 40, -230], [x - 300, 40, 230]], [[x + 60, 190, 40], [x + 60, 190, -40], [x - 60, 190, -40], [x - 60, 190, 40]]], ["F", "P", "B", "S"]), mat: { fill: cc, lw: 1.8, noClip: true } }); } }
          else if (cg === "containers") { const CC = ["#a8352e", "#2f5f8a", "#4f8a3c", "#c98a2e", "#6a6e72"]; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = -1250 + i * 440, z = j ? -120 : 120; parts.push({ M: boxM(x - 200, x + 200, 70, 214, z - 110, z + 110), mat: { fill: CC[(i * 2 + j) % 5], lw: 1.8, noClip: true } }); } }
          if (o.pusher !== false) { parts.push({ M: house(-1640, -1400, 70, 250, 180, { wt: 170, rk: 6 }), mat: { fill: "#e9e8e2", lw: 2.6 }, dec: houseWin(-1640, -1400, 70, 250, 180, { wt: 170, rk: 6, n: 2 }) }); parts.push({ M: house(-1580, -1420, 250, 330, 120, { wt: 110, rk: 10 }), mat: { fill: "#e9e8e2", lw: 2.4 }, dec: houseWin(-1580, -1420, 250, 330, 120, { wt: 110, rk: 10, n: 1, a: 0.25, b: 0.85 }) }); }
          return { parts, lines: [], HR };
        } };
      KB.patrol_boat = { L: 830, B: 250, vMax: 320, plane: true, tau: 0.6, sway: 0.7, color: "#7d878e", H: { L: 830, B: 250, fs: 76, sb: 40, ss: 4, D: 38, tr: 0.85, bs: 0.45, bp: 0.62, rake: 70, cw: 0.8, flare: 0.12, n: 14 },
        seats: { wheel: [40, 76, 50, "helm"], bow: [300, 100, 0, "stand"], gun: [310, 100, 0, "stand"], deck1: [-250, 76, 70, "stand"], deck2: [-320, 76, -70, "stand"], stern: [-380, 76, 0, "stand"] }, alias: { helm: "wheel" },
        wheel: [70, 134, 50, 10], cleats: { bow: [400, 110, 0], stern: [-410, 80, 0] }, exhaust: [-420, 40, 90], rail: [[-250, 116, 108], [-320, 116, -108]],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, dk = "#3a4248";
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 3 }, dec: bandDec(HR, -2, 6, "#2b3136") }];
          parts.push({ M: deckM(HR, 6), mat: { fill: "#6c757c", layer: "back", noClip: true, lw: 2 } });
          parts.push({ M: house(-140, 160, 76, 190, 100, { wt: 86, rk: 40, ra: 6 }), mat: { fill: col, lw: 2.6 }, dec: houseWin(-140, 160, 76, 190, 100, { wt: 86, rk: 40, ra: 6, n: 3, a: 0.55, b: 0.88, glass: "#2d3a44" }) });
          parts.push({ M: boxM(280, 330, 100, 130, -22, 22), mat: { fill: dk, lw: 2 } });
          const lines = [{ pts: [[[-20, 190, 0], [-26, 330, 0]], [[-40, 300, -40], [-10, 300, 40]]], st: { w: 3, col: "#cfd5da", inkW: 1.3 } }, { pts: [[[320, 120, 0], [400, 126, 0]]], st: { w: 4, col: "#23282c", inkW: 1.4 } }];
          lines.push({ pts: [sheerLine(HR, 1, 40, 6, -400, 300), sheerLine(HR, -1, 40, 6, -400, 300)], st: { w: 2, col: "#cfd5da", inkW: 1.1 } });
          lines.push({ pts: (o2, t) => { const a = t * 2.4; return [[[-26 - 30 * Math.cos(a), 330, 30 * Math.sin(a)], [-26 + 30 * Math.cos(a), 330, -30 * Math.sin(a)]]]; }, st: { w: 3, col: "#e9e8e2", inkW: 1.2 } });
          return { parts, lines, HR };
        } };
      function bigShip(o, K, X) {
        const HR = hullRings(K.H), col = o.color || K.color, W = "#ecebe5";
        const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 4, seam: 0.4 }, dec: bandDec(HR, -2, K.H.fs * 0.12, o.boot || "#8a2f28").concat(bandDec(HR, K.H.fs * 0.9, K.H.fs * 0.96, "#e9e8e2")) }];
        parts.push({ M: deckM(HR, 10), mat: { fill: "#5a5f63", layer: "back", noClip: true, lw: 2 } });
        const x0 = -K.L / 2 + K.L * 0.04, x1 = x0 + K.L * 0.11, hw = K.B * 0.42, y0 = K.H.fs;
        parts.push({ M: house(x0, x1, y0, y0 + K.H.fs * 1.4, hw, { wt: hw * 0.94, rk: 10 }), mat: { fill: W, lw: 3 }, dec: houseWin(x0, x1, y0, y0 + K.H.fs * 1.4, hw, { wt: hw * 0.94, rk: 10, n: 3, a: 0.72, b: 0.9, glass: "#2d3a44" }) });
        parts.push({ M: shiftM(cylYM(K.B * 0.08, y0 + K.H.fs * 1.4, y0 + K.H.fs * 1.9, 10), [x0 + K.L * 0.03, 0, 0]), mat: { fill: o.funnel || "#1d2124", smooth: true, lw: 2.6 } });
        if (X.containers) {
          const CC = ["#a8352e", "#2f5f8a", "#4f8a3c", "#c98a2e", "#6a6e72", "#8a5a9a", "#d9d4c4"], bays = X.bays || 14, xa = x1 + K.L * 0.02, xb = K.L * 0.36, bw = (xb - xa) / bays;
          for (let i = 0; i < bays; i++) { const h = y0 + K.H.fs * (0.55 + 0.45 * fr49(o.id + "h" + i)), x = xa + i * bw; parts.push({ M: boxM(x + bw * 0.04, x + bw * 0.96, y0, h, -K.B * 0.44, K.B * 0.44), mat: { fill: CC[Math.floor(fr49((o.id || "") + i) * CC.length)], lw: 2.2 }, dec: [1, -1].flatMap((sd) => [0.2, 0.4, 0.6, 0.8].map((u) => ({ p: [[x + bw * 0.04, y0 + 2, sd * K.B * 0.441], [x + bw * 0.04, h - 2, sd * K.B * 0.441]].map((p) => [p[0] + bw * 0.92 * u, p[1], p[2]]), open: true, n: [0, 0, sd], stroke: "#00000040", sw: 2 }))) }); }
        } else {
          for (let i = 0; i < 3; i++) { const x = x1 + K.L * (0.12 + 0.2 * i); parts.push({ M: boxM(x - K.L * 0.07, x + K.L * 0.07, y0, y0 + K.H.fs * 0.22, -K.B * 0.36, K.B * 0.36), mat: { fill: "#4a5a64", lw: 2.2 } }); }
        }
        const lines = [];
        if (!X.containers) for (let i = 0; i < 2; i++) { const x = x1 + K.L * (0.22 + 0.2 * i); lines.push({ pts: [[[x, y0, 0], [x, y0 + K.H.fs * 1.2, 0], [x + K.L * 0.08, y0 + K.H.fs * 0.9, 0]]], st: { w: 6, col: "#c98a2e", inkW: 2 } }); }
        lines.push({ pts: [sheerLine(HR, 1, 22, 8), sheerLine(HR, -1, 22, 8)], st: { w: 3, col: "#cfd5da", inkW: 1.4 } });
        return { parts, lines, HR };
      }
      KB.cargo_ship = { L: 6670, B: 1100, vMax: 360, tau: 3, sway: 0.12, big: true, color: "#2b2f33", H: { L: 6670, B: 1100, fs: 520, sb: 120, ss: 30, D: 420, tr: 0.7, bs: 0.62, bp: 0.55, rake: 260, cw: 0.92, ch: 0.6, flare: 0.05, n: 14 },
        seats: { bridge: [-2700, 1250, 0, "stand"], deck1: [-1500, 520, 470, "stand"], deck2: [0, 520, 470, "stand"], bow: [3100, 640, 0, "stand"] }, alias: { helm: "bridge" },
        cleats: { bow: [3260, 640, 0], stern: [-3300, 560, 0] }, exhaust: [-2850, 1500, 0], ladder: [-1200, 0, 1], horn: true,
        build(o, K) { return bigShip(o, K, {}); } };
      KB.container_ship = { L: 11100, B: 1800, vMax: 420, tau: 4, sway: 0.08, big: true, color: "#1f3a5a", H: { L: 11100, B: 1800, fs: 760, sb: 160, ss: 40, D: 640, tr: 0.75, bs: 0.62, bp: 0.55, rake: 420, cw: 0.94, ch: 0.6, flare: 0.05, n: 16 },
        seats: { bridge: [-4500, 1860, 0, "stand"], deck1: [-2000, 760, 800, "stand"], bow: [5200, 920, 0, "stand"] }, alias: { helm: "bridge" },
        cleats: { bow: [5450, 920, 0], stern: [-5500, 800, 0] }, exhaust: [-4700, 2200, 0], ladder: [-2000, 0, 1], horn: true,
        build(o, K) { return bigShip(o, K, { containers: true, bays: 18 }); } };
      KB.trawler = { L: 1100, B: 340, vMax: 150, tau: 0.9, sway: 0.6, color: "#1f3a30", H: { L: 1100, B: 340, fs: 90, sb: 60, ss: 20, D: 70, tr: 0.6, bs: 0.5, se: 0.25, rake: 40, cw: 0.72, ch: 0.5, flare: 0.08, n: 14 },
        seats: { wheel: [260, 160, 0, "helm"], deck1: [-120, 90, 80, "stand"], deck2: [-220, 90, -80, "stand"], deck3: [-300, 90, 40, "stand"] }, alias: { helm: "wheel" },
        wheel: [300, 210, 0, 12], cleats: { bow: [540, 150, 0], stern: [-540, 110, 0] }, exhaust: [164, 360, 0], rail: [[-200, 130, 150], [-260, 130, -150]],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, W = "#e9e8e2", Y = "#e0b43a";
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 3 }, dec: bandDec(HR, 70, 80, W) }];
          parts.push({ M: deckM(HR, 4), mat: { fill: "#5a4a3a", layer: "back", noClip: true, lw: 2 } });
          for (const side of [1, -1]) parts.push({ M: loft([sheerLine(HR, side, 0, 0, -540, 500).map((p) => [p[0], p[1], p[2]]), sheerLine(HR, side, 36, 0, -540, 500)], null, false), mat: { fill: shadeHex(col, 1.1), inner: true, innerFill: shadeHex(col, 0.8), lw: 2.4, noClip: true, inkInner: false } });
          parts.push({ M: house(140, 380, 90, 260, 110, { wt: 100, rk: 30, ra: 6 }), mat: { fill: W, lw: 2.6 }, dec: houseWin(140, 380, 90, 260, 110, { wt: 100, rk: 30, ra: 6, n: 2, a: 0.55, b: 0.85 }) });
          parts.push({ M: shiftM(cylZM(44, -110, 110, 14), [-380, 160, 0]), mat: { fill: "#3a5a8a", smooth: true, lw: 2.2 } });
          const lines = [{ pts: [[[-520, 90, 130], [-480, 420, 0], [-520, 90, -130]], [[-480, 420, 0], [-380, 200, 0]]], st: { w: 6, col: Y, inkW: 2 } }, { pts: [[[180, 260, 0], [176, 420, 0]]], st: { w: 3, col: "#cfd5da", inkW: 1.2 } }];
          return { parts, lines, HR };
        } };
      KB.ferry = { L: 2500, B: 640, vMax: 260, tau: 2, sway: 0.15, big: true, color: "#f2f2ee", H: { L: 2500, B: 640, fs: 170, sb: 60, ss: 10, D: 130, tr: 0.82, bs: 0.55, bp: 0.62, rake: 120, cw: 0.85, ch: 0.55, flare: 0.08, n: 14 },
        seats: { deck1: [-200, 470, 290, "stand"], deck2: [0, 470, 290, "stand"], deck3: [200, 470, 290, "stand"], bow: [1050, 230, 0, "stand"] }, alias: { helm: "deck2" },
        cleats: { bow: [1230, 230, 0], stern: [-1240, 180, 0] }, exhaust: [-470, 820, 0], horn: true,
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, band = o.band || "#1f3a6e", dark = "#2d3a44";
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 3.6 }, dec: bandDec(HR, -2, 40, band).concat(bandDec(HR, 120, 150, dark, -1100, 1000)) }];
          parts.push({ M: deckM(HR, 6), mat: { fill: "#d9d8d2", layer: "back", noClip: true, lw: 2 } });
          parts.push({ M: house(-1050, 850, 170, 330, 300, { wt: 290, rk: 120, ra: 20 }), mat: { fill: col, lw: 3 }, dec: houseWin(-1050, 850, 170, 330, 300, { wt: 290, rk: 120, ra: 20, n: 9, a: 0.35, b: 0.75, glass: dark }) });
          parts.push({ M: house(-900, 600, 330, 470, 280, { wt: 270, rk: 90, ra: 20 }), mat: { fill: col, lw: 2.8 }, dec: houseWin(-900, 600, 330, 470, 280, { wt: 270, rk: 90, ra: 20, n: 7, a: 0.35, b: 0.75, glass: dark }) });
          parts.push({ M: house(300, 560, 470, 580, 200, { wt: 190, rk: 40 }), mat: { fill: col, lw: 2.6 }, dec: houseWin(300, 560, 470, 580, 200, { wt: 190, rk: 40, n: 2, a: 0.35, b: 0.85, glass: dark }) });
          parts.push({ M: shiftM(cylYM(70, 470, 800, 12, 60), [-470, 0, 0]), mat: { fill: band, smooth: true, lw: 2.6 } });
          return { parts, lines: [{ pts: [sheerLine(HR, 1, 500, 300, -900, 600), sheerLine(HR, -1, 500, 300, -900, 600)], st: { w: 2.4, col: "#cfd5da", inkW: 1.2 } }], HR };
        } };
      KB.houseboat = { L: 940, B: 120, vMax: 70, tau: 1, sway: 0.7, color: "#2f5d3a", H: { L: 940, B: 120, fs: 24, sb: 14, ss: 8, D: 34, tr: 0.7, bs: 0.85, se: 0.1, bp: 0.7, rake: 20, cw: 0.92, ch: 0.85, flare: 0.02, n: 12 },
        seats: { bow: [380, 26, 0, "stand"], sit1: [400, 26, 20, "sit"], stern: [-430, 26, 0, "tiller"], roof: [60, 118, 0, "stand"], roof2: [-150, 118, 0, "stand"], side: [180, 26, 56, "stand"] },
        cleats: { bow: [468, 32, 0], stern: [-466, 30, 0] }, exhaust: [-330, 160, 40],
        build(o, K) {
          const HR = hullRings(K.H), hullC = o.hull || "#1e2124", cab = o.color || K.color, trim = o.trim || "#e8dcc0", roof = o.roof || shadeHex(cab, 0.7);
          const parts = [{ M: hullM(HR), mat: { fill: hullC, skipRe: /^deck|^top$/, lw: 2.6 } }];
          parts.push({ M: deckM(HR, 0), mat: { fill: "#3a3a36", layer: "back", noClip: true, lw: 1.8 } });
          const dec = []; for (const side of [1, -1]) for (let i = 0; i < 9; i++) { const x = -330 + i * 72; dec.push({ p: [[x, 52, side * 51], [x + 34, 52, side * 51], [x + 34, 86, side * 51], [x, 86, side * 51]], n: [0, 0, side], fill: o.lights ? "#ffd98a" : "#c9d6d8", stroke: trim, sw: 3, glass: true }); }
          parts.push({ M: house(-400, 340, 24, 110, 50, { wt: 48, rk: 4, ra: 4 }), mat: { fill: cab, lw: 2.4 }, dec });
          parts.push({ M: boxM(-406, 346, 108, 116, -54, 54), mat: { fill: roof, lw: 2, noClip: true } });
          parts.push({ M: shiftM(cylYM(6, 116, 150, 8), [200, 0, 0]), mat: { fill: "#2b2b2b", lw: 1.4, noClip: true } });
          const lines = [{ pts: [[[-380, 126, 36], [300, 126, 36]], [[-380, 126, -36], [300, 126, -36]]], st: { w: 2, col: "#cfd5da", inkW: 1 } }, { pts: [[[-460, 30, 0], [-470, 58, 0], [-430, 64, 0]]], st: { w: 3, col: "#c9a24a", inkW: 1.2 } }];
          return { parts, lines, HR };
        } };
      const NEWK = new Set(["canoe", "kayak", "speedboat", "rib", "jetski", "sailboat", "yacht", "tug", "barge", "patrol_boat", "cargo_ship", "container_ship", "tender"]);
      for (const k of Object.keys(KB)) { const K = KB[k]; K.kind = k; K.halfB = K.B / 2; }
      // the new kinds in the old table too (ENGINE_INDEX, validate, the old ride branch's fallback, a mooring's 2-D cleat): 2-D seats [x, −y]
      for (const k of NEWK) if (!BOAT[k]) { const K = KB[k]; BOAT[k] = { L: K.L, lw: 3, color: K.color, wl: [-K.L / 2, K.L / 2], keel: K.H.D, sway: K.sway ?? 1, vRef: K.vMax / 3, exhaust: [-K.L / 2, -K.H.fs], navR: 3, seats: Object.fromEntries(Object.entries(K.seats).map(([n, q]) => [n, [q[0], -q[1]]])), alias: K.alias, hooks: [], nav: [], b49: true }; }

      // ================================================================ which boats
      const kindOf = (o) => o.kind || "launch";
      function eligible(o) {
        if (!o || o.type !== "boat" || o.mesh === false) return false;
        const k = kindOf(o); if (!KB[k]) return false;
        if (NEWK.has(k)) return true; // the new kinds exist only in 3-D
        if (o.hang) return false; // a lifeboat lowered from its davit keeps the drawing
        if (k === "houseboat" && (o.count ?? 1) > 1) return false; // a roped line of houseboats keeps the drawing
        if (o.mesh === true) return true;
        const S = o._stage, st = S && S.shot && S.shot.stage;
        return !!(S && S.m49) || M49cast() || !!(st && st.motion >= 49);
      }
      // ================================================================ the camera (the motion-24 model; stored as o._c24 so V24.pathXY lays a `path` out on the same water)
      function camB(o) {
        if (o._c24) return o._c24;
        const S = o._stage, m = (S && plateMeta(S.plate)) || {}, F = o.focal ?? m.focal ?? 1800, g = m.ground;
        let x0 = o.x ?? 960, y0 = o.y ?? 800;
        if (o.path && o.path.points && o.path.points.length) [x0, y0] = o.path.points[0]; else if (o.circle) [x0, y0] = [o.circle.cx, o.circle.cy];
        let yh = null;
        if (Array.isArray(g) && g.length >= 2 && Array.isArray(g[0])) { const [[ya, pa], [yb, pb]] = g; if (Math.abs(pb - pa) >= 0.5 && Math.abs(yb - ya) > 1) { const k = (pb - pa) / (yb - ya), h = m.horizon ?? ya - pa / k; if (k > 0 && y0 - h > 0.03 * F && y0 - h < 2.5 * F && h > -1.6 * F) yh = h; } }
        if (yh == null) yh = y0 - F * Math.tan(12 * D2R);
        const s0 = Math.max(0.02, o.s || (S ? scaleAt(S.plate, y0, M13() ? x0 : undefined) : 1));
        return hid(o, "_c24", { F, yh, Hc: (y0 - yh) / s0, dmin: 30 });
      }
      // ================================================================ where (screen): moves / path / circle / drift — pure in t
      function circXY(o, t) { const C = o.circle, th = 2 * Math.PI * ((C.phase || 0) + (C.dir || 1) * t / (C.period || 20)); return [C.cx + C.rx * Math.cos(th), C.cy + C.ry * Math.sin(th)]; }
      const driftOf = (o) => (o.drift ? (o.drift === true ? {} : Array.isArray(o.drift) ? { on: o.drift } : o.drift) : null);
      function scrAt(o, t) {
        if (o._dv43) return o._dv43.water(t); // H2-E043 pass A: a boat on a `davit` (99zp_e043a): the water point under the hanging hull
        let p = null;
        if (o.path && o.path.points && o.path.points.length > 1) { camB(o); p = V24.pathXY(o, t); }
        if (!p && o.circle) p = circXY(o, t);
        if (!p) { let x = o.x, y = o.y; for (const m of o.moves || []) { if (t < m.at) break; const u = (EASE[m.ease || "inOut"] || EASE.inOut)(seg(t, m.at, m.at + (m.dur || 2))); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; } p = [x, y]; }
        const Dr = driftOf(o);
        if (Dr && Dr.dir) { const a = Dr.from ?? 0, b = Dr.until ?? 1e9, tt = clamp(t, a, b) - a; p = [p[0] + Dr.dir[0] * tt, p[1] + Dr.dir[1] * tt]; }
        return p;
      }
      // ================================================================ the timeline (grid-integrated, seek-safe): world track, heading (smoothed), speed,
      // yaw rate, acceleration, distance; `turn` keys swing the heading through the near side (the bow toward the camera)
      const powered = (o, t) => inR(o.run, t) || inR(o._run49, t) || inR(o.row, t) || inR(o.paddle, t) || (kindOf(o) === "sailboat" && o.sail !== false);
      function baseYaw(o, t) {
        const f = o.face || 1;
        let y = { front: 90, rear: -90, three_quarter: 32, rear_quarter: -32, side: 0 }[o.view] ?? 0;
        if (o.yaw != null) y += typeof o.yaw === "number" ? o.yaw : keyAt(o.yaw, t, 0);
        if (o.turn_rate != null) y += o.turn_rate * t;
        let psi = f > 0 ? y : 180 - y;
        if (o.turn && o.turn.length) { // old key: [[t, ±1]] — the hull swings round over 1.2 s (now a real turn, the bow through the near side)
          let cur = f;
          for (const [tk, fv] of o.turn) { if (Math.sign(fv) === Math.sign(cur)) continue; const u = smooth(seg(t, tk - 0.6, tk + 0.6)); if (u <= 0) break; const via = o.turnVia === "far" ? -1 : 1, d = cur > 0 ? via * 180 : -via * 180; psi += d * u; if (u < 1) break; cur = fv; }
        }
        const Dr = driftOf(o); if (Dr && (Dr.on ? inR(Dr.on, t) : t >= (Dr.from ?? 0))) { const ph = fr49(o.id || "d") * 6.28, w = Dr.yaw ?? 14; psi += w * (Math.sin(0.21 * t + ph) + 0.4 * Math.sin(0.53 * t + 2 * ph)); }
        return psi;
      }
      function tline(o) {
        if (o._tl49) return o._tl49;
        const S = o._stage, C = camB(o), K = KB[kindOf(o)], Tend = Math.max(2, (S && S.shotDur) || 10) + 1.5, n = Math.ceil(Tend / DT) + 2;
        const X = [], Dp = [];
        for (let i = 0; i <= n + 3; i++) { const a = scrAt(o, i * DT), w = toW(C, a[0], a[1]); X.push(w[0]); Dp.push(w[1]); }
        const spd = [], hd = [];
        for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 3), b = i + 3, vx = (X[b] - X[a]) / ((b - a) * DT), vd = (Dp[b] - Dp[a]) / ((b - a) * DT); spd.push(Math.hypot(vx, vd)); hd.push(Math.atan2(-vd, vx) / D2R); }
        const isPath = !!(o.path && o.path.points) || !!o.circle, tau = o.steer_tau ?? K.tau ?? 0.4;
        const p0 = scrAt(o, 0), kS0 = (o.s || scaleAt(S.plate, p0[1])) / (C.F / Math.max(1, toW(C, p0[0], p0[1])[1])), vmin = 8 * (K.big ? 3 : 1) * kS0;
        let y = baseYaw(o, 0);
        const follow = (i) => o.steer !== false && spd[i] > vmin && !(driftOf(o) && !powered(o, i * DT) && !isPath);
        const revAt = (i) => { if (inR(o.reverse, i * DT)) return true; if (isPath || o.steer === true) return false; return Math.abs(wrap(hd[i] - baseYaw(o, i * DT))) > 100; };
        if (follow(0)) y = hd[0] + (revAt(0) ? 180 : 0);
        const yaw = [], dist = [0], rev = [];
        for (let i = 0; i <= n; i++) {
          const fo = follow(i), r = fo && revAt(i), tgt = fo ? hd[i] + (r ? 180 : 0) : baseYaw(o, i * DT);
          y += wrap(tgt - y) * Math.min(1, DT / (fo ? tau : 0.05));
          yaw.push(y); rev.push(r ? 1 : 0);
          if (i > 0) { const dx = X[i] - X[i - 1], dd = Dp[i] - Dp[i - 1], ds = Math.hypot(dx, dd), al = dx * Math.cos(y * D2R) - dd * Math.sin(y * D2R); dist.push(dist[i - 1] + (al >= 0 ? ds : -ds)); }
        }
        const v = [], wr = [], acc = [];
        for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 2), b = Math.min(n, i + 2); v.push((dist[b] - dist[a]) / ((b - a) * DT || 1)); wr.push((yaw[b] - yaw[a]) / ((b - a) * DT || 1)); }
        for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 3), b = Math.min(n, i + 3); acc.push((v[b] - v[a]) / ((b - a) * DT || 1)); }
        return hid(o, "_tl49", { n, X, Dp, yaw, dist, v, wr, acc, rev, kS0 });
      }
      // slams: hashed wave hits while a planing boat drives hard into a sea; a seek-safe list of times (+ `slams: [t…]` written by hand)
      function slams(o, K, sea) {
        if (o._sl49) return o._sl49;
        const S = o._stage, L = [], Tend = Math.max(2, (S && S.shotDur) || 10) + 1;
        if (K.plane && sea.slam > 0 && o.slam !== false) { const TL = tline(o); let t = 0.3 + fr49((o.id || "s") + "s0") * 0.8, i = 0; while (t < Tend) { const k = Math.abs(tlAt(TL.v, t)) / (K.vMax * TL.kS0); if (k > 0.45) L.push({ t, k: Math.min(1.2, k) * sea.slam }); t += (0.75 + 0.9 * fr49((o.id || "s") + "s" + ++i)) / Math.max(0.6, sea.slam); } }
        for (const q of o.slams || []) L.push(typeof q === "number" ? { t: q, k: 1 } : { t: q[0], k: q[1] ?? 1 });
        return hid(o, "_sl49", L.sort((a, b) => a.t - b.t));
      }
      const hump = (k) => Math.exp(-Math.pow((k - 0.38) / 0.16, 2));
      // ================================================================ the pose at t (cached for the last t)
      function seaOf(o) { const S = o._stage, st = S && S.shot && S.shot.stage, s = o.sea || (st && st.sea) || "calm"; return SEA[s] || SEA.calm; }
      // wind: { from: "left" | "right" | "front" | "back" | deg (world heading the wind comes FROM, 0 = from screen right), k: 0..1 } | k; stage.wind
      function windOf(o) { const S = o._stage, st = S && S.shot && S.shot.stage, w = o.wind ?? (st && st.wind); if (w == null) return { dir: 180, k: 0.6 }; if (typeof w === "number") return { dir: 180, k: w }; const from = w.from === "left" ? 180 : w.from === "right" ? 0 : w.from === "front" ? 90 : w.from === "back" ? -90 : typeof w.from === "number" ? w.from : 180; return { dir: from, k: w.k ?? w.strength ?? 0.6 }; }
      // sink: { at, dur (7), how: "stern" (bow up) | "bow" | "capsize" (+ then: "sink") | "settle", dir? }
      function sinkState(o, t) {
        const Z = o.sink && typeof o.sink === "object" && !Array.isArray(o.sink) ? o.sink : null; if (!Z || t < (Z.at ?? 0)) return null;
        return { u: clamp((t - (Z.at ?? 0)) / (Z.dur ?? 7), 0, 1), how: Z.how || "stern", t0: Z.at ?? 0, dur: Z.dur ?? 7 };
      }
      function pose(o, t) {
        const pz = o._pz49; if (pz && pz.t === t) return pz.P;
        const S = o._stage, K = KB[kindOf(o)], C = camB(o), g = scrAt(o, t), w = toW(C, g[0], g[1]), sCam = C.F / w[1], sReq = o.s || scaleAt(S.plate, g[1], M13() ? g[0] : undefined), kS = sReq / sCam;
        const TL = tline(o), sea = seaOf(o), ph = fr49(o.id || o.kind || "b") * 6.28, L = K.L, wl = o.deck ? -(K.H.fs + (o.deckY ?? 0)) * kS : 0;
        const psi = tlAt(TL.yaw, t), v = tlAt(TL.v, t) / kS, wr = tlAt(TL.wr, t), acc = tlAt(TL.acc, t) / kS, rev = tlAt(TL.rev, t) > 0.5;
        const k = clamp(Math.abs(v) / K.vMax, 0, 1.3), size = clamp(Math.pow(260 / L, 0.6), 0.05, 1.3), amp = sea.a * (o.bob ?? 1) * (K.sway ?? 1) * size, wv = sea.w * (K.big ? 0.6 : 1);
        let heave = amp * (3.2 * Math.sin(wv * t + ph) + 1.4 * Math.sin(wv * 1.7 * t + 2.1 * ph)) * Math.min(3, L / 380);
        let pitch = amp * (2.0 * Math.sin(wv * t + ph + 1.2) + 0.8 * Math.sin(wv * 2.3 * t + ph)), roll = amp * (2.6 * Math.sin(wv * 0.8 * t + 1.7 * ph) + 0.9 * Math.sin(wv * 1.9 * t + ph * 0.6));
        // speed: rising onto the plane (a hump at ≈ 40 % then flatter), squat / rise on accel, heel into the turn
        if (!rev) { pitch += K.plane ? 6.5 * hump(k) + 2.4 * Math.min(1, k) : 1.4 * Math.min(1, k); heave += K.plane ? L * 0.02 * clamp((k - 0.3) / 0.5, 0, 1) : 0; }
        pitch += clamp((acc / K.vMax) * 2.2, -2.5, 3);
        roll += clamp(-v * wr * D2R * 0.012 * (K.heelK ?? 1) * (K.plane ? 1 : -0.4), -(K.plane ? 14 : 4), K.plane ? 14 : 4);
        // slams: the bow lifts off a crest and drops (pitch + heave kick, spray)
        let slam = 0;
        for (const s of slams(o, K, sea)) { const u = t - s.t; if (u > -0.35 && u < 0.6) { if (u < 0) pitch += 7 * s.k * Math.sin(((u + 0.35) / 0.35) * Math.PI / 2); else { pitch += 7 * s.k * Math.cos(Math.min(1, u / 0.12) * Math.PI / 2) - 2.5 * s.k * Math.sin(Math.min(1, u / 0.5) * Math.PI); heave -= L * 0.012 * s.k * Math.exp(-u * 7); slam = Math.max(slam, s.k * Math.exp(-u * 5)); } } }
        // a run-over (o._ram49, written at mount): the hull rides up and thumps; `thud: [t…]` = a knock against a dock
        for (const r of o._ram49 || []) { const u = t - r.t; if (u > 0 && u < 1) { pitch += 2.6 * Math.exp(-u * 5) * Math.sin(u * 16); heave += Math.min(L, 600) * 0.012 * Math.exp(-u * 6); } }
        for (const b of o.thud || []) { const u = t - b; if (u > 0 && u < 0.8) roll += 2 * Math.exp(-u * 6) * Math.sin(u * 20); }
        // the sailboat: heel to leeward by the wind, the boom out to leeward (`gybe: [t…]` swings it across)
        let boom = 0, belly = 0;
        if (kindOf(o) === "sailboat" && o.sail !== false) {
          const W = windOf(o), rel = wrap(W.dir - psi), side = rel > 0 ? -1 : 1, close = Math.abs(Math.cos(rel * D2R));
          roll += side * W.k * (8 + 16 * Math.sin(Math.abs(rel) * D2R)) * (1 + 0.15 * Math.sin(t * 1.3 + ph));
          boom = side * (12 + 62 * (1 - close)); belly = side * 22 * W.k;
          for (const gt of o.gybe || []) { const u = smooth(seg(t, gt, gt + 0.7)); if (u > 0 && u < 1) boom *= 1 - 2 * u; else if (u >= 1) boom *= -1; }
        }
        pitch += keyAt(o.pitch, t, 0); roll += keyAt(o.roll, t, 0);
        if (o.circle) roll += -(o.circle.heel ?? 4) * Math.cos(2 * Math.PI * ((o.circle.phase || 0) + (o.circle.dir || 1) * t / (o.circle.period || 20)));
        // sinking / capsizing in stages
        const Z = sinkState(o, t); let under = 0;
        if (Z) { const u = Z.u, fs = K.H.fs;
          if (Z.how === "capsize") { roll += 180 * smooth(seg(u, 0.1, 0.55)) * (o.sink.dir ?? 1); heave -= fs * 0.5 * smooth(seg(u, 0.4, 0.7)); if (o.sink.then === "sink") under = smooth(seg(u, 0.7, 1)) * (fs + K.H.D + 60); }
          else if (Z.how === "settle") { heave -= (fs * 1.5 + 80) * smooth(u); roll += 6 * smooth(seg(u, 0, 0.4)); }
          else { const s = Z.how === "bow" ? -1 : 1; heave -= fs * 0.5 * smooth(seg(u, 0, 0.3)); roll += 9 * smooth(seg(u, 0, 0.3)); pitch += s * 38 * smooth(seg(u, 0.25, 0.7)); under = smooth(seg(u, 0.55, 1)) * (L * 0.45 + fs); }
        }
        heave -= under;
        if (o._dv43) { const lf = o._dv43.lift(t); if (lf > 0) { heave = heave * clamp(1 - lf / 40, 0, 1) + lf / Math.max(0.01, sReq); pitch *= 0.3; roll = roll * 0.3 + o._dv43.swing(t); } } // H2-E043 pass A: hanging from a davit (px above the water)
        if (o.tilt) pitch -= keyAt(o.tilt, t, 0) * (Math.cos(psi * D2R) >= 0 ? 1 : -1); // the old screen tilt (+ = clockwise: bow down when the bow is to the right)
        const run = inR(o.run, t) || inR(o._run49, t), vib = run ? Math.sin(t * 70) * 0.35 * size : 0;
        const steer = clamp(wr * 0.5, -35, 35); // for the outboard / rudder / wheel: from the yaw rate
        const P = { C, kS, wl, psi, pitch, roll, heave: heave + vib, v, k, wr, acc, rev, steer, slam, boom, belly, sea, K, run, sunk: Z, under, sailDown: o.sail === false, dist: tlAt(TL.dist, t) / kS, g };
        finish(o, t, P, w);
        hid(o, "_pz49", { t, P });
        return P;
      }
      function finish(o, t, P, w) {
        const K = P.K, ps = P.psi * D2R, cy = Math.cos(ps), sy = Math.sin(ps), fwd = [cy, 0, -sy], rgt = [-sy, 0, -cy];
        const Ry = [fwd[0], 0, rgt[0], 0, 1, 0, fwd[2], 0, rgt[2]], Mb = MM(RX(P.roll * D2R), RZ(P.pitch * D2R));
        const da = o.deck && o.deckAt ? o.deckAt * P.kS : 0, c = [w[0] - fwd[0] * da, P.wl + P.heave * P.kS, w[1] - fwd[2] * da], R = MM(Ry, Mb); // deck scenes: `deckAt` = the boat-local x of the deck point x, y
        P.T = { R: R.map((x) => x * P.kS), t: c, k: P.kS }; P.fwd = fwd; P.rgt = rgt; P.c = c; P.Rn = R;
        const C = P.C, p0 = PJ(C, c), p1 = PJ(C, v3.add(c, v3.mul(fwd, 60 * P.kS))), dx = p1[0] - p0[0], dl = Math.hypot(dx, p1[1] - p0[1]) || 1;
        P.fwdS = dx / dl; P.face = Math.abs(dx) > 1e-6 ? Math.sign(dx) : cy >= 0 ? 1 : -1; P.toCam = fwd[2] < 0;
        const hb = K.halfB; let zy = -1e9;
        for (const [x, z] of [[-K.L / 2, hb], [-K.L / 2, -hb], [K.L / 2, 0], [0, hb], [0, -hb], [K.L * 0.3, hb * 0.8], [K.L * 0.3, -hb * 0.8]]) { const q = PJ(C, [w[0] + P.kS * (x * fwd[0] + z * rgt[0]), P.wl, w[1] + P.kS * (x * fwd[2] + z * rgt[2])]); if (q[1] > zy) zy = q[1]; }
        P.z = o.z ?? zy; P.px = p0; P.s = (P.kS * C.F) / Math.max(C.dmin, w[1]);
        P.spt = (q) => PJ(C, TPt(P.T, q));
        P.wpt = (q) => TPt(P.T, q);
        P.gw = (x, z) => [w[0] + P.kS * (x * fwd[0] + z * rgt[0]), P.wl, w[1] + P.kS * (x * fwd[2] + z * rgt[2])];
        P.gpt = (x, z) => PJ(C, P.gw(x, z));
        o._z = P.z;
      }

      // ================================================================ seats + riders
      function seatSpec(K, o, seat) {
        let s = String(seat || ""); if (!K.seats[s] && K.alias && K.alias[s]) s = K.alias[s];
        const q = (o.seats && o.seats[s]) || K.seats[s] || K.seats[Object.keys(K.seats)[0]];
        return { name: K.seats[s] || (o.seats && o.seats[s]) ? s : Object.keys(K.seats)[0], p: [q[0], q[1], q[2]], type: q[3] || "stand", opt: q[4] || {} };
      }
      const rideOnAt = (A, t) => (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b);
      // the screen point → the actor's own figure units (feet origin, x along its facing, y down), through its ride rotation
      function toFig(cur, A, p) {
        const s = (cur.rideS || cur.sNow || 1) * (A.spec.height || 1), r = -(cur.rideRot || 0) * D2R, dx = p[0] - cur.x, dy = p[1] - cur.y;
        const x = dx * Math.cos(r) - dy * Math.sin(r), y = dx * Math.sin(r) + dy * Math.cos(r);
        return [(x / s) * (cur.face || 1), y / s];
      }
      // the activity at t: rowing / paddling phase (boat keys `row` / `paddle` + rate)
      const actAt = (o, key, rateKey, def, t) => { for (const [a, b] of rangesOf(o[key])) if (t >= a && t < b) { const rate = o[rateKey] || def; return { t0: a, rate, ph: (t - a) * rate, env: smooth(seg(t, a, a + 0.4)) * (1 - smooth(seg(t, b - 0.4, b))) }; } return null; };
      // the rider list of a boat at t (cached): seated riders sorted far → near (they get the slot z between the boat's layers); the dead
      // hanging outside / run down sort on their own
      function ridersAt(o, t, S) {
        const c = o._rd49; if (c && c.t === t) return c.L;
        const P = pose(o, t), K = P.K, L = [];
        for (const A of S.list || []) {
          if (A.ride !== o.id || !rideOnAt(A, t)) continue;
          const B = A._b49 || {}, sp = seatSpec(K, o, A.seat);
          let mode = "seat", local = sp.p;
          if (B.under && t >= B.under.t) mode = "under";
          else if (B.board) mode = "board";
          else if (B.climb && t < B.climb.t1) mode = "climb";
          const jumps = (B.jumps || []).filter((j) => t >= j.t0 && t < j.t1);
          const w = P.wpt(local);
          L.push({ A, key: A.key, sp, mode, w, d: w[2], jump: jumps[0] || null });
        }
        const inn = L.filter((r) => r.mode === "seat").sort((a, b) => b.d - a.d);
        inn.forEach((r, i) => { r.i = i; });
        const R = { L, inn, n: inn.length };
        hid(o, "_rd49", { t, L: R });
        return R;
      }
      const slotZ = (P, n, j) => P.z - 2 + (2 * j) * (1.8 / (2 * n + 1));
      const riderZ = (P, n, i) => P.z - 2 + (2 * i + 1) * (1.8 / (2 * n + 1));
      // a pose seen end-on (the boat bow / stern to the camera): front / back figures
      function viewPose(P, sit, aft) {
        const view = P.toCam !== !!aft ? "front" : "back";
        return sit ? { view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-9, -18] }, { ik: [9, -18] }] } : view === "front" ? "stand_front" : "stand_back";
      }
      const hasStep = (A, t, w = 0.01) => (A.do || []).some((s) => s.pose && s.t <= t + w);
      // the rider: place, size, facing, rotation, slot z, pose, hands (+ the paddle / oar / wheel / cord the boat draws: R.prop)
      function rider(o, seat, A, cur, t, S) {
        if (!o._b49) return;
        const P = pose(o, t), K = P.K, RL = ridersAt(o, t, S), R = RL.L.find((q) => q.A === A); if (!R) return;
        const B = A._b49 || {};
        cur.leanGy = null; cur.boatId = o.id; cur.boatSeat = R.sp.name; cur.cutHoles = null;
        if (R.mode === "board") return boarder(o, A, cur, t, S, P, R, B.board);
        if (R.mode === "under") return underNow(o, A, cur, t, S, P, B.under);
        if (R.mode === "climb") return climbNow(o, A, cur, t, S, P, R, B.climb);
        const sp = R.sp, w = R.w, q = PJ(P.C, w), aft = !!(sp.opt.aft || (K.faceAft || []).includes(sp.name)) !== (A.rideFace === -1);
        cur.x = q[0]; cur.y = q[1]; cur.rideS = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]);
        cur.face = P.face * (aft ? -1 : 1);
        { const up = v3.norm(MV(P.Rn, [0, 1, 0])), b = PJ(P.C, v3.add(w, v3.mul(up, 30 * P.kS))); cur.rideRot = Math.atan2(b[0] - q[0], -(b[1] - q[1])) / D2R; }
        cur.z = o.deck ? cur.y : riderZ(P, RL.n, R.i ?? 0);
        const posed = hasStep(A, t), endOn = Math.abs(P.fwdS) < 0.45 && A.riderView !== false;
        const J = R.jump; if (J) { jumpNow(o, A, cur, t, S, P, R, J); return; }
        R.prop = null;
        const ty = sp.type, x0 = sp.p[0], y0 = sp.p[1];
        if (ty === "row") {
          const rw = actAt(o, "row", "rowRate", 0.55, t);
          if (!posed) cur.pose = "sit_chair";
          if (rw && !posed) {
            const p = ((rw.ph % 1) + 1) % 1, drive = p < 0.45, u = drive ? smooth(p / 0.45) : 1 - smooth((p - 0.45) / 0.55), lx = x0 - 16, sa = sheerAt(o._HR49, lx);
            const hx = lerp(x0 - 46, x0 - 10, u), by = drive ? -10 : 10, ly = sa.y + 3, hy = ly + (ly - by) / 2.2 - 4;
            const oars = [1, -1].map((sd) => { const lock = [lx, ly, sd * sa.b], hdl = [hx, hy, sd * 10], bl = v3.add(lock, v3.mul(v3.sub(lock, hdl), 2.2)); return { hdl, lock, bl: [bl[0], by, bl[2]], sd }; });
            R.prop = { oars, env: rw.env };
            cur.pose = { lean: lerp(24, -16, u), bob: 20, ht: 0, legs: [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }], arms: [{ a: 60, e: 10 }, { a: 60, e: 10 }] };
            cur.hands = oars.map((O) => toFig(cur, A, P.spt(O.hdl)));
          }
        } else if (ty === "kayak" || ty === "floor") {
          const pd = actAt(o, "paddle", "paddleRate", ty === "kayak" ? 0.85 : 0.7, t), sit = ty === "kayak";
          if (!posed) cur.pose = sit ? { lean: 2, bob: 40, legs: [{ ik: [34, -1], bend: "up" }, { ik: [30, -1], bend: "up" }], arms: [{ a: 30, e: 40 }, { a: 34, e: 36 }] } : { lean: 8, bob: 28, legs: [{ ik: [14, 0], bend: "up" }, { ik: [-12, 0], bend: "down" }], arms: [{ a: 30, e: 40 }, { a: 34, e: 36 }] };
          if (pd && !posed) {
            if (sit) { // the double paddle: the shaft across the boat, the low blade sweeping forward → aft on one side, then the other
              const th = 2 * Math.PI * pd.ph + fr49(A.key) * 0.3, c = [x0 + 12, y0 + 30, 0], u = v3.norm([0.5 * Math.cos(th), -0.85 * Math.sin(th), 1]), half = 66;
              const e1 = v3.add(c, v3.mul(u, half)), e0 = v3.sub(c, v3.mul(u, half)), g1 = v3.add(c, v3.mul(u, 22)), g0 = v3.sub(c, v3.mul(u, 22));
              R.prop = { paddle: { e0, e1, u, two: true, col: o.paddleColor || "#2b2f33" } };
              cur.hands = [toFig(cur, A, P.spt(g0)), toFig(cur, A, P.spt(g1))];
              cur.pose = { ...cur.pose, lean: 4 + 5 * Math.sin(th * 2) };
            } else { // the canoe's single paddle: one side, switching every `switch` strokes; bow and stern paddle on opposite sides
              const n = Math.floor(pd.ph), p = pd.ph - n, sw = o.switch ?? 5, side0 = (sp.name === "bow" ? -1 : 1) * (Math.floor(n / sw) % 2 ? -1 : 1), sd = side0;
              const sa = sheerAt(o._HR49, x0), drive = p < 0.55, u = drive ? smooth(p / 0.55) : 1 - smooth((p - 0.55) / 0.45);
              const bx = lerp(x0 + 34, x0 - 22, u), by = drive ? -16 : 12, top = [x0 + 8 + 10 * (1 - u), y0 + 66, -sd * 6], tip = [bx, by, sd * (sa.b + 10)];
              R.prop = { paddle: { e0: top, e1: tip, u: v3.norm(v3.sub(tip, top)), two: false, col: o.paddleColor || "#9a6b43" } };
              cur.hands = [toFig(cur, A, P.spt(top)), toFig(cur, A, P.spt(v3.lerp(top, tip, 0.45)))];
              cur.pose = { ...cur.pose, lean: 10 + 12 * u * (drive ? 1 : 0) };
            }
          }
        } else if (ty === "jetski") {
          if (!posed) cur.pose = { lean: 22, bob: 18, ht: 2, legs: [{ ik: [16, 0], bend: "up" }, { ik: [14, 0], bend: "up" }], arms: [{ a: 50, e: 20 }, { a: 54, e: 18 }] };
          if (!posed && K.bars) { const st = P.steer * 0.6 * D2R; cur.hands = K.bars.map((b) => { const z = b[2] * Math.cos(st), x = b[0] - b[2] * Math.sin(st); return toFig(cur, A, P.spt([x, b[1], z])); }); }
        } else if (ty === "helm") {
          if (!posed) cur.pose = balance(P, K, sp, A, cur, t);
          if (K.wheel && !posed && (A.rideFace || 1) === 1) {
            const [wx, wy, wz, wrad] = K.wheel, a0 = clamp(P.steer * 4, -150, 150) * D2R;
            const hp = [-55, 55].map((d) => { const a = a0 + d * D2R; return [wx, wy + wrad * Math.cos(a), wz + wrad * Math.sin(a)]; });
            cur.hands = hp.map((p) => toFig(cur, A, P.spt(p)));
          } else if (!posed && (A.rideFace || 1) === 1) { const M2 = BOAT[o.kind]; if (M2 && M2.hands && M2.hands.helm && !cur.hands) cur.hands = M2.hands.helm; }
        } else if (ty === "tiller") {
          if (!posed) cur.pose = "sit_chair";
          const T = tillerPt(o, K, P, sp); if (T && !posed) { R.prop = { tiller: T }; cur.hands = [null, toFig(cur, A, P.spt(T.grip))]; }
        } else if (ty === "sit") { if (!posed) cur.pose = endOn ? viewPose(P, true, aft) : "sit_chair"; }
        else if (ty === "lean") { if (!posed) cur.pose = "lean_out"; else if (cur.pose === "pull") cur.pose = "lean_pull"; }
        else { if (!posed) cur.pose = endOn ? viewPose(P, false, aft) : balance(P, K, sp, A, cur, t); }
        // the pull-start: the hand on the cord grip, a yank back and up per pull (the cord drawn by the boat)
        for (const ps of B.pulls || []) { if (t < ps.t || t >= ps.t + ps.pulls * 0.7 + 0.2) continue; const m = motorPt(o, K, P); if (!m) break; const pu = ((t - ps.t) / 0.7) % 1, yank = pu < 0.35 ? smooth(pu / 0.35) : 1 - smooth((pu - 0.35) / 0.65); const grip = m.cord, hand = v3.add(grip, [lerp(0, 46, yank), lerp(0, 30, yank), 0]); R.prop = { ...(R.prop || {}), cord: { a: grip, b: hand } }; cur.pose = { lean: lerp(30, 6, yank), bob: 12, ht: 4, legs: [{ ik: [14, 0] }, { ik: [-14, 0] }], arms: [{ a: 40, e: 30 }, { a: 60, e: 10 }] }; cur.face = -P.face; cur.hands = [null, toFig(cur, A, P.spt(hand))]; break; }
        R.cur = cur;
      }
      // standing on a moving deck: knees bend with the sea / the speed, the body leans against the pitch, a hand to the rail when it rolls
      function balance(P, K, sp, A, cur, t) {
        const sea = P.sea.a, kb = 2 + 20 * clamp(sea * 0.35 + P.k * 0.6 + Math.abs(P.roll) / 18 + P.slam, 0, 1), ph = fr49(A.key) * 6;
        const pose = { lean: 2 - P.pitch * 0.5 * Math.abs(P.fwdS) * (cur.face === P.face ? 1 : -1) + 2 * Math.sin(t * 1.7 + ph) * Math.min(1, sea), bob: kb * 0.35, legs: [{ a: 8 + kb * 0.3, k: kb }, { a: -8 + kb * 0.3, k: kb * 0.8 }], arms: [{ a: 10 + kb, e: 14 }, { a: -6 + kb * 0.6, e: 16 }] };
        if ((sea >= 1 || P.k > 0.35 || sp.opt.hold) && K.rail) {
          let best = null; for (const r of K.rail) { const d = Math.hypot(r[0] - sp.p[0], r[2] - sp.p[2]); if (d < 120 && (!best || d < best.d)) best = { r, d }; }
          if (best) cur.hands = [toFig(cur, A, P.spt(best.r)), null];
        }
        return pose;
      }
      function motorPt(o, K, P) {
        const m = K.motor || (o.motor && kindOf(o) === "rowboat" ? { x: -120, y: 20 } : null); if (!m) return null;
        const st = -(P.steer || 0) * 0.9 * D2R, rot = (p) => [m.x + p[0] * Math.cos(st) + p[2] * Math.sin(st), p[1], -p[0] * Math.sin(st) + p[2] * Math.cos(st)];
        return { cord: rot([4, m.y + 26, 6]), tiller: rot([38, m.y + 22, 0]) };
      }
      function tillerPt(o, K, P, sp) {
        const m = motorPt(o, K, P); if (m) return { grip: m.tiller, motor: true };
        const xs = -K.L / 2 + 8, sa = sheerAt(o._HR49, xs), st = -(P.steer || 0) * 1.2 * D2R, root = [xs, sa.y + 8, 0], grip = [xs + 70 * Math.cos(st), sa.y + 16, -70 * Math.sin(st)];
        return { grip, root, motor: false };
      }
      // jumping aboard / ashore: an arc from where it stood to the seat (or the seat to the shore point)
      // H2-E043 pass D (opt-in: ashore `via: "bow" | "stern"` or the boat key `exit`): off an ENCLOSED boat on foot — up from the seat,
      // along the aisle inside (seen through the windows), out through the canopy door (kind `exits`) onto the open deck, then a short step
      // across to the shore point (a low hop, never an arc over the roof). The way in boat units: seat → aisle → door → deck.
      function viaWalk(K, o, A, via) {
        if (via !== "bow" && via !== "stern") return null;
        const sp = seatSpec(K, o, A.seat), dk = K.seats[via] ? seatSpec(K, o, via).p : [via === "bow" ? K.L * 0.4 : -K.L * 0.45, 40, 0];
        const ex = (K.exits && K.exits[via]) || [], pts = [sp.p.slice(), [sp.p[0], sp.p[1], 0], ...ex.map((q) => q.slice()), [dk[0], dk[1], 0]];
        const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
        return { pts, cum, len: cum[cum.length - 1], walk: 0.25 + cum[cum.length - 1] / 115 };
      }
      const viaAt = (V, u) => { const L = u * V.len; let i = 1; while (i < V.pts.length - 1 && V.cum[i] < L) i++; const a = V.pts[i - 1], b = V.pts[i], k = clamp((L - V.cum[i - 1]) / Math.max(1e-6, V.cum[i] - V.cum[i - 1]), 0, 1); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
      function viaNow(o, A, cur, t, S, P, R, J) {
        const V = J.via, scr = (w) => [...PJ(P.C, w), (P.kS * P.C.F) / Math.max(P.C.dmin, w[2])], zIn = riderZ(P, Math.max(1, RLn(o, t, S)), R.i ?? 0);
        if (t < J.tw) { // on foot inside: stand up (0.25 s), then walk the way at an even pace
          const u = clamp((t - J.t0 - 0.25) / Math.max(0.05, J.tw - J.t0 - 0.25), 0, 1), q = scr(P.wpt(viaAt(V, u))), q2 = scr(P.wpt(viaAt(V, Math.min(1, u + 0.02))));
          cur.x = q[0]; cur.y = q[1]; cur.rideS = q[2]; cur.rideRot = 0; cur.z = zIn; cur.hands = null;
          if (t - J.t0 < 0.25) { cur.pose = "crouch"; cur.cyc = null; } else { cur.pose = "stand"; cur.cyc = { name: "walk", t0: J.t0 + 0.25, rate: 1.1 }; cur.face = Math.abs(q2[0] - q[0]) > 0.05 ? Math.sign(q2[0] - q[0]) : cur.face || P.face; }
          return;
        }
        // the step across: from the deck edge to the shore point, a low hop (a fifth of the old arc)
        const a = J._deck || (J._deck = scr(pose(o, J.tw).wpt(V.pts[V.pts.length - 1]))), b = [J.to[0], J.to[1], scaleAt(S.plate, J.to[1], M13() ? J.to[0] : undefined)];
        const u = clamp((t - J.tw) / Math.max(0.05, J.t1 - J.tw), 0, 1), e = smooth(u), sNow = lerp(a[2], b[2], e), h = 0.16 * 100 * sNow;
        cur.x = lerp(a[0], b[0], e); cur.y = lerp(a[1], b[1], e) - h * 4 * u * (1 - u); cur.rideS = sNow; cur.rideRot = 0; cur.cyc = null; cur.hands = null;
        cur.face = Math.sign(b[0] - a[0]) || cur.face || 1;
        cur.pose = u < 0.15 ? "crouch" : u < 0.8 ? "jump_air" : "crouch";
        cur.z = lerp(zIn, b[1], e);
      }
      function jumpNow(o, A, cur, t, S, P, R, J) {
        if (J.via) return viaNow(o, A, cur, t, S, P, R, J);
        const u = clamp((t - J.t0) / (J.t1 - J.t0), 0, 1), e = smooth(u);
        const seatNow = PJ(P.C, R.w), sSeat = (P.kS * P.C.F) / Math.max(P.C.dmin, R.w[2]);
        const a = J.type === "board" ? J.from : (J._fromSeat || (J._fromSeat = (() => { const P0 = pose(o, J.t0); const w0 = P0.wpt(R.sp.p); return [...PJ(P0.C, w0), (P0.kS * P0.C.F) / Math.max(P0.C.dmin, w0[2])]; })()));
        const b = J.type === "board" ? [seatNow[0], seatNow[1], sSeat] : [J.to[0], J.to[1], scaleAt(S.plate, J.to[1], M13() ? J.to[0] : undefined)];
        const sNow = lerp(a[2], b[2], e), h = 0.42 * 100 * sNow;
        cur.x = lerp(a[0], b[0], e); cur.y = lerp(a[1], b[1], e) - h * 4 * u * (1 - u); cur.rideS = sNow;
        cur.face = Math.sign(b[0] - a[0]) || cur.face || 1; cur.rideRot = 0;
        cur.pose = u < 0.12 ? "crouch" : u < 0.85 ? "jump_air" : "crouch";
        cur.z = J.type === "board" ? lerp(a[1], riderZ(P, Math.max(1, RLn(o, t, S)), R.i ?? 0), e) : lerp(riderZ(P, Math.max(1, RLn(o, t, S)), R.i ?? 0), b[1], e);
        cur.hands = null;
      }
      const RLn = (o, t, S) => ridersAt(o, t, S).n;
      // ---- the dead hanging at the gunwale (boat key `boarders`): hands on the gunwale, body in the water, hauling itself up, struck off / in
      function boarder(o, A, cur, t, S, P, R, Bd) {
        const K = P.K, HR = o._HR49, x = lerp(-K.L / 2, K.L / 2, Bd.at ?? 0.5), sa = sheerAt(HR, x);
        // which side is near the camera now: the side whose normal faces the camera
        const nearSide = v3.dot(P.rgt, [0, 0, -1]) > 0 ? 1 : -1, side = Bd.side === "far" ? -nearSide : Bd.side === "port" ? -1 : Bd.side === "starboard" ? 1 : Bd.side === "near" || Bd.side == null ? nearSide : Bd.side;
        const hgt = 100 * (A.spec.height || 1), gy = sa.y, out = side * (sa.b + 14);
        const tg = Bd.grab ?? (Bd.from ?? 0) + 0.8, tc = Bd.climb, ta = Bd.aboard, toff = Bd.off;
        let feetY = gy - hgt * 0.72, zz = out, lean = 8, phase = "hang";
        if (tc != null && t >= tc) { const u = smooth(seg(t, tc, tc + 0.9)); feetY = lerp(feetY, gy - hgt * 0.42, u); zz = lerp(out, side * (sa.b + 4), u); lean = lerp(8, 46, u); phase = "climb"; }
        if (ta != null && t >= ta) { const u = smooth(seg(t, ta, ta + 0.7)); feetY = lerp(feetY, (Bd.floor ?? 6), u); zz = lerp(zz, side * sa.b * 0.35, u); lean = lerp(46, 20, u); phase = u >= 1 ? "in" : "over"; }
        let sinkD = 0, gone = false;
        if (toff != null && t >= toff) { const u = clamp((t - toff) / 1.1, 0, 1); zz = out + side * 34 * smooth(Math.min(1, u * 1.6)); feetY = lerp(feetY, -hgt * 1.25, smooth(u)); lean = lerp(lean, -40, smooth(Math.min(1, u * 2))); phase = "off"; gone = u >= 1; }
        const local = [x + (Bd.dx || 0) + Math.sin(t * 2.3 + fr49(A.key) * 6) * 2, feetY, zz], w = P.wpt(local), q = PJ(P.C, w);
        // before the grab: swim in from where it was (its own steps) to the hang point
        const nat = [cur.x, cur.y], from = Bd.from ?? tg - 0.8, ub = smooth(seg(t, from, tg));
        const sNow = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]);
        cur.x = lerp(nat[0], q[0], ub); cur.y = lerp(nat[1], q[1], ub); cur.rideS = lerp(cur.sNow || sNow, sNow, ub);
        const towardBoat = Math.sign(P.px[0] - q[0]) || 1, endOn = Math.abs(P.fwdS) < 0.45;
        cur.face = towardBoat; cur.rideRot = 0;
        const view = endOn || side === nearSide ? null : "front"; // near side: seen from the side, facing along the hull to the boat's middle (a back view reads as a black blob)
        cur.z = side === nearSide && phase !== "in" ? P.z + 0.6 : phase === "in" ? riderZ(P, Math.max(1, RLn(o, t, S)), 0) : P.z - 2.4;
        // hands on the gunwale (two points ± 12 along it), clawing a little; let go when struck off
        if (phase !== "off" && phase !== "in" && t >= tg - 0.2) {
          const cl = (k) => 3 * Math.max(0, Math.sin(t * 5.1 + k * 2.4 + fr49(A.key) * 9));
          const hp = [-1, 1].map((k) => P.spt([x + k * 13, gy + 2 + cl(k), side * (sa.b - (phase === "climb" ? 10 : 0))]));
          cur.hands = hp.map((p) => toFig(cur, A, p));
          cur.pose = view ? { view, lean: lean * 0.3, bob: 0, legs: [{ a: 4, k: 10 }, { a: -4, k: 14 }], arms: [{ a: 150, e: -10 }, { a: 150, e: -10 }] } : { lean, bob: 0, legs: [{ a: 10, k: 20 }, { a: -10, k: 30 }], arms: [{ a: 120, e: -10 }, { a: 120, e: -10 }] };
          if (phase === "climb" && !view) cur.pose.legs = [{ ik: [20, -40], bend: "up" }, { a: -10, k: 30 }];
        } else if (phase === "off") { cur.hands = null; cur.pose = view ? { view, lean: -10, legs: [{ a: 10, k: 10 }, { a: -10, k: 10 }], arms: [{ a: 160, e: 0 }, { a: 140, e: 10 }] } : { lean: -40, legs: [{ a: 20, k: 10 }, { a: -10, k: 20 }], arms: [{ a: 150, e: 0 }, { a: 130, e: 10 }] }; }
        else if (phase === "in") { cur.hands = null; if (!hasStep(A, t)) cur.pose = A.spec.kind === "zombie" ? "z_crouch_over" : "crouch"; }
        // under the water line: cut the figure at the water (fraction of its height below the surface)
        const below = clamp(-feetY / hgt, 0, 1.3);
        cur.sink = phase === "in" || phase === "over" ? null : { depth: below, edge: "water" };
        if (gone) cur.hidden = true;
      }
      // ---- up the hull side on a ladder / a net: from the water (cut at the line) hand over hand to the rail, then over onto the deck seat
      function climbNow(o, A, cur, t, S, P, R, Cl) {
        const K = P.K, HR = o._HR49, LD = Cl.ld, x = LD.x + (Cl.dx || 0), top = sheerAt(HR, x).y, u = clamp((t - Cl.t0) / (Cl.t1 - Cl.t0), 0, 1), hgt = 100 * (A.spec.height || 1);
        const nearSide = v3.dot(P.rgt, [0, 0, -1]) > 0 ? 1 : -1, near = LD.side === nearSide, endOn = Math.abs(P.fwdS) < 0.45;
        let local, over = u > 0.82;
        if (!over) { const k = u / 0.82, fy = lerp(-hgt * 0.55, top - hgt * 0.55, k); local = [x, fy, hullZ(HR, x, Math.max(0, fy + hgt * 0.5), LD.side, 12)]; cur.sink = fy < 0 ? { depth: clamp(-fy / hgt, 0, 1.2), edge: "water" } : null; }
        else { const k = smooth((u - 0.82) / 0.18), a = [x, top - hgt * 0.55, hullZ(HR, x, top, LD.side, 12)], b = R.sp.p; local = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 30 * Math.sin(Math.PI * k), lerp(a[2], b[2], k)]; cur.sink = null; }
        const w = P.wpt(local), q = PJ(P.C, w), sN = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]), kb = smooth(seg(t, Cl.t0, Cl.t0 + 0.45)); // swims the last bit to the ladder foot
        cur.x = lerp(cur.x, q[0], kb); cur.y = lerp(cur.y, q[1], kb); cur.rideS = lerp(cur.sNow || sN, sN, kb); cur.rideRot = 0; cur.hands = null;
        if (!over) { cur.face = endOn ? Math.sign(P.px[0] - q[0]) || 1 : P.face; cur.cyc = { name: near && !endOn ? "climb_back" : "climb", t0: Cl.t0, rate: 1.3 }; cur.pose = near && !endOn ? "stand_back" : "stand"; }
        else { cur.cyc = null; cur.pose = "crouch"; cur.face = P.face; }
        cur.z = over ? riderZ(P, Math.max(1, RLn(o, t, S)), 0) : near ? P.z + 0.6 : P.z - 2.4;
        if (o.deck) cur.z = cur.y;
      }
      // ---- run down by the hull: shoved along the heading and under (bubbles drawn by the boat), never gore
      function underNow(o, A, cur, t, S, P, Un) {
        const u = clamp((t - Un.t) / 0.9, 0, 1);
        cur.x = Un.x + Un.dx * smooth(u); cur.y = Un.y + Un.dy * smooth(u); cur.rideS = Un.s; cur.rideRot = 0; cur.face = Un.face;
        cur.pose = A.spec.kind === "zombie" ? { lean: -30, legs: [{ a: 20, k: 10 }, { a: -14, k: 20 }], arms: [{ a: 150, e: 10 }, { a: 120, e: 20 }] } : "z_float";
        cur.hands = null; cur.sink = { depth: lerp(Un.depth ?? 0.65, 1.2, smooth(u)), edge: "water" };
        cur.z = u < 0.2 ? P.z + 0.5 : P.z - 2.6;
        if (u >= 1) cur.hidden = true;
      }

      // ================================================================ make / draw
      const DBG = [];
      function reset49(o) { for (const k of ["_c24", "_tl49", "_pz49", "_sl49", "_rd49", "_pb24", "_HR49", "_anc49"]) if (o[k] !== undefined) hid(o, k, undefined); }
      function make49(g, o, id) {
        reset49(o);
        const K = KB[kindOf(o)], S = o._stage;
        hid(o, "_b49", true);
        const E = { b49: true, g, back: el("g", {}, null), K, id: String(id || "b").replace(/[^a-zA-Z0-9_-]/g, "") };
        E.GB = el("g", {}, E.back); E.GF = el("g", {}, g); E.GX = el("g", {}, g);
        { // the wake lies on the water: clipped to the plate's water area when one is measured (plates_meta.water.area / .poly, stage.water.area)
          const wa = waterArea(o, S), dry = dryAreas(S);
          let attrs = { class: "b49wake" };
          if ((Array.isArray(wa) && wa.length) || dry.length) {
            const cid = `${String(id || "b").replace(/[^a-zA-Z0-9_-]/g, "")}b49w`, d = el("defs", {}, S && S.back ? S.back : g), cp = el("clipPath", { id: cid }, d);
            const outer = Array.isArray(wa) && wa.length ? (Array.isArray(wa[0]) ? polyD(wa) : polyD([[wa[0], wa[1]], [wa[2], wa[1]], [wa[2], wa[3]], [wa[0], wa[3]]])) : "M-4000,-4000H6000V6000H-4000Z";
            el("path", { d: outer + dry.map((q) => polyD(q)).join(""), "clip-rule": "evenodd" }, cp); attrs["clip-path"] = `url(#${cid})`;
          }
          E.W = el("g", attrs, S && S.back ? S.back : g);
        }
        E.pB = []; E.pF = []; E.pX = []; E.pW = []; E.xl = {};
        E.m = K.build(o, K); hid(o, "_HR49", E.m.HR || hullRings(K.H));
        // fires aboard: nested fire / smoke objects (the M17 flames at motion ≥ 17)
        E.fires = [].concat(o.fire || []).filter((f) => f && typeof f === "object").map((f, i) => {
          const gi = el("g", {}, E.GX), gs = el("g", {}, E.GX), fo = { type: "fire", x: 0, y: 0, w: 60 * (f.size ?? 1), h: 90 * (f.size ?? 1), n: 4, glow: true, at: f.at ?? 0, ...(f.until != null ? { until: f.until } : {}), grow: f.grow ?? 1.2, _m17: !!(S && S.m17) };
          const so = { type: "smoke", x: 0, y: 0, w: 40 * (f.size ?? 1), h: 320 * (f.size ?? 1), n: 6, drift: 40, alpha: 0.5, at: (f.at ?? 0) + 0.4 };
          let FE = null, SE = null; try { FE = OBJ.fire.make(gi, fo, `${E.id}f${i}`); } catch (e) { FE = null; } try { SE = OBJ.smoke && OBJ.smoke.make(gs, so, `${E.id}s${i}`); } catch (e) { SE = null; }
          return { f, gi, gs, fo, so, FE, SE };
        });
        return E;
      }
      // the water a wake may lie on: the boat's `waterArea`, stage.water.area, plates_meta.water (.poly / .area); the painted dry ground it must
      // never lap onto: plates_meta.grounds polygons that are not water (a jetty, a landing, a quay)
      function waterArea(o, S) { const st = (S && S.shot && S.shot.stage) || {}, pm = (S && plateMeta(S.plate)) || {}; return o.waterArea || (st.water && st.water.area) || (pm.water && (pm.water.poly || pm.water.area)) || null; }
      function dryAreas(S) { const pm = (S && plateMeta(S.plate)) || {}; return (pm.grounds || []).filter((g) => g && Array.isArray(g.poly) && g.poly.length > 2 && !/water|shallow|sea|river|lake|flood/i.test(String(g.id || "") + " " + String(g.note || "").slice(0, 40))).map((g) => g.poly); }
      const hideAll = (E) => { for (const x of [E.g, E.back, E.W]) x.setAttribute("opacity", 0); for (const L of Object.values(E.xl)) L.g.setAttribute("opacity", 0); };
      function draw49(E, o, t, on, S) {
        S = S || o._stage;
        if (!on || !S) { hideAll(E); return; }
        for (const x of [E.g, E.back, E.W]) x.setAttribute("opacity", 1);
        const P = pose(o, t), K = E.K; P.HR = o._HR49;
        const D = { C: P.C, cam: [0, P.C.Hc, 0], wl: P.wl, front: [], back: [], fx: [], foam: [], lit: inR(o.lights, t), wake: [], split: !!o.deck };
        const m = E.m;
        for (const pt of m.parts) {
          if (pt.when && !pt.when(o, t, P)) continue;
          const T = pt.T ? T2(P.T, pt.T(o, t, P)) : P.T;
          let M = pt.M;
          if (pt.sail) { const bel = P.belly || 0, foot = []; for (let i = 0; i <= 6; i++) { const u = i / 6; foot.push([-228 * u, 100, bel * Math.sin(Math.PI * u) * (1 - 0.3 * u)]); } const head = [0, 630, 0], v = [head, ...foot], f = []; for (let i = 1; i < v.length - 1; i++) f.push([0, i, i + 1]); M = mkM(v, f, f.map(() => "sail")); }
          if (pt.jib) { const lee = Math.sign(P.boom || 1), v = [[70, 520, 0], [236, 62, 0], [100, 70, lee * 50], [150, 300, lee * 22]]; M = mkM(v, [[0, 1, 3], [0, 3, 2], [3, 1, 2]], ["jib", "jib", "jib"]); }
          if (!M) continue;
          const dec = (typeof pt.dec === "function" ? pt.dec(o, t, P) : pt.dec) || null;
          addPartW(D, M, T, pt.mat, dec && D.lit ? dec.map((d) => (d && d.glass ? { ...d, fill: "#ffd98a", lamp: null } : d)) : dec, pt.tag);
        }
        for (const L of m.lines || []) { if (L.when && !L.when(o, t, P)) continue; const T = L.T ? T2(P.T, L.T(o, t, P)) : P.T; linesW(D, T, typeof L.pts === "function" ? L.pts(o, t, P) : L.pts, L.st); }
        // the helm wheel (turning with the steer)
        if (K.wheel) { const [wx, wy, wz, r] = K.wheel, a0 = clamp(P.steer * 4, -150, 150) * D2R, ring = [], sp = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * 2 * Math.PI; ring.push([wx, wy + r * Math.cos(a), wz + r * Math.sin(a)]); } for (let i = 0; i < 3; i++) { const a = a0 + (i / 3) * 2 * Math.PI; sp.push([[wx, wy, wz], [wx, wy + r * Math.cos(a), wz + r * Math.sin(a)]]); } linesW(D, P.T, [ring], { w: 1.8, col: "#2b2f33", inkW: 0.9 }); linesW(D, P.T, sp, { w: 1.2, col: "#5a5f63", inkW: 0.6 }); }
        // ladders / scrambling nets on the hull side
        for (const LD of ladders49(o)) {
          if (LD.rope) continue; // H2-E040 pass B: a rope ladder (`rope: true`) is drawn swaying by OBJ rope_ladder (99y_e040b_c_ships.js)
          const HR = o._HR49, top = sheerAt(HR, LD.x).y + 4, bot = -K.H.D * 0.4, Lns = [], col = LD.color || (LD.net ? "#c9b38a" : "#8a9096");
          if (LD.net) { for (let dx = -LD.w; dx <= LD.w + 0.1; dx += 10) { const pts = []; for (let y = bot; y <= top + 0.1; y += (top - bot) / 8) pts.push([LD.x + dx, y, hullZ(HR, LD.x + dx, y, LD.side, 3)]); Lns.push(pts); } for (let y = bot; y <= top + 0.1; y += 12) { const pts = []; for (let dx = -LD.w; dx <= LD.w + 0.1; dx += 10) pts.push([LD.x + dx, y + 2 * Math.sin(dx * 0.3), hullZ(HR, LD.x + dx, y, LD.side, 3)]); Lns.push(pts); } linesW(D, P.T, Lns, { w: 1.3, col, inkW: 0.7 }); }
          else { for (const dx of [-LD.w, LD.w]) { const pts = []; for (let y = bot; y <= top + 0.1; y += (top - bot) / 6) pts.push([LD.x + dx, y, hullZ(HR, LD.x + dx, y, LD.side, 3)]); Lns.push(pts); } const R2 = []; for (let y = bot + 6; y < top; y += 14) R2.push([[LD.x - LD.w, y, hullZ(HR, LD.x - LD.w, y, LD.side, 3)], [LD.x + LD.w, y, hullZ(HR, LD.x + LD.w, y, LD.side, 3)]]); linesW(D, P.T, Lns, { w: 2.2, col, inkW: 1.1 }); linesW(D, P.T, R2, { w: 1.6, col, inkW: 0.8 }); }
        }
        // rider props: oars, paddles, the tiller, the pull cord
        const RL = ridersAt(o, t, S), Tw = { R: I3, t: [0, 0, 0], k: P.kS };
        for (const R of RL.L) {
          const pr = R.prop; if (!pr) continue;
          if (pr.oars) for (const O of pr.oars) { linesW(D, P.T, [[O.hdl, O.lock, O.bl]], { w: 2.6, col: "#c99a5c", inkW: 1.4 }); addPartW(D, triBlade(O.lock, O.bl, 6), P.T, { fill: "#c99a5c", lw: 1.2, open: true, noFoam: true }); }
          if (pr.paddle) { const Pd = pr.paddle, c = v3.lerp(Pd.e0, Pd.e1, 0.5); linesW(D, P.T, [[Pd.e0, Pd.e1]], { w: 2.2, col: Pd.col, inkW: 1.2 }); for (const [e, s] of Pd.two ? [[Pd.e0, -1], [Pd.e1, 1]] : [[Pd.e1, 1]]) addPartW(D, triBlade(v3.add(e, v3.mul(Pd.u, -s * 24)), e, 7), P.T, { fill: Pd.two ? "#d9dde0" : Pd.col, lw: 1.2, open: true, noFoam: true }); void c; }
          if (pr.tiller && !pr.tiller.motor) linesW(D, P.T, [[pr.tiller.root, pr.tiller.grip]], { w: 3, col: "#9a6b43", inkW: 1.2 });
          if (pr.cord) linesW(D, P.T, [[pr.cord.a, pr.cord.b]], { w: 0.8, col: "#e9e2d4", inkW: 0.5 });
        }
        if (P.slam > 0.05 || (K.plane && P.k > 0.5)) spray(D, P, K, t, o);
        bowWave(D, P, K, t);
        exhaust(D, P, K, t);
        anchor(D, P, K, t, o, Tw);
        if (P.sunk) sinkFx(D, P, K, t, o);
        for (const r of o._ram49 || []) bubbles(D, P, t - r.t, r.w, 0.6, 6, o.id + r.t);
        // fires aboard
        for (const F of E.fires) {
          const loc = fireLoc(K, F.f.where);
          const wp = P.wpt(loc), sp = PJ(P.C, wp), pxu = (P.kS * P.C.F) / Math.max(P.C.dmin, wp[2]), live = wp[1] > P.wl - 4 && t >= (F.f.at ?? 0) && (F.f.until == null || t < F.f.until);
          F.gi.setAttribute("transform", `translate(${r1(sp[0])},${r1(sp[1])}) scale(${(pxu).toFixed(4)})`); F.gs.setAttribute("transform", F.gi.getAttribute("transform"));
          try { if (F.FE) OBJ.fire.draw(F.FE, F.fo, t, live, S); if (F.SE) OBJ.smoke.draw(F.SE, F.so, t, live || (F.f.until != null && t < F.f.until + 3), S); } catch (e) { /* skip */ }
        }
        wake(E, P, K, t, o, S);
        // bucket the boat's parts against its riders (by each part's nearest point)
        if (o.deck) { // a deck scene: the deck / interiors behind everyone; every other part at the deck point under its nearest point (riders + free actors sort by their feet)
          const byZ0 = (L) => L.sort((a, b) => b.z - a.z).flatMap((p) => p.cmds);
          E.layers = []; flush(E.pB, E.GB, []); flush(E.pF, E.GF, []);
          const BL = E.xl.back || (E.xl.back = { g: el("g", {}, null), pool: [] }); BL.g.setAttribute("opacity", 1); flush(BL.pool, BL.g, byZ0(D.back)); E.layers.push({ g: BL.g, z: -1e5 });
          const parts = D.front.slice().sort((a, b) => b.z - a.z); let i = 0;
          for (const pp of parts) { const q = pp.dPt ? PJ(P.C, [pp.dPt[0], 0, pp.dPt[2]]) : [0, P.z]; const L = E.xl["d" + i] || (E.xl["d" + i] = { g: el("g", {}, null), pool: [] }); L.g.setAttribute("opacity", 1); flush(L.pool, L.g, pp.cmds); E.layers.push({ g: L.g, z: q[1] }); i++; }
          for (const [k, L] of Object.entries(E.xl)) if (/^d\d+$/.test(k) && +k.slice(1) >= i) flush(L.pool, L.g, []);
          let fd0 = ""; let fw0 = 0; for (const [a, b, pxu] of D.foam) { fd0 += `M${r1(a[0])},${r1(a[1])}L${r1(b[0])},${r1(b[1])}`; fw0 = Math.max(fw0, pxu); }
          const fx0 = D.fx.slice(); if (fd0) fx0.unshift({ d: fd0, fill: "none", stroke: "#eef6f8", sw: Math.max(1, (1.6 + 2.6 * P.k) * fw0), op: 0.9 }); flush(E.pX, E.GX, fx0);
          o._z = 1e5; return;
        }
        const n = RL.n, ds = RL.inn.map((r) => r.d), eps = 4 * P.kS, slots = Array.from({ length: n + 1 }, () => []);
        for (const p of D.front) { let j = 0; while (j < n && ds[j] > p.dMin + eps) j++; slots[j].push(p); }
        const byZ = (L) => L.sort((a, b) => b.z - a.z).flatMap((p) => p.cmds), backCmds = byZ(D.back);
        E.layers = [];
        if (n === 0) { flush(E.pB, E.GB, backCmds); flush(E.pF, E.GF, byZ(slots[0])); }
        else {
          flush(E.pB, E.GB, backCmds.concat(byZ(slots[0]))); flush(E.pF, E.GF, byZ(slots[n]));
          for (let j = 1; j < n; j++) { const L = E.xl[j] || (E.xl[j] = { g: el("g", {}, null), pool: [] }); L.g.setAttribute("opacity", 1); flush(L.pool, L.g, byZ(slots[j])); E.layers.push({ g: L.g, z: slotZ(P, n, j) }); }
        }
        for (const [j, L] of Object.entries(E.xl)) if (+j >= n || n === 0) flush(L.pool, L.g, []);
        // the water line along the hull (foam), the spray / exhaust / bubbles on top
        let fd = ""; let fw = 0; for (const [a, b, pxu] of D.foam) { fd += `M${r1(a[0])},${r1(a[1])}L${r1(b[0])},${r1(b[1])}`; fw = Math.max(fw, pxu); }
        const fx = D.fx.slice(); if (fd) fx.unshift({ d: fd, fill: "none", stroke: "#eef6f8", sw: Math.max(1, (1.6 + 2.6 * P.k) * fw), op: 0.9 });
        flush(E.pX, E.GX, fx);
        hid(o, "_last49", { t, n });
      }
      const fireLoc = (K, where) => (Array.isArray(where) ? where : where === "bow" ? [K.L * 0.36, K.H.fs + 6, 0] : where === "mid" ? [0, K.H.fs + 6, 0] : where === "cabin" ? [K.L * 0.1, K.H.fs * 1.6, 0] : [-K.L * 0.38, K.H.fs + 4, 0]);
      // motion 29 (light on figures): a fire aboard lights the figures near it like a bonfire, flickering; dies under the water
      function light49(o, t, S) {
        if (!o._b49 || !o.fire) return null; const out = [];
        for (const f of [].concat(o.fire)) {
          if (!f || typeof f !== "object" || t < (f.at ?? 0) || (f.until != null && t >= f.until)) continue;
          const P = pose(o, t), wp = P.wpt(fireLoc(P.K, f.where)); if (wp[1] < P.wl - 4 || wp[2] < P.C.dmin) continue;
          const q = PJ(P.C, wp), pxu = (P.kS * P.C.F) / wp[2], g = clamp((t - (f.at ?? 0)) / (f.grow ?? 1.2), 0.2, 1), fl = 0.85 + 0.15 * Math.sin(t * 11 + (f.at ?? 0)) * Math.sin(t * 7.3);
          out.push({ x: q[0], y: q[1] - 40 * pxu * (f.size ?? 1), c: "#ff9a4a", r: Math.max(220, 520 * pxu * (f.size ?? 1)), k: 1.1 * g * fl });
        }
        return out;
      }
      function triBlade(a, b, w) { const d = v3.sub(b, a), up = [0, 1, 0], s = v3.norm(v3.cross(d, up)), q = v3.mul(s, w / 2); return mkM([v3.add(a, v3.mul(q, 0.5)), v3.add(b, q), v3.sub(b, q), v3.sub(a, v3.mul(q, 0.5))], [[0, 1, 2, 3]], ["blade"]); }
      // ---- water effects (world plane y = 0; polygons projected; sorted by their nearest point)
      const wpoly = (D, pts, fill, op, z, extra) => { const P = pts.filter((p) => p[2] >= D.C.dmin); if (P.length < 3) return; let dMin = 1e9, zs = 0; for (const p of P) { if (p[2] < dMin) dMin = p[2]; zs += p[2]; } D.front.push({ z: zs / P.length + (z || 0), dMin, cmds: [{ d: polyD(P.map((p) => PJ(D.C, p))), fill, stroke: extra && extra.stroke || "none", sw: extra && extra.sw || 0, op }] }); };
      function bowWave(D, P, K, t) {
        if (P.under > 4 || P.k < 0.06) return;
        const k = Math.min(1, P.k), L = K.L, hb = K.halfB, xb = L / 2 - (K.plane ? L * 0.28 * clamp((P.k - 0.3) / 0.5, 0, 1) : L * 0.04), xs = xb - L * (0.18 + 0.12 * k);
        for (const sd of [1, -1]) {
          const a = P.gw(xb, 0), b = P.gw(xs, sd * (hb * 0.95 + L * 0.06 * k)), c = P.gw(xs + L * 0.04, sd * hb * 0.8), up = [0, 1, 0];
          const crest = v3.add(v3.lerp(a, b, 0.55), v3.mul(up, L * 0.035 * k * P.kS));
          wpoly(D, [a, crest, b, c], "#f4f8fa", 0.8 * k, -2);
        }
      }
      function spray(D, P, K, t, o) {
        const L = K.L, hb = K.halfB, s = Math.max(P.slam, K.plane ? clamp((P.k - 0.5) * 1.4, 0, 0.6) : 0), xs = L * (0.5 - (K.plane ? 0.32 : 0.1));
        for (const sd of [1, -1]) {
          const base = P.gw(xs, sd * hb), out = P.gw(xs - L * 0.18, sd * (hb + L * 0.28 * s)), top = v3.add(P.gw(xs - L * 0.08, sd * (hb + L * 0.14 * s)), [0, L * 0.16 * s * P.kS, 0]);
          wpoly(D, [base, top, out], "#f7fbfc", 0.55 * Math.min(1, s * 1.6), -3);
          for (let i = 0; i < 7; i++) { const f = fr49(o.id + "d" + i + Math.floor(t * 6)), u = (t * 3 + f) % 1, p = v3.add(v3.lerp(base, out, 0.2 + 0.7 * f), [0, (L * 0.2 * s * (u - u * u * 1.2)) * P.kS, 0]); if (p[2] < D.C.dmin) continue; const q = PJ(D.C, p), pxu = (P.kS * D.C.F) / p[2]; D.fx.push({ d: circD(q, Math.max(0.8, (1.5 + 2.5 * f) * pxu)), fill: "#f7fbfc", op: 0.8 * (1 - u) * Math.min(1, s * 2), stroke: "none", sw: 0 }); }
        }
      }
      function exhaust(D, P, K, t) {
        if (!K.exhaust || !P.run || P.under > 2) return;
        const base = P.wpt(K.exhaust), up = (K.big ? 140 : 30) * P.kS, back = v3.mul(P.fwd, -(K.big ? 200 : 26) * P.kS);
        for (let k = 0; k < 5; k++) { const age = (t * 1.2 + k / 5) % 1, w = v3.add(base, v3.add([0, age * up, 0], v3.mul(back, age))); if (w[2] < D.C.dmin) continue; const q = PJ(D.C, w), pxu = (P.kS * D.C.F) / w[2]; D.fx.push({ d: circD(q, (K.big ? 30 + 90 * age : 3 + age * 9) * pxu), fill: "#6a6a6e", op: 0.45 * (1 - age), stroke: "none", sw: 0 }); }
      }
      function bubbles(D, P, age, w, dur, n, seed) {
        if (age < 0 || age > dur + 1.2 || !w) return;
        for (let i = 0; i < n; i++) { const f = fr49(seed + "b" + i), a = age - f * dur; if (a < 0 || a > 1.2) continue; const p = [w[0] + (f - 0.5) * 60 * P.kS, P.wl, w[2] + (fr49(seed + "z" + i) - 0.5) * 40 * P.kS]; if (p[2] < D.C.dmin) continue; const q = PJ(D.C, p), pxu = (P.kS * D.C.F) / p[2], r = (3 + 10 * a) * pxu; D.fx.push({ d: `M${r1(q[0] - r)},${r1(q[1])}a${r1(r)},${r1(r * 0.35)} 0 1,0 ${r1(2 * r)},0a${r1(r)},${r1(r * 0.35)} 0 1,0 ${r1(-2 * r)},0Z`, fill: "none", stroke: "#e8f4f8", sw: Math.max(0.6, 1.4 * pxu), op: 0.8 * (1 - a / 1.2) }); D.fx.push({ d: circD([q[0] + r * 0.2, q[1] - 2 * pxu], Math.max(0.6, 1.8 * pxu)), fill: "#f4fafc", op: 0.8 * (1 - a / 1.2), stroke: "none", sw: 0 }); }
      }
      function sinkFx(D, P, K, t, o) {
        const Z = P.sunk, el0 = t - Z.t0, w = P.gw(0, 0);
        if (Z.u > 0.3) bubbles(D, { ...P }, el0 - Z.dur * 0.3, w, Z.dur * 0.7, 14, (o.id || "b") + "sink");
        if (Z.u > 0.45) { // debris drifting out: planks, a cushion, a lifebuoy, a jerry can
          const items = ["#9a6b43", "#c9a06a", "#f26b1d", "#2f5f8a", "#b5432c", "#d9d4c4"];
          for (let i = 0; i < items.length; i++) { const f = fr49((o.id || "") + "deb" + i), a = Math.max(0, el0 - Z.dur * (0.45 + 0.08 * f)), ang = f * 6.28, r = Math.min(K.L * 0.7, 30 + a * 22) * P.kS, c = [w[0] + Math.cos(ang) * r, P.wl, w[2] + Math.sin(ang) * r * 0.8]; if (c[2] < D.C.dmin || a <= 0) continue; const q = PJ(D.C, c), pxu = (P.kS * D.C.F) / c[2], bob = Math.sin(t * 2 + i) * 1.5 * pxu, ln = (i === 2 ? 9 : 14 + 10 * f) * pxu, wd = (i === 2 ? 9 : 4) * pxu;
            D.fx.push(i === 2 ? { d: `M${r1(q[0] - ln)},${r1(q[1] + bob)}a${r1(ln)},${r1(ln * 0.4)} 0 1,0 ${r1(2 * ln)},0a${r1(ln)},${r1(ln * 0.4)} 0 1,0 ${r1(-2 * ln)},0Z`, fill: "none", stroke: items[i], sw: Math.max(1, 3.5 * pxu), op: 1 } : { d: polyD([[q[0] - ln, q[1] + bob], [q[0] + ln, q[1] + bob - wd * 0.3], [q[0] + ln, q[1] + bob + wd * 0.5], [q[0] - ln, q[1] + bob + wd * 0.6]]), fill: items[i], stroke: INK, sw: Math.max(0.6, 1.2 * pxu), op: 1 }); }
        }
      }
      // the anchor: `anchor: { drop: t, haul?: t, at?: "bow" | "stern" }` — falls from the hawse, the chain runs out to where it went in; hauled
      // back the chain comes in and the anchor rises dripping
      function anchor(D, P, K, t, o, Tw) {
        const A = o.anchor; if (!A || A.drop == null || t < A.drop) return;
        const hl = (K.cleats && K.cleats[A.at || "bow"]) || [K.L * 0.45, K.H.fs, 0], hw = P.wpt(hl);
        if (!o._anc49) { const P0 = pose(o, A.drop + 0.5), h0 = P0.wpt(hl); hid(o, "_anc49", [h0[0], P0.wl, h0[2]]); }
        let entry = o._anc49; const hz = A.haul != null && t > A.haul ? smooth(seg(t, A.haul, A.haul + 2.6)) : 0;
        if (hz > 0) entry = v3.lerp(entry, [hw[0], P.wl, hw[2]], hz);
        const fall = smooth(seg(t, A.drop, A.drop + 0.5)), up = A.haul != null ? smooth(seg(t, A.haul + 2.6, A.haul + 3.3)) : 0;
        const anc = fall < 1 ? v3.lerp(hw, [hw[0], P.wl - 10 * P.kS, hw[2]], fall) : up > 0 ? v3.lerp([entry[0], P.wl - 10 * P.kS, entry[2]], v3.add(hw, [0, -6 * P.kS, 0]), up) : null;
        const chainEnd = anc && anc[1] > P.wl ? anc : entry;
        linesW(D, Tw, [[hw, chainEnd]], { w: 1.8 / P.kS * P.kS, col: "#8a9096", inkW: 0.8 });
        if (anc && anc[1] > P.wl - 4) { const q = PJ(D.C, anc), pxu = (P.kS * D.C.F) / Math.max(D.C.dmin, anc[2]); D.fx.push({ d: `M${r1(q[0])},${r1(q[1] - 10 * pxu)}L${r1(q[0])},${r1(q[1] + 8 * pxu)}M${r1(q[0] - 8 * pxu)},${r1(q[1] + 2 * pxu)}Q${r1(q[0])},${r1(q[1] + 14 * pxu)} ${r1(q[0] + 8 * pxu)},${r1(q[1] + 2 * pxu)}M${r1(q[0] - 5 * pxu)},${r1(q[1] - 6 * pxu)}L${r1(q[0] + 5 * pxu)},${r1(q[1] - 6 * pxu)}`, fill: "none", stroke: "#3a3f44", sw: Math.max(1, 2.4 * pxu), op: 1 }); }
        if (t - A.drop > 0.45 && t - A.drop < 1.4) bubbles(D, P, t - A.drop - 0.45, o._anc49, 0.3, 5, (o.id || "") + "anc");
      }
      // the wake: prop wash + a Kelvin V laid on the water plane along the stern's own track (age 0 … ≈ 5 s), widening and fading
      function wake(E, P, K, t, o, S) {
        const cmds = [], TL = tline(o), C = P.C, L = K.L, hb = K.halfB, N = 22, A = clamp((K.big ? 14 : 6) * L / Math.max(40, Math.abs(P.v)), 1, K.big ? 9 : 4), xs = -L / 2;
        if (P.under > K.H.fs) { flush(E.pW, E.W, []); return; }
        const st = (tt) => { // the stern track at tt (extrapolated before 0 from the speed at 0)
          const ti = Math.max(0, tt), u = clamp(ti / DT, 0, TL.X.length - 1), i = Math.min(TL.X.length - 2, Math.floor(u)), kk = u - i;
          let x = lerp(TL.X[i], TL.X[i + 1], kk), d = lerp(TL.Dp[i], TL.Dp[i + 1], kk); const y = tlAt(TL.yaw, ti) * D2R, v = tlAt(TL.v, ti);
          if (tt < 0) { x += Math.cos(y) * v * tt; d += -Math.sin(y) * v * tt; }
          const fw = [Math.cos(y), 0, -Math.sin(y)], rg = [-Math.sin(y), 0, -Math.cos(y)], kS = P.kS;
          return { p: [x + fw[0] * xs * kS, P.wl, d + fw[2] * xs * kS], rg, v: Math.abs(v) / kS, act: inR(o.run, ti) || inR(o._run49, ti) || inR(o.row, ti) || inR(o.paddle, ti) || kindOf(o) === "sailboat" };
        };
        const H = []; for (let i = 0; i <= N; i++) { const a = (i / N) * A; H.push({ a, ...st(t - a) }); }
        for (let i = 0; i < N; i++) {
          const h0 = H[i], h1 = H[i + 1], k0 = clamp(h0.v / K.vMax, 0, 1.2), k1 = clamp(h1.v / K.vMax, 0, 1.2), I = Math.min(k0, k1) * (h0.act || h0.v > K.vMax * 0.1 ? 1 : 0.4);
          if (I < 0.03) continue;
          const fade = Math.pow(1 - h0.a / A, 1.4), cw = (a, v) => Math.min(hb * 0.9 + a * v * 0.34, L * 1.3) * P.kS, cp = (a, v) => Math.min(hb * 0.45 + a * v * 0.07, hb * 1.4) * P.kS, hw0 = cw(h0.a, h0.v), hw1 = cw(h1.a, h1.v), pw0 = cp(h0.a, h0.v), pw1 = cp(h1.a, h1.v); // the arms spread at the Kelvin angle, capped (a fast small boat never lays a wedge wider than ≈ its length)
          const pts = (h, w) => [v3.add(h.p, v3.mul(h.rg, w)), v3.sub(h.p, v3.mul(h.rg, w))];
          const [a0, b0] = pts(h0, pw0), [a1, b1] = pts(h1, pw1);
          const Q = [a0, a1, b1, b0]; if (Q.some((p) => p[2] < C.dmin)) continue;
          const zq = Q.reduce((s, p) => s + p[2], 0) / 4, pxu = (P.kS * C.F) / zq;
          cmds.push({ d: polyD(Q.map((p) => PJ(C, p))), fill: "#f2f8fa", op: 0.55 * I * fade * (K.plane ? 1 : 0.7), stroke: "none", sw: 0 });
          for (const sd of [1, -1]) { const p0 = v3.add(h0.p, v3.mul(h0.rg, sd * hw0)), p1 = v3.add(h1.p, v3.mul(h1.rg, sd * hw1)); if (p0[2] < C.dmin || p1[2] < C.dmin) continue; const q0 = PJ(C, p0), q1 = PJ(C, p1); cmds.push({ d: `M${r1(q0[0])},${r1(q0[1])}L${r1(q1[0])},${r1(q1[1])}`, fill: "none", stroke: "#eef6f8", sw: Math.max(0.8, (2 + 7 * h0.a / A) * pxu * Math.min(1.4, L / 300)), op: 0.7 * I * fade }); }
          if (i < 6 && P.run) for (let j = 0; j < 2; j++) { const f = fr49(`${o.id}${i}${j}${Math.floor(t * 8)}`), c = v3.add(v3.lerp(h0.p, h1.p, f), v3.mul(h0.rg, (f - 0.5) * pw0 * 1.4)); if (c[2] < C.dmin) continue; const q = PJ(C, c), r = (4 + 8 * f) * pxu * Math.min(1.5, L / 300); cmds.push({ d: `M${r1(q[0] - r)},${r1(q[1])}a${r1(r)},${r1(r * 0.3)} 0 1,0 ${r1(2 * r)},0a${r1(r)},${r1(r * 0.3)} 0 1,0 ${r1(-2 * r)},0Z`, fill: "#ffffff", op: 0.7 * I, stroke: "none", sw: 0 }); }
        }
        flush(E.pW, E.W, cmds);
      }

      // ================================================================ mount: the people of the boat pass (runs after the actors exist)
      // - boat `boarders: [{ actor, at (0 stern … 1 bow, 0.5), side ("near" | "far" | "port" | "starboard"), from?, grab?, climb?, aboard?, off? }]`:
      //   the actor rides the boat from `from` (default grab − 0.8: it swims in) as a dead one hanging outside; a strike at it with no `off`
      //   written takes its contact time as `off`
      // - steps `board: { boat, seat, dur? }` / `ashore: { to: [x, y], dur? }` (jumps), `pull_start: { pulls?: 2, catch?: true }` (the outboard)
      // - the dead in the water run down: a 3-D boat moving > 20 % of its top speed whose hull passes over a dead actor in the water (sink with
      //   edge "water", a floating / swimming pose) → it goes under (`ram: false` on the boat = never; `ram: [keys]` = these too)
      const WATERY = /^(swim|swim_breast|float_face|float_back|z_float|tread|towed)$/;
      function inWater(A, cur) { if (A.sink && (A.sink.edge === "water" || A.water)) return true; if (cur && cur.sink && cur.sink.edge === "water") return true; const p = cur && (typeof cur.pose === "string" ? cur.pose : ""); return WATERY.test(p || "") || WATERY.test(String(A.pose || "")) || !!A.water; }
      function footprint(P, K, grow = 1) { const L = K.L / 2, b = K.halfB * grow; return [[-L, b], [L * 0.55, b], [L * 1.02, 0], [L * 0.55, -b], [-L, -b]].map(([x, z]) => P.gpt(x, z)); }
      const inPoly = (pt, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; };
      // actor `sink: { depth, edge: "water", line: true }` → its `y` (and its go targets' y) are the WATER LINE, not the feet: the feet go
      // depth × its height under it (the figure's size follows the feet), so the cut lands exactly on the painted / boat water line
      function sinkLine(S) {
        const sc = (x, y) => scaleAt(S.plate, y, M13() ? x : undefined);
        const feet = (A, x, line, d) => line + d * 100 * sc(x, line) * (A.scale0 ?? A.scale ?? 1) * (A.spec.height || 1); // the size of a body at the line
        for (const A of S.list) {
          const sk = A.sink; if (!sk || sk.line == null || sk.edge !== "water" || A._b49line) continue;
          const d = sk.depth ?? 0.5; hid(A, "_b49line", true);
          const line0 = typeof sk.line === "number" ? sk.line : A.y;
          if (Number.isFinite(line0)) { hid(A, "scale0", A.scale ?? 1); A.y = feet(A, A.x, line0, d); A.scale = (A.scale0) * sc(A.x, line0) / sc(A.x, A.y); } // drawn at the line's size, not the size its sunk feet would have
          if (A.do) A.do = A.do.map((q) => (q.go && Array.isArray(q.go.to) ? { ...q, go: { ...q.go, to: [q.go.to[0], feet(A, q.go.to[0], q.go.to[1], d)] } } : q));
        }
      }
      // the dead of a CROWD in the water run down (members the hull passes over): drawn by the crowd member hook (C._e25, chained), shoved
      // along the bow and pulled under (the body sinks under the crowd's own water cut), then gone
      function drawUnder49(C, m, e, tz) {
        const u = clamp((tz - e.tz) / 0.9, 0, 1);
        if (u >= 1) { m.F.g.setAttribute("opacity", 0); m.F._b49hid = true; return true; }
        if (m.F._b49hid) { m.F.g.setAttribute("opacity", 1); m.F._b49hid = false; }
        const k = smooth(u), J = joints({ lean: -30 + 10 * k, bob: 120 * k, legs: [{ a: 20, k: 10 }, { a: -14, k: 20 }], arms: [{ a: 150, e: 10 }, { a: 120 - 30 * k, e: 20 }] });
        draw(m.F, { x: e.x + e.dx * k, y: e.y + e.dy * k, s: e.s, face: e.face, joints: J, expr: "zombie", t: tz });
        return true;
      }
      function crowdHook49(C) {
        if (C._e25 && C._e25.__b49) return;
        const prev = C._e25 || null;
        const hook = (C2, m, mi, tz, plate, z) => {
          const e = C2._b49ev && C2._b49ev[mi];
          if (e && tz >= e.tz) return drawUnder49(C2, m, e, tz);
          if (m.F._b49hid) { m.F.g.setAttribute("opacity", 1); m.F._b49hid = false; }
          return prev ? prev(C2, m, mi, tz, plate, z) : null;
        };
        hid(hook, "__b49", true); hid(hook, "__prev", prev); C._e25 = hook;
      }
      // ladders / scrambling nets on the hull side (boat key `ladders`), resolved to a fixed side at mount
      function ladders49(o) {
        if (o._ld49) return o._ld49;
        const P0 = pose(o, 0), K = P0.K, nearSide = v3.dot(P0.rgt, [0, 0, -1]) > 0 ? 1 : -1;
        return hid(o, "_ld49", (o.ladders || []).map((L) => { const side = L.side === "far" ? -nearSide : L.side === "port" ? -1 : L.side === "starboard" ? 1 : typeof L.side === "number" ? L.side : nearSide; const x = lerp(-K.L / 2, K.L / 2, L.at ?? 0.5); return { ...L, side, x, net: !!L.net, w: L.w ?? (L.net ? 40 : 9) }; }));
      }
      const hullZ = (HR, x, y, side, out = 2) => { const sa = sheerAt(HR, x), fl = HR.H.flare ?? 0.06; return side * (sa.b * (1 - fl * clamp((sa.y - y) / Math.max(1, sa.y), 0, 1)) + out); };
      function mount49(S) {
        sinkLine(S);
        for (const cw of S.crowds || []) if (cw.C && cw.C._b49ev !== undefined) hid(cw.C, "_b49ev", undefined);
        const boats = (S.objs || []).filter((ob) => ob.o.type === "boat" && ob.o._b49);
        const st = S.shot.stage || {}, dur = S.shotDur || st.dur || 8;
        for (const A of S.list) { if (A._b49 !== undefined) hid(A, "_b49", undefined); }
        const B49of = (A) => A._b49 || hid(A, "_b49", {});
        for (const ob of boats) {
          const o = ob.o, K = KB[kindOf(o)];
          if (o._ram49 !== undefined) hid(o, "_ram49", undefined); if (o._run49 !== undefined) hid(o, "_run49", undefined); if (o._ld49 !== undefined) hid(o, "_ld49", undefined);
          // boarders
          (o.boarders || []).forEach((bd, i) => {
            const A = S.actors[bd.actor]; if (!A) return;
            const B = B49of(A), b = { ...bd };
            if (b.off == null) for (const X of S.list) for (const s of X.do || []) if (s.strike && (s.strike.target === bd.actor || s.strike === bd.actor) && s.t > (b.grab ?? 0)) { b.off = s.t + 0.02; break; }
            B.board = b; A.ride = o.id; A.seat = "__board" + i;
            const from = b.from ?? (b.grab ?? (b.from ?? 0) + 0.8) - 0.8, end = b.off != null ? b.off + 1.2 : 1e9;
            A.rideOn = [[Math.max(0, from), end]];
          });
          // steps on the boat's riders / people boarding
          for (const A of S.list) for (const s of A.do || []) {
            if (s.board && (s.board.boat || o.id) === o.id && (!s.board.boat ? A.ride === o.id : true)) {
              const B = B49of(A), d = s.board.dur ?? 0.7, nat = actorState(A, s.t, S.plate);
              (B.jumps ||= []).push({ type: "board", t0: s.t, t1: s.t + d, from: [nat.x, nat.y, nat.sNow || scaleAt(S.plate, nat.y)] });
              A.ride = o.id; if (s.board.seat) A.seat = s.board.seat;
              A.rideOn = [[s.t, ...(A.rideOn && A.rideOn[0] && A.rideOn[0][1] < 1e9 ? [A.rideOn[0][1]] : [1e9])]];
            }
            if (s.ashore && A.ride === o.id) {
              const B = B49of(A), to = s.ashore.to || [A.x, A.y], vw = viaWalk(K, o, A, s.ashore.via ?? o.exit);
              const d = vw ? s.ashore.dur ?? vw.walk + (s.ashore.hop ?? 0.5) : s.ashore.dur ?? 0.7;
              (B.jumps ||= []).push({ type: "ashore", t0: s.t, t1: s.t + d, to, ...(vw ? { via: vw, tw: s.t + Math.max(0.3, d - Math.min(s.ashore.hop ?? 0.5, d * 0.45)) } : {}) });
              const r0 = (A.rideOn && A.rideOn[0]) || [0, 1e9]; A.rideOn = [[r0[0], s.t + d]];
              A.do = (A.do || []).concat([{ t: s.t + d - 0.02, go: { to, dur: 0.01 } }]).sort((a, b) => a.t - b.t);
            }
            if (s.climb_aboard && (s.climb_aboard.boat || A.ride) === o.id) { // up a ladder / a scrambling net on the hull side, over the rail onto a deck seat
              const c = s.climb_aboard, LD = ladders49(o)[c.ladder ?? 0]; if (!LD) continue;
              const HR = o._HR49, top = sheerAt(HR, LD.x).y, hgt = top + K.H.D * 0.35 + 40, dur = c.dur ?? Math.max(1.2, (hgt / 100) * 1.1 + 0.6);
              const seat = c.seat || Object.keys(K.seats).find((n) => K.seats[n][3] === "stand") || Object.keys(K.seats)[0];
              const B = B49of(A); B.climb = { t0: s.t, t1: s.t + dur, ld: LD, seat };
              A.ride = o.id; A.seat = seat; A.rideOn = [[s.t, 1e9]];
            }
            if (s.pull_start && A.ride === o.id) {
              const B = B49of(A), n = s.pull_start.pulls ?? 2; (B.pulls ||= []).push({ t: s.t, pulls: n });
              if (s.pull_start.catch !== false && !(o.run && o.run.length)) hid(o, "_run49", [[s.t + n * 0.7 - 0.15, 1e9]]);
              (o._cord49 ||= hid(o, "_cord49", [])).push({ t: s.t, n, caught: s.pull_start.catch !== false });
            }
          }
          // run down in the water
          if (o.ram !== false && dur > 0) {
            const want = Array.isArray(o.ram) ? new Set(o.ram) : null, hits = [];
            for (const A of S.list) {
              if (A.ride === o.id || (A.ride && A.ride !== true && A.ride !== o.id && typeof A.ride === "string")) continue;
              if (!(want ? want.has(A.key) : A.spec.kind === "zombie")) continue;
              for (let t = 0.05; t < dur; t += 1 / 15) {
                const P = pose(o, t); if (Math.abs(P.v) < K.vMax * 0.2) continue;
                const cs = actorState(A, t, S.plate); if (!cs || cs.hidden || !inWater(A, cs)) continue;
                const Q = footprint(P, K, 0.8), sk = cs.sink || A.sink, dep = sk && sk.edge === "water" ? (sk.to != null ? sk.to : sk.depth ?? 0.5) : 0, sy = cs.y - dep * 100 * (cs.sNow || scaleAt(S.plate, cs.y)) * (A.spec.height || 1); if (!inPoly([cs.x, sy], Q)) continue;
                const ahead = v3.mul(P.fwd, Math.sign(P.v) * Math.min(80, Math.abs(P.v) * 0.25) * P.kS), w0 = toW(P.C, cs.x, sy), wp = [w0[0] + ahead[0], 0, w0[1] + ahead[2]], q = PJ(P.C, wp);
                const B = B49of(A), s0 = cs.sNow || scaleAt(S.plate, cs.y), surf = !(sk && sk.edge === "water"), h0 = 100 * s0 * (A.spec.height || 1); B.under = { t, x: cs.x, y: surf ? sy + 0.6 * h0 : cs.y, dx: q[0] - cs.x, dy: q[1] - sy, s: s0, face: cs.face || 1, depth: surf ? 0.6 : dep || 0.7 }; // a body at the surface (swim / float poses): its feet go 0.6 of a body under the line
                A.ride = o.id; A.seat = "__under"; A.rideOn = [[t, 1e9]]; hits.push({ t, key: A.key, w: [w0[0], 0, w0[1]] });
                break;
              }
            }
            // the dead of a crowd in the water (crowd `sink` with edge "water", or `water: true`)
            for (const [ci, cw] of (S.crowds || []).entries()) {
              const C = cw.C; if (!C || C.kind !== "zombie" || !Array.isArray(cw.m) || (want && !want.has("crowd"))) continue;
              const sk = C.sink && C.sink.edge === "water" ? C.sink : null; if (!sk && !C.water) continue;
              const dep = sk ? sk.depth ?? 0.5 : 0, evs = C._b49ev || [];
              cw.m.forEach((m, mi) => {
                if (evs[mi]) return;
                for (let t = 0.05; t < dur; t += 1 / 15) {
                  const P = pose(o, t); if (Math.abs(P.v) < K.vMax * 0.2) continue;
                  const tz = crowdClock(C, t), cs = crowdState(C, m, tz); if (!cs || !Number.isFinite(cs.x) || !Number.isFinite(cs.y)) continue;
                  const ms = scaleAt(S.plate, cs.y, cs.x, C.ground) * (C.scale || 1), h = 100 * ms * ((m.F && m.F.spec && m.F.spec.height) || 1), sy = cs.y - dep * h;
                  if (!inPoly([cs.x, sy], footprint(P, K, 0.8))) continue;
                  const ahead = v3.mul(P.fwd, Math.sign(P.v) * Math.min(80, Math.abs(P.v) * 0.25) * P.kS), w0 = toW(P.C, cs.x, sy), q = PJ(P.C, [w0[0] + ahead[0], P.wl, w0[1] + ahead[2]]);
                  evs[mi] = { tz, t, x: cs.x, y: cs.y, dx: q[0] - cs.x, dy: q[1] - sy, s: ms, face: cs.dir || m.face || 1 };
                  hits.push({ t, key: `crowd${ci}#${mi}`, w: [w0[0], P.wl, w0[1]] });
                  break;
                }
              });
              if (evs.some(Boolean)) { hid(C, "_b49ev", evs); crowdHook49(C); }
            }
            if (hits.length) hid(o, "_ram49", hits.sort((a, b) => a.t - b.t));
          }
        }
      }
      HOOKS.onMount("boats49", { post: mount49 });

      // ================================================================ OBJ mooring: a rope from the boat's cleat to a bollard / ring / point
      // { type: "mooring", boat, cleat?: "bow" | "stern" | "mid" | [x, y, z] (boat units; NOT `at`, which is the object's start time), to: [x, y] | { obj, dx?, dy? } | "<plates_meta spot>",
      //   len? (m; default the distance at t 0 × 1.08), cast_off?: t, by?: "<actor>" (gets a crouch + throw), bollard?: true (draw one),
      //   color? } — taut when stretched, sagging otherwise; cast off: the shore end is thrown aboard (or `drop: true`: into the water)
      function cleatPx(S, bo, at, t) {
        if (bo._b49) { const P = pose(bo, t), K = P.K, loc = Array.isArray(at) ? at : (K.cleats && K.cleats[at || "bow"]) || (at === "mid" ? [0, K.H.fs, K.halfB] : [K.L * 0.45, K.H.fs, 0]); return { p: P.spt(loc), s: P.s }; }
        const bp = boatPose(bo, t, S), M = bp.M, x = at === "stern" ? M.wl[0] * 0.95 : at === "mid" ? 0 : M.wl[1] * 0.92; return { p: boatPt(bp, [x, -(M.keel || 30) * 1.2]), s: bp.s };
      }
      function moorTo(S, o, t) { const v = o.to; if (Array.isArray(v)) return v; if (typeof v === "string") { const sp = (plateMeta(S.plate).spots || {})[v]; return Array.isArray(sp) ? sp : null; } if (v && v.obj) { const ob = S.objs.find((q) => q.o.id === v.obj); if (!ob) return null; const p = ob.o.type === "boat" && ob.o._b49 ? pose(ob.o, t).px : [ob.o.x ?? 0, ob.o.y ?? 0]; return [p[0] + (v.dx || 0), p[1] + (v.dy || 0)]; } return null; }
      function moorLen(S, o) { if (o._len49) return o._len49; const bo = (S.objs.find((q) => q.o.id === o.boat) || {}).o, b = moorTo(S, o, 0); if (!bo || !b) return 0; const k = scaleAt(S.plate, b[1], M13() ? b[0] : undefined), px = o.len != null ? o.len * (100 / 1.8) * k : (() => { const a = cleatPx(S, bo, o.cleat, 0).p; return Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.08 + 6 * k; })(); return hid(o, "_len49", px); }
      OBJ.mooring = {
        make(g, o) { const E = { g, bol: el("g", {}, g) }; E.P = RST && RST.chain ? RST.chain.make(el("g", {}, g)) : { ink: el("path", { fill: "none", stroke: INK }, g), col: el("path", { fill: "none" }, g) }; return E; },
        draw(E, o, t, on, S) {
          const bo = (S.objs.find((q) => q.o.id === o.boat) || {}).o, b0 = bo && moorTo(S, o, t);
          if (!on || !bo || !b0) { E.g.setAttribute("opacity", 0); return; }
          E.g.setAttribute("opacity", 1);
          const c = cleatPx(S, bo, o.cleat, t), k = scaleAt(S.plate, b0[1], M13() ? b0[0] : undefined), len0 = moorLen(S, o);
          let b = b0, len = len0;
          if (o.cast_off != null && t >= o.cast_off) { const u = smooth(seg(t, o.cast_off, o.cast_off + 0.8)); const tgt = o.drop ? [c.p[0], c.p[1] + 40 * c.s] : c.p; b = [lerp(b0[0], tgt[0], u), lerp(b0[1], tgt[1], u) - 60 * k * Math.sin(Math.PI * u) * (o.drop ? 0 : 1)]; len = lerp(len0, o.drop ? len0 * 0.6 : 8 * k, u); if (u >= 1 && !o.drop) { E.g.setAttribute("opacity", 0); return; } }
          if (o.bollard) { if (!E.bp) { E.bp = [el("path", { fill: "#3a3f44", stroke: INK, "stroke-linejoin": "round" }, E.bol), el("ellipse", { fill: "#55595d", stroke: INK }, E.bol)]; } const h = 24 * k, w = 9 * k; E.bp[0].setAttribute("d", `M${r1(b0[0] - w)},${r1(b0[1])}L${r1(b0[0] - w * 0.8)},${r1(b0[1] - h)}L${r1(b0[0] + w * 0.8)},${r1(b0[1] - h)}L${r1(b0[0] + w)},${r1(b0[1])}Z`); E.bp[0].setAttribute("stroke-width", r1(Math.max(1, 1.6 * k))); E.bp[1].setAttribute("cx", r1(b0[0])); E.bp[1].setAttribute("cy", r1(b0[1] - h)); E.bp[1].setAttribute("rx", r1(w * 1.25)); E.bp[1].setAttribute("ry", r1(w * 0.45)); E.bp[1].setAttribute("stroke-width", r1(Math.max(1, 1.4 * k))); }
          const bb = o.bollard ? [b[0], b[1] - (t < (o.cast_off ?? 1e9) ? 20 * k : 0)] : b;
          if (RST && RST.chain) { const G = RST.chain.draw(E.P, [c.p, bb], { len, k, rope: true, color: o.color || "#c9b38a", ring: false }); hid(o, "_taut", G.taut); }
          else { const d = `M${r1(c.p[0])},${r1(c.p[1])}Q${r1((c.p[0] + bb[0]) / 2)},${r1((c.p[1] + bb[1]) / 2 + 12 * k)} ${r1(bb[0])},${r1(bb[1])}`; E.P.ink.setAttribute("d", d); E.P.ink.setAttribute("stroke-width", r1(2.4 * k)); E.P.col.setAttribute("d", d); E.P.col.setAttribute("stroke", "#c9b38a"); E.P.col.setAttribute("stroke-width", r1(1.3 * k)); }
          o._z = Math.max(c.p[1], b0[1]) + 0.01;
        },
      };
      // ================================================================ OBJ buoy_throw: a lifebuoy thrown on a line to someone in the water
      // { type: "buoy_throw", by: "<actor>", at: t (it leaves the hand), to?: [x, y] | target?: "<actor>", line?: true, grab?: t (the target holds it:
      //   default landing + 0.5), haul?: [t0, t1] (the line pulled in: taut; the target's own `go` steps bring it to the boat), flight?: 0.8 }
      OBJ.buoy_throw = {
        make(g) { const E = { g }; E.lineI = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, g); E.lineC = el("path", { fill: "none", stroke: "#efe6c8", "stroke-linecap": "round" }, g); E.r0 = el("path", { fill: "none", stroke: INK }, g); E.r1 = el("path", { fill: "none", stroke: "#f26b1d" }, g); E.r2 = el("path", { fill: "none", stroke: "#ffffff" }, g); E.spl = el("path", { fill: "none", stroke: "#eef6f8" }, g); return E; },
        draw(E, o, t, on, S) {
          const A = S.actors[o.by], T0 = o.at ?? 0, fl = o.flight ?? 0.8;
          if (!on || !A || !A.cur || A.cur.hidden || t < T0 - 0.05) { E.g.setAttribute("opacity", 0); return; }
          E.g.setAttribute("opacity", 1);
          const hand = (A.handPx && A.handPx[1]) || [A.cur.x, A.cur.y - 70 * (A.cur.rideS || A.cur.sNow || 1)], Tg = o.target && S.actors[o.target];
          const dest = Tg && Tg.cur ? [Tg.cur.x + 20 * (Tg.cur.sNow || 1) * (Tg.cur.face || 1), Tg.cur.y - 10 * (Tg.cur.sNow || 1)] : o.to || [hand[0] + 300, hand[1] + 100];
          const u = clamp((t - T0) / fl, 0, 1), k = scaleAt(S.plate, dest[1], M13() ? dest[0] : undefined), lift = 160 * k;
          const grab = o.grab ?? T0 + fl + 0.5;
          let p = [lerp(hand[0], dest[0], u), lerp(hand[1], dest[1], u) - lift * 4 * u * (1 - u)];
          if (Tg && Tg.handPx && t >= grab) p = Tg.handPx[1];
          const R = 19 * k, flat = u < 1 ? 0.35 + 0.6 * Math.abs(Math.cos(t * 9)) : 0.32, bob = u >= 1 ? Math.sin(t * 2.4) * 1.2 * k : 0, rx = R, ry = R * flat;
          const ell = (r) => `M${r1(p[0] - r)},${r1(p[1] + bob)}a${r1(r)},${r1(r * flat)} 0 1,0 ${r1(2 * r)},0a${r1(r)},${r1(r * flat)} 0 1,0 ${r1(-2 * r)},0Z`;
          E.r0.setAttribute("d", ell(rx)); E.r0.setAttribute("stroke-width", r1(Math.max(2, 9 * k))); E.r1.setAttribute("d", ell(rx)); E.r1.setAttribute("stroke-width", r1(Math.max(1.4, 6.5 * k)));
          E.r2.setAttribute("d", ell(rx)); E.r2.setAttribute("stroke-width", r1(Math.max(1.4, 6.5 * k))); const cf = 2 * Math.PI * R * (1 + flat) / 2; E.r2.setAttribute("stroke-dasharray", `${r1(cf / 16)} ${r1(cf / 4 - cf / 16)}`); void ry;
          if (o.line !== false) { const taut = o.haul && t >= o.haul[0] && t < o.haul[1], sag = taut ? 0 : u < 1 ? 10 * k : 40 * k, mid = [(hand[0] + p[0]) / 2, (hand[1] + p[1]) / 2 + sag], d = `M${r1(hand[0])},${r1(hand[1])}Q${r1(mid[0])},${r1(mid[1])} ${r1(p[0])},${r1(p[1])}`; E.lineI.setAttribute("d", d); E.lineI.setAttribute("stroke-width", r1(Math.max(2.6, 3.4 * k))); E.lineC.setAttribute("d", d); E.lineC.setAttribute("stroke-width", r1(Math.max(1.4, 1.9 * k))); }
          const sa = t - T0 - fl; if (sa > 0 && sa < 0.8) { const r = (10 + 50 * sa) * k; E.spl.setAttribute("d", `M${r1(dest[0] - r)},${r1(dest[1])}a${r1(r)},${r1(r * 0.3)} 0 1,0 ${r1(2 * r)},0a${r1(r)},${r1(r * 0.3)} 0 1,0 ${r1(-2 * r)},0Z`); E.spl.setAttribute("stroke-width", r1(Math.max(1, 3 * k))); E.spl.setAttribute("opacity", r1(1 - sa / 0.8)); } else E.spl.setAttribute("opacity", 0);
          o._z = Math.max(p[1], hand[1]) + 0.5;
        },
      };
      // the thrower's pose steps (only where it has none of its own): wind-up, release, recover
      HOOKS.onMount("buoy49", { post(S) {
        for (const ob of S.objs || []) {
          const o = ob.o;
          if ((o.type === "buoy_throw" || o.type === "mooring") && !ob.sortable && o.front == null) { ob.sortable = true; if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); } // sorted with the people (a jetty cut-out in front hides it, a figure behind it does not) if (o.type === "buoy_throw") { const A = S.actors[o.by]; if (!A) continue; const T0 = o.at ?? 0; if ((A.do || []).some((s) => s.pose && Math.abs(s.t - T0) < 0.7)) continue; A.do = (A.do || []).concat([{ t: T0 - 0.45, pose: "throw_lob_wind" }, { t: T0 - 0.05, pose: "throw_lob" }, { t: T0 + 0.6, pose: "stand" }]).sort((a, b) => a.t - b.t); }
          if (o.type === "mooring" && o.by && o.cast_off != null) { const A = S.actors[o.by]; if (!A || (A.do || []).some((s) => s.pose && Math.abs(s.t - o.cast_off) < 0.7)) continue; A.do = (A.do || []).concat([{ t: o.cast_off - 0.7, pose: "crouch_reach_low" }, { t: o.cast_off - 0.1, pose: "throw_lob" }, { t: o.cast_off + 0.6, pose: "stand" }]).sort((a, b) => a.t - b.t); }
        }
      } });

      // ================================================================ wiring: OBJ.boat make / draw (outermost)
      {
        const F = OBJ.boat, m0 = F.make, d0 = F.draw;
        F.make = (g, o, id) => { if (!eligible(o)) { if (o._b49) hid(o, "_b49", false); return m0(g, o, id); } return make49(g, o, id); };
        F.draw = (E, o, t, on, S) => (E && E.b49 ? draw49(E, o, t, on, S) : d0(E, o, t, on, S));
        const l0 = F.light29; F.light29 = (o, t, S) => (o && o._b49 ? light49(o, t, S) : l0 ? l0(o, t, S) : null);
      }

      // ================================================================ events (pipeline/h2/foley.mjs, FOLEY_V 15) — sampled at 15 fps
      function events(S, dur) {
        const ev = [], D = dur || S.shotDur || 8;
        for (const ob of S.objs || []) {
          const o = ob.o; if (o.type !== "boat" || !o._b49) continue;
          const K = KB[kindOf(o)], P0 = pose(o, 0), id = o.id || kindOf(o), engine = K.big ? "ship" : kindOf(o) === "jetski" ? "jetski" : K.motor || o.motor || kindOf(o) === "rib" || kindOf(o) === "skiff" || kindOf(o) === "speedboat" ? "outboard" : "inboard";
          const at = (t) => { const P = pose(o, t); return { x: P.px[0], y: P.px[1], k: P.k, s: P.s }; };
          // engines: one cue per ≈ 2.4 s of a run range, by throttle; a start / catch at its beginning
          for (const [a, b] of rangesOf(o.run).concat(rangesOf(o._run49))) { const a0 = Math.max(0, a), b0 = Math.min(D, b); if (b0 <= a0) continue; const cord = (o._cord49 || []).find((c) => Math.abs(c.t + c.n * 0.7 - 0.15 - a) < 0.3); ev.push({ t: a0 > 0.05 ? a0 : 0, kind: cord ? "catch" : a0 > 0.05 ? "start" : "motor", engine, boat: id, ...at(a0) }); for (let t = a0 + 2.4; t < b0 - 0.4; t += 2.4) ev.push({ t, kind: "motor", engine, boat: id, ...at(t) }); }
          for (const c of o._cord49 || []) for (let i = 0; i < c.n; i++) ev.push({ t: c.t + i * 0.7 + 0.15, kind: "cord", boat: id, ...at(c.t) });
          const sea = seaOf(o);
          for (const s of slams(o, K, sea)) if (s.t >= 0 && s.t < D) { ev.push({ t: s.t, kind: "slam", boat: id, k: s.k, ...at(s.t) }); ev.push({ t: s.t + 0.05, kind: "spray", boat: id, ...at(s.t) }); }
          if (sea !== SEA.calm) for (let t = 0.4 + fr49(id) * 0.6; t < D; t += 1.3 + fr49(id + t) * 0.5) { const q = at(t); if (q.k < 0.3) ev.push({ t, kind: "slap", boat: id, ...q }); }
          // strokes: oars at each catch, paddles at each blade entry
          for (const [key, rk, def] of [["row", "rowRate", 0.55], ["paddle", "paddleRate", kindOf(o) === "kayak" ? 0.85 : 0.7]]) for (const [a, b] of rangesOf(o[key])) { const rate = o[rk] || def, per = key === "paddle" && kindOf(o) === "kayak" ? 0.5 / rate : 1 / rate; for (let t = Math.max(0, a) + 0.05; t < Math.min(D, b); t += per) ev.push({ t, kind: key === "row" ? "oar" : "paddle", boat: id, ...at(t) }); }
          if (o.anchor && o.anchor.drop != null) { ev.push({ t: o.anchor.drop, kind: "anchor_drop", boat: id, ...at(o.anchor.drop) }); ev.push({ t: o.anchor.drop + 0.45, kind: "splash", size: 0.5, boat: id, ...at(o.anchor.drop) }); if (o.anchor.haul != null) ev.push({ t: o.anchor.haul, kind: "anchor_haul", boat: id, ...at(o.anchor.haul) }); }
          for (const h of [].concat(o.horn || [])) { const t = Array.isArray(h) ? h[0] : h; ev.push({ t, kind: K.big || K.L > 900 ? "ship_horn" : "horn", boat: id, ...at(t) }); }
          for (const t of o.thud || []) ev.push({ t, kind: "thud", boat: id, ...at(t) });
          for (const r of o._ram49 || []) { ev.push({ t: r.t, kind: "thud", boat: id, ...at(r.t) }); ev.push({ t: r.t + 0.12, kind: "splash", size: 0.8, boat: id, ...at(r.t) }); }
          const Z = o.sink && typeof o.sink === "object" ? o.sink : null; if (Z) { const t0 = Z.at ?? 0, du = Z.dur ?? 7; ev.push({ t: t0 + du * 0.25, kind: "gurgle", boat: id, ...at(t0) }); ev.push({ t: t0 + du * 0.6, kind: "gurgle", boat: id, ...at(t0) }); }
          for (const f of [].concat(o.fire || [])) if (f && typeof f === "object") ev.push({ t: f.at ?? 0, kind: "fire", boat: id, ...at(f.at ?? 0) });
          for (const bd of o.boarders || []) { if (bd.grab != null) ev.push({ t: bd.grab, kind: "grab", boat: id, ...at(bd.grab) }); const A = S.actors[bd.actor], off = A && A._b49 && A._b49.board ? A._b49.board.off : bd.off; if (off != null) ev.push({ t: off + 0.35, kind: "splash", size: 0.8, boat: id, ...at(off) }); if (bd.aboard != null) ev.push({ t: bd.aboard + 0.6, kind: "thud", boat: id, ...at(bd.aboard) }); }
          for (const A of S.list) for (const j of (A._b49 && A._b49.jumps) || []) if (A.ride === o.id) ev.push({ t: j.t1 - 0.03, kind: j.type === "board" ? "land_deck" : "land_shore", boat: id, ...at(j.t1) });
          void P0;
        }
        for (const ob of S.objs || []) {
          const o = ob.o;
          if (o.type === "mooring") { for (let t = 0.8; t < D; t += 1.7) if (o.cast_off == null || t < o.cast_off) ev.push({ t, kind: "rope", obj: o.id || "mooring", x: Array.isArray(o.to) ? o.to[0] : 960, y: Array.isArray(o.to) ? o.to[1] : 540 }); if (o.cast_off != null) ev.push({ t: o.cast_off, kind: "rope_throw", obj: o.id || "mooring" }); }
          if (o.type === "buoy_throw") { const T0 = o.at ?? 0, fl = o.flight ?? 0.8; ev.push({ t: T0, kind: "throw", obj: "buoy" }); ev.push({ t: T0 + fl, kind: "splash", size: 0.6, obj: "buoy", x: o.to ? o.to[0] : null, y: o.to ? o.to[1] : null }); }
        }
        return ev.filter((e) => Number.isFinite(e.t) && e.t >= 0 && e.t <= D).sort((a, b) => a.t - b.t);
      }
      // ================================================================ checks (pipeline/h2/boat-check.mjs): OFFBOARD / LAND / WAKE / MOOR
      function check(S, dur) {
        const out = [], D = dur || S.shotDur || 8, st = S.shot.stage || {}, pm = plateMeta(S.plate) || {};
        const wa = (st.water && st.water.area) || (pm.water && (pm.water.poly || pm.water.area)) || null;
        const inWaterArea = (p) => { if (!wa) return true; if (Array.isArray(wa[0])) return inPoly(p, wa); return p[0] >= wa[0] - 4 && p[0] <= wa[2] + 4 && p[1] >= wa[1] - 4 && p[1] <= wa[3] + 4; };
        for (const ob of S.objs || []) {
          const o = ob.o; if (o.type !== "boat") continue;
          const id = o.id || kindOf(o);
          if (o._b49) {
            const K = KB[kindOf(o)], vAt = (t) => Math.abs(pose(o, t).v), moving = (t) => vAt(t) > Math.max(12, K.vMax * 0.06);
            // OFFBOARD: a rider's window opening / closing while the boat moves, with no board / ashore jump there
            for (const A of S.list) {
              if (A.ride !== o.id) continue; const B = A._b49 || {}; if (B.board || B.under) continue;
              for (const [a, b] of A.rideOn || []) for (const [tt, what] of [[a, "gets on"], [b, "gets off"]]) {
                if (!(tt > 0.05 && tt < D - 0.05)) continue;
                if ((B.jumps || []).some((j) => Math.abs(j.t0 - tt) < 0.15 || Math.abs(j.t1 - tt) < 0.15)) continue;
                if (moving(tt)) out.push({ code: "OFFBOARD", obj: id, t: tt, msg: `${A.key} ${what} ${id} at ${tt.toFixed(2)} s while it moves (${vAt(tt).toFixed(0)} u/s) — a \`board\` / \`ashore\` jump step, or stop the boat first` });
              }
            }
            // LAND: the hull's water footprint outside the plate's water area
            if (wa) { let bad = null; for (let t = 0; t <= D; t += 0.25) { const P = pose(o, t); if (P.under > K.H.fs) continue; const Q = footprint(P, K, 0.9).filter((p) => p[0] > 0 && p[0] < 1920 && p[1] > 0 && p[1] < 1080 && !inWaterArea(p)); /* off the plate = not judged */ if (Q.length >= 2) { bad = t; break; } } if (bad != null) out.push({ code: "LAND", obj: id, t: bad, msg: `${id} sits outside the water area (${pm.water ? "plates_meta.water" : "stage.water.area"}) at ${bad.toFixed(2)} s — move it onto the water` }); }
            // NOMASK: a moving powered boat on a plate with no measured water and no painted-ground polygons: its wake may lap onto a quay
            if (!waterArea(o, S) && !dryAreas(S).length) { let mv = null; for (let t = 0; t <= D; t += 0.25) if (vAt(t) > K.vMax * 0.15 && (inR(o.run, t) || inR(o._run49, t))) { mv = t; break; } if (mv != null) out.push({ code: "NOMASK", obj: id, t: mv, msg: `${id} lays a wake on ${S.plate}, which has no measured water (plates_meta.water) or ground polygons (plates_meta.grounds) — the wake can lap onto painted ground: measure plates_meta.water, or give the boat \`waterArea\` (poly | [x0, y0, x1, y1])` }); }
            // MOOR: checked with the lines below
          } else {
            // WAKE: the old drawing draws a wake whenever `run` is on — a boat holding still with its engine on shows a wake with no speed
            let still = 0, at0 = null;
            for (let t = 0; t <= D; t += 0.1) { const on = (o.run || []).some(([a, b]) => t >= a && t < b), p1 = boatXY(o, t), p0 = boatXY(o, Math.max(0, t - 0.1)), v = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.1; if (on && v < 4 && !o.row) { still += 0.1; if (at0 == null) at0 = t; if (still >= 1) break; } else { still = 0; at0 = null; } }
            if (still >= 1) out.push({ code: "WAKE", obj: id, t: at0, msg: `${id} runs its engine while holding still from ${at0.toFixed(2)} s: the old drawing lays a wake with no speed — motion 49 (or \`mesh: true\`) draws the wake by speed, else drop \`run\` while it waits` });
          }
        }
        for (const ob of S.objs || []) {
          const o = ob.o; if (o.type !== "mooring") continue;
          const bo = (S.objs.find((q) => q.o.id === o.boat) || {}).o; if (!bo) { out.push({ code: "MOOR", obj: o.id || "mooring", t: 0, msg: `mooring line names boat "${o.boat}" that is not in the shot` }); continue; }
          const len = moorLen(S, o), end = Math.min(D, o.cast_off ?? D);
          for (let t = 0; t < end; t += 0.1) { const b = moorTo(S, o, t), a = cleatPx(S, bo, o.cleat, t).p; if (!b) break; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > len * 1.08 + 4) { out.push({ code: "MOOR", obj: o.id || "mooring", t, msg: `${bo.id || "boat"} drifts away from its mooring line at ${t.toFixed(2)} s (${d.toFixed(0)} px > line ${len.toFixed(0)} px) before \`cast_off\` — cast off first or keep the boat on its line` }); break; } }
        }
        return out;
      }

      B49 = { eligible, pose, rider, events, check, ridersAt, KB, kinds: Object.keys(KB), seats: (k) => (KB[k] ? Object.keys(KB[k].seats).concat(Object.keys(KB[k].alias || {})) : []), isMesh: (o) => !!(o && o._b49) };
      B49.kit = { hullRings, hullM, deckM, house, houseWin, bandDec, sheerLine, sheerAt, hullZ, boxM, shiftM, cylYM, cylZM, linesW, ladders49, NEWK, HULLC }; // H2-E040 pass B: the hull builders for kinds defined in a later module (99y_e040b_c_ships.js)
      if (window.H2Stage) window.H2Stage.B49 = B49;
    }
  }
  // ---- boats 3-D pass (motion 49) END (stage)
