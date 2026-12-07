  // ---- motion 24 pass: 3-D vehicles START (stage, 2026-11-21 — owner after H2-E038: "the cars and the combine harvester are too sparse …
  // when a vehicle turns round it looks like a single flat card being rotated") — guide/vehicles.md "Motion 24: 3-D vehicles".
  // Vehicles as real 3-D volumes (convex solids, flat shading per face, a bold ink silhouette per part, thin detail decals) seen through
  // the PLATE's own perspective camera (horizon + camera height from plates_meta.ground, focal plates_meta.focal ?? 1300, like the robots'
  // kit H2_E032B.kit), so any heading reads as a solid body; the heading follows the path (tangent of moves / path, smoothed), front
  // wheels steer, the body rolls on turns and pitches on accel / brake, wheels roll by distance. Riders sit INSIDE: the far / inner
  // faces of the cabin are a back layer (E.back, z − 2) behind the riders (z − 1), the outer faces + glass are drawn over them.
  // GATED: only with h2/cast.json `motion >= 24`, a shot's `stage.motion >= 24` or a vehicle's own `mesh: true` (never `mesh: false`),
  // AND a rebuilt kind: vehicle combine, cattle_trailer, car, saloon, police_car, pickup, van, box_truck, lorry + type tractor. Anything
  // else is drawn exactly as before. Hooks outside this block (one line each, inert unless o._v24): tractorAt (`path`), the rider seat
  // (V24.rider), and in the H2-E038 v08 block: hvEvents / swGeo / preClimb (the combine's header / ladder in 3-D).
  {
    const KT = H2_E032B && H2_E032B.kit;
    if (KT) {
      const v3 = KT.v3, MM = KT.MM, MV = KT.MV, hull2 = KT.hull2;
      const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);
      const pp = (p) => r1(p[0]) + "," + r1(p[1]);
      const polyD = (q, close = true) => (q && q.length ? "M" + q.map(pp).join("L") + (close ? "Z" : "") : "");
      const circD = (c, r) => { const R = Math.max(0.2, r); return `M${r1(c[0] - R)},${r1(c[1])}a${r1(R)},${r1(R)} 0 1,0 ${r1(2 * R)},0a${r1(R)},${r1(R)} 0 1,0 ${r1(-2 * R)},0Z`; };
      const ellD = (c, rx, ry) => `M${r1(c[0] - rx)},${r1(c[1])}a${r1(rx)},${r1(ry)} 0 1,0 ${r1(2 * rx)},0a${r1(rx)},${r1(ry)} 0 1,0 ${r1(-2 * rx)},0Z`;
      const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
      const U = 100 / 1.8, DT = 1 / 30, I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      const fr24 = (s) => (hash(String(s)) % 10007) / 10007;
      const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
      const M24cast = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 24); };
      const objOf = (S, id) => { if (!S || id == null) return null; const ob = S.objs && S.objs.find((q) => q.o.id === id); return ob ? ob.o : (((S.shot && S.shot.stage) || {}).objects || []).find((q) => q.id === id) || null; };
      const cen = (P) => { const n = P.length; let x = 0, y = 0, z = 0; for (const p of P) { x += p[0]; y += p[1]; z += p[2]; } return [x / n, y / n, z / n]; };
      const cen2 = (q) => { let x = 0, y = 0; for (const p of q) { x += p[0]; y += p[1]; } return [x / q.length, y / q.length]; };
      function newell(poly) { const n = [0, 0, 0]; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return n; }
      // ---------------- transforms (local: x = forward (nose), y = up, z = the vehicle's RIGHT side; rig units, a figure = 100 = 1.8 m)
      const TT2 = (A, B) => ({ R: MM(A.R, B.R), t: v3.add(MV(A.R, B.t), A.t), k: (A.k || 1) * (B.k || 1) });
      const TPt = (T, p) => v3.add(MV(T.R, p), T.t);
      const Tl = (t, R) => ({ R: R || I3, t: t || [0, 0, 0], k: 1 });
      const RYl = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
      const RZl = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }; // + = the +x end up (nose up)
      const RXl = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }; // + = the +z (right) side down
      const Tpiv = (R, pv) => Tl(v3.sub(pv, MV(R, pv)), R);
      // ---------------- meshes: convex lofts through rings (each ring N points, same order); face keys = names[i] + band, caps "bot" / "top"
      const mkM = (v, f, fk) => ({ v, f, fk, c: cen(v) });
      function loft(rings, names, caps = true) {
        const N = rings[0].length, v = [], f = [], fk = [];
        for (const r of rings) v.push(...r);
        for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { f.push([j * N + i, j * N + ((i + 1) % N), (j + 1) * N + ((i + 1) % N), (j + 1) * N + i]); fk.push((names ? names[i] : "s") + j); }
        if (caps) { f.push([...Array(N).keys()]); fk.push("bot"); f.push([...Array(N).keys()].map((i) => (rings.length - 1) * N + i)); fk.push("top"); }
        return mkM(v, f, fk);
      }
      const N8 = ["F", "FL", "L", "RL", "B", "RR", "R", "FR"];
      // a chamfered rectangle in plan at height y: x0 (rear) … x1 (front), z0 (left) … z1 (right); cf / cr = front / rear corner chamfers
      const ring8 = (x0, x1, z0, z1, y, cf = 0, cr = 0) => [[x1, y, z1 - cf], [x1, y, z0 + cf], [x1 - cf, y, z0], [x0 + cr, y, z0], [x0, y, z0 + cr], [x0, y, z1 - cr], [x0 + cr, y, z1], [x1 - cf, y, z1]];
      const box = (x0, x1, y0, y1, z0, z1, cf = 0, cr = 0) => loft([ring8(x0, x1, z0, z1, y0, cf, cr), ring8(x0, x1, z0, z1, y1, cf, cr)], N8);
      const circ = (n, f) => [...Array(n).keys()].map((i) => f((i / n) * 2 * Math.PI));
      const cylZ = (r, z0, z1, n = 14) => loft([circ(n, (a) => [r * Math.cos(a), r * Math.sin(a), z0]), circ(n, (a) => [r * Math.cos(a), r * Math.sin(a), z1])], Array(n).fill("t"));
      const cylY = (r, y0, y1, n = 10, r2) => loft([circ(n, (a) => [r * Math.cos(a), y0, r * Math.sin(a)]), circ(n, (a) => [(r2 ?? r) * Math.cos(a), y1, (r2 ?? r) * Math.sin(a)])], Array(n).fill("t"));
      const cylX = (r, x0, x1, n = 10) => loft([circ(n, (a) => [x0, r * Math.cos(a), r * Math.sin(a)]), circ(n, (a) => [x1, r * Math.cos(a), r * Math.sin(a)])], Array(n).fill("t"));
      // a tyre: rounded shoulders (4 rings), axis along z
      const tyre = (r, w, n = 20) => { const R = (zz, rr) => circ(n, (a) => [rr * Math.cos(a), rr * Math.sin(a), zz]); return loft([R(-w / 2, r * 0.9), R(-w * 0.36, r), R(w * 0.36, r), R(w / 2, r * 0.9)], Array(n).fill("t")); };
      // a thin plate along the 2-D segment p0 → p1 (x-y plane, thickness th on its left), across z0 … z1 (fenders, ramps, header plates)
      const plateXY = (p0, p1, th, z0, z1) => { const d = [p1[0] - p0[0], p1[1] - p0[1]], L = Math.hypot(d[0], d[1]) || 1, n = [(-d[1] / L) * th, (d[0] / L) * th]; const q = [p0, p1, [p1[0] + n[0], p1[1] + n[1]], [p0[0] + n[0], p0[1] + n[1]]]; return loft([q.map(([x, y]) => [x, y, z0]), q.map(([x, y]) => [x, y, z1])], ["a", "b", "c", "d"]); };
      // a point on a lofted face: u along the band's lower edge (ring j segment i), v up to the next ring
      const onBand = (rA, rB, i, u, v) => { const N = rA.length, a = v3.lerp(rA[i], rA[(i + 1) % N], u), b = v3.lerp(rB[i], rB[(i + 1) % N], u); return v3.lerp(a, b, v); };
      const quadOn = (rA, rB, i, u0, u1, v0, v1) => [onBand(rA, rB, i, u0, v0), onBand(rA, rB, i, u1, v0), onBand(rA, rB, i, u1, v1), onBand(rA, rB, i, u0, v1)];
      const nrmOf = (P) => { const n = newell(P), l = v3.len(n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };

      // ---------------- the camera (fixed per vehicle per shot): horizon yh + camera height Hc (rig units) from the plate's ground line
      // (as the robots' kit: a flat ground / a horizon far off the frame = a mild 12° look-down), focal F (plates_meta.focal ?? 1300)
      function camOf(o) {
        if (o._c24) return o._c24;
        const S = o._stage;
        if (o.type === "vehicle" && o.kind === "cattle_trailer" && o.tow) { const tug = objOf(S, o.tow); if (tug && tug._v24) return hid(o, "_c24", camOf(tug)); }
        const m = (S && plateMeta(S.plate)) || {}, F = o.focal ?? m.focal ?? 1800, g = m.ground; // 1800 = the v08 combine ground model's focal (a milder wide angle than the robots' 1300: no edge-on bodies at the frame edges)
        let x0 = o.x ?? 960, y0 = o.y ?? 800; if (o.path && o.path.points && o.path.points.length) [x0, y0] = o.path.points[0]; else if (o.legs && o.legs[0] && o.legs[0].points && o.legs[0].points.length) [x0, y0] = o.legs[0].points[0];
        let yh = null;
        if (Array.isArray(g) && g.length >= 2 && Array.isArray(g[0])) { const [[ya, pa], [yb, pb]] = g; if (Math.abs(pb - pa) >= 0.5 && Math.abs(yb - ya) > 1) { const k = (pb - pa) / (yb - ya), h = m.horizon ?? ya - pa / k; if (k > 0 && y0 - h > 0.03 * F && y0 - h < 2.5 * F && h > -1.6 * F) yh = h; } }
        if (yh == null) yh = y0 - F * Math.tan(12 * D2R);
        const s0 = Math.max(0.02, o.s || (S ? scaleAt(S.plate, y0, M13() ? x0 : undefined) : 1));
        return hid(o, "_c24", { F, yh, Hc: (y0 - yh) / s0, dmin: 30 });
      }
      const toW = (C, x, y) => { const dy = Math.max(0.02 * C.F, y - C.yh), D = (C.F * C.Hc) / dy; return [((x - 960) * D) / C.F, D]; };
      const PJ = (C, p) => { const D = Math.max(C.dmin, p[2]); return [960 + (C.F * p[0]) / D, C.yh + (C.F * (C.Hc - p[1])) / D]; };

      // ---------------- the renderer: parts → front (over the riders) / back (behind the riders) draw lists, sorted far → near
      const LIT = v3.norm([-0.42, 0.84, -0.5]);
      function streak(part, q) { // a soft light streak across a glass face
        if (q.length < 4) return; const L = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
        const s = [L(q[0], q[1], 0.18), L(q[0], q[1], 0.34), L(q[3], q[2], 0.22), L(q[3], q[2], 0.06)];
        part.cmds.push({ d: polyD(s), fill: "#ffffff", op: 0.16, stroke: "none", sw: 0 });
      }
      // mat: { fill, keys: { key: { fill?, glass?, innerOnly?, inFill? } }, skip: [keys], inner (draw back faces as the inside), innerFill,
      //   glassFill, glassA, glassFrame, smooth, flat, ink (false = none), lw, seam, z (sort bias, local units, + = farther), layer: "back" }
      function addPart(D, M, T, mat, decs) {
        const C = D.C, cam = D.cam, P = M.v.map((p) => TPt(T, p)), cw = TPt(T, M.c), pxu = (T.k * C.F) / Math.max(C.dmin, cw[2]);
        const zb = cw[2] + (typeof mat.z === "function" ? mat.z(T, D) : mat.z || 0) * T.k, toB = mat.layer === "back" || (!mat.inner && mat.layer !== "front" && D.cabD != null && zb > D.cabD + 25 * T.k); // a solid wholly behind the cabin goes behind the riders
        let dMin = 1e9; for (const p of P) if (p[2] < dMin) dMin = p[2]; const gk = C.yh + (C.F * C.Hc) / Math.max(C.dmin, dMin); // the ground y under the part's nearest point (sorting against plate occluders)
        const fr = { z: zb, cmds: [], verts: [], gk }, bk = { z: zb, cmds: [], gk }, out = toB ? bk : fr, swS = Math.max(0.35, (mat.seam ?? 0.55) * pxu);
        for (let fi = 0; fi < M.f.length; fi++) {
          const key = M.fk ? M.fk[fi] : null;
          if (key && mat.skip && mat.skip.includes(key)) continue;
          const poly = M.f[fi].map((i) => P[i]); let bad = false; for (const p of poly) if (p[2] < C.dmin) { bad = true; break; } if (bad) continue;
          let n = newell(poly); const fc = cen(poly);
          if (v3.dot(n, v3.sub(fc, cw)) < 0) n = v3.mul(n, -1);
          const ln = v3.len(n); if (ln < 1e-9) continue; n = v3.mul(n, 1 / ln);
          const vd = v3.norm(v3.sub(cam, fc)), dv = v3.dot(n, vd), km = (key && mat.keys && mat.keys[key]) || null, q = poly.map((p) => PJ(C, p));
          if (dv > 0.002) {
            if (km && km.innerOnly) continue;
            if (km && km.glass) { out.cmds.push({ d: polyD(q), fill: mat.glassFill || "#9cc3d3", fo: mat.glassA ?? 0.4, stroke: mat.glassFrame || INK, sw: Math.max(0.6, 1.1 * pxu) }); if (mat.streak !== false) streak(out, q); }
            else { const base = (km && km.fill) || mat.fill, k = mat.flat ? 1 : (mat.amb ?? 0.62) + 0.46 * Math.max(0, v3.dot(n, LIT)) + 0.08 * dv, fill = shadeHex(base, k); out.cmds.push({ d: polyD(q), fill, stroke: mat.smooth ? fill : shadeHex(base, k * 0.62), sw: mat.smooth ? 0.4 : swS }); }
            for (const p of q) fr.verts.push(p);
          } else if (mat.inner) {
            if (km && km.glass) bk.cmds.push({ d: polyD(q), fill: "#1b2227", fo: mat.glassBackA ?? 0.55, stroke: "#101316", sw: Math.max(0.4, 0.7 * pxu) });
            else { const base = (km && km.inFill) || mat.innerFill || "#2c3035", k = 0.78 + 0.3 * Math.max(0, -v3.dot(n, LIT)); bk.cmds.push({ d: polyD(q), fill: shadeHex(base, k), stroke: shadeHex(base, 0.6), sw: Math.max(0.35, 0.5 * pxu) }); }
          }
        }
        if (decs) for (const dc of decs) if (dc) addDecal(D, T, dc, dc.back ? bk : out, pxu);
        if (mat.ink !== false && mat.layer !== "back" && fr.verts.length > 2) out.cmds.push({ d: polyD(hull2(fr.verts)), fill: "none", stroke: mat.inkCol || INK, sw: Math.max(0.9, (mat.lw ?? 2.2) * pxu) });
        if (fr.cmds.length) D.front.push(fr);
        if (bk.cmds.length) D.back.push(bk);
        return pxu;
      }
      // decal: { p: [local pts], n?: local normal (drawn only when it faces the camera), fill?, stroke?, sw? (local units), fo?, op?,
      //   open?: polyline, role?: lamp role (fill + halo from D.lamp(role)), halo? (local units) }
      function addDecal(D, T, dc, part, pxu) {
        const P = dc.p.map((p) => TPt(T, p)); for (const p of P) if (p[2] < D.C.dmin) return;
        if (dc.n) { const n = v3.norm(MV(T.R, dc.n)), c = cen(P); if (v3.dot(n, v3.norm(v3.sub(D.cam, c))) <= (dc.vmin ?? 0.02)) return; }
        const q = P.map((p) => PJ(D.C, p));
        let fill = dc.fill;
        if (dc.role) { const L = D.lamp(dc.role); if (L) { fill = L.fill; if (L.halo) D.fx.push({ d: circD(cen2(q), Math.max(2, (dc.halo ?? 12) * pxu * L.halo)), fill: L.col, op: L.a, stroke: "none", sw: 0 }); } }
        part.cmds.push({ d: polyD(q, !dc.open), fill: dc.open ? "none" : fill || "none", stroke: dc.stroke || (dc.open ? INK : "none"), sw: dc.sw != null ? Math.max(dc.min ?? 0.35, dc.sw * pxu) : Math.max(0.35, 0.5 * pxu), op: dc.op, fo: dc.fo });
      }
      // line parts (rails, ladders, reel bats, tines, drawbars): polylines in local units, an ink stroke under a colour stroke
      function addLines(D, T, lines, st) {
        const segs = lines.filter((L) => L && L.length > 1).map((L) => L.map((p) => TPt(T, p))); if (!segs.length) return;
        let zs = 0, nz = 0; for (const L of segs) for (const p of L) { zs += p[2]; nz++; }
        const zm = zs / nz; if (zm < D.C.dmin) return;
        const pxu = (T.k * D.C.F) / zm; let d = "";
        for (const L of segs) { if (L.some((p) => p[2] < D.C.dmin)) continue; d += polyD(L.map((p) => PJ(D.C, p)), false) + " "; }
        let dMin = 1e9; for (const L of segs) for (const p of L) if (p[2] < dMin) dMin = p[2];
        const part = { z: zm + (st.z || 0) * T.k, cmds: [], gk: D.C.yh + (D.C.F * D.C.Hc) / Math.max(D.C.dmin, dMin) }, behind = st.layer === "back" || (st.layer !== "front" && D.cabD != null && part.z > D.cabD + 25 * T.k);
        if (st.ink !== false) part.cmds.push({ d, fill: "none", stroke: INK, sw: Math.max(0.9, (st.w + (st.inkW ?? 1.5)) * pxu) });
        part.cmds.push({ d, fill: "none", stroke: st.col, sw: Math.max(0.5, st.w * pxu) });
        (behind ? D.back : D.front).push(part);
      }
      function setC(e, c) {
        e.setAttribute("d", c.d || ""); e.setAttribute("fill", c.fill || "none"); e.setAttribute("stroke", c.stroke || "none"); e.setAttribute("stroke-width", (c.sw || 0).toFixed(2));
        if (c.fo != null) e.setAttribute("fill-opacity", (+c.fo).toFixed(3)); else e.removeAttribute("fill-opacity");
        e.setAttribute("opacity", c.op == null ? "1" : (+c.op).toFixed(3));
      }
      function flush(pool, G, cmds) { let i = 0; for (const c of cmds) { let e = pool[i]; if (!e) { e = el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, G); pool.push(e); } setC(e, c); i++; } for (; i < pool.length; i++) if (pool[i].getAttribute("d")) pool[i].setAttribute("d", ""); }
      const sortZ = (parts) => parts.sort((a, b) => b.z - a.z).flatMap((p) => p.cmds);

      // ---------------- which objects: a rebuilt kind at motion ≥ 24 (cast or shot) or `mesh: true`
      const KIND = {};
      const kindOf = (o) => (o.type === "tractor" ? "tractor" : o.kind || "van");
      function eligible(o) {
        if (!o) return false;
        const k = kindOf(o);
        if (o.type === "vehicle" && KIND[k] && KIND[k].twoW) return true; // motion 27: the two-wheelers only exist in 3-D
        if (o.mesh === false) return false;
        if (o.type === "vehicle" ? !KIND[k] || k === "tractor" : o.type !== "tractor") return false;
        if (k === "box_truck" && (o.view === "rear" || o.split != null || o.spill)) return false; // the E036 tail-on box truck keeps its drawing
        if (o.flypath || o.thrust || o.retro || o.boost || o.fill || o.burst != null) return false; // E027 flight / flood keys
        if (k === "cattle_trailer" && o.tow) { const tug = objOf(o._stage, o.tow); if (!tug || tug === o || !eligible(tug)) return false; }
        if (o.mesh === true) return true;
        const S = o._stage, st = S && S.shot && S.shot.stage;
        if (KIND[k].minMotion > 24) return M30E(S); // motion 30: army_truck (a later pass's kind turns on only at its own level)
        return M24cast() || !!(st && st.motion >= 24);
      }
      // ---------------- path: a smooth curve through stage points, laid out on the ground in the camera's world (true arcs into depth)
      function crP(p0, p1, p2, p3, u) { // centripetal Catmull-Rom
        const tj = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]))), t1 = tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3), t = t1 + (t2 - t1) * u;
        const L = (a, b, ta, tb) => { const k = (t - ta) / (tb - ta || 1e-6); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
        const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3);
        return L(B1, B2, t1, t2);
      }
      function pathB(o) {
        if (o._pb24) return o._pb24;
        const C = camOf(o), pts = o.path.points.map(([x, y]) => toW(C, x, y)), n = pts.length, Pp = (i) => pts[Math.max(0, Math.min(n - 1, i))], Sx = [];
        for (let i = 0; i < n - 1; i++) { const a = Pp(i), b = Pp(i + 1), p0 = i === 0 ? [2 * a[0] - b[0], 2 * a[1] - b[1]] : Pp(i - 1), p3 = i === n - 2 ? [2 * b[0] - a[0], 2 * b[1] - a[1]] : Pp(i + 2); for (let k = 0; k < 20; k++) Sx.push(crP(p0, a, b, p3, k / 20)); }
        Sx.push(Pp(n - 1));
        const cum = [0]; for (let i = 1; i < Sx.length; i++) cum.push(cum[i - 1] + Math.hypot(Sx[i][0] - Sx[i - 1][0], Sx[i][1] - Sx[i - 1][1]));
        return hid(o, "_pb24", { Sx, cum, total: cum[cum.length - 1] || 1, C });
      }
      // `path: { points: [[x, y]…], at? (0), dur? (eased by `ease`, default inOut) | speed? (rig units / s, 200 ≈ 13 km/h) + ramp? (s, 0.8) }`
      // motion 30: `legs: [{ points, at?, dur? | speed?, ease?, back?: true }, …]` = several paths one after another (each from where the
      // last ended; it holds between legs) — a three-point turn: back up an arc (`back: true` = nose opposite the motion), stop, drive off
      const legAt = (o, t) => { let g = o.legs[0]; for (const q of o.legs) if (t >= (q.at ?? 0)) g = q; return g; };
      function pathXY(o, t) {
        let pa = o.path, B;
        if (o.legs && o.legs.length) { pa = legAt(o, t); if (!pa || !pa.points || pa.points.length < 2) return null; B = pa._pb24 || hid(pa, "_pb24", pathB({ path: pa, _c24: camOf(o) })); }
        else { if (!pa || !pa.points || pa.points.length < 2) return null; B = pathB(o); }
        const a = pa.at ?? 0;
        let L; if (pa.dur) L = B.total * (EASE[pa.ease || "inOut"] || EASE.inOut)(seg(t, a, a + pa.dur)); else { const v = pa.speed ?? 200, r = pa.ramp ?? 0.8, u = Math.max(0, t - a); L = Math.min(B.total, v * (u < r ? (u * u) / (2 * r) : u - r / 2)); }
        let lo = 0, hi = B.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B.cum[m] <= L) lo = m; else hi = m; }
        const k = (L - B.cum[lo]) / Math.max(1e-6, B.cum[hi] - B.cum[lo]), w = [lerp(B.Sx[lo][0], B.Sx[hi][0], k), lerp(B.Sx[lo][1], B.Sx[hi][1], k)];
        const C = B.C; return [960 + (C.F * w[0]) / w[1], C.yh + (C.F * C.Hc) / w[1]];
      }
      // the moves / path position without a kind's posAt (the combine's turn arcs read it)
      function rawAt(o, t) {
        if ((o.path && o.path.points) || (o.legs && o.legs.length)) { const p = pathXY(o, t); if (p) return p; }
        let x = o.x, y = o.y;
        for (const m of o.moves || []) { if (t < m.at) break; const u = EASE[m.ease || "inOut"](seg(t, m.at, m.at + (m.dur || 2))); x = lerp(x, m.to[0], u); y = lerp(y, m.to[1], u); if (u < 1) break; }
        return [x, y];
      }
      const groundAt = (o, t) => { const p = tractorAt(o, t), lift = o.jump || o.float ? car27Lift(o, t) : 0; return [p[0], p[1] + lift, lift]; };
      // ---------------- heading: explicit (steer: false / view / turn_rate / no motion) or the path tangent, smoothed (grid-integrated:
      // seek-safe, the same value whatever the frame order)
      const hasMotion = (o) => !!((o.moves && o.moves.length) || (o.path && o.path.points) || (o.legs && o.legs.length) || (o.type === "vehicle" && o.kind === "combine" && o.turns && o.turns.length));
      const explicitYaw = (o) => o.steer === false || (o.view && o.view !== "side" && o.steer !== true) || o.turn_rate != null || !hasMotion(o);
      function baseYaw(o, t) {
        const f = o._f0 ?? o.face ?? 1;
        let y = { front: 90, rear: -90, three_quarter: 32, rear_quarter: -32, side: 0 }[o.view] ?? 0;
        if (o.yaw != null) y += typeof o.yaw === "number" ? o.yaw : keyAt(o.yaw, t, 0);
        if (o.turn_rate != null) y += o.turn_rate * t + (o.turn_ph || 0);
        return f > 0 ? y : 180 - y;
      }
      const revAt = (o, t) => o.back === true || inRanges(o.reverse, t) || (!!o.legs && o.legs.some((g) => g && g.back && t >= (g.at ?? 0) - 0.05 && t <= (g.at ?? 0) + (g.dur ?? 3) + 0.05)); // motion 30: a leg with `back: true`
      function tline(o) {
        if (o._tl24) return o._tl24;
        const S = o._stage, C = camOf(o), K = KIND[kindOf(o)], Tend = Math.max(2, (S && S.shotDur) || 10) + 1.5, n = Math.ceil(Tend / DT) + 2;
        const X = [], Dp = [];
        for (let i = 0; i <= n + 3; i++) { const a = groundAt(o, i * DT), w = toW(C, a[0], a[1]); X.push(w[0]); Dp.push(w[1]); }
        const spd = [], hd = [];
        for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 3), b = i + 3, vx = (X[b] - X[a]) / ((b - a) * DT), vd = (Dp[b] - Dp[a]) / ((b - a) * DT); spd.push(Math.hypot(vx, vd)); hd.push(Math.atan2(-vd, vx) / D2R); }
        const vmin = 10, tau = o.steer_tau ?? 0.18, on = !explicitYaw(o);
        let y = baseYaw(o, 0);
        if (on) { for (let i = 0; i <= n; i++) if (spd[i] > vmin) { y = hd[i] + (revAt(o, i * DT) ? 180 : 0); break; } }
        const yaw = [], dist = [0];
        for (let i = 0; i <= n; i++) {
          if (on && spd[i] > vmin) y += wrap(hd[i] + (revAt(o, i * DT) ? 180 : 0) - y) * Math.min(1, DT / tau);
          yaw.push(y);
          if (i > 0) { const dx = X[i] - X[i - 1], dd = Dp[i] - Dp[i - 1], ds = Math.hypot(dx, dd), al = dx * Math.cos(y * D2R) - dd * Math.sin(y * D2R); dist.push(dist[i - 1] + (al >= 0 ? ds : -ds)); }
        }
        const v = [], wr = [], acc = [], steer = [], WB = K.wb || 150;
        for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 2), b = Math.min(n, i + 2); v.push((dist[b] - dist[a]) / ((b - a) * DT || 1)); wr.push((yaw[b] - yaw[a]) / ((b - a) * DT || 1)); }
        let st = 0;
        for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 3), b = Math.min(n, i + 3); acc.push((v[b] - v[a]) / ((b - a) * DT || 1)); const tgt = Math.abs(v[i]) > vmin ? clamp(Math.atan((WB * wr[i] * D2R) / v[i]) / D2R, -34, 34) : st; st += (tgt - st) * Math.min(1, DT / 0.12); steer.push(st); }
        return hid(o, "_tl24", { n, X, Dp, yaw, dist, v, wr, acc, steer });
      }
      const tlAt = (A, t) => { const u = clamp(t / DT, 0, A.length - 1), i = Math.min(A.length - 2, Math.floor(u)), k = u - i; return A.length < 2 ? A[0] || 0 : A[i] + (A[i + 1] - A[i]) * k; };
      // spins (cars), in-place turns (a combine `turns` entry that does not move it), the motion-13 `swing` (explicit headings only)
      function addYaw(o, t, steerOn) {
        const f = o._f0 ?? 1; let a = 0;
        for (const sp of o.spin || []) { const u = (EASE[sp.ease || "out"] || EASE.out)(clamp((t - (sp.at ?? 0)) / (sp.dur ?? 1.2), 0, 1)); a += f * (sp.dir ?? 1) * (sp.turns ?? 1) * 360 * u; }
        if (o.swing && !steerOn) { const W = o.swing, u = smooth(clamp((t - (W.at ?? 0)) / (W.dur ?? 0.9), 0, 1)); a += 180 * u; }
        if (o.type === "vehicle" && o.kind === "combine") for (const T of o.turns || []) { if (T._arc24 === undefined) turnGeo(o, T); if (T._arc24) continue; const u = smooth(clamp((t - (T.at ?? 0)) / (T.dur ?? 2.4), 0, 1)); a += (T.dir ?? 1) * 180 * u; }
        return a;
      }
      // the combine's headland turn as a real arc: the move onto the next row in the turn's time becomes a half circle bulging forward
      function turnGeo(o, T) {
        const C = camOf(o), a = T.at ?? 0, du = T.dur ?? 2.4, p0 = rawAt(o, a), p1 = rawAt(o, a + du), w0 = toW(C, p0[0], p0[1]), w1 = toW(C, p1[0], p1[1]);
        const pb = rawAt(o, a - 0.25), wb = toW(C, pb[0], pb[1]); let fx = w0[0] - wb[0], fd = w0[1] - wb[1]; const fl = Math.hypot(fx, fd);
        if (fl < 1) { const f = o._f0 ?? o.face ?? 1; fx = f; fd = 0; } else { fx /= fl; fd /= fl; }
        const dx = w1[0] - w0[0], dd = w1[1] - w0[1], dl = Math.hypot(dx, dd);
        hid(T, "_arc24", dl > 30 ? { w0, w1, f: [fx, fd], r: dl / 2, a, du } : null);
      }
      function turnArc(o, t, r) {
        for (const T of o.turns || []) {
          if (T._arc24 === undefined) turnGeo(o, T); const A = T._arc24; if (!A || t <= A.a || t >= A.a + A.du) continue;
          const u = (t - A.a) / A.du, C = camOf(o), k = (1 - Math.cos(Math.PI * u)) / 2, b = Math.sin(Math.PI * u) * A.r;
          const wx = A.w0[0] + (A.w1[0] - A.w0[0]) * k + A.f[0] * b, wd = A.w0[1] + (A.w1[1] - A.w0[1]) * k + A.f[1] * b;
          return [960 + (C.F * wx) / wd, C.yh + (C.F * C.Hc) / wd];
        }
        return r;
      }
      // ---------------- the pose at t (cached for the last t): camera, size, centre, heading, pitch / roll / steer, the body transform
      // `cruise: units/s | [[t, units/s]]` (200 ≈ 13 km/h; + = forward): distance rolled by t (1/60 s steps) and the speed at t
      function cruise37(o, t) { const c = o.cruise; if (typeof c === "number") return { d: c * t, v: c }; let d = 0; const n = Math.max(0, Math.floor(t * 60)); for (let i = 0; i < n; i++) d += keyAt(c, (i + 0.5) / 60, 0) / 60; const v = keyAt(c, t, 0); return { d: d + v * (t - n / 60), v }; }
      function pose(o, t) {
        const pz = o._pz24; if (pz && pz.t === t) return pz.P;
        const S = o._stage, K = KIND[kindOf(o)], C = camOf(o);
        let P;
        if (K.towed && o.tow) P = poseTowed(o, t, S, K, C);
        if (!P) {
          const g = groundAt(o, t), w = toW(C, g[0], g[1]), sCam = C.F / w[1], sReq = o.s || scaleAt(S.plate, g[1], M13() ? g[0] : undefined), kS = sReq / sCam;
          const steerOn = !explicitYaw(o), TL = tline(o);
          let psi = steerOn ? tlAt(TL.yaw, t) : baseYaw(o, t);
          if (steerOn && o.yaw != null) psi += (o._f0 ?? 1) * (typeof o.yaw === "number" ? o.yaw : keyAt(o.yaw, t, 0));
          psi += addYaw(o, t, steerOn);
          const v = steerOn ? tlAt(TL.v, t) : 0, acc = steerOn ? tlAt(TL.acc, t) : 0, wr = steerOn ? tlAt(TL.wr, t) : 0;
          let pitch = o.pitch === false ? 0 : clamp(acc * 0.0055, -2.4, 2.4) * (o.pitch_k ?? 1);
          pitch -= keyAt(o.tilt, t, 0);
          const M = VEH[o.kind]; if (o.type === "vehicle" && M && M.rock && !M.e27) pitch -= M.rock(o, t);
          for (const b of o.bump || []) { const u = t - b; if (u > 0 && u < 1) pitch += 1.8 * Math.exp(-u * 6) * Math.sin(u * 18); }
          for (const J of o.jump || []) { const u = (t - (J.at ?? 0)) / (J.dur ?? 1); if (u >= 0 && u <= 1) { const pr = J.pitch || [-8, 4]; pitch -= lerp(pr[0], pr[1], u); } }
          const roll = o.roll === false ? 0 : clamp(-v * wr * D2R * 0.0045, -3.2, 3.2) * (o.roll_k ?? 1);
          const steer = steerOn ? tlAt(TL.steer, t) : 0;
          const cz = o.cruise != null ? cruise37(o, t) : null; // in-car scenes (2026-11-23): `cruise` = wheels roll at a speed while the car holds its place (a tracking shot over plate_scroll)
          P = { C, kS, c: [w[0], g[2] / sCam, w[1] + K.halfW * kS], psi, pitch, roll, steer, dist: (steerOn ? tlAt(TL.dist, t) : 0) + (cz ? cz.d : 0), v: v + (cz ? cz.v : 0), acc, wr, ground: g };
          if (K.twoW) tw27Dyn(o, t, P, K); // motion 27: lean into the turn, stand, wheelie / stoppie, skid, crash
          if (K.dyn) K.dyn(o, t, P, K); // opt-in kind dynamics (H2-E042)
          if (o.plunge_off && V24.plungeDyn) V24.plungeDyn(o, t, P, K); // opt-in 3-D bridge plunge (H2-E042 pass B)
        }
        finish(o, t, P, K, S);
        hid(o, "_pz24", { t, P });
        return P;
      }
      function finish(o, t, P, K, S) {
        const ps = P.psi * D2R, cy = Math.cos(ps), sy = Math.sin(ps), fwd = [cy, 0, -sy], rgt = [-sy, 0, -cy];
        const Ry = [fwd[0], 0, rgt[0], 0, 1, 0, fwd[2], 0, rgt[2]], Mb = MM(RXl(P.roll * D2R), RZl(P.pitch * D2R));
        const pvv = P.pv || (o.pivot ? [o.pivot[0], -o.pivot[1], 0] : K.pivot || [0, 0, 0]);
        const run = inRanges(o.run, t), vib = run ? Math.sin(t * 80) * 0.8 * (K.vib ?? 1) : 0, sink = o.sink ? clamp(keyAt(o.sink, t, 0), 0, 1) * (K.sinkDepth ?? 18) : 0;
        const c = [P.c[0], P.c[1] + (vib - sink) * P.kS, P.c[2]];
        const R = MM(Ry, Mb), Rk = R.map((x) => x * P.kS), tt = v3.add(c, v3.mul(MV(Ry, v3.sub(pvv, MV(Mb, pvv))), P.kS));
        P.T = { R: Rk, t: tt, k: P.kS }; P.fwd = fwd; P.rgt = rgt; P.run = run; P.cc = c;
        const C = P.C, p0 = PJ(C, P.c), p1 = PJ(C, v3.add(P.c, v3.mul(fwd, 60 * P.kS))), dx = p1[0] - p0[0], dl = Math.hypot(dx, p1[1] - p0[1]) || 1;
        P.fwdS = dx / dl; P.face = Math.abs(dx) > 1e-6 ? Math.sign(dx) : cy >= 0 ? 1 : -1; P.toCam = fwd[2] < 0;
        const [xr, xf, zl, zr] = K.foot; let zy = -1e9;
        for (const [x, z] of K.footPts || [[xr, zl], [xr, zr], [xf, zl], [xf, zr]]) { const q = PJ(C, [P.c[0] + P.kS * (x * fwd[0] + z * rgt[0]), 0, P.c[2] + P.kS * (x * fwd[2] + z * rgt[2])]); if (q[1] > zy) zy = q[1]; }
        P.z = o.z ?? zy; P.px = PJ(C, P.c); P.s = (P.kS * C.F) / Math.max(C.dmin, P.c[2]);
        // the screen point of a local point (seats, points, contacts) and of a ground point under the body
        P.spt = (q) => PJ(C, TPt(P.T, q));
        P.gpt = (x, z) => PJ(C, [P.c[0] + P.kS * (x * fwd[0] + z * rgt[0]), 0, P.c[2] + P.kS * (x * fwd[2] + z * rgt[2])]);
        o._z = P.z; if (!o._noFace24) o.face = P.face;
      }
      // a towed trailer: its coupler rides the tug's hitch, its axle follows the drawbar's track (a tractrix, grid-integrated)
      function poseTowed(o, t, S, K, C) {
        const tug = objOf(S, o.tow); if (!tug || !tug._v24) return null;
        const TK = KIND[kindOf(tug)], hl = TK.hitch || [-(TK.foot[1] - TK.foot[0]) / 2, 20, 0];
        if (!o._tw24) {
          const Tend = Math.max(2, (S && S.shotDur) || 10) + 1.5, n = Math.ceil(Tend / DT) + 2, A = [], Hh = [], yaw = [], dist = [0];
          let kS = 1;
          for (let i = 0; i <= n; i++) {
            const PT = pose(tug, i * DT), h = TPt(PT.T, hl); kS = PT.kS; const arm = (K.coupler[0] - K.axle) * kS;
            let a; if (!i) a = [h[0] - PT.fwd[0] * arm, h[2] - PT.fwd[2] * arm]; else { const p = A[i - 1], dx = h[0] - p[0], dd = h[2] - p[1], L = Math.hypot(dx, dd) || 1; a = [h[0] - (dx / L) * arm, h[2] - (dd / L) * arm]; }
            A.push(a); Hh.push([h[0], h[1], h[2]]); yaw.push(Math.atan2(-(h[2] - a[1]), h[0] - a[0]) / D2R);
            if (i) { const ds = Math.hypot(a[0] - A[i - 1][0], a[1] - A[i - 1][1]), al = (a[0] - A[i - 1][0]) * Math.cos(yaw[i] * D2R) - (a[1] - A[i - 1][1]) * Math.sin(yaw[i] * D2R); dist.push(dist[i - 1] + (al >= 0 ? ds : -ds)); }
          }
          for (let i = 1; i < yaw.length; i++) yaw[i] = yaw[i - 1] + wrap(yaw[i] - yaw[i - 1]);
          hid(o, "_tw24", { A, yaw, dist, kS });
        }
        const W = o._tw24, PT = pose(tug, t), kS = PT.kS, u = clamp(t / DT, 0, W.A.length - 1), i = Math.min(W.A.length - 2, Math.floor(u)), k = u - i;
        const a = [lerp(W.A[i][0], W.A[i + 1][0], k), lerp(W.A[i][1], W.A[i + 1][1], k)], psi = lerp(W.yaw[i], W.yaw[i + 1], k), ps = psi * D2R;
        const wr = (W.yaw[Math.min(W.yaw.length - 1, i + 2)] - W.yaw[Math.max(0, i - 2)]) / (4 * DT), v = PT.v;
        const ax = K.axle * kS, c = [a[0] - Math.cos(ps) * ax, 0, a[1] + Math.sin(ps) * ax];
        const hp = TPt(PT.T, hl), hgt = Math.max(0, hp[1] / kS - K.coupler[1]);
        return { C: PT.C, kS, c, psi, pitch: clamp(Math.atan2(hgt * 0.6, K.coupler[0] - K.axle) / D2R, -3, 3), roll: clamp(-v * wr * D2R * 0.003, -2, 2), steer: 0, dist: tlAt(W.dist, t), v, acc: 0, ground: null };
      }

      // ---------------- lamps: roles → fill + halo
      function lampState(o, t, P) {
        const lit = inRanges(o.lights, t), dead = o.wreck === true || (typeof o.wreck === "number" && t >= o.wreck), hz = inRanges(o.hazard, t), hzOn = hz && (t * 2.2) % 1 < 0.5;
        const brake = inRanges(o.brake, t) || (P.acc < -70 && Math.abs(P.v) > 12), rev = revAt(o, t) && (P.run || Math.abs(P.v) > 5), bc = inRanges(o.beacon, t), run = P.run;
        const L = {
          head: dead ? { fill: "#80868c" } : lit ? { fill: "#fffbe2", halo: 0.55, col: "#fff2b0", a: 0.38 } : { fill: "#d9dee2" },
          tail: brake ? { fill: "#ff5a4a", halo: 0.9, col: "#ff4a3a", a: 0.5 } : lit || run ? { fill: "#e0453a", halo: lit ? 0.55 : 0, col: "#ff4a3a", a: 0.3 } : { fill: "#9a2a22" },
          ind: hzOn ? { fill: "#ffd25a", halo: 0.8, col: "#ffb12a", a: 0.55 } : { fill: "#c98a2e" },
          rev: rev ? { fill: "#ffffff", halo: 0.6, col: "#ffffff", a: 0.45 } : { fill: "#d4d6d8" },
          beacon: bc && Math.sin(t * 12) > 0 ? { fill: "#ffb12a", halo: 1.6, col: "#ffb12a", a: 0.5 } : { fill: "#b8742a" },
          blue: bc && Math.sin(t * 12) > 0 ? { fill: "#8fd0ff", halo: 1.6, col: "#5aa8ff", a: 0.5 } : { fill: "#2f5fb0" },
          red: bc && Math.sin(t * 12) <= 0 ? { fill: "#ff8a7a", halo: 1.6, col: "#ff3b2f", a: 0.5 } : { fill: "#9a2a22" },
          work: lit ? { fill: "#fffbe6", halo: 0.8, col: "#fff4c4", a: 0.4 } : { fill: "#cfd3d6" },
        };
        return (r) => L[r] || null;
      }
      // ---------------- wheels: a rounded tyre, a rim on the outer face, spokes / nuts and tread blocks turning with the distance rolled
      function addWheel(D, P, w, o, dz = 0) {
        const st = w.steer ? (w.steer < 0 ? -P.steer : P.steer) : 0, z = w.z + dz;
        const Tw = w.headX != null ? TT2(P.T, TT2(Tpiv(RYl(-st * 1.15 * D2R), [w.headX, 0, 0]), Tl([w.x, w.r - (w.sag || 0), z]))) : TT2(P.T, Tl([w.x, w.r - (w.sag || 0), z], st ? RYl(-st * D2R) : I3));
        const side = Math.sign(z) || 1, zo = side * w.w * 0.5, ang = -P.dist / w.r, dec = [];
        const disc = (rr, zz, n) => circ(n, (a) => [rr * Math.cos(a), rr * Math.sin(a), zz]);
        dec.push({ p: disc(w.r * 0.9, zo * 1.01, 18), n: [0, 0, side], fill: "none", stroke: "#3e4246", sw: 0.7 });
        dec.push({ p: disc(w.r * (w.rimK ?? 0.6), zo * 1.02, 16), n: [0, 0, side], fill: w.rim, stroke: INK, sw: 0.9 });
        const ns = w.spokes ?? 5;
        for (let k = 0; k < ns; k++) { const a = ang + (k / ns) * 2 * Math.PI, r0 = w.r * 0.19, r2 = w.r * (w.rimK ?? 0.6) * 0.88; dec.push({ p: [[r0 * Math.cos(a), r0 * Math.sin(a), zo * 1.03], [r2 * Math.cos(a), r2 * Math.sin(a), zo * 1.03]], n: [0, 0, side], open: true, stroke: shadeHex(w.rim, 0.5), sw: w.r * 0.06, min: 0.5 }); }
        dec.push({ p: disc(w.r * 0.17, zo * 1.04, 10), n: [0, 0, side], fill: "#5a5e63", stroke: INK, sw: 0.6 });
        const nT = w.lug ? 16 : 20;
        for (let k = 0; k < nT; k++) {
          const a = ang + (k / nT) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
          if (w.lug) { const r2 = w.r * 1.03, a2 = a + (0.5 * w.w) / w.r; dec.push({ p: [[r2 * c, r2 * s, -w.w * 0.46], [r2 * Math.cos(a2), r2 * Math.sin(a2), 0], [r2 * c, r2 * s, w.w * 0.46]], n: [c, s, 0], open: true, stroke: "#141516", sw: w.r * 0.085, min: 0.8 }); }
          else { const r2 = w.r * 1.004; dec.push({ p: [[r2 * c, r2 * s, -w.w * 0.36], [r2 * c, r2 * s, w.w * 0.36]], n: [c, s, 0], open: true, stroke: "#4a4d51", sw: 0.9, min: 0.4 }); }
        }
        addPart(D, w.M, Tw, w.mat, dec);
      }
      function wheelSet(list, tyreCol, rim) { return list.map((w) => ({ ...w, M: tyre(w.r, w.w), mat: { fill: tyreCol, smooth: true, lw: 1.8 }, rim: w.rim || rim })); }
      // ---------------- make / draw
      function make24(g, o, id) {
        const K = KIND[kindOf(o)];
        if (K.twoW) for (const k of ["run", "lights", "beacon", "hazard"]) if (o[k] === true) o[k] = [[-1, 1e9]]; // motion 27: `run: true` = the whole shot
        hid(o, "_v24", true); hid(o, "_f0", o.face || 1);
        let host = g; const cid = String(id || "v").replace(/[^a-zA-Z0-9_-]/g, "") + "m24w";
        if (o.water != null) { const d = el("defs", {}, g), cp = el("clipPath", { id: cid }, d); el("rect", { x: -20000, y: -20000, width: 40000, height: 20000 + o.water }, cp); host = el("g", { "clip-path": `url(#${cid})` }, g); }
        const E = { v24: true, g, back: el("g", o.water != null ? { "clip-path": `url(#${cid})` } : {}, null), K };
        E.GF = el("g", {}, host); E.GX = el("g", {}, host); E.GB = el("g", {}, E.back);
        E.pF = []; E.pX = []; E.pB = [];
        E.m = K.build(o);
        return E;
      }
      function draw24(E, o, t, on, S) {
        S = S || o._stage;
        if (!on || !S) { E.g.setAttribute("opacity", 0); E.back.setAttribute("opacity", 0); for (const L of Object.values(E.xl || {})) L.g.setAttribute("opacity", 0); return; }
        E.g.setAttribute("opacity", 1); E.back.setAttribute("opacity", 1); for (const L of Object.values(E.xl || {})) L.g.setAttribute("opacity", 1);
        const P = pose(o, t), K = E.K, D = { C: P.C, cam: [0, P.C.Hc, 0], front: [], back: [], fx: [], bg: [], lamp: lampState(o, t, P), cabD: K.cabin ? TPt(P.T, K.cabin)[2] : null };
        // the ground shadow (stays on the ground when the body jumps; suppressed when plunging off a bridge deck)
        if (!P._noGround) {
          const [xr, xf, zl, zr] = K.foot, sh = [[xf + 4, zr + 4], [xf + 4, zl - 4], [xr - 4, zl - 4], [xr - 4, zr + 4]].map(([x, z]) => P.gpt(x, z));
          const lift = P.ground ? Math.max(0, P.ground[2]) : 0;
          if (typeof M30E === "function" && M30E(S)) { // motion 30 (2026-11-22, H2-E018): a soft shadow, not a hard grey slab — a darker core inside the wheels + a faint wider falloff
            const insX = (xf - xr) * 0.06, insZ = (zr - zl) * 0.14, core = [[xf - insX, zr - insZ], [xf - insX, zl + insZ], [xr + insX, zl + insZ], [xr + insX, zr - insZ]].map(([x, z]) => P.gpt(x, z));
            const k = clamp(1 - lift / 300, 0.25, 1);
            D.bg.push({ d: polyD(sh), fill: "#000", op: 0.07 * k, stroke: "none", sw: 0 });
            D.bg.push({ d: polyD(core), fill: "#000", op: 0.13 * k, stroke: "none", sw: 0 });
          } else D.bg.push({ d: polyD(sh), fill: "#000", op: 0.2 * clamp(1 - lift / 300, 0.25, 1), stroke: "none", sw: 0 });
          if (K.beam && inRanges(o.lights, t) && o.beam !== false && !(o.wreck === true || (typeof o.wreck === "number" && t >= o.wreck))) { const b = K.beam, q = [[b[0], b[1] * 0.7], [b[0], -b[1] * 0.7], [b[0] + 320, -b[1] * 1.6], [b[0] + 320, b[1] * 1.6]].map(([x, z]) => P.gpt(x, z)); D.bg.push({ d: polyD(q), fill: "#fff2b0", op: 0.14, stroke: "none", sw: 0 }); }
        }
        const m = E.m;
        for (const pt of m.parts) { if (pt.when && !pt.when(o, t, P)) continue; const T = pt.T ? TT2(P.T, pt.T(o, t, P)) : P.T; addPart(D, pt.M, T, pt.mat, typeof pt.dec === "function" ? pt.dec(o, t, P) : pt.dec); }
        for (const L of m.lines || []) { if (L.when && !L.when(o, t, P)) continue; const T = L.T ? TT2(P.T, L.T(o, t, P)) : P.T; addLines(D, T, typeof L.pts === "function" ? L.pts(o, t, P) : L.pts, L.st); }
        for (const w of m.wheels) { addWheel(D, P, w, o); if (w.dual) addWheel(D, P, w, o, (Math.sign(w.z) || 1) * w.w * 1.08); }
        if (m.extra) m.extra(E, o, t, P, D, S);
        // engine exhaust
        if (K.exhaust && P.run && !m.ownExhaust) { const ex = K.exhaust, base = TPt(P.T, ex.p), up = 26 * P.kS, back = v3.mul(P.fwd, -(ex.back ?? 20) * P.kS);
          for (let k = 0; k < 5; k++) { const age = (t * 1.4 + k / 5) % 1, w = v3.add(base, v3.add(v3.mul([0, 1, 0], age * up * (ex.up ?? 1)), v3.mul(back, age))), q = PJ(P.C, w), pxu = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]);
            (w[2] > P.c[2] ? D.bg : D.fx).push({ d: circD(q, (3 + age * 9) * pxu * (ex.size ?? 1)), fill: ex.col || "#6a6a6e", op: 0.55 * (1 - age), stroke: "none", sw: 0 }); } }
        // smoke from a wreck (under the bonnet)
        if (o.smoke && K.smokeAt) { const on2 = o.smoke === true || inRanges(o.smoke, t); if (on2) { const base = TPt(P.T, K.smokeAt); for (let k = 0; k < 8; k++) { const age = (t * 0.55 + k / 8) % 1, w = v3.add(base, [(o.wind ?? -16) * age * 2 * P.kS, age * 120 * P.kS, 0]), q = PJ(P.C, w), pxu = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]); D.fx.push({ d: circD(q, (6 + age * 26) * pxu), fill: "#4a4d50", op: 0.55 * (1 - age), stroke: "none", sw: 0 }); } } }
        // plate occluders (fg cut-outs) by real depth: a part whose own ground footprint is farther than an occluder's foot line is drawn
        // in an extra group sorted just behind that occluder (never a far part over a near wall); the riders follow the same rule
        const occ = (S.fg || []).map((f, k) => ({ z: f.z, k })).filter((f) => Number.isFinite(f.z)), xb = {};
        const route = (list, zL, tag, dz) => list.filter((p) => { let best = null; for (const f of occ) if (f.z > p.gk && f.z < zL && (!best || f.z < best.z)) best = f; if (!best) return true; (xb[tag + best.k] ||= { z: best.z - dz, parts: [] }).parts.push(p); return false; });
        const frontK = occ.length ? route(D.front, P.z, "f", 0.01) : D.front, backK = occ.length ? route(D.back, P.z - 2, "b", 0.02) : D.back;
        flush(E.pB, E.GB, D.bg.concat(sortZ(backK)));
        flush(E.pF, E.GF, sortZ(frontK));
        flush(E.pX, E.GX, D.fx);
        E.layers = [];
        for (const key of new Set([...Object.keys(E.xl || {}), ...Object.keys(xb)])) {
          const L = (E.xl ||= {})[key] || (E.xl[key] = { g: el("g", o.water != null ? { "clip-path": E.back.getAttribute("clip-path") } : {}, null), pool: [] });
          flush(L.pool, L.g, xb[key] ? sortZ(xb[key].parts) : []); if (xb[key]) E.layers.push({ g: L.g, z: xb[key].z });
        }
      }
      // ---------------- riders: the seat in 3-D (place, size by depth, facing on screen), front / back figures when head-on / tail-on
      function viewPose(P, sk) {
        const view = P.toCam ? "front" : "back", drv = sk === "driver";
        return { view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: drv ? [{ ik: [-12, -40] }, { ik: [12, -40] }] : [{ ik: [-9, -18] }, { ik: [9, -18] }] };
      }
      function rider(o, sk, A, cur, t, S) {
        const K = KIND[kindOf(o)]; if (!K) return;
        if (K.twoW) return tw27Rider(o, sk, A, cur, t, S, pose(o, t), K); // motion 27
        const P = pose(o, t), seats = K.seatsOf ? K.seatsOf(o) : K.seats, st = seats[sk] || seats.driver || [0, 30, 0], front = (K.front || []).includes(sk);
        const q = [st[0] + (A.seatDx || 0), st[1] - (A.seatDy || 0), st[2] + (A.seatDz || 0)], w = TPt(P.T, q), sp = PJ(P.C, w);
        cur.x = sp[0]; cur.y = sp[1]; cur.rideS = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]); cur.face = A.rideFace ? P.face * A.rideFace : P.face;
        cur.rideRot = -P.face * P.pitch * Math.abs(P.fwdS);
        const posed = !!A.do && A.do.some((s) => s.pose && s.t <= t);
        if (!posed) { cur.pose = (K.seatPose && K.seatPose[sk]) || (front ? "stand" : "sit_chair"); if (!front && Math.abs(P.fwdS) < 0.45 && A.riderView !== false) cur.pose = viewPose(P, sk); }
        const near = clamp((P.c[2] - w[2]) / Math.max(1, K.halfW * P.kS), -1, 1);
        cur.z = front ? P.z + 1 : P.z - 1.5 + 0.4 * near;
        { const gk = P.C.yh + (P.C.F * P.C.Hc) / Math.max(P.C.dmin, w[2]); let best = null; for (const f of S.fg || []) if (Number.isFinite(f.z) && f.z > gk && f.z < cur.z && (!best || f.z < best)) best = f.z; if (best != null) cur.z = best - 0.015; } // behind a plate occluder its seat is behind
      }
      function point24(o, name, t, S) { const K = KIND[kindOf(o)], q = K && K.points && K.points[name]; if (!q) return null; const P = pose(o, t ?? 0), loc = typeof q === "function" ? q(o) : q; return P.spt(loc); }

      // ================================================================ kinds
      // a bumper's sort bias: in front of the wheels / body when its outer face looks at the camera, behind the body when seen from the far end
      const faceZ = (n, c) => (T, D) => (v3.dot(MV(T.R, n), v3.sub(D.cam, TPt(T, c))) > 0 ? -24 : 24);
      const shift = (M, d) => mkM(M.v.map((p) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]]), M.f, M.fk);
      // a decal-only part sorted at a reference point (wheel arches: just behind their wheel)
      function addFlat(D, T, decs, ref, bias) { const r = TPt(T, ref), pxu = (T.k * D.C.F) / Math.max(D.C.dmin, r[2]), part = { z: r[2] + (bias || 0) * T.k, cmds: [], gk: D.C.yh + (D.C.F * D.C.Hc) / Math.max(D.C.dmin, r[2]) }; for (const dc of decs) addDecal(D, T, dc, part, pxu); if (part.cmds.length) D.front.push(part); }
      const archPts = (wx, r, R, clr, z) => { const a0 = Math.asin(clamp((clr - r) / R, -0.99, 0.99)), pts = []; for (let i = 0; i <= 12; i++) { const a = a0 + ((Math.PI - 2 * a0) * i) / 12; pts.push([wx + R * Math.cos(a), r + R * Math.sin(a), z]); } return pts; };
      function doorD(d, t) {
        if (d == null) return 0; if (typeof d === "number") return clamp(d, 0, 1); if (Array.isArray(d)) return clamp(keyAt(d, t, 0), 0, 1);
        const a = d.at ?? 0, du = d.dur ?? 0.45, op = d.open ?? 1; let v = op * (EASE.out(clamp((t - a) / du, 0, 1)));
        if (d.close != null) v *= 1 - EASE.in(clamp((t - d.close) / du, 0, 1));
        return v;
      }
      const doorV = (o, t) => doorD(o.door, t);
      const sideOfD = (o, d) => { const s = d && typeof d === "object" && !Array.isArray(d) ? d.side : null; const near = (o._f0 ?? o.face ?? 1) > 0 ? 1 : -1; return s === "right" ? 1 : s === "left" ? -1 : s === "far" ? -near : near; };
      const doorSide = (o) => sideOfD(o, o.door);
      // kit gap 2026-11-23 (van doors): `door` + `doors: [ … ]` entries with `part` "cab" (default) | "side" (sliding cargo door) | "rear" (two leaves)
      const doorsOf = (o, part) => [o.door, ...(Array.isArray(o.doors) ? o.doors : [])].filter((d) => d != null && ((d && typeof d === "object" && !Array.isArray(d) && d.part) || "cab") === part);
      const doorVP = (o, t, part) => { let v = 0; for (const d of doorsOf(o, part)) v = Math.max(v, doorD(d, t)); return v; };
      const doorSideP = (o, part) => { const d = doorsOf(o, part)[0]; return sideOfD(o, d); };
      const PLASTIC = "#2e3236", CHROME = "#c9ced3", TYRE = "#2a2c2e", INT = "#2c3035";
      // a cabin interior: front seats (+ a rear bench), the dashboard, the steering wheel (left-hand drive unless `rhd: true`)
      function interior(o, parts, lines, I) {
        const side = o.rhd ? 1 : -1, seatC = I.seat || "#3a3f45", m = { fill: seatC, layer: "back", ink: false, seam: 0.4 };
        for (const zs of I.rows) {
          for (const z of [-I.sz, I.sz]) { parts.push({ M: plateXY([zs.x + 4, I.y0], [zs.x - 6, I.y0 + I.h], 8, z - I.sw / 2, z + I.sw / 2), mat: m }); parts.push({ M: box(zs.x - 12, zs.x - 2, I.y0 + I.h - 2, I.y0 + I.h + 9, z - 7, z + 7), mat: m }); if (!zs.bench) parts.push({ M: box(zs.x + 2, zs.x + 26, I.y0 - 6, I.y0, z - I.sw / 2, z + I.sw / 2), mat: m }); }
          if (zs.bench) parts.push({ M: box(zs.x + 2, zs.x + 24, I.y0 - 6, I.y0, -I.sz - I.sw / 2, I.sz + I.sw / 2), mat: m });
        }
        parts.push({ M: box(I.dx0, I.dx1, I.dy - 12, I.dy, -I.dz, I.dz), mat: { fill: "#25282c", layer: "back", ink: false } });
        const c = [I.dx0 - 4, I.dy + 2, side * I.sz], a = [0, 0, 1], b = [-0.4, 0.92, 0];
        lines.push({ pts: [circ(14, (q) => v3.add(c, v3.add(v3.mul(a, 8 * Math.cos(q)), v3.mul(b, 8 * Math.sin(q))))).concat([v3.add(c, v3.mul(a, 8))]), [c, v3.add(c, [8, -8, 0])]], st: { col: "#1d2024", w: 2, ink: false, layer: "back" } });
      }
      // ---------------- sedan family: car, police_car, saloon (nose · open cabin tub · tail · glass house with pillars)
      function sedan(o, Q) {
        const col = o.color || Q.color, W2 = Q.W / 2, parts = [], lines = [], roofC = o.roof || (Q.roofC || col), trim = Q.trim || PLASTIC;
        const nA = ring8(Q.xw, Q.xf, -W2, W2, Q.clr, Q.cf, 0), nB = ring8(Q.xw, Q.xf - 1, -W2, W2, Q.fas, Q.cf, 0), nC = ring8(Q.xw, Q.xf - Q.hoodIn, -W2 + 2, W2 - 2, Q.belt, Q.cf + 3, 0);
        const tA = ring8(Q.xr2, Q.xw, -W2, W2, Q.clr), tB = ring8(Q.xr2, Q.xw, -W2, W2, Q.belt);
        const bA = ring8(Q.xb, Q.xr2, -W2, W2, Q.clr, 0, Q.cr), bB = ring8(Q.xb + 1, Q.xr2, -W2, W2, Q.fas + 2, 0, Q.cr), bC = ring8(Q.xb + Q.bootIn, Q.xr2, -W2 + 2, W2 - 2, Q.boot, 0, Q.cr + 3);
        const gA = ring8(Q.xr2, Q.xw, -W2 + 1, W2 - 1, Q.belt, Q.gc, Q.gc), gB = ring8(Q.rr, Q.rf, -Q.rz, Q.rz, Q.roof, Q.gc * 0.6, Q.gc * 0.6);
        const body = { fill: col };
        const vF = (y, y0, y1) => clamp((y - y0) / (y1 - y0), 0, 1);
        // lamps / grille / plate on the nose; tail lamps on the tail
        const noseDec = [
          { p: quadOn(nA, nB, 0, 0.02, 0.27, 0.5, 0.95), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
          { p: quadOn(nA, nB, 0, 0.73, 0.98, 0.5, 0.95), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
          { p: quadOn(nA, nB, 1, 0.05, 0.75, 0.55, 0.92), n: [0.7, 0, -0.7], role: "head", halo: 0, stroke: INK, sw: 0.6 },
          { p: quadOn(nA, nB, 7, 0.25, 0.95, 0.55, 0.92), n: [0.7, 0, 0.7], role: "head", halo: 0, stroke: INK, sw: 0.6 },
          { p: quadOn(nA, nB, 1, 0.2, 0.8, 0.22, 0.42), n: [0.7, 0, -0.7], role: "ind", halo: 7, stroke: INK, sw: 0.5 },
          { p: quadOn(nA, nB, 7, 0.2, 0.8, 0.22, 0.42), n: [0.7, 0, 0.7], role: "ind", halo: 7, stroke: INK, sw: 0.5 },
          { p: quadOn(nA, nB, 0, 0.31, 0.69, 0.42, 0.92), n: [1, 0, 0], fill: "#1d2124", stroke: INK, sw: 0.7 },
          ...[0.58, 0.72, 0.86].map((v) => ({ p: [onBand(nA, nB, 0, 0.32, v), onBand(nA, nB, 0, 0.68, v)], n: [1, 0, 0], open: true, stroke: "#4a5056", sw: 0.8 })),
          { p: [onBand(nB, nC, 0, 0.18, 0.98), onBand(nB, nC, 0, 0.82, 0.98)], n: [0.5, 1, 0], open: true, stroke: shadeHex(col, 0.6), sw: 0.6 },
        ];
        for (const [i, s] of [[2, -1], [6, 1]]) noseDec.push({ p: [onBand(nB, nC, i, 0.05, 0.5), onBand(nB, nC, i, 0.95, 0.5)], n: [0, 0.4, s], open: true, stroke: shadeHex(col, 0.62), sw: 0.6 });
        const tailDec = [
          { p: quadOn(bA, bB, 4, 0.0, 0.26, 0.55, 0.95), n: [-1, 0, 0], role: "tail", halo: 11, stroke: INK, sw: 0.7 },
          { p: quadOn(bA, bB, 4, 0.74, 1.0, 0.55, 0.95), n: [-1, 0, 0], role: "tail", halo: 11, stroke: INK, sw: 0.7 },
          { p: quadOn(bA, bB, 3, 0.1, 1, 0.55, 0.95), n: [-0.7, 0, -0.7], role: "tail", halo: 0, stroke: INK, sw: 0.6 },
          { p: quadOn(bA, bB, 5, 0, 0.9, 0.55, 0.95), n: [-0.7, 0, 0.7], role: "tail", halo: 0, stroke: INK, sw: 0.6 },
          { p: quadOn(bA, bB, 4, 0.27, 0.34, 0.62, 0.88), n: [-1, 0, 0], role: "rev", halo: 6, stroke: INK, sw: 0.5 },
          { p: quadOn(bA, bB, 4, 0.66, 0.73, 0.62, 0.88), n: [-1, 0, 0], role: "ind", halo: 6, stroke: INK, sw: 0.5 },
          { p: [onBand(bB, bC, 4, 0.1, 0.95), onBand(bB, bC, 4, 0.9, 0.95)], n: [-0.4, 1, 0], open: true, stroke: shadeHex(col, 0.62), sw: 0.6 },
        ];
        if (Q.band) for (const [ring, i, s] of [[[nA, nB], 2, -1], [[nA, nB], 6, 1], [[bA, bB], 2, -1], [[bA, bB], 6, 1]]) { const v0 = vF(Q.band[0], Q.clr, Q.fas), v1 = vF(Q.band[1], Q.clr, Q.fas); (ring[0] === nA ? noseDec : tailDec).push({ p: quadOn(ring[0], ring[1], i, 0, 1, v0, v1), n: [0, 0, s], fill: Q.bandC, stroke: INK, sw: 0.4 }); }
        // the cabin tub: door seams, handles, sills, the open door's dark aperture
        const uT = (x, i) => (i === 2 ? (tA[2][0] - x) / (tA[2][0] - tA[3][0]) : (x - tA[6][0]) / (tA[7][0] - tA[6][0]));
        const tubDec0 = [];
        for (const [i, s] of [[2, -1], [6, 1]]) {
          for (const x of [Q.xB, Q.xr2 + 6]) tubDec0.push({ p: [onBand(tA, tB, i, uT(x, i), 0.1), onBand(tA, tB, i, uT(x, i), 0.99)], n: [0, 0, s], open: true, stroke: shadeHex(col, 0.55), sw: 0.6 });
          for (const x of [Q.xB + 12, Q.xr2 + 18]) if (x < Q.xw - 6) tubDec0.push({ p: quadOn(tA, tB, i, uT(x + 6, i) * (i === 2 ? 1 : 1), uT(x - 6, i), 0.8, 0.86).map((p) => p), n: [0, 0, s], fill: Q.handle || "#25292d", stroke: "none" });
          tubDec0.push({ p: quadOn(tA, tB, i, 0, 1, 0, 0.12), n: [0, 0, s], fill: trim, stroke: INK, sw: 0.4 });
          if (Q.band) tubDec0.push({ p: quadOn(tA, tB, i, 0, 1, vF(Q.band[0], Q.clr, Q.belt), vF(Q.band[1], Q.clr, Q.belt)), n: [0, 0, s], fill: Q.bandC, stroke: INK, sw: 0.4 });
          if (Q.chrome) tubDec0.push({ p: [onBand(tA, tB, i, 0, 0.97), onBand(tA, tB, i, 1, 0.97)], n: [0, 0, s], open: true, stroke: CHROME, sw: 1.2 });
        }
        const tubDec = (o2, t) => { const v = doorV(o2, t); if (v < 0.01) return tubDec0; const ds = doorSide(o2), i = ds > 0 ? 6 : 2; return tubDec0.concat([{ p: quadOn(tA, tB, i, uT(Q.xw - 1, i), uT(Q.xB, i), 0.06, 1).map((p) => [p[0], p[1], p[2] * 0.995]), n: [0, 0, ds], fill: "#1a1d20", stroke: INK, sw: 0.5 }]); };
        // glass house: pillars (chamfers), the B pillar, wipers, roof ditches, chrome line (saloon)
        const uG = (x, i, ring) => (i === 2 ? (ring[2][0] - x) / (ring[2][0] - ring[3][0]) : (x - ring[6][0]) / (ring[7][0] - ring[6][0]));
        const ghDec0 = [];
        for (const [i, s] of [[2, -1], [6, 1]]) {
          const ua = uG(Q.xB + 4, i, gA), ub = uG(Q.xB - 4, i, gA), ua2 = uG(Q.xB + 2, i, gB), ub2 = uG(Q.xB - 6, i, gB);
          ghDec0.push({ p: [onBand(gA, gB, i, Math.min(ua, ub), 0), onBand(gA, gB, i, Math.max(ua, ub), 0), onBand(gA, gB, i, Math.max(ua2, ub2), 1), onBand(gA, gB, i, Math.min(ua2, ub2), 1)], n: [0, 0.25, s], fill: Q.pillar || col, stroke: INK, sw: 0.7 });
          if (Q.chrome) ghDec0.push({ p: [onBand(gA, gB, i, 0, 0.03), onBand(gA, gB, i, 1, 0.03)], n: [0, 0.25, s], open: true, stroke: CHROME, sw: 1.4 });
        }
        for (const u of [0.18, 0.55]) ghDec0.push({ p: [onBand(gA, gB, 0, u, 0.04), onBand(gA, gB, 0, u + 0.28, 0.2)], n: [0.6, 0.6, 0], open: true, stroke: "#1a1c1e", sw: 1.1 });
        for (const z of [-Q.rz + 5, Q.rz - 5]) ghDec0.push({ p: [[Q.rr + 4, Q.roof + 0.3, z], [Q.rf - 3, Q.roof + 0.3, z]], n: [0, 1, 0], open: true, stroke: shadeHex(roofC, 0.6), sw: 0.6 });
        const ghDec = (o2, t) => { const v = doorV(o2, t); if (v < 0.01) return ghDec0; const ds = doorSide(o2), i = ds > 0 ? 6 : 2, a = uG(Q.xw - 2, i, gA), b = uG(Q.xB, i, gA); return ghDec0.concat([{ p: [onBand(gA, gB, i, Math.min(a, b), 0), onBand(gA, gB, i, Math.max(a, b), 0), onBand(gA, gB, i, Math.max(a, b), 1), onBand(gA, gB, i, Math.min(a, b), 1)], n: [0, 0.25, ds], fill: "#1a1d20", fo: 0.85, stroke: INK, sw: 0.5 }]); };
        const glassM = { fill: col, inner: true, innerFill: INT, glassFill: o.glassColor || "#a9c7d4", glassA: o.glass ?? Q.glassA ?? 0.42, glassFrame: "#1a1c1e", skip: ["bot"], keys: { F0: { glass: true }, L0: { glass: true }, R0: { glass: true }, B0: { glass: true }, FL0: { fill: Q.pillar || col }, FR0: { fill: Q.pillar || col }, RL0: { fill: Q.pillar || col }, RR0: { fill: Q.pillar || col }, top: { fill: roofC } } };
        parts.push({ M: loft([nA, nB, nC], N8), mat: { ...body, keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } }, dec: noseDec });
        parts.push({ M: loft([tA, tB], N8), mat: { ...body, inner: true, innerFill: INT, skip: ["top"], keys: { F0: { innerOnly: true }, B0: { innerOnly: true } } }, dec: tubDec });
        parts.push({ M: loft([bA, bB, bC], N8), mat: { ...body, keys: { F0: { innerOnly: true }, F1: { innerOnly: true } } }, dec: tailDec });
        parts.push({ M: loft([gA, gB], N8), mat: glassM, dec: ghDec });
        // bumpers + blank plates, mirrors, exhaust
        // bumpers (owner 2026-11-21 via the coordinator): a narrow dark chrome-grey bar at wheel-hub height (≈ 1/8 of the body), wrapping the corners — never a body-colour / white panel
        const bH = Math.max(8, Math.round(Q.roof / 8)), bY0 = Q.clr - 1, bY1 = Q.clr - 1 + bH, bumpC = Q.bumper || "#6d7277";
        const fb = loft([ring8(Q.xf - 8, Q.xf + 3, -W2 - 1, W2 + 1, bY0, Q.cf + 2, 0), ring8(Q.xf - 8, Q.xf + 3, -W2 - 1, W2 + 1, bY1, Q.cf + 2, 0)], N8);
        const rb = loft([ring8(Q.xb - 3, Q.xb + 8, -W2 - 1, W2 + 1, bY0, 0, Q.cr + 2), ring8(Q.xb - 3, Q.xb + 8, -W2 - 1, W2 + 1, bY1, 0, Q.cr + 2)], N8);
        parts.push({ M: fb, mat: { fill: bumpC, lw: 1.6, z: faceZ([1, 0, 0], [Q.xf, bY0, 0]) }, dec: [{ p: [[Q.xf + 3.2, bY0 + 1.5, 12], [Q.xf + 3.2, bY0 + 1.5, -12], [Q.xf + 3.2, bY1 - 1.5, -12], [Q.xf + 3.2, bY1 - 1.5, 12]], n: [1, 0, 0], fill: "#e9e8e0", stroke: INK, sw: 0.5 }] });
        parts.push({ M: rb, mat: { fill: bumpC, lw: 1.6, z: faceZ([-1, 0, 0], [Q.xb, bY0, 0]) }, dec: [{ p: [[Q.xb - 3.2, bY0 + 1.5, -12], [Q.xb - 3.2, bY0 + 1.5, 12], [Q.xb - 3.2, bY1 - 1.5, 12], [Q.xb - 3.2, bY1 - 1.5, -12]], n: [-1, 0, 0], fill: "#e9e8e0", stroke: INK, sw: 0.5 }] });
        for (const s of [-1, 1]) { const zm = s * (W2 + 6); parts.push({ M: shift(box(-5, 4, 0, 8, -5, 5, 0, 2), [Q.xw - 4, Q.belt + 1, zm]), mat: { fill: Q.mirror || col, lw: 1.4 }, dec: [{ p: [[Q.xw - 9.2, Q.belt + 2, zm - 4], [Q.xw - 9.2, Q.belt + 2, zm + 4], [Q.xw - 9.2, Q.belt + 8, zm + 4], [Q.xw - 9.2, Q.belt + 8, zm - 4]], n: [-1, 0, 0], fill: "#3a4652", stroke: INK, sw: 0.4 }] }); parts.push({ M: shift(box(-2, 2, 0, 3, -3, 3), [Q.xw - 2, Q.belt, s * (W2 + 1)]), mat: { fill: PLASTIC, lw: 1 } }); }
        parts.push({ M: cylX(2.6, Q.xb - 5, Q.xb + 12, 8), T: () => Tl([0, Q.clr + 1, W2 * 0.55]), mat: { fill: "#6a6e72", lw: 1 } });
        if (Q.bar) { const bm = box(-24, -4, Q.roof, Q.roof + 6, -30, 30, 2, 2); parts.push({ M: bm, mat: { fill: "#2b2f34", lw: 1.4 }, dec: [
          { p: [[-22, Q.roof + 6.2, -28], [-6, Q.roof + 6.2, -28], [-6, Q.roof + 6.2, -2], [-22, Q.roof + 6.2, -2]], n: [0, 1, 0], role: "blue", halo: 20, stroke: INK, sw: 0.5 },
          { p: [[-22, Q.roof + 6.2, 2], [-6, Q.roof + 6.2, 2], [-6, Q.roof + 6.2, 28], [-22, Q.roof + 6.2, 28]], n: [0, 1, 0], role: "red", halo: 20, stroke: INK, sw: 0.5 },
          { p: [[-4.2, Q.roof + 1, -28], [-4.2, Q.roof + 5, -28], [-4.2, Q.roof + 5, -2], [-4.2, Q.roof + 1, -2]], n: [1, 0, 0], role: "blue", halo: 0 },
          { p: [[-4.2, Q.roof + 1, 2], [-4.2, Q.roof + 5, 2], [-4.2, Q.roof + 5, 28], [-4.2, Q.roof + 1, 28]], n: [1, 0, 0], role: "red", halo: 0 },
          { p: [[-24.2, Q.roof + 1, -28], [-24.2, Q.roof + 5, -28], [-24.2, Q.roof + 5, -2], [-24.2, Q.roof + 1, -2]], n: [-1, 0, 0], role: "blue", halo: 0 },
          { p: [[-24.2, Q.roof + 1, 2], [-24.2, Q.roof + 5, 2], [-24.2, Q.roof + 5, 28], [-24.2, Q.roof + 1, 28]], n: [-1, 0, 0], role: "red", halo: 0 }] }); }
        // the front door swinging out (near side, hinged at its front edge)
        const dz = W2 + 0.5;
        parts.push({ when: (o2, t) => doorV(o2, t) > 0.01, M: box(Q.xB + 1, Q.xw - 2, Q.clr + 3, Q.belt, -1.5, 1.5), T: (o2, t) => { const ds = doorSide(o2), v = doorV(o2, t); return TT2(Tl([0, 0, ds * dz]), Tpiv(RYl(ds * v * 62 * D2R), [Q.xw - 2, 0, 0])); }, mat: { fill: col, lw: 1.8 },
          dec: (o2) => { const ds = doorSide(o2); return [{ p: [[Q.xB + 10, Q.belt - 7, ds * 1.6], [Q.xB + 20, Q.belt - 7, ds * 1.6], [Q.xB + 20, Q.belt - 4, ds * 1.6], [Q.xB + 10, Q.belt - 4, ds * 1.6]], n: [0, 0, ds], fill: "#25292d" }, { p: [[Q.xB + 1, Q.clr + 4, -ds * 1.6], [Q.xw - 3, Q.clr + 4, -ds * 1.6], [Q.xw - 3, Q.belt - 1, -ds * 1.6], [Q.xB + 1, Q.belt - 1, -ds * 1.6]], n: [0, 0, -ds], fill: "#3a3f45", stroke: INK, sw: 0.5 }]; } });
        parts.push({ when: (o2, t) => doorV(o2, t) > 0.01, M: loft([[[Q.xB + 2, Q.belt, -0.8], [Q.xw - 3, Q.belt, -0.8], [Q.xw - 3 - (Q.xw - Q.rf) * 0.8, Q.roof - 3, -0.8], [Q.xB, Q.roof - 3, -0.8]], [[Q.xB + 2, Q.belt, 0.8], [Q.xw - 3, Q.belt, 0.8], [Q.xw - 3 - (Q.xw - Q.rf) * 0.8, Q.roof - 3, 0.8], [Q.xB, Q.roof - 3, 0.8]]], ["a", "b", "c", "d"]), T: (o2, t) => { const ds = doorSide(o2), v = doorV(o2, t); return TT2(Tl([0, 0, ds * (W2 - 3)]), Tpiv(RYl(ds * v * 62 * D2R), [Q.xw - 2, 0, ds * 3])); }, mat: { fill: Q.pillar || col, glassFill: "#a9c7d4", glassA: 0.42, glassFrame: "#1a1c1e", keys: { top: { glass: true }, bot: { glass: true } } } });
        interior(o, parts, lines, { rows: [{ x: Q.sx - 10 }, ...(Q.bx != null ? [{ x: Q.bx - 10, bench: true }] : [])], sz: Q.sz, sw: 26, y0: Q.clr + 14, h: Q.belt - Q.clr + 6, dx0: Q.xw - 14, dx1: Q.xw - 1, dy: Q.belt - 2, dz: W2 - 4 });
        const wheels = wheelSet([{ x: Q.wf, r: Q.r, w: Q.tw, z: W2 - Q.tw * 0.62, steer: 1 }, { x: Q.wf, r: Q.r, w: Q.tw, z: -W2 + Q.tw * 0.62, steer: 1 }, { x: Q.wr, r: Q.r, w: Q.tw, z: W2 - Q.tw * 0.62 }, { x: Q.wr, r: Q.r, w: Q.tw, z: -W2 + Q.tw * 0.62 }], o.tyre || TYRE, o.rims || Q.rim || "#c3c8cc");
        const extra = (E, o2, t, P, D) => { for (const w of wheels) for (const s of [-1, 1]) if (Math.sign(w.z) === s) addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.2, Q.clr, s * (W2 + 0.3)), n: [0, 0, s], fill: "#17191b", stroke: INK, sw: 0.8 }], [w.x, w.r, w.z], 3); };
        return { parts, lines, wheels, extra };
      }
      const SED = {
        car: { color: "#5c7fa8", L: 250, W: 100, xf: 125, xb: -125, clr: 12, fas: 40, belt: 50, roof: 82, xw: 44, xr2: -72, rf: 8, rr: -50, rz: 38, xB: -16, cf: 16, cr: 14, gc: 8, hoodIn: 12, bootIn: 9, boot: 53,
          wf: 80, wr: -78, r: 19, tw: 18, sx: 8, sy: 4, sz: 24, bx: -44 },
        saloon: { color: "#1d1f22", L: 280, W: 104, xf: 140, xb: -140, clr: 11, fas: 38, belt: 48, roof: 79, xw: 52, xr2: -86, rf: 10, rr: -60, rz: 40, xB: -18, cf: 18, cr: 16, gc: 9, hoodIn: 14, bootIn: 10, boot: 51,
          wf: 92, wr: -90, r: 20, tw: 19, sx: 10, sy: 3, sz: 25, bx: -48, chrome: true, glassA: 0.5, pillar: "#16181a", rim: "#9aa0a6" },
      };
      SED.police_car = { ...SED.car, color: "#f2f2ee", band: [27, 36], bandC: "#2a4fa0", bar: true };
      const sedanKind = (k) => { const Q = SED[k]; return { L: Q.L, W: Q.W, halfW: Q.W / 2, foot: [Q.xb, Q.xf, -Q.W / 2, Q.W / 2], wb: Q.wf - Q.wr, pivot: [0, 0, 0], vib: k === "saloon" ? 0.25 : 0.5, sinkDepth: 16, color: Q.color,
        seats: { driver: [Q.sx, Q.sy, -Q.sz], passenger: [Q.sx, Q.sy, Q.sz], back: [Q.bx, Q.sy + 1, -Q.sz], back2: [Q.bx, Q.sy + 1, Q.sz] }, seatPose: { driver: "drive" },
        points: { nose: [Q.xf, 20, 0], tail: [Q.xb, 20, 0], roof: [0, Q.roof, 0], wheel: [Q.wf, Q.r, Q.W / 2], window: [Q.sx, Q.belt + 12, Q.W / 2], door: (o) => [Q.sx + 4, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (Q.W / 2 + 14)] },
        exhaust: { p: [Q.xb - 6, Q.clr + 1, Q.W * 0.27], back: 26, up: 0.5 }, beam: [Q.xf, Q.W / 2], smokeAt: [Q.xf - 30, Q.belt, 0],
        build: (o) => sedan(o, Q) }; };
      for (const k of ["car", "saloon", "police_car"]) KIND[k] = sedanKind(k);

      // ---------------- cab helper (trucks, vans, pickup): an open lower tub + a glass house (front glass, side windows, rear wall)
      function cab(parts, o, C) {
        const tA = ring8(C.x0, C.x1, -C.w, C.w, C.y0, C.cf || 0, 0), tB = ring8(C.x0, C.x1, -C.w, C.w, C.belt, C.cf || 0, 0);
        const gA = ring8(C.x0, C.x1, -C.w + 0.5, C.w - 0.5, C.belt, C.gcf ?? 6, C.gcr ?? 3), gB = ring8(C.x0 + (C.rearIn || 0), C.xr, -C.w + C.tum, C.w - C.tum, C.roof, (C.gcf ?? 6) * 0.8, (C.gcr ?? 3) * 0.8);
        const col = C.col, uS = (x, i, r) => (i === 2 ? (r[2][0] - x) / (r[2][0] - r[3][0]) : (x - r[6][0]) / (r[7][0] - r[6][0]));
        const tDec = [];
        for (const [i, s] of [[2, -1], [6, 1]]) {
          tDec.push({ p: [onBand(tA, tB, i, uS(C.door[0], i, tA), 0.04), onBand(tA, tB, i, uS(C.door[0], i, tA), 0.99)], n: [0, 0, s], open: true, stroke: shadeHex(col, 0.55), sw: 0.7 });
          tDec.push({ p: [onBand(tA, tB, i, uS(C.door[1], i, tA), 0.04), onBand(tA, tB, i, uS(C.door[1], i, tA), 0.99)], n: [0, 0, s], open: true, stroke: shadeHex(col, 0.55), sw: 0.7 });
          const hx = C.door[0] + 8; tDec.push({ p: quadOn(tA, tB, i, uS(hx + 5, i, tA), uS(hx - 5, i, tA), 0.8, 0.87), n: [0, 0, s], fill: "#25292d" });
          if (C.band) tDec.push({ p: quadOn(tA, tB, i, 0, 1, C.band[0], C.band[1]), n: [0, 0, s], fill: C.bandC, stroke: INK, sw: 0.4 });
        }
        const gDec = [];
        for (const [i, s] of [[2, -1], [6, 1]]) for (const x of C.mull || []) { const a = uS(x + 2.5, i, gA), b = uS(x - 2.5, i, gA), a2 = uS(x + 2.5, i, gB), b2 = uS(x - 2.5, i, gB); gDec.push({ p: [onBand(gA, gB, i, Math.min(a, b), 0), onBand(gA, gB, i, Math.max(a, b), 0), onBand(gA, gB, i, clamp(Math.max(a2, b2), 0, 1), 1), onBand(gA, gB, i, clamp(Math.min(a2, b2), 0, 1), 1)], n: [0, 0.2, s], fill: C.frame || col, stroke: INK, sw: 0.6 }); }
        for (const u of [0.16, 0.56]) gDec.push({ p: [onBand(gA, gB, 0, u, 0.03), onBand(gA, gB, 0, u + 0.26, 0.16)], n: [1, 0.3, 0], open: true, stroke: "#1a1c1e", sw: 1.2 });
        const fr = C.frame || col;
        parts.push({ M: loft([tA, tB], N8), mat: { fill: col, inner: true, innerFill: INT, skip: ["top"], keys: { B0: { innerOnly: C.rearIn0 !== false }, F0: C.frontOpaque ? {} : {} } }, dec: tDec.concat(C.tubDec || []) });
        parts.push({ M: loft([gA, gB], N8), mat: { fill: fr, inner: true, innerFill: INT, glassFill: o.glassColor || "#a9c7d4", glassA: o.glass ?? 0.4, glassFrame: "#1a1c1e", skip: ["bot"], keys: { F0: { glass: true }, L0: { glass: true }, R0: { glass: true }, B0: C.rearGlass ? { glass: true } : { fill: col, innerOnly: !!C.rearHidden }, top: { fill: C.roofC || col } } }, dec: gDec.concat(C.ghDec || []) });
        return { tA, tB, gA, gB };
      }
      const mirrorArm = (parts, x, y, z, s, col) => { parts.push({ M: shift(box(-3, 3, 0, 22, -4, 4, 0, 1), [x, y, s * z]), mat: { fill: col || PLASTIC, lw: 1.3 }, dec: [{ p: [[x - 3.2, y + 3, s * z - 3], [x - 3.2, y + 3, s * z + 3], [x - 3.2, y + 19, s * z + 3], [x - 3.2, y + 19, s * z - 3]], n: [-1, 0, 0], fill: "#3a4652" }] }); };
      const lampQ = (x, y0, y1, z0, z1, nx, role, halo) => ({ p: [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], n: [nx, 0, 0], role, halo, stroke: INK, sw: 0.6 });
      // ---------------- pickup
      KIND.pickup = { L: 310, W: 110, halfW: 55, foot: [-152, 156, -55, 55], wb: 204, pivot: [0, 0, 0], vib: 0.5, sinkDepth: 18, color: "#7a8a6a",
        seats: { driver: [42, 22, -26], passenger: [42, 22, 26], bed: [-80, 34, -20], bed2: [-122, 34, 20] }, seatPose: { driver: "drive", bed: "stand", bed2: "stand" }, front: [],
        points: { nose: [156, 30, 0], tail: [-152, 40, 0], bed: [-80, 74, 0], tailgate: [-152, 60, 0], roof: [30, 112, 0], door: (o) => [44, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * 69] },
        exhaust: { p: [-150, 16, 30], back: 26, up: 0.5 }, beam: [156, 55], smokeAt: [130, 72, 0], hitch: [-160, 22, 0],
        build(o) {
          const col = o.color || this.color, parts = [], lines = [], W2 = 55;
          const nA = ring8(70, 156, -W2, W2, 18, 12, 0), nB = ring8(70, 155, -W2, W2, 58, 12, 0), nC = ring8(70, 146, -W2 + 2, W2 - 2, 72, 14, 0);
          parts.push({ M: loft([nA, nB, nC], N8), mat: { fill: col, keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } }, dec: [
            { p: quadOn(nA, nB, 0, 0.03, 0.24, 0.6, 0.92), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 }, { p: quadOn(nA, nB, 0, 0.76, 0.97, 0.6, 0.92), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
            { p: quadOn(nA, nB, 0, 0.27, 0.73, 0.35, 0.92), n: [1, 0, 0], fill: "#1d2124", stroke: INK, sw: 0.7 }, ...[0.5, 0.64, 0.78].map((v) => ({ p: [onBand(nA, nB, 0, 0.28, v), onBand(nA, nB, 0, 0.72, v)], n: [1, 0, 0], open: true, stroke: CHROME, sw: 1 })),
            { p: quadOn(nA, nB, 1, 0.2, 0.8, 0.35, 0.55), n: [0.7, 0, -0.7], role: "ind", halo: 7 }, { p: quadOn(nA, nB, 7, 0.2, 0.8, 0.35, 0.55), n: [0.7, 0, 0.7], role: "ind", halo: 7 },
            { p: [onBand(nB, nC, 0, 0.2, 0.98), onBand(nB, nC, 0, 0.8, 0.98)], n: [0.5, 1, 0], open: true, stroke: shadeHex(col, 0.6), sw: 0.6 }] });
          cab(parts, o, { x0: -12, x1: 70, w: W2, y0: 18, belt: 72, roof: 112, xr: 38, tum: 6, rearIn: 2, col, door: [12, 68], mull: [], rearGlass: true, gcf: 8, gcr: 2 });
          const bA = ring8(-152, -14, -W2, W2, 26), bB = ring8(-152, -14, -W2, W2, 74);
          const bDec = [lampQ(-152.3, 46, 70, -W2 + 1, -W2 + 9, -1, "tail", 10), lampQ(-152.3, 46, 70, W2 - 9, W2 - 1, -1, "tail", 10), lampQ(-152.3, 40, 45, -W2 + 1, -W2 + 9, -1, "rev", 5), lampQ(-152.3, 40, 45, W2 - 9, W2 - 1, -1, "rev", 5),
            { p: [[-152.3, 64, -12], [-152.3, 64, 12], [-152.3, 68, 12], [-152.3, 68, -12]], n: [-1, 0, 0], fill: "#25292d" }, { p: [[-152.3, 30, -W2 + 10], [-152.3, 30, W2 - 10]], n: [-1, 0, 0], open: true, stroke: shadeHex(col, 0.55), sw: 0.7 }, { p: [[-152.3, 56, -W2 + 10], [-152.3, 56, W2 - 10]], n: [-1, 0, 0], open: true, stroke: shadeHex(col, 0.62), sw: 0.9 }, { p: [[-152.3, 31, -W2 + 10], [-152.3, 31, W2 - 10], [-152.3, 40, W2 - 10], [-152.3, 40, -W2 + 10]], n: [-1, 0, 0], fill: shadeHex(col, 0.86) },
            ...[[2, -1], [6, 1]].map(([i, s]) => ({ p: [onBand(bA, bB, i, 0, 0.97), onBand(bA, bB, i, 1, 0.97)], n: [0, 0, s], open: true, stroke: shadeHex(col, 0.5), sw: 1.4 })),
            ...[[2, -1], [6, 1]].map(([i, s]) => ({ p: quadOn(bA, bB, i, 0, 1, 0, 0.1), n: [0, 0, s], fill: PLASTIC }))];
          parts.push({ M: loft([bA, bB], N8), mat: { fill: col, inner: true, innerFill: "#3a3e43", skip: ["top"] }, dec: bDec });
          // bumpers: narrow chrome-grey bars at hub height (≈ 1/9 of the body), wrapping the corners; the tailgate above stays body colour
          parts.push({ M: loft([ring8(148, 160, -W2 - 1, W2 + 1, 16, 10, 0), ring8(148, 160, -W2 - 1, W2 + 1, 28, 10, 0)], N8), mat: { fill: "#8c9196", lw: 1.5, z: faceZ([1, 0, 0], [154, 20, 0]) }, dec: [{ p: [[160.2, 18, 11], [160.2, 18, -11], [160.2, 26, -11], [160.2, 26, 11]], n: [1, 0, 0], fill: "#e9e8e0", stroke: INK, sw: 0.5 }] });
          parts.push({ M: loft([ring8(-155, -146, -W2 + 1, W2 - 1, 21, 0, 6), ring8(-155, -146, -W2 + 1, W2 - 1, 31, 0, 6)], N8), mat: { fill: "#6d7277", lw: 1.5, z: faceZ([-1, 0, 0], [-152, 26, 0]) }, dec: [{ p: [[-155.2, 26, -18], [-155.2, 26, 18]], n: [-1, 0, 0], open: true, stroke: "#5b6066", sw: 1.6 }] });
          for (const s of [-1, 1]) mirrorArm(parts, 64, 72, W2 + 4, s, PLASTIC);
          interior(o, parts, lines, { rows: [{ x: 30 }], sz: 26, sw: 28, y0: 36, h: 36, dx0: 58, dx1: 69, dy: 70, dz: W2 - 4 });
          const wheels = wheelSet([{ x: 102, r: 21, w: 20, z: W2 - 12, steer: 1 }, { x: 102, r: 21, w: 20, z: -W2 + 12, steer: 1 }, { x: -102, r: 21, w: 20, z: W2 - 12 }, { x: -102, r: 21, w: 20, z: -W2 + 12 }], o.tyre || TYRE, o.rims || "#b9bec2");
          const extra = (E, o2, t, P, D) => { for (const w of wheels) { const s = Math.sign(w.z); addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.22, 18, s * (W2 + 0.3)), n: [0, 0, s], fill: "#17191b", stroke: INK, sw: 0.8 }], [w.x, w.r, w.z], 3); } };
          return { parts, lines, wheels, extra };
        } };
      // ---------------- van (panel van: a closed cargo box + cab)
      KIND.van = { L: 310, W: 112, halfW: 56, foot: [-152, 154, -56, 56], wb: 200, pivot: [0, 0, 0], vib: 0.5, sinkDepth: 18, color: "#eef0ee",
        seats: { driver: [96, 30, -28], passenger: [96, 30, 28] }, seatPose: { driver: "drive" }, front: [],
        points: { nose: [154, 40, 0], tail: [-152, 60, 0], roof: [0, 142, 0], door: (o) => [96, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * 70], side_door: (o) => [25, 0, doorSideP(o, "side") * 74], rear_door: [-176, 0, 0] },
        exhaust: { p: [-150, 16, 30], back: 26, up: 0.5 }, beam: [154, 56], smokeAt: [140, 70, 0], hitch: [-160, 22, 0],
        build(o) {
          const col = o.color || this.color, parts = [], lines = [], W2 = 56, sh = shadeHex(col, 0.62);
          const xA = ring8(-152, 72, -W2, W2, 18, 0, 6), xB = ring8(-152, 72, -W2, W2, 142, 0, 6);
          const uX = (x, i) => (i === 2 ? (72 - x) / (72 - (-152 + 6)) : (x - (-152 + 6)) / (72 - (-152 + 6))), vY = (y) => (y - 18) / 124;
          const dec = [];
          for (const [i, s] of [[2, -1], [6, 1]]) {
            for (const x of [-10, 60, -128]) dec.push({ p: [onBand(xA, xB, i, uX(x, i), 0.02), onBand(xA, xB, i, uX(x, i), 0.98)], n: [0, 0, s], open: true, stroke: sh, sw: 0.7 });
            dec.push({ p: [onBand(xA, xB, i, uX(66, i), vY(118)), onBand(xA, xB, i, uX(-12, i), vY(118))], n: [0, 0, s], open: true, stroke: "#8c9196", sw: 1.6 });
            dec.push({ p: quadOn(xA, xB, i, uX(50, i), uX(38, i), vY(74), vY(78)), n: [0, 0, s], fill: "#8c9196" });
            dec.push({ p: quadOn(xA, xB, i, 0, 1, 0, vY(46)), n: [0, 0, s], fill: shadeHex(col, 0.84), stroke: "none" });
            if (o.band) dec.push({ p: quadOn(xA, xB, i, 0, 1, vY(70), vY(84)), n: [0, 0, s], fill: o.band, stroke: INK, sw: 0.4 });
          }
          const nRear = dec.length; dec.push({ p: [[-152.3, 22, 0], [-152.3, 138, 0]], n: [-1, 0, 0], open: true, stroke: sh, sw: 0.8 });
          for (const z of [-8, 8]) dec.push({ p: [[-152.3, 78, z - 3], [-152.3, 78, z + 3], [-152.3, 84, z + 3], [-152.3, 84, z - 3]], n: [-1, 0, 0], fill: "#8c9196" });
          dec.push(lampQ(-152.3, 70, 106, -W2 + 1, -W2 + 8, -1, "tail", 10), lampQ(-152.3, 70, 106, W2 - 8, W2 - 1, -1, "tail", 10), lampQ(-152.3, 62, 69, -W2 + 1, -W2 + 8, -1, "ind", 5), lampQ(-152.3, 62, 69, W2 - 8, W2 - 1, -1, "rev", 5));
          dec.push({ p: [[-148, 142.3, -W2 + 4], [70, 142.3, -W2 + 4]], n: [0, 1, 0], open: true, stroke: sh, sw: 0.6 }, { p: [[-148, 142.3, W2 - 4], [70, 142.3, W2 - 4]], n: [0, 1, 0], open: true, stroke: sh, sw: 0.6 });
          // kit gap 2026-11-23: van doors — `door` / `doors[]` with part "cab" (the cab door swings out, hinged at its front edge, like the car's),
          // "side" (the sliding cargo door between the seams at x -10 … 60: out, then back along the body), "rear" (two leaves hinged at the corners)
          const DARK = "#15181b", decShut = dec, decOpen = dec.filter((_, k) => k < nRear || k > nRear + 2);
          const boxDec = (o2, t) => {
            const vs = doorVP(o2, t, "side"), vr = doorVP(o2, t, "rear"); if (vs < 0.01 && vr < 0.01) return decShut;
            const out = vr < 0.01 ? decShut.slice() : decOpen.slice();
            if (vs >= 0.01) { const ds = doorSideP(o2, "side"), i = ds > 0 ? 6 : 2; out.push({ p: quadOn(xA, xB, i, uX(59, i), uX(-9, i), vY(22), vY(137)), n: [0, 0, ds], fill: DARK, stroke: INK, sw: 0.6 }); }
            if (vr >= 0.01) out.push({ p: [[-152.4, 22, -50], [-152.4, 22, 50], [-152.4, 138, 50], [-152.4, 138, -50]], n: [-1, 0, 0], fill: DARK, stroke: INK, sw: 0.6 });
            return out;
          };
          parts.push({ M: loft([xA, xB], N8), mat: { fill: col, keys: { F0: { innerOnly: true } } }, dec: boxDec });
          const nCab = parts.length;
          const CR = cab(parts, o, { x0: 72, x1: 120, w: W2, y0: 18, belt: 84, roof: 138, xr: 98, tum: 3, col, door: [74, 118], mull: [], rearHidden: true, gcf: 10, gcr: 0 });
          { const uR = (x, i, r) => (i === 2 ? (r[2][0] - x) / (r[2][0] - r[3][0]) : (x - r[6][0]) / (r[7][0] - r[6][0]));
            const tub = parts[nCab], gl = parts[nCab + 1], tub0 = tub.dec, gl0 = gl.dec;
            tub.dec = (o2, t) => { const v = doorVP(o2, t, "cab"); if (v < 0.01) return tub0; const ds = doorSideP(o2, "cab"), i = ds > 0 ? 6 : 2; return tub0.concat([{ p: quadOn(CR.tA, CR.tB, i, uR(117, i, CR.tA), uR(75, i, CR.tA), 0.05, 1).map((p) => [p[0], p[1], p[2] * 0.995]), n: [0, 0, ds], fill: DARK, stroke: INK, sw: 0.5 }]); };
            gl.dec = (o2, t) => { const v = doorVP(o2, t, "cab"); if (v < 0.01) return gl0; const ds = doorSideP(o2, "cab"), i = ds > 0 ? 6 : 2, a = uR(114, i, CR.gA), b = uR(75, i, CR.gA); return gl0.concat([{ p: [onBand(CR.gA, CR.gB, i, Math.min(a, b), 0), onBand(CR.gA, CR.gB, i, Math.max(a, b), 0), onBand(CR.gA, CR.gB, i, clamp(Math.max(a, b), 0, 1), 1), onBand(CR.gA, CR.gB, i, Math.min(a, b), 1)], n: [0, 0.2, ds], fill: DARK, fo: 0.85, stroke: INK, sw: 0.5 }]); }; }
          // the cab door: a lower panel + its window frame, hinged at x 116 on the cab side
          parts.push({ when: (o2, t) => doorVP(o2, t, "cab") > 0.01, M: box(75, 116, 21, 84, -1.5, 1.5), T: (o2, t) => { const ds = doorSideP(o2, "cab"), v = doorVP(o2, t, "cab"); return TT2(Tl([0, 0, ds * (W2 + 0.5)]), Tpiv(RYl(ds * v * 64 * D2R), [116, 0, 0])); }, mat: { fill: col, lw: 1.8 },
            dec: (o2) => { const ds = doorSideP(o2, "cab"); return [{ p: [[80, 76, ds * 1.6], [90, 76, ds * 1.6], [90, 79, ds * 1.6], [80, 79, ds * 1.6]], n: [0, 0, ds], fill: "#25292d" }, { p: [[76, 24, -ds * 1.6], [115, 24, -ds * 1.6], [115, 83, -ds * 1.6], [76, 83, -ds * 1.6]], n: [0, 0, -ds], fill: "#3a3f45", stroke: INK, sw: 0.5 }]; } });
          parts.push({ when: (o2, t) => doorVP(o2, t, "cab") > 0.01, M: loft([[[76, 84, -0.8], [114, 84, -0.8], [97, 135, -0.8], [76, 135, -0.8]], [[76, 84, 0.8], [114, 84, 0.8], [97, 135, 0.8], [76, 135, 0.8]]], ["a", "b", "c", "d"]), T: (o2, t) => { const ds = doorSideP(o2, "cab"), v = doorVP(o2, t, "cab"); return TT2(Tl([0, 0, ds * (W2 - 3)]), Tpiv(RYl(ds * v * 64 * D2R), [116, 0, ds * 3])); }, mat: { fill: col, glassFill: o.glassColor || "#a9c7d4", glassA: 0.42, glassFrame: "#1a1c1e", keys: { top: { glass: true }, bot: { glass: true } } } });
          // the sliding cargo door: steps out 4 units, then runs back along the body (70 units = fully open)
          const slide = (v) => [-70 * clamp((v - 0.15) / 0.85, 0, 1), 4 * clamp(v / 0.15, 0, 1)];
          parts.push({ when: (o2, t) => doorVP(o2, t, "side") > 0.01, M: box(-9, 59, 22, 137, -1.2, 1.2), T: (o2, t) => { const ds = doorSideP(o2, "side"), [dx, dz] = slide(doorVP(o2, t, "side")); return Tl([dx, 0, ds * (W2 + 1.4 + dz)]); }, mat: { fill: col, lw: 1.8 },
            dec: (o2) => { const ds = doorSideP(o2, "side"); return [{ p: [[46, 74, ds * 1.3], [56, 74, ds * 1.3], [56, 78, ds * 1.3], [46, 78, ds * 1.3]], n: [0, 0, ds], fill: "#8c9196" }, { p: [[-8, 24, ds * 1.3], [58, 24, ds * 1.3], [58, 46, ds * 1.3], [-8, 46, ds * 1.3]], n: [0, 0, ds], fill: shadeHex(col, 0.84), stroke: "none" }, { p: [[-8, 24, -ds * 1.3], [58, 24, -ds * 1.3], [58, 136, -ds * 1.3], [-8, 136, -ds * 1.3]], n: [0, 0, -ds], fill: "#3a3f45", stroke: INK, sw: 0.5 }]; } });
          // the rear leaves: hinged at z ±50 on the back face, swinging out (`swing` degrees, default 100)
          for (const s of [-1, 1]) {
            parts.push({ when: (o2, t) => doorVP(o2, t, "rear") > 0.01, M: box(-154.8, -152.6, 23, 137, s > 0 ? 0.4 : -50, s > 0 ? 50 : -0.4), T: (o2, t) => { const d = doorsOf(o2, "rear")[0], sw = (d && d.swing) || 100, v = doorVP(o2, t, "rear"), lag = s > 0 ? 0 : 0.12; return Tpiv(RYl(s * clamp((v - lag) / (1 - lag), 0, 1) * sw * D2R), [-153.7, 0, s * 50]); }, mat: { fill: col, lw: 1.8 },
              dec: [{ p: [[-155, 78, s * 5], [-155, 78, s * 11], [-155, 84, s * 11], [-155, 84, s * 5]], n: [-1, 0, 0], fill: "#8c9196" }, { p: [[-152.4, 26, s * 3], [-152.4, 26, s * 47], [-152.4, 134, s * 47], [-152.4, 134, s * 3]], n: [1, 0, 0], fill: "#3a3f45", stroke: INK, sw: 0.5 }] });
          }
          const nA = ring8(118, 154, -W2, W2, 18, 12, 0), nB = ring8(118, 152, -W2, W2, 64, 12, 0), nC = ring8(118, 138, -W2 + 2, W2 - 2, 84, 14, 0);
          parts.push({ M: loft([nA, nB, nC], N8), mat: { fill: col, keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } }, dec: [
            { p: quadOn(nA, nB, 0, 0.02, 0.24, 0.6, 0.95), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 }, { p: quadOn(nA, nB, 0, 0.76, 0.98, 0.6, 0.95), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
            { p: quadOn(nA, nB, 0, 0.28, 0.72, 0.42, 0.9), n: [1, 0, 0], fill: "#1d2124", stroke: INK, sw: 0.7 }, ...[0.56, 0.7].map((v) => ({ p: [onBand(nA, nB, 0, 0.29, v), onBand(nA, nB, 0, 0.71, v)], n: [1, 0, 0], open: true, stroke: "#4a5056", sw: 0.9 })),
            { p: quadOn(nA, nB, 1, 0.2, 0.8, 0.4, 0.58), n: [0.7, 0, -0.7], role: "ind", halo: 7 }, { p: quadOn(nA, nB, 7, 0.2, 0.8, 0.4, 0.58), n: [0.7, 0, 0.7], role: "ind", halo: 7 }] });
          parts.push({ M: box(146, 158, 16, 28, -W2 - 1, W2 + 1, 10, 0), mat: { fill: "#3b3f44", lw: 1.6, z: faceZ([1, 0, 0], [152, 20, 0]) }, dec: [{ p: [[158.2, 18, 12], [158.2, 18, -12], [158.2, 26, -12], [158.2, 26, 12]], n: [1, 0, 0], fill: "#e9e8e0", stroke: INK, sw: 0.5 }] });
          parts.push({ M: box(-158, -148, 16, 28, -W2 - 1, W2 + 1, 0, 6), mat: { fill: "#3b3f44", lw: 1.6, z: faceZ([-1, 0, 0], [-152, 20, 0]) } });
          for (const s of [-1, 1]) mirrorArm(parts, 112, 84, W2 + 4, s, PLASTIC);
          interior(o, parts, lines, { rows: [{ x: 84 }], sz: 28, sw: 28, y0: 44, h: 40, dx0: 108, dx1: 120, dy: 82, dz: W2 - 4 });
          const wheels = wheelSet([{ x: 100, r: 21, w: 20, z: W2 - 12, steer: 1 }, { x: 100, r: 21, w: 20, z: -W2 + 12, steer: 1 }, { x: -100, r: 21, w: 20, z: W2 - 12 }, { x: -100, r: 21, w: 20, z: -W2 + 12 }], o.tyre || TYRE, o.rims || "#b9bec2");
          const extra = (E, o2, t, P, D) => { for (const w of wheels) { const s = Math.sign(w.z); addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.25, 18, s * (W2 + 0.3)), n: [0, 0, s], fill: "#17191b", stroke: INK, sw: 0.8 }], [w.x, w.r, w.z], 3); } };
          return { parts, lines, wheels, extra };
        } };
      // ---------------- box truck / lorry (cab-over cab, a closed box, chassis rails, fuel tank, steps, mudguards, side guards)
      function truck(o, Q) {
        const col = o.color || Q.color, cabC = o.cabColor || Q.cab || col, parts = [], lines = [], W2 = Q.W / 2;
        // chassis rails
        parts.push({ M: box(Q.xb + 6, Q.cx1 - 10, Q.ch0, Q.ch1, -W2 * 0.5, W2 * 0.5), mat: { fill: "#3b3f44", lw: 1.6, z: 14 } });
        // the box
        const xA = ring8(Q.xb, Q.bx1, -W2, W2, Q.by0), xB = ring8(Q.xb, Q.bx1, -W2, W2, Q.by1), uX = (x, i) => (i === 2 ? (Q.bx1 - x) / (Q.bx1 - Q.xb) : (x - Q.xb) / (Q.bx1 - Q.xb)), vY = (y) => (y - Q.by0) / (Q.by1 - Q.by0), sh = shadeHex(col, 0.66);
        const dec = [];
        for (const [i, s] of [[2, -1], [6, 1]]) {
          for (let x = Q.xb + Q.rib; x < Q.bx1 - 4; x += Q.rib) dec.push({ p: [onBand(xA, xB, i, uX(x, i), 0.03), onBand(xA, xB, i, uX(x, i), 0.97)], n: [0, 0, s], open: true, stroke: sh, sw: 0.8 });
          dec.push({ p: quadOn(xA, xB, i, 0, 1, 0.94, 1), n: [0, 0, s], fill: shadeHex(col, 0.84) }, { p: quadOn(xA, xB, i, 0, 1, 0, 0.06), n: [0, 0, s], fill: shadeHex(col, 0.8) });
          for (let x = Q.xb + 30; x < Q.bx1 - 20; x += 90) dec.push({ p: quadOn(xA, xB, i, uX(x + 3, i), uX(x - 3, i), 0.02, 0.06), n: [0, 0, s], role: "ind", halo: 4 });
        }
        // rear: shutter slats (rolled up by `shutter` 0..1), frame, lamps, under-run bar
        const shut = clamp(keyAt(o.shutter, 0, 0), 0, 1);
        const rearDec = (o2, t) => { const u = clamp(typeof o2.shutter === "number" ? o2.shutter : keyAt(o2.shutter, t, 0), 0, 1), d = [];
          const yTop = Q.by1 - 6, yOpen = lerp(Q.by0 + 4, yTop, u);
          if (u > 0.02) d.push({ p: [[Q.xb - 0.3, Q.by0 + 4, -W2 + 6], [Q.xb - 0.3, Q.by0 + 4, W2 - 6], [Q.xb - 0.3, yOpen, W2 - 6], [Q.xb - 0.3, yOpen, -W2 + 6]], n: [-1, 0, 0], fill: "#1c1f22", stroke: INK, sw: 0.6 });
          for (let y = yOpen + 9; y < yTop; y += 9) d.push({ p: [[Q.xb - 0.3, y, -W2 + 6], [Q.xb - 0.3, y, W2 - 6]], n: [-1, 0, 0], open: true, stroke: sh, sw: 0.7 });
          d.push({ p: [[Q.xb - 0.4, Q.by0 + 3, -W2 + 5], [Q.xb - 0.4, yTop, -W2 + 5], [Q.xb - 0.4, yTop, W2 - 5], [Q.xb - 0.4, Q.by0 + 3, W2 - 5]], n: [-1, 0, 0], fill: "none", stroke: shadeHex(col, 0.5), sw: 1.6 });
          return d; };
        void shut;
        parts.push({ M: loft([xA, xB], N8), mat: { fill: col, keys: { F0: { innerOnly: true } } }, dec: (o2, t) => dec.concat(rearDec(o2, t)) });
        parts.push({ M: box(Q.xb - 4, Q.xb + 4, Q.ch0 - 16, Q.ch0 - 8, -W2 + 8, W2 - 8), mat: { fill: "#5b6066", lw: 1.4 }, dec: [lampQ(Q.xb - 4.2, Q.ch0 - 15, Q.ch0 - 9, -W2 + 9, -W2 + 22, -1, "tail", 9), lampQ(Q.xb - 4.2, Q.ch0 - 15, Q.ch0 - 9, W2 - 22, W2 - 9, -1, "tail", 9)] });
        lines.push({ pts: [[[Q.xb + 2, Q.ch0 - 4, -W2 + 10], [Q.xb + 2, Q.ch0 - 12, -W2 + 10]], [[Q.xb + 2, Q.ch0 - 4, W2 - 10], [Q.xb + 2, Q.ch0 - 12, W2 - 10]]], st: { col: "#5b6066", w: 2.2 } });
        // cab
        cab(parts, o, { x0: Q.cx0, x1: Q.cx1 - 10, w: W2 - 2, y0: Q.cy0, belt: Q.cbelt, roof: Q.croof, xr: Q.cx1 - 18, tum: 4, col: cabC, door: [Q.cx0 + 6, Q.cx1 - 14], mull: [], rearHidden: true, gcf: 8, gcr: 0, roofC: cabC });
        const nA = ring8(Q.cx1 - 12, Q.cx1, -W2 + 2, W2 - 2, Q.cy0 - 4, 8, 0), nB = ring8(Q.cx1 - 12, Q.cx1 - 1, -W2 + 2, W2 - 2, Q.cbelt, 8, 0);
        parts.push({ M: loft([nA, nB], N8), mat: { fill: cabC, keys: { B0: { innerOnly: true } } }, dec: [
          { p: quadOn(nA, nB, 0, 0.03, 0.2, 0.08, 0.32), n: [1, 0, 0], role: "head", halo: 16, stroke: INK, sw: 0.7 }, { p: quadOn(nA, nB, 0, 0.8, 0.97, 0.08, 0.32), n: [1, 0, 0], role: "head", halo: 16, stroke: INK, sw: 0.7 },
          { p: quadOn(nA, nB, 0, 0.24, 0.76, 0.12, 0.85), n: [1, 0, 0], fill: "#1d2124", stroke: INK, sw: 0.7 }, ...[0.3, 0.45, 0.6, 0.75].map((v) => ({ p: [onBand(nA, nB, 0, 0.25, v), onBand(nA, nB, 0, 0.75, v)], n: [1, 0, 0], open: true, stroke: "#4a5056", sw: 1 })),
          { p: quadOn(nA, nB, 1, 0.15, 0.85, 0.08, 0.3), n: [0.7, 0, -0.7], role: "ind", halo: 7 }, { p: quadOn(nA, nB, 7, 0.15, 0.85, 0.08, 0.3), n: [0.7, 0, 0.7], role: "ind", halo: 7 }] });
        parts.push({ M: box(Q.cx1 - 6, Q.cx1 + 4, Q.cy0 - 12, Q.cy0 + 4, -W2 - 1, W2 + 1, 6, 0), mat: { fill: "#3b3f44", lw: 1.6 }, dec: [{ p: [[Q.cx1 + 4.2, Q.cy0 - 9, 14], [Q.cx1 + 4.2, Q.cy0 - 9, -14], [Q.cx1 + 4.2, Q.cy0, -14], [Q.cx1 + 4.2, Q.cy0, 14]], n: [1, 0, 0], fill: "#e9e8e0", stroke: INK, sw: 0.5 }] });
        if (Q.deflector) parts.push({ M: loft([ring8(Q.cx0 + 2, Q.cx1 - 26, -W2 + 8, W2 - 8, Q.croof), ring8(Q.cx0 + 2, Q.cx0 + 40, -W2 + 10, W2 - 10, Q.croof + 28)], N8), mat: { fill: shadeHex(cabC, 0.86) } });
        // steps under the doors, mirrors on arms, the fuel tank, mudguards, side guards
        for (const s of [-1, 1]) {
          for (const y of [Q.cy0 - 10, Q.cy0 + 8]) parts.push({ M: box(Q.cx0 + 18, Q.cx0 + 40, y - 3, y + 1, s > 0 ? W2 - 10 : -W2 - 1, s > 0 ? W2 + 1 : -W2 + 10), mat: { fill: "#5b6066", lw: 1.2 } });
          mirrorArm(parts, Q.cx1 - 6, Q.cbelt + 8, W2 + 8, s, PLASTIC);
          for (const [wx, r] of Q.rearW) parts.push({ M: plateXY([wx + r * 1.3, 2 * r + 5], [wx - r * 1.3, 2 * r + 5], 3, s > 0 ? W2 - 30 : -W2 + 2, s > 0 ? W2 - 2 : -W2 + 30), mat: { fill: "#2f3337", lw: 1.2 } });
          lines.push({ pts: [[[Q.gx0, Q.ch0 - 6, s * (W2 - 3)], [Q.gx1, Q.ch0 - 6, s * (W2 - 3)]], [[Q.gx0, Q.ch0 - 16, s * (W2 - 3)], [Q.gx1, Q.ch0 - 16, s * (W2 - 3)]], [[Q.gx0, Q.ch0, s * (W2 - 3)], [Q.gx0, Q.ch0 - 16, s * (W2 - 3)]], [[Q.gx1, Q.ch0, s * (W2 - 3)], [Q.gx1, Q.ch0 - 16, s * (W2 - 3)]]], st: { col: "#9aa1a7", w: 1.8 } });
        }
        parts.push({ M: cylX(11, Q.tank[0], Q.tank[1], 12), T: () => Tl([0, Q.ch0 + 2, W2 - 16]), mat: { fill: "#b9bec2", lw: 1.5 }, dec: [{ p: [[Q.tank[0] + 6, 4, 11.2], [Q.tank[0] + 6, -4, 11.2]], n: [0, 0, 1], open: true, stroke: "#6a6f74", sw: 1 }, { p: [[Q.tank[1] - 6, 4, 11.2], [Q.tank[1] - 6, -4, 11.2]], n: [0, 0, 1], open: true, stroke: "#6a6f74", sw: 1 }] });
        interior(o, parts, lines, { rows: [{ x: Q.cx0 + 34 }], sz: W2 * 0.5, sw: 30, y0: Q.cy0 + 24, h: Q.cbelt - Q.cy0 - 10, dx0: Q.cx1 - 26, dx1: Q.cx1 - 12, dy: Q.cbelt - 2, dz: W2 - 6 });
        const wl = [{ x: Q.fw, r: Q.r, w: 20, z: W2 - 13, steer: 1 }, { x: Q.fw, r: Q.r, w: 20, z: -W2 + 13, steer: 1 }];
        for (const [wx] of Q.rearW) wl.push({ x: wx, r: Q.r, w: 20, z: W2 - 13 - 21, dual: true }, { x: wx, r: Q.r, w: 20, z: -W2 + 13 + 21, dual: true });
        const wheels = wheelSet(wl, o.tyre || TYRE, o.rims || "#c9ccd0");
        return { parts, lines, wheels };
      }
      const TRK = {
        box_truck: { color: "#eceeed", W: 136, xb: -225, bx1: 122, by0: 40, by1: 204, cx0: 128, cx1: 225, cy0: 34, cbelt: 96, croof: 168, ch0: 26, ch1: 40, rib: 58, fw: 158, rearW: [[-130, 24]], r: 24, tank: [40, 100], gx0: -100, gx1: 120, seatY: 54 },
        lorry: { color: "#d9dcd8", cab: "#3b6fb0", W: 140, xb: -300, bx1: 182, by0: 42, by1: 226, cx0: 190, cx1: 300, cy0: 38, cbelt: 112, croof: 196, ch0: 28, ch1: 42, rib: 60, fw: 246, rearW: [[-238, 26], [-180, 26]], r: 26, tank: [110, 170], gx0: -150, gx1: 170, deflector: true, seatY: 60 },
      };
      for (const k of ["box_truck", "lorry"]) { const Q = TRK[k]; KIND[k] = { L: Q.cx1 - Q.xb, W: Q.W, halfW: Q.W / 2, foot: [Q.xb, Q.cx1 + 4, -Q.W / 2, Q.W / 2], wb: Q.fw - Q.rearW[Q.rearW.length > 1 ? 1 : 0][0], pivot: [0, 0, 0], vib: 0.6, sinkDepth: 22, color: Q.color,
        seats: { driver: [Q.cx0 + 40, Q.seatY, -Q.W * 0.25], passenger: [Q.cx0 + 40, Q.seatY, Q.W * 0.25] }, seatPose: { driver: "drive" }, front: [],
        points: { nose: [Q.cx1, 40, 0], tail: [Q.xb, 60, 0], roof: [0, Q.by1, 0], door: (o) => [Q.cx0 + 40, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (Q.W / 2 + 14)] },
        exhaust: { p: [Q.cx0 - 4, Q.ch0, -Q.W / 2 + 10], back: 20, up: 0.6 }, beam: [Q.cx1, Q.W / 2], smokeAt: [Q.cx1 - 20, Q.cbelt, 0], hitch: [Q.xb - 8, 26, 0],
        build: (o) => truck(o, Q) }; }

      // ---------------- tractor (type "tractor"): narrow hood + grille, big lugged rear tyres under arched mudguards, open seat
      // (or `cab: true`), steering wheel, exhaust stack, fuel tank, steps, drawbar + linkage, lamps, an amber beacon
      KIND.tractor = { L: 238, W: 134, halfW: 62, foot: [-118, 120, -67, 67], wb: 124, pivot: [0, 0, 0], vib: 0.7, sinkDepth: 22, color: "#c8322a",
        seats: { driver: [-50, 48, 0], back: [-110, 26, -10], back2: [-116, 26, 12] }, seatPose: { driver: "drive", back: "stand", back2: "stand" }, front: [],
        points: { hitch: [-118, 22, 0], seat: [-52, 80, 0], stack: [70, 134, -10], nose: [120, 40, 0] },
        exhaust: { p: [70, 134, -10], back: 8, up: 1.6, col: "#55575b" }, beam: [120, 40], smokeAt: [80, 88, 0], hitch: [-118, 22, 0],
        build(o) {
          const col = o.color || this.color, dark = "#3b3f44", parts = [], lines = [], rim = o.rims || shadeHex(col, 1.06);
          parts.push({ M: box(-40, 108, 24, 46, -15, 15), mat: { fill: "#4a4f55", lw: 1.6 } });
          const hA = ring8(-16, 110, -21, 21, 44, 6, 0), hB = ring8(-16, 108, -21, 21, 78, 7, 0), hC = ring8(-14, 98, -16, 16, 88, 6, 0);
          const hDec = [{ p: quadOn(hA, hB, 0, 0.12, 0.88, 0.08, 0.94), n: [1, 0, 0], fill: "#1d2124", stroke: INK, sw: 0.7 }, ...[0.25, 0.4, 0.55, 0.7, 0.85].map((v) => ({ p: [onBand(hA, hB, 0, 0.14, v), onBand(hA, hB, 0, 0.86, v)], n: [1, 0, 0], open: true, stroke: "#55595e", sw: 0.9 })),
            { p: quadOn(hB, hC, 0, 0.06, 0.3, 0.2, 0.85), n: [0.6, 0.8, 0], role: "head", halo: 12, stroke: INK, sw: 0.6 }, { p: quadOn(hB, hC, 0, 0.7, 0.94, 0.2, 0.85), n: [0.6, 0.8, 0], role: "head", halo: 12, stroke: INK, sw: 0.6 }];
          for (const [i, s] of [[2, -1], [6, 1]]) { for (const v of [0.3, 0.45, 0.6, 0.75]) hDec.push({ p: [onBand(hA, hB, i, 0.04, v), onBand(hA, hB, i, 0.3, v)], n: [0, 0, s], open: true, stroke: shadeHex(col, 0.55), sw: 0.9 }); hDec.push({ p: [onBand(hA, hB, i, 0.0, 0.02), onBand(hA, hB, i, 1, 0.02)], n: [0, 0, s], open: true, stroke: shadeHex(col, 0.55), sw: 0.7 }); }
          parts.push({ M: loft([hA, hB, hC], N8), mat: { fill: col }, dec: hDec });
          parts.push({ M: box(108, 120, 26, 54, -19, 19, 4, 0), mat: { fill: dark, lw: 1.6 }, dec: [...[32, 38, 44].map((y) => ({ p: [[120.2, y, -15], [120.2, y, 15]], n: [1, 0, 0], open: true, stroke: "#5b6066", sw: 1 }))] });
          parts.push({ M: shift(cylY(3.4, 0, 46, 8), [70, 88, -10]), mat: { fill: "#2b2d2f", lw: 1.4 } });
          parts.push({ M: shift(box(-4, 4, 0, 3, -4, 4), [70, 134, -10]), mat: { fill: "#2b2d2f", lw: 1 } });
          parts.push({ M: shift(cylY(3, 0, 24, 8), [52, 88, 10]), mat: { fill: "#9aa1a7", lw: 1.2 } });
          parts.push({ M: box(-38, -14, 46, 74, -22, 22, 2, 2), mat: { fill: col }, dec: [{ p: [[-26, 74.3, -8], [-20, 74.3, -8], [-20, 74.3, -2], [-26, 74.3, -2]], n: [0, 1, 0], fill: "#2b2d2f" }] });
          parts.push({ M: box(-22, -12, 74, 94, -11, 11), mat: { fill: "#2b2f34", lw: 1.3 } });
          parts.push({ M: box(-74, -18, 44, 48, -46, 46), mat: { fill: "#4a4f55", lw: 1.3 } });
          parts.push({ M: box(-66, -42, 74, 80, -15, 15, 2, 2), mat: { fill: "#2b2f34", lw: 1.3, layer: "back" } });
          parts.push({ M: plateXY([-64, 78], [-72, 106], 6, -14, 14), mat: { fill: "#2b2f34", lw: 1.3, layer: "back" } });
          parts.push({ M: box(-52, -40, 34, 48, -50, 50), mat: { fill: dark, lw: 1.4 } });
          parts.push({ M: box(-118, -52, 18, 26, -5, 5), mat: { fill: dark, lw: 1.4 } });
          parts.push({ M: box(-124, -112, 16, 28, -9, 9), mat: { fill: "#2b2d2f", lw: 1.2 } });
          for (const s of [-1, 1]) {
            const zz = s > 0 ? [40, 70] : [-70, -40], R = 47, cx = -46, cy = 42, A = [12, 52, 90, 128, 168].map((d) => d * D2R);
            for (let k = 0; k < A.length - 1; k++) parts.push({ M: plateXY([cx + R * Math.cos(A[k]), cy + R * Math.sin(A[k])], [cx + R * Math.cos(A[k + 1]), cy + R * Math.sin(A[k + 1])], 3.2, zz[0], zz[1]), mat: { fill: col, lw: 1.6 } });
            parts.push({ M: box(-98, -90, 44, 54, s > 0 ? 56 : -66, s > 0 ? 66 : -56), mat: { fill: dark, lw: 1.1 }, dec: [lampQ(-98.3, 46, 52, s > 0 ? 57 : -65, s > 0 ? 65 : -57, -1, "tail", 8)] });
            parts.push({ M: box(-6, 6, 88, 96, s > 0 ? 50 : -62, s > 0 ? 62 : -50), mat: { fill: dark, lw: 1.1 }, dec: [lampQ(6.3, 89, 95, s > 0 ? 51 : -61, s > 0 ? 61 : -51, 1, "work", 9)] });
            parts.push({ M: box(-38, -22, 28, 32, s > 0 ? 40 : -54, s > 0 ? 54 : -40), mat: { fill: "#5b6066", lw: 1 } });
            lines.push({ pts: [[[-52, 42, s * 26], [-102, 30, s * 18]]], st: { col: "#5b6066", w: 2.6 } });
          }
          lines.push({ pts: [[[-52, 70, 0], [-98, 52, 0]], [[-16, 94, 0], [-28, 108, 0]]], st: { col: "#3b3f44", w: 2.4 } });
          { const c = [-30, 109, 0], a = [0, 0, 1], b = [-0.5, 0.86, 0]; lines.push({ pts: [circ(14, (q) => v3.add(c, v3.add(v3.mul(a, 12 * Math.cos(q)), v3.mul(b, 12 * Math.sin(q))))).concat([v3.add(c, v3.mul(a, 12))])], st: { col: "#1d2024", w: 2.2 } }); }
          if (o.cab) {
            const gA = ring8(-84, -6, -40, 40, 92, 4, 4), gB = ring8(-82, -10, -38, 38, 160, 4, 4);
            parts.push({ M: loft([gA, gB], N8), mat: { fill: "#232427", inner: true, innerFill: INT, glassFill: o.glassColor || "#a9c7d4", glassA: o.glass ?? 0.32, glassFrame: "#1a1c1e", skip: ["bot", "top"], keys: { F0: { glass: true }, L0: { glass: true }, R0: { glass: true }, B0: { glass: true } } } });
            parts.push({ M: box(-88, -2, 160, 168, -44, 44, 4, 4), mat: { fill: o.roof || col } });
            parts.push({ M: shift(box(-6, 6, 0, 8, -6, 6), [-60, 168, -30]), mat: { fill: "#3b3f44", lw: 1 }, dec: [{ p: [[-66, 8.2 + 168, -36], [-54, 8.2 + 168, -36], [-54, 8.2 + 168, -24], [-66, 8.2 + 168, -24]], n: [0, 1, 0], role: "beacon", halo: 16 }] });
          } else parts.push({ when: (o2) => !!o2.beacon, M: shift(box(-5, 5, 0, 8, -5, 5), [-54, 96, -62]), mat: { fill: "#3b3f44", lw: 1 }, dec: [{ p: [[-59, 104.2, -67], [-49, 104.2, -67], [-49, 104.2, -57], [-59, 104.2, -57]], n: [0, 1, 0], role: "beacon", halo: 16 }] });
          const wheels = wheelSet([{ x: -46, r: 42, w: 26, z: 54, lug: true, spokes: 6 }, { x: -46, r: 42, w: 26, z: -54, lug: true, spokes: 6 }, { x: 78, r: 22, w: 14, z: 38, steer: 1 }, { x: 78, r: 22, w: 14, z: -38, steer: 1 }], o.tyre || "#262626", rim);
          return { parts, lines, wheels };
        } };
      // ---------------- cattle trailer: slatted silver box, rounded front, tandem axle, A-frame tongue + jack, back ramp; with `tow` the coupler
      // rides the tug's hitch and the axle follows the drawbar's track in 3-D (a tractrix through any turn)
      KIND.cattle_trailer = { L: 434, W: 120, halfW: 60, foot: [-182, 258, -60, 60], wb: 1, towed: true, coupler: [252, 22], axle: -10, pivot: [0, 0, 0], vib: 0.2, sinkDepth: 16, color: "#c9ced2",
        seats: { driver: [0, 30, 0], in1: [-80, 30, -20], in2: [60, 30, 20] }, front: [],
        points: { ramp: [-280, 0, 0], coupler: [252, 22, 0], tail: [-178, 40, 0] },
        build(o) {
          const col = o.color || this.color, parts = [], lines = [], sh = shadeHex(col, 0.62);
          const A = ring8(-176, 182, -60, 60, 30, 30, 2), B = ring8(-176, 182, -60, 60, 150, 30, 2), Cr = ring8(-172, 176, -54, 54, 157, 26, 2);
          const uS = (x, i) => (i === 2 ? (A[2][0] - x) / (A[2][0] - A[3][0]) : (x - A[6][0]) / (A[7][0] - A[6][0])), vY = (y) => (y - 30) / 120;
          const dec = [];
          for (const [i, s] of [[2, -1], [6, 1]]) {
            for (const [y0, y1] of [[96, 103], [110, 117], [124, 131], [138, 144]]) dec.push({ p: quadOn(A, B, i, 0.02, 0.98, vY(y0), vY(y1)), n: [0, 0, s], fill: "#1f2428", fo: 0.88, stroke: INK, sw: 0.4 });
            for (let x = -120; x < 176; x += 58) dec.push({ p: [onBand(A, B, i, uS(x, i), 0.02), onBand(A, B, i, uS(x, i), 0.99)], n: [0, 0, s], open: true, stroke: sh, sw: 1.4 });
            dec.push({ p: quadOn(A, B, i, 0, 1, 0, vY(38)), n: [0, 0, s], fill: shadeHex(col, 0.8) }, { p: [onBand(A, B, i, 0, vY(68)), onBand(A, B, i, 1, vY(68))], n: [0, 0, s], open: true, stroke: sh, sw: 0.9 });
            for (const k of [1, 7]) for (const [y0, y1] of [[96, 103], [110, 117], [124, 131], [138, 144]]) if ((s < 0 && k === 1) || (s > 0 && k === 7)) dec.push({ p: quadOn(A, B, k, 0.1, 0.9, vY(y0), vY(y1)), n: [0.7, 0, s * 0.7], fill: "#1f2428", fo: 0.88 });
          }
          for (const [y0, y1] of [[96, 103], [110, 117], [124, 131], [138, 144]]) dec.push({ p: quadOn(A, B, 0, 0.05, 0.95, vY(y0), vY(y1)), n: [1, 0, 0], fill: "#1f2428", fo: 0.88 });
          dec.push(lampQ(-176.3, 40, 56, -58, -50, -1, "tail", 9), lampQ(-176.3, 40, 56, 50, 58, -1, "tail", 9));
          const rampDec = (o2, t) => { const v = clamp(keyAt(o2.ramp, t, 0), 0, 1); return v > 0.02 ? dec.concat([{ p: [[-176.4, 34, -52], [-176.4, 34, 52], [-176.4, 138, 52], [-176.4, 138, -52]], n: [-1, 0, 0], fill: "#23272b", stroke: INK, sw: 0.6 }]).concat(o2.straw !== false ? [{ p: [[-176.5, 36, -40], [-176.5, 40, -30], [-176.5, 37, -10], [-176.5, 41, 8], [-176.5, 36, 30]], n: [-1, 0, 0], open: true, stroke: "#d8bd6a", sw: 1.6 }] : []) : dec; };
          parts.push({ M: loft([A, B, Cr], N8), mat: { fill: col }, dec: rampDec });
          parts.push({ M: box(-168, 174, 22, 30, -38, 38), mat: { fill: "#3a3d40", lw: 1.4, z: 14 } });
          lines.push({ pts: [[[182, 24, -44], [252, 22, 0], [182, 24, 44]]], st: { col: "#4a4f55", w: 4 } });
          parts.push({ M: box(244, 260, 16, 26, -5, 5), mat: { fill: "#2e3134", lw: 1.2 } });
          parts.push({ M: shift(cylY(2.6, 0, 26, 8), [214, 0, 8]), mat: { fill: "#4a4f55", lw: 1 } });
          parts.push({ M: shift(box(-6, 6, 0, 3, -5, 5), [214, 0, 8]), mat: { fill: "#4a4f55", lw: 1 } });
          // the back ramp: hinged at the floor, swings down to the ground (`ramp` 0 shut … 1 down)
          parts.push({ M: box(-4, 0, 0, 104, -54, 54), T: (o2, t) => TT2(Tl([-176, 30, 0]), Tl(null, RZl(clamp(keyAt(o2.ramp, t, 0), 0, 1) * 106.7 * D2R))), mat: { fill: shadeHex(col, 0.92) },
            dec: [...[16, 34, 52, 70, 88].map((y) => ({ p: [[-4.3, y, -50], [-4.3, y, 50]], n: [-1, 0, 0], open: true, stroke: sh, sw: 1.4 })), ...[16, 34, 52, 70, 88].map((y) => ({ p: [[0.3, y, -50], [0.3, y, 50]], n: [1, 0, 0], open: true, stroke: sh, sw: 1.4 }))] });
          const wheels = wheelSet([{ x: -34, r: 20, w: 15, z: 52 }, { x: -34, r: 20, w: 15, z: -52 }, { x: 14, r: 20, w: 15, z: 52 }, { x: 14, r: 20, w: 15, z: -52 }], o.tyre || TYRE, o.rims || "#c9ccd0");
          const extra = (E, o2, t, P, D) => { for (const s2 of [-1, 1]) addFlat(D, P.T, [{ p: [[-60, 30, s2 * 60.3], [-60, 44, s2 * 60.3], [-44, 48, s2 * 60.3], [24, 48, s2 * 60.3], [40, 44, s2 * 60.3], [40, 30, s2 * 60.3]], n: [0, 0, s2], fill: "#17191b", stroke: INK, sw: 0.8 }], [-10, 20, s2 * 52], 3); };
          return { parts, lines, wheels, extra };
        } };

      // ---------------- combine harvester (header to +x): threshing body, grain tank + extension (grain inside), engine deck, exhaust stack,
      // a high glass cab on a railed platform, the side ladder, the folded unloading auger, the feeder house and the header (back wall,
      // pan, end plates, crop dividers, cutter bar + oscillating knife, cross auger with flights, the bat REEL on its arms with tines),
      // big lugged drive tyres + small rear steer tyres, straw hood + spreaders, beacons, work lights, lamps. Every v08 key works.
      const CBK = { hFront: 346, hBack: 186, tail: -304, hw: 250, wF: 92, wR: -212, bodyHW: 112 };
      const hdr24 = (o, t) => clamp(o.header == null ? 1 : keyAt(o.header, t, 1), 0, 1);
      const cut24 = (o, t) => inRanges(o.run, t) && hdr24(o, t) < 0.35 && !(o.choke != null && t >= o.choke);
      function reel24(o, t) { // the reel's angle (deg): eases up / runs down, jams at a choke (grid-integrated like the v08 reel)
        const n = Math.max(0, Math.floor(t / DT)); if (!o._rA24) hid(o, "_rA24", { a: [0], w: [0] }); const R = o._rA24;
        for (let i = R.a.length; i <= n + 1; i++) { const tt = (i - 1) * DT, ch = o.choke != null && tt >= o.choke, on = inRanges(o.run, tt) && !ch; const base = o.reel == null ? 0.75 : typeof o.reel === "number" ? o.reel : keyAt(o.reel, tt, 0.75), tgt = on ? base * (hdr24(o, tt) < 0.5 ? 1 : 0.45) : 0; const w0 = R.w[i - 1], tau = tgt > w0 ? 0.6 : ch && tt < o.choke + 0.3 ? 0.05 : 0.9, w = w0 + (tgt - w0) * Math.min(1, DT / tau); R.w.push(w); R.a.push(R.a[i - 1] + w * 360 * DT); }
        const u = t / DT - n; return lerp(R.a[n], R.a[Math.min(n + 1, R.a.length - 1)], u);
      }
      const side24 = (o) => { if (o._side24) return o._side24; if (o.ladder === "left") return hid(o, "_side24", -1); if (o.ladder === "right") return hid(o, "_side24", 1); const P = pose(o, 0); return hid(o, "_side24", Math.cos(P.psi * D2R) >= 0 ? 1 : -1); };
      const hdrT = (o, t) => Tpiv(RZl(hdr24(o, t) * 13 * D2R), [146, 116, 0]);
      KIND.combine = { L: 680, W: 260, halfW: 100, foot: [-304, 376, -140, 140], footPts: [[-304, -112], [-304, 112], [186, -254], [186, 254], [376, -254], [376, 254]], wb: 304, pivot: [92, 0, 0], vib: 0.55, sinkDepth: 30, color: "#a8352e",
        seats: { driver: [104, 190, -6], platform: [36, 176, 82], ladder: [6, 94, 106] }, seatPose: { driver: "drive", platform: "stand", ladder: "climb_hold" }, front: ["platform", "ladder"],
        seatsOf: (o) => { const s = side24(o); return { driver: [104, 190, -6], platform: [36, 176, s * 82], ladder: [6, 94, s * 106] }; },
        points: { ladder_foot: (o) => [-6, 0, side24(o) * 108], ladder_top: (o) => [14, 176, side24(o) * 98], platform: (o) => [36, 176, side24(o) * 82], cab: [104, 214, 0], header: [346, 0, 0], reel: [282, 106, 0], stack: [-226, 284, -44] },
        build(o) {
          const LV = ({ red: { color: "#a8352e", roof: "#232427", cab: "#232427", reel: "#b8402f" }, green: { color: "#4f8a3c", roof: "#e9ebe6", cab: "#3e6f2f", reel: "#d9a83a" } })[o.livery || "red"] || {};
          const col = o.color || LV.color || this.color, cabC = o.cab || LV.cab || col, roofC = o.roof || LV.roof || "#e9ebe6", reelC = o.reel_color || LV.reel || "#d9a83a", rim = o.rims || "#c9ccc6", steel = "#5b6066", dk = shadeHex(col, 0.74), sh = shadeHex(col, 0.6);
          const parts = [], lines = [], s = side24(o);
          // threshing body
          const bA = ring8(-284, 150, -84, 84, 56, 0, 10), bB = ring8(-280, 146, -88, 88, 200, 0, 12);
          const uS = (x, i) => (i === 2 ? (bA[2][0] - x) / (bA[2][0] - bA[3][0]) : (x - bA[6][0]) / (bA[7][0] - bA[6][0])), vY = (y) => (y - 56) / 144;
          const bDec = [];
          for (const [i, sd] of [[2, -1], [6, 1]]) {
            for (const y of [156, 164, 172, 180, 188]) bDec.push({ p: [onBand(bA, bB, i, uS(-262, i), vY(y)), onBand(bA, bB, i, uS(-168, i), vY(y))], n: [0, 0, sd], open: true, stroke: "#2b2d2f", sw: 1.6 });
            bDec.push({ p: quadOn(bA, bB, i, uS(-264, i), uS(-166, i), vY(150), vY(194)), n: [0, 0, sd], fill: "none", stroke: sh, sw: 1 });
            for (const [x0, x1] of [[-126, -44], [-34, 50], [60, 140]]) bDec.push({ p: quadOn(bA, bB, i, uS(x0, i), uS(x1, i), vY(76), vY(184)), n: [0, 0, sd], fill: "none", stroke: sh, sw: 0.9 }, { p: quadOn(bA, bB, i, uS(x1 - 14, i), uS(x1 - 6, i), vY(128), vY(134)), n: [0, 0, sd], fill: "#2b2d2f" });
            bDec.push({ p: quadOn(bA, bB, i, 0, 1, 0, vY(70)), n: [0, 0, sd], fill: dk, stroke: "none" });
            bDec.push({ p: [onBand(bA, bB, i, 0.01, vY(118)), onBand(bA, bB, i, 0.99, vY(118))], n: [0, 0, sd], open: true, stroke: "#d9dcd6", sw: 1.6 }, { p: [onBand(bA, bB, i, 0.01, vY(122)), onBand(bA, bB, i, 0.99, vY(122))], n: [0, 0, sd], open: true, stroke: "#2b2d2f", sw: 0.6 });
            for (let x = -244; x <= -150; x += 8) bDec.push({ p: [onBand(bA, bB, i, uS(x, i), vY(76)), onBand(bA, bB, i, uS(x, i), vY(104))], n: [0, 0, sd], open: true, stroke: "#2b2d2f", sw: 1.4 });
            for (const x of [-236, -60, 30, 120]) bDec.push({ p: circ(8, (q) => onBand(bA, bB, i, uS(x + 3 * Math.cos(q), i), vY(66 + 3 * Math.sin(q)))), n: [0, 0, sd], fill: "#2b2d2f" });
          }
          bDec.push(lampQ(150.3, 148, 158, -80, -62, 1, "head", 14), lampQ(150.3, 148, 158, 62, 80, 1, "head", 14));
          const rot = (o2, t) => (inRanges(o2.run, t) ? t * 400 : 0) * D2R;
          const bodyDec = (o2, t) => { const a = rot(o2, t), d = bDec.slice(); for (const sd of [-1, 1]) { const z = sd * 88.3, c = [-140, 176]; d.push({ p: circ(16, (q) => [c[0] + 18 * Math.cos(q), c[1] + 18 * Math.sin(q), z]), n: [0, 0, sd], fill: "#3a3d40", stroke: INK, sw: 0.8 }); for (let k = 0; k < 4; k++) { const q = a * sd + (k * Math.PI) / 4; d.push({ p: [[c[0] - 16 * Math.cos(q), c[1] - 16 * Math.sin(q), z * 1.001], [c[0] + 16 * Math.cos(q), c[1] + 16 * Math.sin(q), z * 1.001]], n: [0, 0, sd], open: true, stroke: "#7d8287", sw: 1.1 }); } } return d; };
          parts.push({ M: loft([bA, bB], N8), mat: { fill: col }, dec: bodyDec });
          // straw hood + rear lamps + rear grille
          const sA = ring8(-304, -280, -64, 64, 50, 0, 6), sB = ring8(-300, -280, -66, 66, 112, 0, 6);
          parts.push({ M: loft([sA, sB], N8), mat: { fill: dk, keys: { F0: { innerOnly: true } } }, dec: [lampQ(-304.3, 92, 104, -60, -48, -1, "tail", 9), lampQ(-304.3, 92, 104, 48, 60, -1, "tail", 9), ...[62, 70, 78].map((y) => ({ p: [[-304.3, y, -40], [-304.3, y, 40]], n: [-1, 0, 0], open: true, stroke: "#2b2d2f", sw: 1.2 }))] });
          parts.push({ M: box(-276, -150, 200, 220, -74, 74), mat: { fill: dk }, dec: [...[-262, -248, -234, -220, -206, -192, -178, -164].map((x) => ({ p: [[x, 220.3, -64], [x, 220.3, 64]], n: [0, 1, 0], open: true, stroke: "#2b2d2f", sw: 1.4 })), ...[206, 212].map((y) => ({ p: [[-276.3, y, -66], [-276.3, y, 66]], n: [-1, 0, 0], open: true, stroke: "#2b2d2f", sw: 1.2 }))] });
          // grain tank + extension (open: the grain shows)
          const tA = ring8(-150, 74, -90, 90, 200, 6, 6), tB = ring8(-160, 86, -100, 100, 246, 10, 10), eB = ring8(-162, 88, -102, 102, 258, 10, 10);
          parts.push({ M: loft([tA, tB], N8), mat: { fill: col, skip: ["top"] }, dec: [...[[2, -1], [6, 1]].flatMap(([i, sd]) => [{ p: quadOn(tA, tB, i, 0.12, 0.2, 0.3, 0.72), n: [0, 0.3, sd], fill: "#2e3a46", stroke: INK, sw: 0.6 }, { p: quadOn(tA, tB, i, 0.24, 0.32, 0.3, 0.72), n: [0, 0.3, sd], fill: "#2e3a46", stroke: INK, sw: 0.6 }, { p: [onBand(tA, tB, i, 0, 0.96), onBand(tA, tB, i, 1, 0.96)], n: [0, 0.3, sd], open: true, stroke: "#d9dcd6", sw: 1.2 }]), { p: [onBand(tA, tB, 2, 0.5, 0.05), onBand(tA, tB, 2, 0.5, 0.95)], n: [0, 0.3, -1], open: true, stroke: sh, sw: 0.8 }, { p: [onBand(tA, tB, 6, 0.5, 0.05), onBand(tA, tB, 6, 0.5, 0.95)], n: [0, 0.3, 1], open: true, stroke: sh, sw: 0.8 }] });
          parts.push({ M: box(-156, 82, 238, 250, -96, 96, 8, 8), mat: { fill: o.grain || "#d9b85c", flat: true, ink: false, z: 2 }, dec: [...[-120, -60, 0, 50].map((x) => ({ p: [[x, 250.3, -60], [x + 18, 250.3, -40], [x + 4, 250.3, 10], [x + 24, 250.3, 40]], n: [0, 1, 0], open: true, stroke: "#b8963e", sw: 1 }))] });
          parts.push({ M: loft([tB, eB], N8), mat: { fill: shadeHex(col, 0.86), inner: true, innerFill: shadeHex(col, 0.55), skip: ["top", "bot"] } });
          // exhaust stack
          parts.push({ M: shift(cylY(5, 0, 62, 10), [-226, 220, -44]), mat: { fill: "#2b2d2f", lw: 1.4 } });
          parts.push({ M: shift(box(-7, 7, 0, 3, -7, 7), [-226, 282, -44]), mat: { fill: "#2b2d2f", lw: 1 } });
          // cab: lower panel tub + glass house + roof (work lamps, beacons)
          const cA = ring8(56, 152, -58, 58, 176), cB = ring8(56, 152, -58, 58, 192), gA = ring8(56, 152, -57, 57, 192, 6, 4), gB = ring8(56, 162, -62, 62, 262, 6, 4);
          parts.push({ M: loft([cA, cB], N8), mat: { fill: cabC, inner: true, innerFill: INT, skip: ["top"] } });
          const uG = (x, i) => (i === 2 ? (gA[2][0] - x) / (gA[2][0] - gA[3][0]) : (x - gA[6][0]) / (gA[7][0] - gA[6][0]));
          const gDec = [];
          for (const [i, sd] of [[2, -1], [6, 1]]) { const a = uG(110, i), b = uG(104, i); gDec.push({ p: [onBand(gA, gB, i, Math.min(a, b), 0), onBand(gA, gB, i, Math.max(a, b), 0), onBand(gA, gB, i, Math.max(a, b), 1), onBand(gA, gB, i, Math.min(a, b), 1)], n: [0, 0.1, sd], fill: cabC, stroke: INK, sw: 0.6 }); if (sd === s) gDec.push({ p: [onBand(gA, gB, i, uG(70, i), 0.52), onBand(gA, gB, i, uG(76, i), 0.52)], n: [0, 0.1, sd], open: true, stroke: "#c9ccc6", sw: 1.4 }); }
          for (const u of [0.15, 0.55]) gDec.push({ p: [onBand(gA, gB, 0, u, 0.03), onBand(gA, gB, 0, u + 0.28, 0.2)], n: [1, -0.1, 0], open: true, stroke: "#1a1c1e", sw: 1.3 });
          parts.push({ M: loft([gA, gB], N8), mat: { fill: cabC, inner: true, innerFill: INT, glassFill: o.glassColor || "#a9c7d4", glassA: o.glass ?? 0.36, glassFrame: "#141516", skip: ["bot", "top"], keys: { F0: { glass: true }, L0: { glass: true }, R0: { glass: true }, B0: { fill: cabC } } }, dec: gDec });
          const rA = ring8(50, 170, -68, 68, 262, 8, 6), rB = ring8(54, 166, -64, 64, 272, 8, 6);
          parts.push({ M: loft([rA, rB], N8), mat: { fill: roofC }, dec: [0.08, 0.3, 0.7, 0.92].map((u) => ({ p: quadOn(rA, rB, 0, u - 0.06, u + 0.06, 0.15, 0.85), n: [1, 0, 0], role: "work", halo: 14, stroke: INK, sw: 0.5 })) });
          for (const sd of [-1, 1]) parts.push({ M: shift(box(-6, 6, 0, 9, -6, 6), [66, 272, sd * 50]), mat: { fill: "#3b3f44", lw: 1 }, dec: [{ p: [[60, 281.2, sd * 50 - 6], [72, 281.2, sd * 50 - 6], [72, 281.2, sd * 50 + 6], [60, 281.2, sd * 50 + 6]], n: [0, 1, 0], role: "beacon", halo: 18 }, { p: [[72.2, 273, sd * 50 - 5], [72.2, 280, sd * 50 - 5], [72.2, 280, sd * 50 + 5], [72.2, 273, sd * 50 + 5]], n: [1, 0, 0], role: "beacon", halo: 0 }, { p: [[59.8, 273, sd * 50 - 5], [59.8, 280, sd * 50 - 5], [59.8, 280, sd * 50 + 5], [59.8, 273, sd * 50 + 5]], n: [-1, 0, 0], role: "beacon", halo: 0 }] });
          for (const sd of [-1, 1]) mirrorArm(parts, 160, 222, 70, sd, "#232427");
          interior(o, parts, lines, { rows: [{ x: 92 }], sz: 6, sw: 34, y0: 204, h: 40, dx0: 140, dx1: 151, dy: 206, dz: 40 });
          // platform, rails, ladder
          parts.push({ M: box(10, 160, 170, 176, -96, 96), mat: { fill: steel, lw: 1.4 }, dec: [...[30, 60, 90, 120, 150].map((x) => ({ p: [[x, 176.3, -92], [x, 176.3, 92]], n: [0, 1, 0], open: true, stroke: "#3b3f44", sw: 0.6 }))] });
          const rails = []; for (const sd of [-1, 1]) { rails.push([[12, 216, sd * 96], [150, 216, sd * 96], [162, 216, sd * 72]]); rails.push([[12, 196, sd * 96], [150, 196, sd * 96]]); for (const x of [12, 80, 150]) rails.push([[x, 176, sd * 96], [x, 216, sd * 96]]); }
          rails.push([[12, 216, -96], [12, 216, -60]], [[12, 216, 96], [12, 216, 60]]);
          lines.push({ pts: rails.slice(0, rails.length / 2 - 1), st: { col: "#d9dcd6", w: 1.8 } }); lines.push({ pts: rails.slice(rails.length / 2 - 1), st: { col: "#d9dcd6", w: 1.8 } });
          { const foot = [-6, 4, s * 108], top = [14, 172, s * 98], L = []; for (const dx of [-11, 11]) L.push([[foot[0] + dx, foot[1], foot[2]], [top[0] + dx, top[1], top[2]], [top[0] + dx, 216, top[2]]]); for (let k = 1; k < 9; k++) { const u = k / 9, p = v3.lerp(foot, top, u); L.push([[p[0] - 11, p[1], p[2]], [p[0] + 11, p[1], p[2]]]); } lines.push({ pts: L, st: { col: "#c9ccc6", w: 2.2 } }); }
          // unloading auger folded along the other side + its spout
          { const a = [-150, 236, -s * 104], b = [124, 250, -s * 114], TB = KT.TAB(a, b, [0, 1, 0]); parts.push({ M: cylZ(8, 0, 1, 10), T: () => ({ R: TB.R, t: TB.t, k: 1 }), mat: { fill: col, lw: 1.6 } }); parts.push({ M: shift(box(-7, 7, -24, 2, -7, 7), b), mat: { fill: dk, lw: 1.3 } }); parts.push({ M: shift(box(-5, 5, -30, 0, -5, 5), [-60, 236, -s * 106]), mat: { fill: steel, lw: 1.1 } }); }
          // axles
          parts.push({ M: box(-218, -206, 34, 44, -80, 80), mat: { fill: "#2e3134", lw: 1.3 } });
          parts.push({ M: box(84, 100, 46, 66, -96, 96), mat: { fill: "#2e3134", lw: 1.3 } });
          // the header group (feeder house, header, reel): raised by `header` about the feeder's back pivot
          const HG = (o2, t) => hdrT(o2, t);
          parts.push({ M: loft([[[146, 70, -52], [146, 70, 52], [146, 150, 52], [146, 150, -52]], [[198, 18, -50], [198, 18, 50], [198, 98, 50], [198, 98, -50]]], ["b", "r", "t", "l"]), T: HG, mat: { fill: col }, dec: [{ p: [[156, 141, -40], [190, 96, -40]], n: [0, 0.8, 0], open: true, stroke: sh, sw: 0.8 }, { p: [[156, 141, 40], [190, 96, 40]], n: [0, 0.8, 0], open: true, stroke: sh, sw: 0.8 }] });
          // the header is cut into five strips across its width so each strip sorts against the wheels by its own depth
          const HS = 5, hz = (k) => -CBK.hw + (2 * CBK.hw * k) / HS;
          for (let k = 0; k < HS; k++) {
            const z0 = hz(k), z1 = hz(k + 1), e0 = k === 0 ? 4 : 0, e1 = k === HS - 1 ? 4 : 0;
            parts.push({ M: box(186, 198, 0, 100, z0, z1), T: HG, mat: { fill: col }, dec: [{ p: [[185.7, 70, z0 + 2], [185.7, 70, z1 - 2]], n: [-1, 0, 0], open: true, stroke: sh, sw: 0.9 }, { p: [[185.7, 30, z0 + 2], [185.7, 30, z1 - 2]], n: [-1, 0, 0], open: true, stroke: sh, sw: 0.9 }, { p: [[198.3, 96, z0 + 2], [198.3, 96, z1 - 2]], n: [1, 0, 0], open: true, stroke: sh, sw: 1.2 }] });
            parts.push({ M: box(198, 334, 0, 6, z0 + e0, z1 - e1), T: HG, mat: { fill: "#6d7277", lw: 1.4, ink: false } });
            parts.push({ M: box(334, 346, 0, 5, z0 + e0, z1 - e1), T: HG, mat: { fill: "#3a3d40", lw: 1.3 }, dec: (o2, t) => { const kn = inRanges(o2.run, t) && !(o2.choke != null && t >= o2.choke) ? Math.sin(t * 70) * 1.6 : 0, p = []; for (let z = z0 + e0 + 4; z < z1 - e1 - 5; z += 9) p.push([346.3, 1, z + kn], [349.5, 2.5, z + 4.5 + kn]); return [{ p, n: [1, 0.2, 0], open: true, stroke: "#c9ccd0", sw: 1 }]; } });
            parts.push({ M: cylZ(17, z0 + e0 + (k === 0 ? 4 : 0), z1 - e1 - (k === HS - 1 ? 4 : 0), 12), T: (o2, t) => TT2(hdrT(o2, t), Tl([222, 34, 0])), mat: { fill: shadeHex(col, 1.08), lw: 1.6, smooth: true },
              dec: (o2, t) => { const ra = reel24(o2, t) * 1.6 * D2R, d = []; for (let z = z0 + 10; z < z1 - 16; z += 22) { const a = ra + z * 0.04, a2 = a + 0.9; d.push({ p: [[17.4 * Math.cos(a), 17.4 * Math.sin(a), z], [17.4 * Math.cos(a2), 17.4 * Math.sin(a2), z + 16]], n: [Math.cos(a + 0.45), Math.sin(a + 0.45), 0], open: true, stroke: "#3a1f1c", sw: 1.6 }); } return d; } });
            parts.push({ M: cylZ(4, z0 + (k === 0 ? 2 : 0), z1 - (k === HS - 1 ? 2 : 0), 8), T: (o2, t) => TT2(hdrT(o2, t), Tl([282, 106, 0])), mat: { fill: reelC, lw: 1.3 } });
            lines.push({ T: HG, pts: (o2, t) => { const ra = reel24(o2, t), Lb = []; for (let i = 0; i < 6; i++) { const a = -(ra + i * 60) * D2R, bx = 282 + 44 * Math.cos(a), by = 106 + 44 * Math.sin(a); Lb.push([[bx, by, Math.max(z0, -CBK.hw + 6)], [bx, by, Math.min(z1, CBK.hw - 6)]]); for (let z = z0 + 14; z < z1 - 4; z += 28) Lb.push([[bx, by, z], [bx - 3, by - 15, z]]); } return Lb; }, st: { col: reelC, w: 2.6 } });
          }
          for (const sd of [-1, 1]) {
            const prof = [[186, 0], [342, 0], [342, 10], [198, 100], [186, 100]], z0 = sd * (CBK.hw - 4), z1 = sd * (CBK.hw + 2);
            parts.push({ M: loft([prof.map(([x, y]) => [x, y, z0]), prof.map(([x, y]) => [x, y, z1])], ["a", "b", "c", "d", "e"]), T: HG, mat: { fill: col } });
            const dv = [[328, 0], [380, 3], [336, 28]];
            parts.push({ M: loft([dv.map(([x, y]) => [x, y, sd * (CBK.hw - 6)]), dv.map(([x, y]) => [x, y, sd * (CBK.hw + 4)])], ["a", "b", "c"]), T: HG, mat: { fill: dk } });
          }
          // the reel: arms + end spiders (turning with `reel` / the engine)
          lines.push({ pts: [[[190, 100, -CBK.hw + 2], [282, 106, -CBK.hw + 2]], [[190, 100, CBK.hw - 2], [282, 106, CBK.hw - 2]], [[200, 76, -CBK.hw + 2], [262, 100, -CBK.hw + 2]], [[200, 76, CBK.hw - 2], [262, 100, CBK.hw - 2]]], T: HG, st: { col: reelC, w: 3.4 } });
          for (const z of [-CBK.hw + 2, CBK.hw - 2]) lines.push({ T: HG, pts: (o2, t) => { const ra = reel24(o2, t), Lb = []; for (let i = 0; i < 6; i++) { const a = -(ra + i * 60) * D2R; Lb.push([[282, 106, z], [282 + 44 * Math.cos(a), 106 + 44 * Math.sin(a), z]]); } return Lb; }, st: { col: reelC, w: 2.6 } });
          const wheels = wheelSet([{ x: 92, r: 57, w: 40, z: 112, lug: true, spokes: 8, rimK: 0.55 }, { x: 92, r: 57, w: 40, z: -112, lug: true, spokes: 8, rimK: 0.55 }, { x: -212, r: 38, w: 26, z: 80, lug: true, steer: -1, spokes: 6 }, { x: -212, r: 38, w: 26, z: -80, lug: true, steer: -1, spokes: 6 }], o.tyre || "#2b2d2f", rim);
          return { parts, lines, wheels, extra: combineFx, ownExhaust: true };
        } };
      // the combine's moving bits that are not solids: straw over the cutter bar, chaff out of the back, dust round the header, the choke
      // burst, the exhaust (grey running, black at a start / the choke / the last puff), slapping hands on the glass facing the camera
      function combineFx(E, o, t, P, D) {
        const run = inRanges(o.run, t), seed = hash(String(o.id || "cb")) % 97, Th = TT2(P.T, hdrT(o, t)), dieT = o.die != null && o.die !== false ? o.die : o.choke != null ? o.choke + 1.3 : null;
        const spd = Math.abs(P.v) / U, cutting = cut24(o, t) && o.cut !== false && spd > 0.25, pr = (T, q) => { const w = TPt(T, q); return [PJ(P.C, w), (T.k * P.C.F) / Math.max(P.C.dmin, w[2]), w]; };
        if (cutting) {
          for (let i = 0; i < 14; i++) { const ph = (t * 1.7 + fr24(`${seed}|d${i}`)) % 1, r = fr24(`${seed}|e${i}`), z = (r * 2 - 1) * (CBK.hw - 20), x = 346 - ph * 120, y = 8 + 54 * Math.sin(Math.PI * ph) * (0.5 + 0.6 * r), a = ph * 9 + r * 6;
            const [p0, k] = pr(Th, [x, y, z]), [p1] = pr(Th, [x + Math.cos(a) * 9, y + Math.sin(a) * 9, z]); D.fx.push({ d: `M${pp(p0)}L${pp(p1)}`, fill: "none", stroke: "#d8bd6a", sw: Math.max(0.8, 1.6 * k) }); }
          for (let i = 0; i < 10; i++) { const ph = (t * 1.3 + i / 10) % 1, r = fr24(`${seed}|c${i}`), [q, k, w] = pr(P.T, [CBK.tail - 10 - ph * (90 + 70 * r), 70 - ph * 40 + 30 * Math.sin(Math.PI * ph), (r - 0.5) * 120 * (0.4 + ph)]); (w[2] > P.cc[2] ? D.bg : D.fx).push({ d: ellD(q, (2.5 + 3 * ph) * k, (1.2 + 1.2 * ph) * k), fill: "#d8c27a", op: 0.75 * (1 - ph), stroke: "none", sw: 0 }); }
          for (let i = 0; i < 4; i++) { const ph = (t * 0.7 + i / 4) % 1, [q, k] = pr(Th, [300 - ph * 50, 20 + ph * 40, (i - 1.5) * 150]); D.fx.push({ d: ellD(q, (30 + 50 * ph) * k, (12 + 18 * ph) * k), fill: "#cdbf9e", op: 0.26 * (1 - ph), stroke: "none", sw: 0 }); }
        }
        const ct = o.choke != null ? t - o.choke : -1;
        if (ct >= 0 && ct <= 1.4) for (let i = 0; i < 16; i++) { const r = fr24(`${seed}|k${i}`), a = Math.PI * (0.15 + 0.7 * r), v = 60 + 90 * fr24(`${seed}|kv${i}`), x = 300 + Math.cos(a) * v * ct * 0.8, y = 40 + Math.sin(a) * v * ct - 140 * ct * ct, z = (r - 0.5) * 360, an = ct * 12 + i; const [p0, k] = pr(Th, [x, y, z]), [p1] = pr(Th, [x + Math.cos(an) * 8, y + Math.sin(an) * 8, z]); D.fx.push({ d: `M${pp(p0)}L${pp(p1)}`, fill: "none", stroke: "#d8bd6a", sw: Math.max(0.8, 1.8 * k) }); }
        { const st = (o.run || []).find((w) => t >= w[0] && t < w[0] + 1.6), black = st || (o.choke != null && t >= o.choke && t < o.choke + 1.6), lastT = dieT != null ? t - dieT : -1;
          for (let i = 0; i < 6; i++) { let age, on2 = false, blk = black, big = 1;
            if (run) { age = (t * (st ? 2.2 : 1.1) + i / 6) % 1; on2 = true; } else if (lastT >= 0 && lastT < 2.2 && i < 3) { age = clamp((lastT - i * 0.12) / 2, 0, 1); on2 = lastT >= i * 0.12; blk = true; big = 1.7; }
            if (!on2) continue;
            const base = TPt(P.T, [-226, 286, -44]), w = v3.add(base, v3.add([0, age * 70 * P.kS, 0], v3.mul(P.fwd, -age * 30 * P.kS))), q = PJ(P.C, w), k = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]);
            D.fx.push({ d: circD(q, (5 + age * 18) * big * k), fill: blk ? "#1e1f21" : "#6b6e72", op: (blk ? 0.8 : 0.5) * (1 - age), stroke: "none", sw: 0 }); } }
        // slapping hands on the glass that faces the camera most
        const SL = (o.slap || []).map((q) => (typeof q === "number" ? { t: q } : q)); if (!SL.length) return;
        const cc = TPt(P.T, [104, 226, 0]), vd = v3.norm(v3.sub(D.cam, cc)), cand = [["L", v3.mul(P.rgt, -1)], ["R", P.rgt], ["F", P.fwd]].map(([k2, n]) => [k2, v3.dot(n, vd)]).sort((a, b) => b[1] - a[1])[0];
        if (cand[1] < 0.12) return;
        const ed = cand[0] === "F" ? [[152, 192, -50], [152, 192, 50]] : cand[0] === "L" ? [[148, 192, -58], [64, 192, -58]] : [[64, 192, 58], [148, 192, 58]];
        SL.forEach((q, si) => {
          const u = q.u ?? fr24(`${o.id}|sl${si}`) * 0.8 + 0.1, du = q.dur ?? 1.6, tau = t - q.t; if (tau < 0 || tau > du + 1.6) return;
          const pb = v3.lerp(ed[0], ed[1], u), a = PJ(P.C, TPt(P.T, ed[0])), b = PJ(P.C, TPt(P.T, ed[1])), p0 = PJ(P.C, TPt(P.T, pb)), pu = PJ(P.C, TPt(P.T, [pb[0], pb[1] + 10, pb[2]]));
          const k = Math.hypot(pu[0] - p0[0], pu[1] - p0[1]) / 10, ex = [(b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)], dn = [(p0[0] - pu[0]) / (10 * k || 1), (p0[1] - pu[1]) / (10 * k || 1)];
          const M2 = (dx, dy) => [p0[0] + (ex[0] * dx + dn[0] * dy) * k, p0[1] + (ex[1] * dx + dn[1] * dy) * k];
          const hands = q.pair === false ? [0] : [0, 1];
          for (const j of hands) {
            const tj = tau - j * 0.12, x = j ? 17 : 0, lean = j ? 5 : -4; if (tj < 0 || tj > du) continue;
            const up = EASE.out(clamp(tj / 0.2, 0, 1)), down = EASE.in(clamp((tj - du * 0.5) / (du * 0.5), 0, 1)), py = 10 - up * (32 + 4 * j) + down * 44, sq = tj > 0.18 && tj < 0.3 ? 0.84 : 1;
            const arm = `M${pp(M2(x - lean * 2, 26))}L${pp(M2(x, py + 9))}`; D.fx.push({ d: arm, fill: "none", stroke: INK, sw: 8.4 * k }, { d: arm, fill: "none", stroke: "#a3b496", sw: 5.4 * k });
            const w = 7.4 / sq, h = 8.6 * sq, palm = [M2(x - w, py + 8), M2(x - w - 1.5, py - 2), M2(x - w + 1, py - h), M2(x, py - h - 1), M2(x + w - 1, py - h), M2(x + w + 1.5, py - 2), M2(x + w, py + 8)];
            D.fx.push({ d: polyD(palm), fill: "#a3b496", stroke: INK, sw: 1.7 * k });
            let df = ""; for (const [fx, fl] of [[-5.4, 6.5], [-1.8, 8.5], [1.8, 8], [5.4, 6]]) df += `M${pp(M2(x + fx, py - h + 2))}L${pp(M2(x + fx * 1.25, py - h + 2 - fl * sq))}`; df += `M${pp(M2(x - w + 0.5, py + 1))}L${pp(M2(x - w - 4.5, py - 2))}`;
            D.fx.push({ d: df, fill: "none", stroke: INK, sw: 4.4 * k }, { d: df, fill: "none", stroke: "#a3b496", sw: 2.4 * k });
          }
          const sm = clamp(tau - du * 0.5, 0, du * 0.5); if (sm > 0) D.fx.push({ d: `M${pp(M2(0, -24))}L${pp(M2(1, -24 + sm * 34))}M${pp(M2(17, -26))}L${pp(M2(18, -26 + sm * 30))}`, fill: "none", stroke: "#cfd6d2", sw: 5 * k, op: 0.42 * clamp(1 - (tau - du) / 1.6, 0, 1) });
        });
      }

      // ---------------- the combine in the v08 kits: harvest contacts at the real header edge in any heading, the swath strip, the ladder
      const locOf = (P, x, y) => { const w = toW(P.C, x, y), dx = (w[0] - P.c[0]) / P.kS, dd = (w[1] - P.c[2]) / P.kS; return [dx * P.fwd[0] + dd * P.fwd[2], dx * P.rgt[0] + dd * P.rgt[2]]; };
      function hv(S, Cw, members, W, vo, X) {
        const out = members.map(() => null), T1 = (S.shotDur || 8) + 0.5, frac = W.frac ?? 1, Wt = W.falls || X.HV_W;
        const keys = Object.keys(X.HV_W).filter((q) => (Wt[q] || 0) > 0), tot = keys.reduce((a, q) => a + Wt[q], 0) || 1;
        const done = members.map((m) => ((m.ph * 613.7) % 1) >= frac), J0 = joints(Cw.kind === "zombie" ? POSE.z_stand() : POSE.stand());
        const bandU = Math.min((W.band ?? 4.5) * U, CBK.hw + 6), inner = (W.body ?? 1.9) * U, bumps = [];
        const covered = (P, x, y) => { const [lx, lz] = locOf(P, x, y); return lx <= CBK.hFront && lx >= CBK.tail && Math.abs(lz) <= (lx >= CBK.hBack ? CBK.hw : CBK.bodyHW); };
        const firstT = (fn, a, b) => { for (let t = a; t <= b + 1e-6; t += 1 / 30) if (fn(t)) return t; return null; };
        for (let t = Math.max(0, W.at ?? 0); t <= T1; t += 1 / 30) {
          if (!cut24(vo, t)) continue;
          const P = pose(vo, t), pc = P.px;
          members.forEach((m, i) => {
            if (done[i]) return;
            const tz = crowdClock(Cw, t), p = crowdState(Cw, m, tz), [lx, lz] = locOf(P, p.x, p.y);
            if (!(Math.abs(lz) <= bandU && lx <= CBK.hFront + 8 && lx >= CBK.hBack)) return;
            done[i] = true;
            const ms = scaleAt(S.plate, p.y, p.x, Cw.ground) * (Cw.scale || 1), r = fr24(`${Cw.seed ?? 0}|hv|${i}|${m.ph}`), r2 = fr24(`${Cw.seed ?? 0}|hv2|${i}`), r3_ = fr24(`${Cw.seed ?? 0}|hv3|${i}`);
            const outer = Math.abs(lz) > bandU * 0.66;
            let acc = 0, rs = keys[keys.length - 1]; for (const q of keys) { acc += Wt[q] / tot; if (r < acc) { rs = q; break; } }
            if (rs === "spun" && !outer) rs = keys.includes("swept") ? "swept" : keys.find((q) => q !== "spun") || "spun";
            const fm = p.mv && p.mv.u < 1 ? (p.mv.tx > p.mv.sx ? 1 : -1) : p.dir || m.face || 1, towardM = Math.sign(pc[0] - p.x) || -fm, kp = ms * U;
            let style, face = fm, lift = 0;
            if (rs === "swept") style = r2 < 0.45 ? "knees" : fm === towardM ? "fwd" : "back";
            else if (rs === "knocked") style = "fold"; else if (rs === "crumple") style = "crumple";
            else if (rs === "over") { style = "thrown"; face = P.face; lift = (0.7 + 0.4 * r2) * kp; }
            else if (rs === "back") style = fm === towardM ? "back" : "fwd"; else style = "spin";
            const along = (rs === "back" ? 1.1 + 0.5 * r2 : rs === "over" ? -0.5 : 0.25 + 0.45 * r2) * U, side = rs === "spun" ? Math.sign(lz || 1) * (0.8 + 0.6 * r3_) * U : (r3_ - 0.5) * 0.4 * U;
            let p1 = P.gpt(lx + along, lz + side); if (!p1.every(Number.isFinite)) p1 = [p.x, p.y];
            const s1 = scaleAt(S.plate, p1[1], p1[0], Cw.ground) * (Cw.scale || 1), dur = X.HV_DUR[rs], isIn = Math.abs(lz) <= inner && rs !== "spun";
            const e = { kind: "hv", t: crowdClock(Cw, t), tc: t, rs, style, face, dur, lift, p0: [p.x, p.y], p1, s0: ms, s1, vo, view: "side", inner: isIn, J0, vy: P.z };
            e.tHide = firstT((tt) => covered(pose(vo, tt), p1[0], p1[1]), t + dur * 0.7, T1);
            e.tShow = e.tHide == null ? null : firstT((tt) => !covered(pose(vo, tt), p1[0], p1[1]), e.tHide, T1);
            if (isIn) for (const [wx, amp] of [[CBK.wF, -0.55], [CBK.wR, 0.4]]) { const tw = firstT((tt) => locOf(pose(vo, tt), p1[0], p1[1])[0] <= wx, t, T1); if (tw != null) bumps.push({ t: tw, amp: amp * (0.7 + 0.6 * r2) }); }
            out[i] = e;
          });
          if (done.every(Boolean)) break;
        }
        if (bumps.length) hid(vo, "_hvB", (vo._hvB || []).concat(bumps.filter((b) => !(vo._hvB || []).some((q) => Math.abs(q.t - b.t) < 1e-6))));
        hid(vo, "_pz24", null);
        return out;
      }
      function swGeo(S, o, vo) {
        const Q = [], bandU = Math.min((o.band ?? 4.5) * U, CBK.hw), wh = (o.wheat ?? 1.0) * U, T1 = (S.shotDur || 8) + 0.5;
        const edge = (P, lx) => { const a = [P.c[0] + P.kS * (lx * P.fwd[0] - bandU * P.rgt[0]), 0, P.c[2] + P.kS * (lx * P.fwd[2] - bandU * P.rgt[2])], b = [P.c[0] + P.kS * (lx * P.fwd[0] + bandU * P.rgt[0]), 0, P.c[2] + P.kS * (lx * P.fwd[2] + bandU * P.rgt[2])]; return { a: PJ(P.C, a), b: PJ(P.C, b), au: PJ(P.C, [a[0], wh * P.kS, a[2]]), bu: PJ(P.C, [b[0], wh * P.kS, b[2]]) }; };
        const item = (A, B, t) => ({ t, q: [A.a, A.b, B.b, B.a], k: hull2([A.a, A.b, B.b, B.a, A.au, A.bu, B.bu, B.au]) });
        let prev = null;
        for (let t = 0; t <= T1 + 1e-6; t += 0.08) {
          if (!cut24(vo, t)) { prev = null; continue; }
          const P = pose(vo, t), cur = edge(P, CBK.hFront);
          if (!prev && t < 0.05 && o.lead !== false) Q.push(item(edge(P, CBK.tail), cur, -1));
          if (prev) Q.push(item(prev, cur, t));
          prev = cur;
        }
        hid(vo, "_pz24", null);
        return Q;
      }
      function climbPts(vo, t0) { const P = pose(vo, t0), s = side24(vo); return { foot: P.spt([-6, 0, s * 108]), top: P.spt([14, 176, s * 98]), plat: P.spt([36, 176, s * 82]), f: P.face }; }
      // ================================================================ motion 27: two-wheelers (2026-11-21, owner: "how are the two-wheel
      // vehicles?" → "do all of it") — guide/vehicles.md "Motion 27: two-wheelers". Vehicle kinds motorbike, dirt_bike, police_bike, scooter,
      // bicycle (type "vehicle", always 3-D: new kinds, nothing drawn before them): a slim frame of solids + lines, the front fork / bars / wheel
      // steering about the head, each wheel split in two halves (both rims read from either side), lamps by role. Lean INTO the turns
      // (atan(v·ω / g)), a side stand when parked (`stand`), `wheelie` / `stoppie` (pitch about the rear / front contact), `skid` (the rear
      // swings out, a tyre mark, dust), `crash` (it goes down on its side and slides, sparks; the rider is thrown, tumbles and lies).
      // Riders (V24.rider): side poses on the pegs / pedals (a bicycle's legs follow the cranks), front / back figures toward / away from the
      // camera, the rider tilts with the machine (the screen angle of its up axis), a foot down when it stops; rider steps `rpose`, `ride_kick`,
      // `mount` / `dismount` (stage block "motion 27: riders").
      const TW = {
        motorbike: { wb: 80, rF: 18, rR: 18, tw: 7, seatY: 46, col: "#2c4f86", lamp: "head", stand: 11, head: [-13, 38] },
        police_bike: { wb: 84, rF: 18, rR: 18, tw: 7, seatY: 47, col: "#f2f3f2", lamp: "head", stand: 11, police: true, head: [-13, 40] },
        dirt_bike: { wb: 82, rF: 20, rR: 19, tw: 6, seatY: 52, col: "#e0582a", lamp: "head", stand: 12, dirt: true, head: [-11, 44] },
        scooter: { wb: 70, rF: 12, rR: 12, tw: 6, seatY: 40, col: "#c8322a", lamp: "head", stand: 9, step: true, head: [-6, 42] },
        bicycle: { wb: 62, rF: 19, rR: 19, tw: 2.6, seatY: 48, col: "#3a3d42", lamp: null, stand: 13, pedal: true, head: [-9, 31] },
      };
      const TW_G = 545; // g in rig units / s² (9.8 m/s² × 55.6 u/m)
      function twKind(name) {
        const Q = TW[name], xF = Q.wb / 2, xR = -Q.wb / 2, hd = [xF + Q.head[0], Q.rF + Q.head[1], 0]; // the steering head (raked back from the front axle)
        const headT = (o, t, P) => Tpiv(RYl(-(P.steer || 0) * 1.15 * D2R), [hd[0], 0, 0]); // the front assembly turns about the head's vertical line
        const K = { twoW: true, TW: Q, L: Q.wb + Q.rF + Q.rR, W: 22, halfW: 11, foot: [xR - Q.rR, xF + Q.rF, -11, 11], wb: Q.wb, pivot: [0, 0, 0], vib: Q.pedal ? 0 : 0.35, sinkDepth: 10, color: Q.col,
          seats: { driver: [Q.pedal ? -6 : -10, Q.seatY - 12, 0], pillion: [-32, Q.seatY - 9, 0] }, seatPose: { driver: Q.pedal ? "tw_bicycle" : Q.step ? "tw_scooter" : "tw_moto", pillion: "tw_pillion" }, front: [],
          points: { front: [xF + Q.rF, Q.rF, 0], rear: [xR - Q.rR, Q.rR, 0], seat: [-10, Q.seatY, 0], bars: [hd[0] - 6, hd[1] + 8, 0], rearC: [xR, 0, 0], frontC: [xF, 0, 0] },
          exhaust: Q.pedal ? null : { p: [xR - 6, Q.rR * 0.9, 7], back: 14, up: 0.35, size: 0.6 }, beam: Q.lamp ? [xF + 10, 22] : null, smokeAt: [0, 30, 0], xF, xR, hd,
          build(o) {
            const col = o.color || Q.col, parts = [], lines = [], ink = { col: INK, w: 1.2, inkW: 1.4 }, steel = (c, w) => ({ col: c || "#2a2d31", w: w || 2.2, inkW: 1.6 });
            const front = (M, mat, dec) => parts.push({ M, mat, dec, T: headT });
            // the front fork, bars, lamp (steering)
            const fork = [[xF, Q.rF, 0], [hd[0], hd[1], 0]], bar = Q.pedal ? [[hd[0] - 4, hd[1] + 6, -15], [hd[0] - 2, hd[1] + 9, 0], [hd[0] - 4, hd[1] + 6, 15]] : [[hd[0] - 9, hd[1] + 9, -24], [hd[0] - 2, hd[1] + 8, -9], [hd[0] - 2, hd[1] + 8, 9], [hd[0] - 9, hd[1] + 9, 24]];
            lines.push({ pts: [fork.map((p) => [p[0], p[1], -4]), fork.map((p) => [p[0], p[1], 4])], st: steel(Q.pedal ? col : "#9aa0a6", Q.pedal ? 2 : 2.6), T: headT });
            lines.push({ pts: [bar], st: steel("#1d1f22", 2.2), T: headT });
            if (!Q.pedal && !Q.dirt) for (const s of [-1, 1]) lines.push({ pts: [[[hd[0] - 4, hd[1] + 9, s * 16], [hd[0] - 5, hd[1] + 15, s * 18]]], st: steel("#1d1f22", 1), T: headT }); // mirrors
            if (Q.lamp) front(shift(cylX(Q.dirt ? 4.2 : 5.4, -3, 3, 12), [hd[0] + 4, hd[1] - 4, 0]), { fill: "#2a2c2e", lw: 1.4 }, [{ p: circ(12, (a) => [3.2, Math.cos(a) * (Q.dirt ? 3.6 : 4.6), Math.sin(a) * (Q.dirt ? 3.6 : 4.6)]).map((p) => [p[0] + hd[0] + 4, p[1] + hd[1] - 4, p[2]]), n: [1, 0, 0], role: "head", halo: 12, stroke: INK, sw: 0.6 }]);
            // front fender
            if (!Q.pedal && !Q.step) front(plateXY([xF - Q.rF * 0.9, Q.rF * 1.5], [xF + Q.rF * 0.7, Q.rF * (Q.dirt ? 1.9 : 1.45)], 1.5, -4, 4), { fill: Q.dirt ? "#f4f4f2" : col, lw: 1.2 });
            if (Q.police) { front(box(hd[0] - 10, hd[0] + 10, hd[1] - 14, hd[1] + 8, -11, 11, 5, 2), { fill: "#f4f5f4", lw: 1.6, keys: { top: { glass: true } } }, [lampQ(hd[0] + 10.2, hd[1] - 2, hd[1] + 3, -10, -5, 1, "blue", 10), lampQ(hd[0] + 10.2, hd[1] - 2, hd[1] + 3, 5, 10, 1, "red", 10)]); }
            if (Q.step) { // scooter (motion 27 fix: rounded, not a mobility-scooter box): a curved leg shield fixed to the frame, a thin floor
              // with rounded ends, the bulging rear cowls over the engine / rear wheel, a padded saddle, a rounded front mudguard that steers
              const ring = (y, x0, x1, zh, cf, cr) => ring8(x0, x1, -zh, zh, y, cf, cr);
              parts.push({ M: loft([ring(Q.rF + 4, hd[0] - 19, hd[0] - 2, 12, 4, 3), ring(Q.rF + 12, hd[0] - 12, hd[0] - 1, 12.5, 5, 2), ring(Q.rF + 22, hd[0] - 10, hd[0] - 1, 12, 5, 2), ring(hd[1] - 10, hd[0] - 8, hd[0] - 1, 10, 4, 2), ring(hd[1] - 2, hd[0] - 6, hd[0], 6, 3, 2)], N8), mat: { fill: col, lw: 1.7 } });
              parts.push({ M: loft([ring(Q.rR + 2, xR + 8, hd[0] - 10, 8.5, 3, 4), ring(Q.rR + 6, xR + 9, hd[0] - 11, 9, 3, 4)], N8), mat: { fill: col, lw: 1.3 }, dec: [{ p: [[xR + 14, Q.rR + 6.1, -5], [hd[0] - 16, Q.rR + 6.1, -5], [hd[0] - 16, Q.rR + 6.1, 5], [xR + 14, Q.rR + 6.1, 5]], n: [0, 1, 0], fill: "#2b2d30" }] });
              parts.push({ M: loft([ring(Q.rR + 2, xR - 6, xR + 31, 8, 3, 6), ring(Q.rR + 8, xR - 14, xR + 34, 11, 5, 9), ring(Q.seatY - 12, xR - 17, xR + 31, 12, 5, 10), ring(Q.seatY - 6, xR - 15, xR + 24, 10.5, 5, 9), ring(Q.seatY - 3, xR - 10, xR + 19, 7.5, 4, 6)], N8), mat: { fill: col, lw: 1.8 }, dec: [lampQ(xR - 17.3, Q.rR + 10, Q.rR + 15, -2.5, 2.5, -1, "tail", 8)] });
              parts.push({ M: loft([ring(Q.seatY - 3, -40, -5, 8, 3, 5), ring(Q.seatY + 1, -39, -6, 8.5, 4, 6), ring(Q.seatY + 4, -34, -10, 6.5, 4, 5)], N8), mat: { fill: "#1f2023", lw: 1.3 } });
              front(loft([ring(hd[1] - 6, hd[0] - 8, hd[0] + 2, 4.5, 2, 2), ring(hd[1] + 6, hd[0] - 8, hd[0] + 3, 5.5, 2.5, 2.5), ring(hd[1] + 11, hd[0] - 6, hd[0] + 1, 4, 2, 2)], N8), { fill: col, lw: 1.5 }); // the headset cover the bars come out of
              const fA = [0.15, 0.6, 1.05, 1.5, 1.95].map((a) => [xF + Math.cos(Math.PI - a - 0.35) * (Q.rF + 3), Q.rF + Math.sin(Math.PI - a - 0.35) * (Q.rF + 3)]);
              front(loft(fA.map(([x, y], i) => [[x, y, -5], [x, y, 5], [x + 2 * Math.cos(Math.PI - [0.15, 0.6, 1.05, 1.5, 1.95][i] - 0.35), y + 2 * Math.sin(Math.PI - [0.15, 0.6, 1.05, 1.5, 1.95][i] - 0.35), 5], [x + 2 * Math.cos(Math.PI - [0.15, 0.6, 1.05, 1.5, 1.95][i] - 0.35), y + 2 * Math.sin(Math.PI - [0.15, 0.6, 1.05, 1.5, 1.95][i] - 0.35), -5]]), ["a", "b", "c", "d"]), { fill: col, lw: 1.2 });
            } else if (Q.pedal) { // bicycle: the diamond frame + saddle + chainring / crank
              const bb = [-2, 15, 0], st2 = [-14, Q.seatY - 6, 0], ht2 = [hd[0] - 1, hd[1] - 6, 0], ra = [xR, Q.rR, 0];
              lines.push({ pts: [[bb, st2], [bb, ht2], [st2, ht2], [ra, bb], [ra, st2]].map((L) => L.map((p) => [p[0], p[1], 0])), st: { col, w: 2.4, inkW: 1.6 } });
              lines.push({ pts: [[[st2[0], st2[1], 0], [st2[0] - 2, Q.seatY - 1, 0]]], st: steel("#2a2d31", 1.6) });
              parts.push({ M: box(-24, -6, Q.seatY - 1, Q.seatY + 2.5, -3.5, 3.5, 4, 2), mat: { fill: "#1e1f22", lw: 1.1 } });
              lines.push({ pts: (o2, t, P) => { const a = -(P.dist || 0) / Q.rR * 0.55, c = [bb[0], bb[1]], r = 9; const L = []; for (const s of [-1, 1]) { const aa = a + (s > 0 ? 0 : Math.PI); L.push([[c[0], c[1], s * 3], [c[0] + r * Math.cos(aa), c[1] + r * Math.sin(aa), s * 3], [c[0] + r * Math.cos(aa) + 3.5 * s * 0, c[1] + r * Math.sin(aa), s * 6]]); } L.push(circ(16, (q) => [c[0] + 6.5 * Math.cos(q), c[1] + 6.5 * Math.sin(q), 3.2]).concat([[c[0] + 6.5, c[1], 3.2]])); L.push([[c[0] + 6.5, c[1] + 0.5, 3.2], [ra[0], ra[1] + 2.4, 3.2]], [[c[0] + 6.5, c[1] - 0.5, 3.2], [ra[0], ra[1] - 2.4, 3.2]]); return L; }, st: steel("#3a3d42", 1.1) });
            } else { // motorbike / police / dirt: tank, seat, engine, tail, exhaust
              const dirt = !!Q.dirt, tankY = Q.seatY + (dirt ? 2 : 1);
              parts.push({ M: loft([ring8(-4, hd[0] - 6, -8, 8, tankY - 8, 6, 3), ring8(-2, hd[0] - 9, -9.5, 9.5, tankY + 4, 7, 4), ring8(1, hd[0] - 13, -6, 6, tankY + 9, 6, 4)], N8), mat: { fill: Q.police ? "#1f2a44" : col, lw: 2 }, dec: Q.police || dirt ? [] : [{ p: [[4, tankY + 2, 9.6], [hd[0] - 14, tankY + 5, 9.6]], n: [0, 0, 1], open: true, stroke: "#f2efe6", sw: 1.6 }, { p: [[4, tankY + 2, -9.6], [hd[0] - 14, tankY + 5, -9.6]], n: [0, 0, -1], open: true, stroke: "#f2efe6", sw: 1.6 }] });
              parts.push({ M: loft([ring8(dirt ? -40 : -34, -2, -7, 7, Q.seatY - 2, 4, 6), ring8(dirt ? -40 : -34, -4, -7.5, 7.5, Q.seatY + 3.5, 5, 7)], N8), mat: { fill: "#1b1c1f", lw: 1.6 } });
              parts.push({ M: loft([ring8(xR + 2, -30, -6, 6, Q.seatY - 8, 2, 8), ring8(xR + (dirt ? 0 : 4), -32, -6, 6, Q.seatY + 1, 3, 8)], N8), mat: { fill: dirt ? "#f2f2f0" : col, lw: 1.6 }, dec: [lampQ(xR + (dirt ? -0.2 : 3.8), Q.seatY - 5, Q.seatY - 1, -4, 4, -1, "tail", 8)] });
              parts.push({ M: loft([ring8(-14, 20, -8.5, 8.5, Q.rR + 1, 4, 5), ring8(-12, 22, -8, 8, Q.seatY - 6, 6, 5)], N8), mat: { fill: "#3b3e43", lw: 1.8 }, dec: [{ p: circ(10, (a) => [4 + 6 * Math.cos(a), Q.rR + 12 + 6 * Math.sin(a), 8.6]), n: [0, 0, 1], fill: "#8a9096", stroke: INK, sw: 0.6 }] });
              lines.push({ pts: [[[xR, Q.rR, -6], [-6, Q.rR + 6, -6]], [[xR, Q.rR, 6], [-6, Q.rR + 6, 6]]], st: steel("#2a2d31", 2.4) }); // swing arm
              parts.push({ M: shift(cylX(dirt ? 2.6 : 3.2, xR - 6, 6, 10), [0, Q.rR * (dirt ? 1.9 : 0.95), dirt ? 8 : 9]), mat: { fill: dirt ? "#5c5f63" : CHROME, smooth: true, lw: 1.2 } });
              if (Q.police) for (const s of [-1, 1]) parts.push({ M: box(xR - 2, xR + 22, Q.rR + 6, Q.rR + 24, s > 0 ? 8 : -16, s > 0 ? 16 : -8, 3, 3), mat: { fill: "#f4f5f4", lw: 1.6 }, dec: [{ p: [[xR + 2, Q.rR + 14, s * 16.2], [xR + 20, Q.rR + 14, s * 16.2]], n: [0, 0, s], open: true, stroke: "#2f5fb0", sw: 2 }] });
              if (dirt) parts.push({ M: box(-8, 22, Q.seatY - 10, Q.seatY - 2, -10, 10, 3, 3), mat: { fill: "#f2f2f0", lw: 1.4 }, dec: [{ p: [[0, Q.seatY - 9, 10.2], [18, Q.seatY - 9, 10.2], [18, Q.seatY - 3, 10.2], [0, Q.seatY - 3, 10.2]], n: [0, 0, 1], fill: col }, { p: [[0, Q.seatY - 9, -10.2], [18, Q.seatY - 9, -10.2], [18, Q.seatY - 3, -10.2], [0, Q.seatY - 3, -10.2]], n: [0, 0, -1], fill: col }] });
            }
            const half = (x, r, steer, lug) => [{ x, r, w: Q.tw / 2, z: Q.tw / 4, steer, lug, spokes: Q.pedal ? 12 : Q.dirt ? 12 : 5, rimK: Q.pedal ? 0.93 : Q.dirt ? 0.82 : 0.66 }, { x, r, w: Q.tw / 2, z: -Q.tw / 4, steer, lug, spokes: Q.pedal ? 12 : Q.dirt ? 12 : 5, rimK: Q.pedal ? 0.93 : Q.dirt ? 0.82 : 0.66 }];
            const wheels = wheelSet([...half(xF, Q.rF, 1, Q.dirt), ...half(xR, Q.rR, 0, Q.dirt)], o.tyre || TYRE, o.rims || (Q.pedal ? "#c9ced3" : Q.dirt ? "#d8d8d4" : "#b9bec2"));
            // the front wheel steers about the head (as the fork), not about its own centre
            for (const w of wheels) if (w.steer) w.headX = hd[0];
            return { parts, lines, wheels, extra: (E, o2, t, P, D) => tw27Extra(E, o2, t, P, D, K) };
          } };
        return K;
      }
      for (const k of Object.keys(TW)) KIND[k] = twKind(k);
      // per-frame dynamics of a two-wheeler: lean into the turn, the side stand, wheelie / stoppie, skid, crash — applied to P before `finish`
      const env27 = (W, t) => { if (!W) return 0; const L = Array.isArray(W) ? W : [W]; let v = 0; for (const w of L) { const a = Array.isArray(w) ? w[0] : w.at ?? 0, b = Array.isArray(w) ? w[1] : a + (w.dur ?? 1), r = Math.min(0.25, (b - a) / 3); v = Math.max(v, smooth(clamp((t - a) / r, 0, 1)) * (1 - smooth(clamp((t - (b - r)) / r, 0, 1)))); } return v; };
      const deg27 = (W, def) => { const L = Array.isArray(W) ? W : W ? [W] : []; for (const w of L) if (!Array.isArray(w) && w.deg != null) return w.deg; return def; };
      function tw27Dyn(o, t, P, K) {
        const Q = K.TW, cr = o.crash, tc = cr ? cr.at ?? 0 : Infinity;
        const lean = clamp(Math.atan((P.v * P.wr * D2R) / TW_G) / D2R, -42, 42) * (o.lean_k ?? 1);
        const still = Math.abs(P.v) < 6 && !inRanges(o.run, t);
        let roll = -lean; // + RXl = the right side down; a left turn (ω > 0) leans left
        const S27 = o._stage, ridden = !!(S27 && S27.list && S27.list.some((A) => A.ride === o.id && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b)));
        if (o.stand === true || (o.stand !== false && still && !ridden)) roll = (Q.stand || 10) * (o.standSide === "right" ? 1 : -1);
        else if (still && ridden && o.footDown !== false) roll = -4; // a foot down: it leans a little onto that side
        let pitch = P.pitch * 0.4, pv = null;
        const wh = env27(o.wheelie, t), sp = env27(o.stoppie, t);
        if (wh > 0) { pitch += deg27(o.wheelie, Q.pedal ? 22 : 34) * wh * (1 + 0.06 * Math.sin(t * 9)); pv = [K.xR, 0, 0]; }
        if (sp > 0) { pitch -= deg27(o.stoppie, 18) * sp; pv = [K.xF, 0, 0]; }
        if (t >= tc) { const u = smooth(clamp((t - tc) / 0.28, 0, 1)), side = cr.side === "far" ? 1 : -1; roll = lerp(roll, side * 82, u); pitch = lerp(pitch, 0, u); }
        for (const b of o._h27 || []) { const u = t - b.t; if (u >= 0 && u < 0.8) { const k = Math.exp(-u * 5) * Math.sin(u * 22); roll += b.sd * 7 * b.amp * k; pitch += 3 * b.amp * Math.exp(-u * 9) * Math.sin(Math.min(u, 0.14) / 0.14 * Math.PI); P.psi += -b.sd * 4 * b.amp * k; } } // motion 27 fix: a body hit = a wobble (roll + a kick of the front)
        P.roll = roll; P.pitch = pitch; if (pv) P.pv = pv;
        const sk = env27(o.skid, t); if (sk > 0) { const sd = (Array.isArray(o.skid) ? null : o.skid && o.skid.dir) ?? 1; P.psi += sd * 32 * sk; P.skid = sk; }
        if (o.bent) { P.pitch += 5; P.c[1] -= 4 * P.kS; } // H2-E042: bent rear shocks after hard landing
        for (const wb of [].concat(o.wobble || [])) { const a = wb.at ?? 0, d = wb.dur ?? 1.4, u = (t - a) / d; if (u >= 0 && u <= 1) { const env = Math.sin(Math.min(1, u * 5) * Math.PI * 0.5) * Math.pow(1 - u, 1.35), osc = Math.sin((t - a) * (wb.freq ?? 16) * 2 * Math.PI); P.steer += (wb.amp ?? 20) * env * osc; P.roll += (wb.roll ?? 12) * env * osc; P.psi += (wb.yaw ?? 8) * env * osc; P.skid = Math.max(P.skid || 0, 0.55 * env); } }
        if (t >= tc) { P.psi += (cr.spin ?? 25) * smooth(clamp((t - tc) / 0.9, 0, 1)); P.crashed = true; }
      }
      // tyre marks, dust, sparks
      function tw27Extra(E, o, t, P, D, K) {
        const marks = (W, wide) => { const L = Array.isArray(W) ? W : W ? [W] : []; for (const w of L) { const a = Array.isArray(w) ? w[0] : w.at ?? 0, b = Array.isArray(w) ? w[1] : a + (w.dur ?? 1); if (t <= a) continue; const pts = []; for (let tt = a; tt <= Math.min(t, b) + 1e-6; tt += 1 / 30) { const Pq = pose(o, tt); pts.push(Pq.gpt(K.xR, 0)); } hid(o, "_pz24", null); if (pts.length > 1) D.bg.push({ d: polyD(pts, false), fill: "none", stroke: "#1b1a18", op: 0.45, sw: Math.max(1.2, 3.2 * P.s * (wide || 1)) }); } };
        if (o.skid) marks(o.skid); if (o.crash) marks([[o.crash.at ?? 0, (o.crash.at ?? 0) + 3]], 2.2);
        const dusty = (P.skid > 0.2 && Math.abs(P.v) > 20) || (K.TW.dirt && P.run && P.acc > 60);
        if (dusty) { const base = P.gpt(K.xR - 6, 0); for (let k = 0; k < 6; k++) { const age = (t * 1.7 + k / 6) % 1, sx = -P.face * age * 60 * P.s; D.fx.push({ d: circD([base[0] + sx, base[1] - age * 26 * P.s], (4 + 14 * age) * P.s), fill: o.dust || "#b8a27a", op: 0.5 * (1 - age), stroke: "none", sw: 0 }); } }
        if (P.crashed && Math.abs(P.v) > 25) { const c = P.gpt(0, 0), rr = rng(hash(String(Math.floor(t * 30)) + (o.id || ""))); for (let k = 0; k < 7; k++) { const a = Math.PI + (rr() - 0.5) * 1.2, L = (10 + 24 * rr()) * P.s, x0 = c[0] + (rr() - 0.5) * 30 * P.s; D.fx.push({ d: `M${r1(x0)},${r1(c[1])}L${r1(x0 - P.face * Math.cos(a) * L)},${r1(c[1] - Math.abs(Math.sin(a)) * L * 0.6)}`, fill: "none", stroke: k % 2 ? "#ffd25a" : "#fff6c8", sw: Math.max(1, 1.8 * P.s), op: 0.9 }); } }
      }
      // ================================================================ motion 27: riders of the two-wheelers
      // The seat point = the rider's HIP (poses bob 46); legs to the pegs / floor / pedals, hands to the bars, all measured from the machine;
      // toward / away from the camera a front / back figure (3-D limbs); the figure tilts with the machine's up axis on screen.
      const TW_PEG = { motorbike: [4, 20], police_bike: [4, 20], dirt_bike: [2, 24], scooter: [10, 19], bicycle: null };
      function tw27Geo(K, o) { const Q = K.TW, sx = Q.hipX ?? (Q.pedal ? -15 : Q.step ? -13 : -12), hip = [sx, Q.seatY + 3], bOff = Q.barsOff || (Q.pedal ? [-3, 8] : [-6, 8]), bars = [K.hd[0] + bOff[0], K.hd[1] + bOff[1]]; return { hip, bars, peg: Q.peg || TW_PEG[o.kind] || [4, 20], pil: Q.pil || [-34, Q.seatY + 4], pilPeg: Q.pilPeg || [-22, 22] }; }
      const rel27 = (hip, p) => [p[0] - hip[0], hip[1] - p[1]]; // a local (x fwd, y up) point → figure units from the hip (y down)
      function tw27SidePose(K, o, sk, P, t, footDown) {
        const G = tw27Geo(K, o), Q = K.TW;
        if (sk === "pillion") { const h = G.pil, pg = rel27(h, G.pilPeg); return { lean: 10, bob: 46, ht: 2, legs: [{ ik: pg }, { ik: [pg[0] + 3, pg[1]] }], arms: [{ ik: [18, -24], elbow: "down" }, { ik: [20, -22], elbow: "down" }] }; }
        const b = rel27(G.hip, G.bars), lean = Q.lean ?? (Q.pedal ? 18 : Q.step ? 8 : Q.dirt ? 16 : 22);
        let legs;
        if (Q.pedal) { const a = -(P.dist || 0) / Q.rR * 0.55, bb = [-2, 15]; legs = [0, 1].map((i) => { const aa = a + (i ? 0 : Math.PI); return { ik: rel27(G.hip, [bb[0] + 9 * Math.cos(aa), bb[1] + 9 * Math.sin(aa)]) }; }); }
        else { const pg = rel27(G.hip, G.peg); legs = [{ ik: [pg[0] - 2, pg[1]] }, { ik: pg }]; }
        if (footDown) legs[0] = { ik: [8, G.hip[1] - 1] }; // the far foot... (side view: leg 0) down on the ground
        return { lean, bob: 46, ht: Q.dirt ? 8 : 4, legs, arms: [{ ik: [b[0] - 1.5, b[1] + 1], elbow: "down" }, { ik: b, elbow: "down" }] };
      }
      function tw27ViewPose(K, o, sk, P, footDown) {
        const G = tw27Geo(K, o), view = P.toCam ? "front" : "back", pil = sk === "pillion", h = pil ? G.pil : G.hip, pg = rel27(h, pil ? G.pilPeg : G.peg);
        const bz = rel27(h, G.bars), legs = [{ ik3: [-8, pg[1], pg[0]], pole: [-0.5, 0, 1] }, { ik3: [8, pg[1], pg[0]], pole: [0.5, 0, 1] }];
        if (footDown) legs[0] = { ik3: [-16, h[1] - 1, 2], pole: [-0.7, 0, 1] };
        return { view, bob: 46, legs, arms: pil ? [{ ik3: [-9, -22, 14] }, { ik3: [9, -22, 14] }] : [{ ik3: [-22, bz[1], bz[0]] }, { ik3: [22, bz[1], bz[0]] }] };
      }
      const POSE27 = {
        tw_kick: () => ({ lean: 4, bob: 46, ht: 4, legs: [{ ik: [2, 24] }, { ik: [44, 6] }], arms: [{ ik: [32, -30], elbow: "down" }, { ik: [34, -31], elbow: "down" }] }),
        tw_kick_load: () => ({ lean: 14, bob: 46, ht: 2, legs: [{ ik: [2, 24] }, { ik: [14, -2] }], arms: [{ ik: [32, -30], elbow: "down" }, { ik: [34, -31], elbow: "down" }] }),
        tw_look_back: () => ({ lean: 6, bob: 46, ht: -14, legs: [{ ik: [2, 22] }, { ik: [6, 22] }], arms: [{ a: -30, e: 40 }, { ik: [34, -30], elbow: "down" }] }),
        tw_pillion_aim: () => ({ lean: 6, bob: 46, ht: 0, legs: [{ ik: [12, 26] }, { ik: [15, 26] }], arms: [{ ik: [18, -24], elbow: "down" }, { a: 96, e: -4 }] }),
        tw_tuck: () => ({ lean: 34, bob: 46, ht: 14, legs: [{ ik: [2, 20] }, { ik: [6, 20] }], arms: [{ ik: [30, -22], elbow: "down" }, { ik: [32, -23], elbow: "down" }] }),
        moto_mount: () => ({ lean: 12, bob: 6, ht: 4, legs: [{ ik: [4, 0] }, { a: -70, k: 40 }], arms: [{ ik: [30, -52], elbow: "down" }, { ik: [32, -54], elbow: "down" }] }),
        moto_dismount: () => ({ lean: 6, bob: 4, ht: 2, legs: [{ ik: [2, 0] }, { a: -60, k: 30 }], arms: [{ ik: [26, -56], elbow: "down" }, { a: 20, e: 20 }] }),
      };
      for (const k in POSE27) if (!POSE[k]) POSE[k] = POSE27[k];
      // the rider at t (called from rider() for a two-wheeler): seat, pose (side / front / back), tilt, foot down, rpose steps, thrown off in a crash
      function tw27Rider(o, sk, A, cur, t, S, P, K) {
        const pil = sk === "pillion" || sk === "back" || sk === "passenger", sk2 = pil ? "pillion" : "driver", G = tw27Geo(K, o), h = pil ? G.pil : G.hip;
        const cr = o.crash, tc = cr ? cr.at ?? 0 : Infinity;
        if (t >= tc && cr.throw !== false) return tw27Thrown(o, sk2, A, cur, t, S, K, h);
        const w = TPt(P.T, [h[0] + (A.seatDx || 0), h[1] - (A.seatDy || 0), 0]), sp = PJ(P.C, w), up = PJ(P.C, TPt(P.T, [h[0], h[1] + 40, 0]));
        cur.x = sp[0]; cur.y = sp[1]; cur.rideS = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]); cur.face = A.rideFace ? P.face * A.rideFace : P.face;
        cur.rideRot = Math.atan2(up[0] - sp[0], -(up[1] - sp[1])) / D2R; // the machine's up axis on screen (lean, wheelie, pitch)
        const still = Math.abs(P.v) < 8, footDown = still && !pil && !P.crashed && o.footDown !== false && !(o.stand === true);
        const side = Math.abs(P.fwdS) >= 0.45 || A.riderView === false;
        let pose = side ? tw27SidePose(K, o, sk2, P, t, footDown) : tw27ViewPose(K, o, sk2, P, footDown);
        // rpose: { t, rpose: "<pose>" | null, dur? } — a pose held on the machine (a look back, an aim, a kick); null = back to riding
        let rp = null; for (const q of A.do || []) { if (q.t > t) break; if (q.rpose !== undefined) rp = q.rpose && (q.dur == null || t < q.t + q.dur) ? { name: q.rpose, t0: q.t } : null; }
        if (rp && POSE[rp.name] && side) { const Jb = POSE[rp.name](), u = smooth(clamp((t - rp.t0) / 0.12, 0, 1)); pose = u >= 1 ? Jb : { ...pose, ...Jb, legs: u < 0.5 ? pose.legs : Jb.legs, arms: u < 0.5 ? pose.arms : Jb.arms }; }
        const w0 = (A.rideOn || [[0, 1e9]]).find(([a, b]) => t >= a && t < b), ws = w0 ? w0[0] : 0; // pose steps written for this ride (not the mount's)
        const posed = !!A.do && A.do.some((q) => q.pose && q.t <= t && q.t >= ws - 1e-6);
        if (!posed) cur.pose = pose;
        // motion 27 fix: the head turns back over the shoulder — held through a `tw_look_back` rpose, and on its own in short glances
        // (0.6 s in every 2.4 s, the rest of the time on the road) while the dead chase behind the machine; `lookBack: false` on the rider = never
        cur.tw27 = true; cur.lookBack27 = side && !posed && (rp ? rp.name === "tw_look_back" : A.lookBack !== false && !A._shoot27 && Math.abs(P.v) > 15 && tw27Chased(S, A, cur, t) && ((t + (hash(A.key || "r") % 97) / 40) % 2.4) < 0.6);
        if (M28()) { // motion 28: the glance turns the head over ≈ 0.2 s each way (rpose tw_look_back too: in from its t, out after its dur)
          let u = 0;
          if (side && !posed) {
            if (rp) u = rp.name === "tw_look_back" ? smooth(clamp((t - rp.t0) / 0.22, 0, 1)) : 0;
            else {
              for (const q of A.do || []) { if (q.t > t) break; if (q.rpose === "tw_look_back" && q.dur != null && t >= q.t + q.dur && t < q.t + q.dur + 0.22) u = 1 - smooth(clamp((t - q.t - q.dur) / 0.22, 0, 1)); }
              if (!u && A.lookBack !== false && !A._shoot27 && Math.abs(P.v) > 15 && tw27Chased(S, A, cur, t)) { const tau = (t + (hash(A.key || "r") % 97) / 40) % 2.4; u = smooth(clamp(Math.min(tau / 0.2, (0.62 - tau) / 0.2), 0, 1)); }
            }
          }
          cur.lookTurn27 = u; cur.lookBack27 = u >= 1;
        }
        const near = clamp((P.c[2] - w[2]) / Math.max(1, 11 * P.kS), -1, 1);
        cur.z = P.z + 0.6 + 0.2 * near;
        if (pil && side) { const wd = TPt(P.T, [G.hip[0], G.hip[1], 0]), nd = clamp((P.c[2] - wd[2]) / Math.max(1, 11 * P.kS), -1, 1); cur.z = Math.min(cur.z, P.z + 0.6 + 0.2 * nd - 0.004); } // motion 27 fix: from the side the pillion is always behind the driver (a gun arm aimed forward passes behind him, not across his face)
        { const gk = P.C.yh + (P.C.F * P.C.Hc) / Math.max(P.C.dmin, w[2]); let best = null; for (const f of S.fg || []) if (Number.isFinite(f.z) && f.z > gk && f.z < cur.z && (!best || f.z < best)) best = f.z; if (best != null) cur.z = best - 0.015; }
      }
      // a dead one (an actor or a crowd member) behind the rider, within ≈ 9 figure heights along the road and 3 across it
      function tw27Chased(S, A, cur, t) {
        const hs = (cur.rideS || 1) * 100, f = cur.face || 1, ok = (x, y) => { const dx = (x - cur.x) * f; return dx < -10 && dx > -9 * hs && Math.abs(y - cur.y) < 3 * hs; };
        for (const B of S.list || []) if (B !== A && B.spec && B.spec.kind === "zombie") { const c = B.cur; if (c && !c.hidden && !c.down && Number.isFinite(c.x) && ok(c.x, c.y)) return true; }
        for (const cw of S.crowds || []) { const C = cw.C; if (C.kind !== "zombie") continue; const tz = crowdClock(C, t); for (const m of cw.m) { const q = crowdState(C, m, tz); if (q && Number.isFinite(q.x) && ok(q.x, q.y)) return true; } }
        return false;
      }
      // thrown off in a crash: an arc forward (0.5 s), a tumble along the ground (0.55 s), then lying
      function tw27Thrown(o, sk, A, cur, t, S, K, h) {
        const cr = o.crash, tc = cr.at ?? 0, P0 = pose(o, tc), w0 = TPt(P0.T, [h[0], h[1], 0]), kS = P0.kS, d = (cr.throw ?? 140) * (sk === "pillion" ? 0.8 : 1) * kS, side = cr.side === "far" ? 1 : -1;
        const g0 = [w0[0], 0, w0[2]], land = v3.add(g0, v3.add(v3.mul(P0.fwd, d), v3.mul(P0.rgt, side * 14 * kS))), rest = v3.add(land, v3.mul(P0.fwd, 34 * kS));
        hid(o, "_pz24", null);
        const tau = t - tc, F1 = 0.5, F2 = 0.55;
        let p, fp, rot = 0;
        if (tau < F1) { const u = tau / F1; p = v3.lerp(w0, land, u); p[1] = lerp(w0[1], 0, u) + Math.sin(Math.PI * u) * 52 * kS; fp = u < 0.5 ? { lean: -50, bob: 46, ht: -22, legs: [{ a: 54, k: 18 }, { a: 30, k: 34 }], arms: [{ a: 160, e: 10 }, { a: 136, e: 24 }] } : { lean: -80, bob: 46, ht: -10, legs: [{ a: 70, k: 30 }, { a: 50, k: 14 }], arms: [{ a: 170, e: 6 }, { a: 120, e: 30 }] }; rot = (P0.face || 1) * 150 * u; }
        else if (tau < F1 + F2) { const u = (tau - F1) / F2; p = v3.lerp(land, rest, 1 - (1 - u) * (1 - u)); fp = CYCLE.tuck_roll(u * 1.4); rot = 0; }
        else { p = rest; fp = POSE.lie_back(); }
        const sp = PJ(P0.C, p), gsp = PJ(P0.C, [p[0], 0, p[2]]);
        cur.x = sp[0]; cur.y = tau < F1 ? sp[1] + 46 * ((kS * P0.C.F) / Math.max(P0.C.dmin, p[2])) * 0 : gsp[1]; cur.rideS = (kS * P0.C.F) / Math.max(P0.C.dmin, p[2]); cur.face = P0.face; cur.rideRot = rot;
        if (!(A.do || []).some((q) => q.pose && q.t <= t && q.t >= tc)) cur.pose = fp;
        cur.z = gsp[1] + 0.3;
      }
      // ================================================================ motion 27: steps on a rider (gated: cast / stage motion ≥ 27)
      //   { t, mount: { vehicle, seat? ("driver"), dur? (0.9) } } — he walks to the machine's near side (if he is not there), swings a leg
      //     over and rides from t + dur (sets ride / seat / rideOn) · { t, dismount: { dur? (0.8) } } — off on the near side at t, the leg
      //     swung back over, then standing · { t, ride_kick: { target, dur? (0.4) } } — a kick at a dead one beside the machine (it is knocked
      //     down, `hit.getup`) · { t, rpose: "<pose>" | null, dur? } — a pose held on the machine (`tw_look_back`, `tw_pillion_aim`, `tw_tuck` …)
      //   · { t, ride_shoot: { targets, shots?, every?, gun? } } (fix pass 2026-11-21) — rounds from the seat: a gunfire object, the arm aimed live
      const M27c = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 27); };
      // the aim code (rideSpot13) asks where a two-wheeler's rider sits: the 3-D seat, the rider's scale and its riding pose
      TW27_SPOT = (A, o, t) => {
        const K = o && o.type === "vehicle" && KIND[kindOf(o)]; if (!K || !K.twoW) return null;
        const c = {}; tw27Rider(o, A.seat || "driver", A, c, t, { fg: [], list: [], crowds: [] }, pose(o, t), K); hid(o, "_pz24", null);
        return Number.isFinite(c.x) ? { x: c.x, y: c.y, s: c.rideS, face: c.face, pose: c.pose || "sit_chair", rot: c.rideRot || 0, thrown: !!(o.crash && t >= (o.crash.at ?? 0) && o.crash.throw !== false) } : null; // rot / thrown: read by the saddle-combat pass (motion 52, 99zi_saddle52.js)
      };
      function pre27(S) {
        const st = S.shot.stage || {}, on = M27c() || !!(st && st.motion >= 27), MINE = (q) => q.mount || q.dismount || q.ride_kick || q.ride_shoot;
        hid(S, "_m27", on);
        if (!on) return;
        for (const A of S.list) {
          if (!(A.do || []).some(MINE)) continue;
          const add = [], spans = (A.rideOn || []).slice(); let ride = A.ride, seat = A.seat, start = null;
          for (const q of (A.do || []).filter(MINE).sort((a, b) => a.t - b.t)) {
            if (q.mount) {
              const o = objOf(S, q.mount.vehicle), K = o && KIND[kindOf(o)]; if (!o || !K || !K.twoW) continue;
              const du = q.mount.dur ?? 0.9, P = pose(o, q.t), gA = P.gpt(-8, 20), gB = P.gpt(-8, -20), spot = gA[1] >= gB[1] ? gA : gB; hid(o, "_pz24", null);
              const [ax, ay] = posBefore(A, q.t - 0.05), dist = Math.hypot(spot[0] - ax, spot[1] - ay);
              if (dist > 3) { const d = Math.max(0.35, dist / (SPEED.walk || 95)); add.push({ t: Math.max(0, q.t - 0.05 - d), go: { to: [Math.round(spot[0]), Math.round(spot[1])], dur: Math.min(d, Math.max(0.3, q.t - 0.05)), gait: "walk" } }); }
              add.push({ t: q.t, face: P.face }, { t: q.t, pose: "moto_mount", blend: 0.25 });
              ride = o.id; seat = q.mount.seat || seat || "driver"; start = q.t + du;
            }
            if (q.dismount && ride) {
              const o = objOf(S, ride), du = q.dismount.dur ?? 0.8; if (!o) continue;
              const P = pose(o, q.t), gA = P.gpt(-8, 20), gB = P.gpt(-8, -20), spot = gA[1] >= gB[1] ? gA : gB; hid(o, "_pz24", null);
              spans.push([start ?? 0, q.t]); start = null;
              add.push({ t: q.t - 0.002, go: { to: [Math.round(spot[0]), Math.round(spot[1])], dur: 0.0005, pose: "moto_dismount" }, face: P.face, pose: "moto_dismount", blend: 0.001 }, { t: q.t + du * 0.6, pose: "stand", blend: du * 0.4 });
            }
            if (q.ride_kick && S.actors[q.ride_kick.target]) {
              const du = q.ride_kick.dur ?? 0.4, B = S.actors[q.ride_kick.target];
              add.push({ t: q.t - 0.14, rpose: "tw_kick_load", dur: 0.14 }, { t: q.t, rpose: "tw_kick", dur: du - 0.14 });
              B.do = (B.do || []).concat([{ t: q.t, hit: { weight: "heavy", kind: "melee", down: "back", getup: q.ride_kick.getup ?? 1.4, push: 20 } }]).sort((p, r) => p.t - r.t);
            }
            if (q.ride_shoot) { // { t, ride_shoot: { targets | target, shots? [t…] | every? (0.5), gun? ("pistol"), pt?, kill? } } → a gunfire object: the arm aims at each target (live, from the seat), rounds drop it
              const R = q.ride_shoot, tg = [].concat(R.targets || R.target || []); if (!tg.length) continue;
              const shots = R.shots || tg.map((_, i) => +(q.t + i * (R.every ?? 0.5)).toFixed(3));
              if (!A.prop && !(A.do || []).some((x) => x.prop && x.t <= q.t)) A.prop = R.gun || "pistol";
              const go = { type: "gunfire", actor: A.key, shots, targets: shots.map((_, i) => tg[Math.min(i, tg.length - 1)]), turn: false, ...(R.pt ? { pt: R.pt } : {}), ...(R.kill === false ? { kill: false } : {}), ...(R.lead != null ? { lead: R.lead } : {}), _auto: true };
              const g = el("g", {}, S.front); go._stage = S; S.objs.push({ o: go, g, E: OBJ.gunfire.make(g, go, `${S.shot.id}rs${S.objs.length}`), sortable: true });
              A._shoot27 = true;
            }
          }
          if (start != null) spans.push([start, 1e9]);
          A.do = (A.do || []).filter((q) => !MINE(q)).concat(add).sort((p, r) => p.t - r.t);
          if (ride) { A.ride = ride; A.seat = seat; if (spans.length) A.rideOn = spans; }
        }
      }
      // ---------------- motion 30 (H2-E018 fix pass E1, 2026-11-22; vehicles.md "Motion 30: army_truck in 3-D"): the olive army truck as a
      // 3-D volume like the motion-24 kinds — short-nosed cab (glass, riders inside), dropside cargo bed, a canvas tilt over hoops (rounded
      // top, hoop ribs, rope eyes), the back OPEN by default (the tilt's rear is a hole with the flap rolled up: riders / soldiers inside
      // are seen through it; `flap: "closed"` = shut), a tailgate (`tailgate: 0..1 | keys`, 1 = dropped down for jumping off), knobby
      // single tyres (front steer, tandem rear), fenders, side lockers, blackout lamps. Same footprint as the flat one (L 430, the cab at
      // +x, wheels at −150 / −92 / 150, r 26) so screen placement / tail positions of old shots stay where they were. ONLY at motion ≥ 30.
      {
        const W2 = 68, CAN = "#6b7048", CABC = "#4f5636", BED = "#565b39", DK = "#2b2f22";
        const prof = [[-W2, 72], [-W2, 186], [-W2 + 6, 200], [-W2 + 20, 207], [W2 - 20, 207], [W2 - 6, 200], [W2, 186], [W2, 72]], PN = ["L", "LT1", "LT2", "T", "RT2", "RT1", "R", "U"];
        const tgV = (o, t) => { const g = o.tailgate; if (g == null) return 0; return clamp(typeof g === "number" ? g : keyAt(g, t, 0), 0, 1); };
        KIND.army_truck = { minMotion: 30, L: 430, W: 136, halfW: W2, foot: [-212, 220, -W2, W2], wb: 150 - -121, pivot: [0, 0, 0], vib: 0.6, sinkDepth: 22, color: CAN,
          seats: { driver: [150, 54, -W2 * 0.5], passenger: [150, 54, W2 * 0.5], back: [-150, 74, -W2 * 0.55], back2: [-90, 74, W2 * 0.55], back3: [-120, 74, -W2 * 0.55], back4: [-60, 74, W2 * 0.55] },
          seatPose: { driver: "drive" }, front: [], cabin: [150, 104, 0],
          points: { nose: [214, 50, 0], tail: [-212, 60, 0], tailgate: [-214, 72, 0], bed: [-60, 72, 0], roof: [-50, 208, 0], cab_roof: [150, 152, 0], door: (o) => [150, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 14)] },
          exhaust: { p: [106, 40, -W2 + 10], back: 20, up: 0.7, col: "#4a4c44" }, beam: [214, W2], smokeAt: [196, 96, 0], hitch: [-218, 30, 0],
          build(o) {
            const can = o.color || CAN, cabC = o.cabColor || CABC, bedC = o.bedColor || BED, parts = [], lines = [], open = o.flap !== "closed";
            // chassis rails, side lockers, the spare-wheel carrier step
            // (the chassis + wheels are sorted far back — behind the riders' layer, drawn first — so the bed floor seen through the open back
            // is never crossed by a tyre under it, and the bed sides / cab tub cover the tyre tops in the wells)
            parts.push({ M: box(-206, 200, 30, 44, -W2 * 0.5, W2 * 0.5), mat: { fill: "#33372a", lw: 1.6, z: 520 } });
            for (const s of [-1, 1]) parts.push({ M: box(14, 84, 24, 50, s > 0 ? W2 - 18 : -W2 + 2, s > 0 ? W2 - 2 : -W2 + 18), mat: { fill: shadeHex(cabC, 0.92), lw: 1.4, z: 420 }, dec: [{ p: [[20, 46, s * (W2 - 1.7)], [78, 46, s * (W2 - 1.7)]], n: [0, 0, s], open: true, stroke: shadeHex(cabC, 0.6), sw: 0.8 }, { p: [[46, 32, s * (W2 - 1.7)], [54, 32, s * (W2 - 1.7)], [54, 36, s * (W2 - 1.7)], [46, 36, s * (W2 - 1.7)]], n: [0, 0, s], fill: DK }] });
            // the dropside bed: sides with plank lines + side hinges, the top (floor) drawn inside (behind riders), the tailgate on the back
            const bA = ring8(-212, 104, -W2, W2, 44), bB = ring8(-212, 104, -W2, W2, 72), uB = (x, i) => (i === 2 ? (104 - x) / 316 : (x + 212) / 316);
            const bDec = [];
            for (const [i, s] of [[2, -1], [6, 1]]) {
              for (const v of [0.36, 0.68]) bDec.push({ p: [onBand(bA, bB, i, 0, v), onBand(bA, bB, i, 1, v)], n: [0, 0, s], open: true, stroke: shadeHex(bedC, 0.62), sw: 0.7 });
              for (const x of [-140, -40, 60]) bDec.push({ p: quadOn(bA, bB, i, uB(x + 3, i), uB(x - 3, i), 0.05, 0.95), n: [0, 0, s], fill: shadeHex(bedC, 0.7) });
              bDec.push({ p: quadOn(bA, bB, i, 0, 1, 0.9, 1), n: [0, 0, s], fill: shadeHex(bedC, 0.82) });
            }
            parts.push({ M: loft([bA, bB], N8), mat: { fill: bedC, keys: { B0: { innerOnly: true } }, skip: ["top"] }, dec: bDec });
            parts.push({ M: box(-210, 102, 69, 72, -W2 + 2, W2 - 2), mat: { fill: "#4a4632", layer: "back", ink: false } }); // floor planks (behind the riders)
            lines.push({ pts: [-40, -120, 20].map((x) => [[x, 72.2, -W2 + 4], [x, 72.2, W2 - 4]]), st: { col: "#3a3727", w: 1, ink: false, layer: "back" } });
            // tailgate: hinged at its bottom edge on the bed's back, drops down to hang (1 = open)
            parts.push({ M: box(-4, 0, 0, 28, -W2 + 1, W2 - 1), T: (o2, t) => { const v = tgV(o2, t); return TT2(Tl([-212, 44, 0]), Tpiv(RZl(v * 172 * D2R), [0, 0, 0])); }, mat: { fill: bedC, lw: 1.8 },
              dec: [...[9, 19].map((y) => ({ p: [[-4.3, y, -W2 + 6], [-4.3, y, W2 - 6]], n: [-1, 0, 0], open: true, stroke: shadeHex(bedC, 0.6), sw: 0.8 })), lampQ(-4.3, 4, 12, -W2 + 4, -W2 + 16, -1, "tail", 9), lampQ(-4.3, 4, 12, W2 - 16, W2 - 4, -1, "tail", 9),
                { p: [[-4.3, 22, -6], [-4.3, 22, 6], [-4.3, 26, 6], [-4.3, 26, -6]], n: [-1, 0, 0], fill: DK }] });
            // the canvas tilt over hoops: a loft along x through the hoop profile; the back is a hole when open (riders seen inside)
            const ring = (x, k = 1) => prof.map(([z, y]) => [x, 72 + (y - 72) * k, z * (k === 1 ? 1 : 1.004)]), rA = ring(-212), rF = ring(104);
            const cDec = [];
            const pnorm = (i) => { const a = prof[i], b = prof[(i + 1) % prof.length], dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy) || 1; return [0, dz / L, -dy / L]; };
            for (const x of [-160, -106, -52, 2, 56]) for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1], n = pnorm(i), off = (p) => [x, p[1] + n[1] * 0.4, p[0] + n[2] * 0.4]; cDec.push({ p: [off(a), off(b)], n, open: true, stroke: shadeHex(can, 0.6), sw: 1.1 }); }
            for (const [i, s] of [[0, -1], [6, 1]]) for (let x = -200; x < 100; x += 26) cDec.push({ p: [[x, 76, s * (W2 + 0.4)], [x + 3, 76, s * (W2 + 0.4)], [x + 3, 79, s * (W2 + 0.4)], [x, 79, s * (W2 + 0.4)]], n: [0, 0, s], fill: "#3d4029" }); // rope eyes along the bottom
            cDec.push({ p: [[-180, 207.4, -W2 + 22], [96, 207.4, -W2 + 22]], n: [0, 1, 0], open: true, stroke: shadeHex(can, 0.7), sw: 0.6 }, { p: [[-180, 207.4, W2 - 22], [96, 207.4, W2 - 22]], n: [0, 1, 0], open: true, stroke: shadeHex(can, 0.7), sw: 0.6 });
            parts.push({ M: loft([rA, rF], PN), mat: { fill: can, inner: true, innerFill: "#2b2e20", amb: 0.66, glassFill: "#000000", glassA: 0, glassBackA: 0, glassFrame: INK, streak: false, skip: ["U0"], keys: { bot: open ? { glass: true } : { fill: shadeHex(can, 0.95) }, top: { innerOnly: true }, T0: { fill: shadeHex(can, 1.05) } } }, dec: cDec });
            // the rolled-up flap over the opening + its straps
            if (open) { parts.push({ M: cylZ(6, -W2 + 6, W2 - 6, 10), T: () => Tl([-219, 199, 0]), mat: { fill: shadeHex(can, 0.9), lw: 1.4 } }); for (const z of [-30, 30]) lines.push({ pts: [[[-225.5, 202, z], [-225.5, 190, z]]], st: { col: "#3d4029", w: 1.6, ink: false } }); }
            // the bulkhead: the inside of the tilt's front wall, an opaque dark panel facing the opening (in the main draw list, so the cab
            // behind it never shows through the open back); left out when an actor rides a `back*` seat (it would cover them)
            const backRid = (o2) => { const S2 = o2._stage, A2 = (S2 && S2.shot && S2.shot.stage && S2.shot.stage.actors) || []; return A2.some((a) => a && a.ride === o2.id && /^back/.test(String(a.seat || ""))); };
            if (open) parts.push({ when: (o2) => !backRid(o2), M: loft([ring(102.5), ring(103.5)], PN), mat: { fill: "#262919", flat: true, ink: false, seam: 0.2, skip: PN.map((k) => k + "0").concat(["top"]) } });
            // benches along the inside (seen through the opening)
            for (const s of [-1, 1]) parts.push({ M: box(-206, 96, 88, 94, s > 0 ? W2 - 24 : -W2 + 4, s > 0 ? W2 - 4 : -W2 + 24), mat: { fill: "#4a4632", layer: "back", ink: false } });
            // the cab: lower tub + glass house (front glass, side windows), a short bonnet with grille, headlamps, bumper, mirrors
            cab(parts, o, { x0: 112, x1: 196, w: W2 - 2, y0: 34, belt: 104, roof: 152, xr: 182, tum: 4, col: cabC, door: [118, 176], mull: [], rearHidden: true, gcf: 6, gcr: 0, roofC: cabC });
            const nA = ring8(192, 214, -W2 + 4, W2 - 4, 30, 8, 0), nB = ring8(192, 213, -W2 + 4, W2 - 4, 88, 8, 0), nC = ring8(192, 202, -W2 + 8, W2 - 8, 100, 8, 0);
            parts.push({ M: loft([nA, nB, nC], N8), mat: { fill: cabC, keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } }, dec: [
              { p: quadOn(nA, nB, 0, 0.26, 0.74, 0.18, 0.92), n: [1, 0, 0], fill: "#22251a", stroke: INK, sw: 0.7 }, ...[0.32, 0.42, 0.52, 0.62].map((u) => ({ p: [onBand(nA, nB, 0, u, 0.22), onBand(nA, nB, 0, u, 0.88)], n: [1, 0, 0], open: true, stroke: "#4a4d3a", sw: 1 })),
              { p: quadOn(nA, nB, 0, 0.04, 0.2, 0.5, 0.82), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.8 }, { p: quadOn(nA, nB, 0, 0.8, 0.96, 0.5, 0.82), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.8 },
              { p: quadOn(nA, nB, 1, 0.2, 0.8, 0.3, 0.46), n: [0.7, 0, -0.7], role: "ind", halo: 6 }, { p: quadOn(nA, nB, 7, 0.2, 0.8, 0.3, 0.46), n: [0.7, 0, 0.7], role: "ind", halo: 6 }] });
            parts.push({ M: box(208, 220, 18, 32, -W2 - 2, W2 + 2, 4, 0), mat: { fill: DK, lw: 1.6, z: faceZ([1, 0, 0], [214, 24, 0]) }, dec: [{ p: [[220.2, 20, 12], [220.2, 20, -12], [220.2, 30, -12], [220.2, 30, 12]], n: [1, 0, 0], fill: "#d8d6c8", stroke: INK, sw: 0.5 }] });
            // low cab parts (steps, front fenders) sort far back only while the camera looks INTO the open back (else they would show
            // through the bed floor); from every other side they sort normally (the fender stands proud of the cab side)
            const rearZ = (b) => (T, D) => (v3.dot(MV(T.R, [-1, 0, 0]), v3.sub(D.cam, TPt(T, [-212, 140, 0]))) > 0 ? b : 0);
            for (const s of [-1, 1]) { mirrorArm(parts, 190, 108, W2 + 8, s, DK); parts.push({ M: box(118, 140, 18, 24, s > 0 ? W2 - 8 : -W2 - 2, s > 0 ? W2 + 2 : -W2 + 8), mat: { fill: DK, lw: 1.1, z: rearZ(420) } }); }
            // fenders: an arched guard over the front wheel
            for (const s of [-1, 1]) {
              const zz = s > 0 ? [W2 - 30, W2 + 1] : [-W2 - 1, -W2 + 30], R = 34, cx = 150, cy = 26, A = [8, 50, 90, 130, 172].map((d) => d * D2R);
              for (let k = 0; k < A.length - 1; k++) parts.push({ M: plateXY([cx + R * Math.cos(A[k]), cy + R * Math.sin(A[k])], [cx + R * Math.cos(A[k + 1]), cy + R * Math.sin(A[k + 1])], 3, zz[0], zz[1]), mat: { fill: cabC, lw: 1.5, z: rearZ(420) } });
            }
            interior(o, parts, lines, { rows: [{ x: 146 }], sz: W2 * 0.5, sw: 30, y0: 60, h: 44, dx0: 180, dx1: 194, dy: 102, dz: W2 - 6 });
            const wheels = wheelSet([150, -92, -150].flatMap((x) => [{ x, r: 26, w: 24, z: W2 - 14, steer: x > 0 ? 1 : 0, lug: true, spokes: 6 }, { x, r: 26, w: 24, z: -W2 + 14, steer: x > 0 ? 1 : 0, lug: true, spokes: 6 }]), o.tyre || "#262626", o.rims || "#4f5636");
            for (const w of wheels) w.mat = { ...w.mat, z: 420 };
            return { parts, lines, wheels };
          } };
      }
      HOOKS.onMount("m27_twowheel", { pre: pre27 });
      for (const k of Object.keys(TW)) if (!VEH[k]) { const Q = TW[k], xF = Q.wb / 2, L = Q.wb + Q.rF + Q.rR; // crowd crush reads L / wheels / crushGeo: a narrow, short hull
        VEH[k] = { L, seats: { driver: [-12, -50], pillion: [-34, -50] }, seatPose: { driver: "sit_chair", pillion: "sit_chair" }, wheels: [[-xF, Q.rR], [xF, Q.rF]], twoW: true,
          crushGeo: { nose: xF + Q.rF + 4, tail: -xF - Q.rR - 4, wf: xF, wr: -xF, half: 10, cl: L / 2, ch: Q.rF + 6 } }; }
      // ---------------- wiring: OBJ.vehicle / OBJ.tractor make / draw / point (outermost wrappers), the combine's turn arcs, the trailer's
      // screen anchor, validate's seat list
      // the cabin point: solids wholly behind it are drawn behind the riders
      for (const k of ["car", "saloon", "police_car"]) KIND[k].cabin = [(SED[k].xw + SED[k].xr2) / 2, SED[k].belt, 0];
      KIND.pickup.cabin = [30, 72, 0]; KIND.van.cabin = [96, 84, 0]; KIND.tractor.cabin = [-50, 80, 0]; KIND.combine.cabin = [104, 220, 0]; KIND.cattle_trailer.cabin = [0, 90, 0];
      for (const k of ["box_truck", "lorry"]) KIND[k].cabin = [TRK[k].cx0 + 40, TRK[k].cbelt, 0];
      const reset24 = (o) => { for (const k of ["_c24", "_tl24", "_pz24", "_pb24", "_tw24", "_rA24", "_side24"]) if (o[k] !== undefined) hid(o, k, undefined); for (const T of o.turns || []) if (T && T._arc24 !== undefined) hid(T, "_arc24", undefined); for (const g of Array.isArray(o.legs) ? o.legs : []) if (g && g._pb24 !== undefined) hid(g, "_pb24", undefined); };
      for (const ty of ["vehicle", "tractor"]) {
        const F = OBJ[ty]; if (!F || F.__m24) continue;
        const m0 = F.make, d0 = F.draw, p0 = F.point;
        F.make = (g, o, id) => { if (!eligible(o)) return m0(g, o, id); reset24(o); return make24(g, o, id); };
        F.draw = (E, o, t, on, S) => (E && E.v24 ? draw24(E, o, t, on, S) : d0(E, o, t, on, S));
        F.point = function (E, o, name, t, S) { if (o && o._v24 && !Array.isArray(name)) { const q = point24(o, name, t, S || o._stage); if (q) return q; } return p0 ? p0.call(this, E, o, name, t, S) : null; };
        Object.defineProperty(F, "__m24", { value: true, enumerable: false });
      }
      if (VEH.combine) { const pa0 = VEH.combine.posAt; VEH.combine.posAt = (o, t, x, y) => { const r = pa0 ? pa0(o, t, x, y) : [x, y]; if (!o._v24) return r; const q = turnArc(o, t, rawAt(o, t)); return q; }; }
      if (VEH.cattle_trailer) { const pa1 = VEH.cattle_trailer.posAt; VEH.cattle_trailer.posAt = (o, t, x, y) => { if (o._v24 && o.tow && (objOf(o._stage, o.tow) || {})._v24) { const P = pose(o, t); if (!P.ground) return PJ(P.C, [P.c[0], 0, P.c[2] - KIND.cattle_trailer.halfW * P.kS]); } return pa1 ? pa1(o, t, x, y) : [x, y]; }; }
      for (const k of Object.keys(KIND)) if (VEH[k]) { const sk = KIND[k].seats; Object.defineProperty(VEH[k], "m24seats", { value: Object.keys(sk), enumerable: false, configurable: true }); }
      V24 = { isMesh: (o) => !!(o && o._v24), eligible, rider, pathXY, pose, hv, swGeo, climbPts, point: point24, KIND, TW, twKind, tw27Extra };
      V24.kit = { v3, MV, MM, TT2, TPt, Tl, Tpiv, RYl, RZl, RXl, PJ, toW, loft, box, ring8, N8, circ, cylX, cylY, cylZ, tyre, plateXY, shift, mkM, onBand, quadOn, cab, interior, wheelSet, mirrorArm, lampQ, faceZ, addFlat, archPts, addPart, addLines, sortZ, flush, polyD, circD, ellD, doorVP, doorSideP, doorsOf, hid, PLASTIC, CHROME, TYRE, INT }; // H2-E039 engine pass A: the builders for a kind defined in a later module (99p_e039_humvee.js)
    }
  }
  // ---- motion 24 pass: 3-D vehicles END (stage)
  // ===== motion 25 carry pass (2026-11-21, owner: "carrying heavy / big things, and two people carrying one heavy thing") =====
  // OBJECT pair_carry — two bearers carrying one load between them, drawn in 3-D in the plate's perspective (any direction: across,
  // toward / away from the camera, diagonal). Guide: guide/everyday-acting.md "Motion 25: carrying heavy / big things".
  // { type: "pair_carry", id, a: <front bearer key>, b: <back bearer key>, load?: "crate" (default) | "chest" | "box" | "log" | "beam" |
  //   "plank" | "door" | "ladder" | "stretcher", len?, w?, h?, r? (units: 100 = a figure), color?, grip?: "low" | "shoulder" (log / beam
  //   default: on the shoulders), lift?: t (both crouch, grip it off the floor and stand up, `liftDur` s, 1.0), put?: t (set it down),
  //   follow?: false (b walks on its own `go`s) }
  // - Write the `go`s on `a` only: b gets the same moves, a load-length behind along the way a walks (3-D, so a walk toward the camera keeps
  //   the right gap), same times, same gait; a go without dur / speed is a slow load walk (0.75 x). b's own go steps inside the carry window
  //   switch the follow off. Before `lift` / after `put` the load lies on the floor between them.
  // - Bearers: both hands on the load every frame (side view: a holds it behind his hips, b in front; front / back views: the hands at the
  //   load's sides, arms reaching back / forward in 3-D), heavy depth walk (motion 25 load gait). Shoulder grip: the load rests on both
  //   near shoulders, one hand up on it.
  // - Stretcher rider: actor `ride: "<id>", seat: "bed"` (lies along the canvas; along the depth it is drawn foreshortened, head toward b
  //   unless `headFront: true`).
  {
    const F25 = 1700, CX25 = 960, INK25 = "#141414", lerp25P = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], n25 = (v) => (Math.round(v * 100) / 100).toString();
    const LOAD25 = {
      crate: { kind: "box", span: 44, over: 2, w: 30, h: 28, color: "#a77c4c", slats: true },
      chest: { kind: "box", span: 50, over: 2, w: 28, h: 26, color: "#6e4b2d", bands: "#3b352e" },
      box: { kind: "box", span: 40, over: 2, w: 30, h: 30, color: "#c79b62" },
      log: { kind: "log", span: 118, over: 18, r: 6.5, color: "#7a5a3a", end: "#d1aa72", grip: "shoulder" },
      beam: { kind: "box", span: 120, over: 20, w: 9, h: 9, color: "#8b6b45", grip: "shoulder", center: true },
      plank: { kind: "box", span: 118, over: 16, w: 22, h: 3, color: "#b38c5c", center: true, grain: true },
      door: { kind: "box", span: 100, over: 5, w: 44, h: 4, color: "#7d5b3c", center: true, panel: true },
      ladder: { kind: "ladder", span: 130, over: 20, w: 22, color: "#9a7b52" },
      stretcher: { kind: "stretcher", span: 104, over: 10, w: 28, color: "#5b5f3a", pole: "#6b5233" },
    };
    const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
      dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] };
    const hid25 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    // the horizon (screen y where the ground's figure size is 0): plates_meta horizon / its two ground lines; a flat ground → far up
    function hz25(S) {
      const m = plateMeta(S.plate); if (m.horizon != null) return m.horizon;
      const g = m.ground; if (Array.isArray(g) && g.length >= 2 && Array.isArray(g[0])) { const [[y1, p1], [y2, p2]] = g; if (Math.abs(p2 - p1) > 0.5) return y1 - (p1 * (y2 - y1)) / (p2 - p1); }
      return -2500;
    }
    const HZ = (S) => (S._hz25 != null ? S._hz25 : hid25(S, "_hz25", hz25(S)));
    const lift3 = (S, x, y, s) => [(x - CX25) / s, (y - HZ(S)) / s, F25 / s]; // a screen point at the depth whose figure scale is s (px / unit)
    const pj3 = (S, p) => { const k = F25 / Math.max(1, p[2]); return [CX25 + p[0] * k, HZ(S) + p[1] * k]; };
    const groundTo3 = (S, x, y) => lift3(S, x, y, scaleAt(S.plate, y, x));
    const spec25 = (o) => { const L = LOAD25[o.load || "crate"] || LOAD25.crate, sp = { ...L }; for (const k of ["w", "h", "r", "color", "grip", "over", "pole"]) if (o[k] != null) sp[k] = o[k]; if (o.len != null) sp.span = Math.max(10, o.len - 2 * sp.over); sp.grip = sp.grip || "low"; return sp; };
    const floorH = (sp) => (sp.kind === "box" ? (sp.center ? sp.h / 2 : sp.h * 0.8) : sp.kind === "log" ? sp.r : sp.kind === "stretcher" ? 7 : 3);
    // ---------- mount: the plan, the walk-in to the load (`at`), b's follow steps, who leads when (a walk back the other way swaps)
    const posAt = (X, t) => { let x = X.x ?? 0, y = X.y ?? 0, end = -1e9; for (const q of X.do || []) { if (q.t > t) break; if (q.go && q.go.to) { x = q.go.to[0]; y = q.go.to[1]; end = q.t + (q.go.dur || 0); } } return { x, y, end }; };
    function mount25(S) {
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "pair_carry") continue;
        const A = S.actors[o.a], B = S.actors[o.b];
        if (!A || !B || A === B) continue;
        const sp = spec25(o), P = { o, sp, A, B, lift: o.lift ?? null, put: o.put ?? null, dur: o.liftDur ?? 1.0, D: sp.span + 20, leads: [{ t: -1e9, a: true }], fl: {} };
        hid25(o, "_P25", P); hid25(A, "_pc", { P, role: "a" }); hid25(B, "_pc", { P, role: "b" });
        const w0 = P.lift != null ? P.lift + P.dur : -1e9, w1 = P.put != null ? P.put : 1e9, inW = (q) => q.t >= w0 - 1e-6 && q.t < w1;
        // the carry moves (written on a): a go without dur / speed = a slow load walk
        let x = A.x ?? 0, y = A.y ?? 0;
        const gos = [];
        A.do = (A.do || []).map((q) => {
          if (!q.go || !q.go.to) return q;
          const from = [x, y], to = q.go.to; x = to[0]; y = to[1];
          if (!inW(q) || q.go.cycle || q.go.pose) return q;
          const gait = q.go.gait || "walk", dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
          const dur = q.go.dur || Math.max(0.3, dist / ((q.go.speed || SPEED[gait] || 95) * 0.75));
          const q2 = { ...q, go: { ...q.go, dur } }; gos.push({ q: q2, from, to, dur, gait }); return q2;
        });
        // the way it is carried first (a leads): the first carry move, else a's facing
        let d0 = [A.face === -1 ? -1 : 1, 0, 0];
        for (const G of gos) { const d = v3.sub(groundTo3(S, G.to[0], G.to[1]), o.spot && P.lift != null ? groundTo3(S, o.spot[0], o.spot[1]) : groundTo3(S, G.from[0], G.from[1])); d[1] = 0; if (Math.hypot(d[0], d[2]) > 3) { d0 = v3.norm(d); break; } }
        // `spot: [x, y]`: the load lies there before the lift (a's end toward the way it will be carried); both walk to their grips first
        if (o.spot && P.lift != null) {
          const C3 = groundTo3(S, o.spot[0], o.spot[1]), half = sp.span / 2, ea = v3.add(C3, v3.mul(d0, half)), eb = v3.sub(C3, v3.mul(d0, half)), fh = floorH(sp);
          P.atEnds = { ea: v3.add(ea, [0, -fh, 0]), eb: v3.add(eb, [0, -fh, 0]) };
          const spots = [[A, v3.add(ea, v3.mul(d0, 9))], [B, v3.sub(eb, v3.mul(d0, 12))]];
          const fc = Math.abs(d0[0]) > 0.25 ? (d0[0] > 0 ? 1 : -1) : null;
          for (const [X, g3] of spots) {
            const sp2 = pj3(S, g3), here = posAt(X, P.lift - 0.13), dpx = Math.hypot(sp2[0] - here.x, sp2[1] - here.y);
            const add = [];
            if (dpx > 2) {
              const need = Math.max(0.45, dpx / (SPEED.walk || 95));
              const t1 = P.lift - 0.12, t0 = Math.max(here.end + 0.02, 0, t1 - need);
              if (t1 - t0 > 0.15) add.push({ t: t0, go: { to: [Math.round(sp2[0] * 10) / 10, Math.round(sp2[1] * 10) / 10], dur: t1 - t0, gait: "walk" } });
            }
            if (fc != null) add.push({ t: P.lift - 0.1, face: fc });
            if (X === A && gos.length && gos[0].q.t >= P.lift) gos[0].from = sp2; // the first carry move starts at a's grip spot
            if (add.length) X.do = (X.do || []).concat(add).sort((p, q) => p.t - q.t);
          }
        }
        if (o.follow === false || (B.do || []).some((q) => q.go && inW(q))) continue;
        // b follows: behind a while a leads; a walk back the other way (≥ 120° from the last) swaps the lead — b now walks first, a behind
        let dir = d0, lastDir = d0, aLead = true, face = A.face === -1 ? -1 : 1, first = null;
        const add = [];
        for (const G of gos) {
          const f3 = groundTo3(S, G.from[0], G.from[1]), t3 = groundTo3(S, G.to[0], G.to[1]), d = v3.sub(t3, f3); d[1] = 0;
          if (Math.hypot(d[0], d[2]) > 3) { dir = v3.norm(d); if (v3.dot(dir, lastDir) < -0.5) { aLead = !aLead; P.leads.push({ t: G.q.t, a: aLead }); } lastDir = dir; }
          let dS = dir;
          if (o.skew !== false && Math.abs(dir[0]) < 0.27) { const sg = typeof o.skew === "number" ? Math.sign(o.skew) || 1 : G.to[0] > CX25 ? -1 : 1, sx = 0.27 * sg; dS = [-sx, 0, Math.sign(dir[2] || 1) * Math.sqrt(1 - sx * sx)]; }
          face = G.q.go.face ?? (Math.abs(G.to[0] - G.from[0]) > 2 ? (G.to[0] > G.from[0] ? 1 : -1) : face);
          const bt = pj3(S, aLead ? v3.sub(t3, v3.mul(dS, P.D)) : v3.add(t3, v3.mul(dS, P.D)));
          if (!first) first = { G, dS };
          add.push({ t: G.q.t, go: { to: [Math.round(bt[0] * 10) / 10, Math.round(bt[1] * 10) / 10], dur: G.dur, gait: G.gait, face } });
        }
        // b starts in place behind a (no `spot`, no walk of his own before the carry; `place: false` = as written)
        if (first && !o.spot && o.place !== false && !(B.do || []).some((q) => q.go && q.t < w0) && !(A.do || []).some((q) => q.go && q.t < first.G.q.t)) {
          const q0 = pj3(S, v3.sub(groundTo3(S, first.G.from[0], first.G.from[1]), v3.mul(first.dS, P.D))); B.x = Math.round(q0[0] * 10) / 10; B.y = Math.round(q0[1] * 10) / 10;
        }
        if (add.length) B.do = (B.do || []).concat(add).sort((p, q) => p.t - q.t);
      }
    }
    HOOKS.onMount("m25_carry", { post: mount25 });
    // how much this bearer is the FRONT one (load behind him) at t: 0..1, swapping over 0.45 s when the lead changes
    function front25(P, role, t) {
      let k = 1, prev = 1;
      for (const L of P.leads) { if (L.t > t) break; prev = k; k = L.a ? 1 : 0; if (t < L.t + 0.45) k = lerp(prev, k, smooth((t - L.t) / 0.45)); }
      return role === "a" ? k : 1 - k;
    }
    // ---------- the lift / set-down phase at t: { c: crouch 0..1, g: grip weight 0..1, k: load ends floor (0) → hands (1), sh: → shoulders } | null
    function phase25(P, t) {
      const sm = (u) => smooth(clamp(u, 0, 1)), D = P.dur;
      if (P.lift != null && t < P.lift) return null;
      if (P.put != null && t >= P.put + D) return null;
      if (P.lift != null && t < P.lift + D) { const u = (t - P.lift) / D; return { c: u < 0.4 ? sm(u / 0.4) : u < 0.55 ? 1 : 1 - sm((u - 0.55) / 0.45), g: sm((u - 0.12) / 0.26), k: sm((u - 0.42) / 0.14), sh: sm((u - 0.62) / 0.38) }; }
      if (P.put != null && t >= P.put) { const u = (t - P.put) / D; return { c: u < 0.45 ? sm(u / 0.45) : u < 0.62 ? 1 : 1 - sm((u - 0.62) / 0.38), g: 1 - sm((u - 0.62) / 0.24), k: 1 - sm((u - 0.42) / 0.16), sh: 1 - sm(u / 0.3) }; }
      return { c: 0, g: 1, k: 1, sh: 1 };
    }
    // ---------- bearer joints: crouch + both hands on the load
    function joints25(A, st, t, J) {
      const { P, role } = A._pc, ph = phase25(P, t); if (!ph || st.down || st.hidden) return J;
      const sp = P.sp, side = J.view === "side", zc = J.view === "back" ? -1 : 1, fr = front25(P, role, t);
      if (ph.c > 0.001) {
        const cr = side ? { lean: lerp(28, 16, fr), bob: 21, ht: 4, legs: [{ ik: [9, 0] }, { ik: [-7, 0] }] } : { view: J.view, bob: 23, legs: [{ ik3: [-7.5, 0, 5], pole: [-0.5, 0, 1] }, { ik3: [7.5, 0, 5], pole: [0.5, 0, 1] }] };
        J = H.blendJ2(J, joints({ ...cr, arms: [{ a: 20, e: 30 }, { a: 20, e: 30 }] }), ph.c * (P.cMax ?? 1)); // H2-E045 pass J: a set-down onto furniture bends less (99zz_e045j_onto.js)
      }
      if (ph.g <= 0.001) return J;
      const y = lerp(-45, -(P.ontoH ?? floorH(sp)) - 1.5, ph.c), sh = sp.grip === "shoulder" ? ph.sh : 0;
      const elbow = J.elbow.map((e) => e.slice()), hand = J.hand.map((h) => h.slice());
      const put = (i, e, h, w) => { elbow[i] = lerp25P(J.elbow[i], e, w); hand[i] = lerp25P(J.hand[i], h, w); };
      for (let i = 0; i < 2; i++) {
        let e, h;
        if (side) {
          const xa = lerp(-8, -11, ph.c) + (i ? 0 : 2), xb = lerp(12, 15, ph.c) - (i ? 0 : 2), T = [lerp(xb, xa, fr), y - (i ? 0 : 1)];
          const Ts = i === 1 && sh > 0 ? [lerp(T[0], 3, sh), lerp(T[1], -81, sh)] : T; // shoulder grip: the near hand up on the load
          [e, h] = H.ik(J.sh, Ts, H.L.upper, H.L.lower, "down");
        } else {
          const ox = i ? 1 : -1, hx = sp.kind === "log" || (sp.center && sp.w < 12) ? 3 : clamp(sp.w / 2, 4, 13);
          const T = [ox * hx, y, lerp(lerp(12, 15, ph.c), lerp(-9, -6, ph.c), fr)];
          const Ts = i === 1 && sh > 0 ? [lerp(T[0], 6, sh), lerp(T[1], -81, sh), lerp(T[2], 0, sh)] : T;
          [e, h] = H.ik3(J.sh, Ts, H.L.upper, H.L.lower, [ox * 0.7, 0.6, lerp(-0.4, 0.3, fr)], zc);
        }
        put(i, e, h, i === 0 && sh > 0 ? ph.g * (1 - sh) : ph.g); // shoulder grip: the far hand lets go and swings
      }
      return { ...J, elbow, hand };
    }
    // ---------- the load's two ends in 3-D (grip line points) at t
    function bearer25(S, X, t) {
      const ta = aClock(X, t), st = actorState(X, ta, S.plate), J = actorJoints(X, st, ta), hs = st.sNow * (X.spec.height || 1), f = st.face || 1;
      return { st, J, s: st.sNow, px: (q) => [st.x + f * q[0] * hs, st.y + q[1] * hs] };
    }
    function ends25(S, o, t) {
      const P = o._P25; if (!P) return null;
      const ph = phase25(P, t), a = bearer25(S, P.A, t), b = bearer25(S, P.B, t), sp = P.sp;
      // on the floor: where it lies — `spot`, else where they pick it up (their places at the lift) / where they set it down (at the end
      // of the put): it never slides along with a bearer walking in or away
      const floorAt = (tt) => {
        if (P.ontoEnds && P.put != null && tt >= P.put) return P.ontoEnds; // H2-E045 pass J: set down onto furniture (99zz_e045j_onto.js)
        if (P.atEnds && (P.lift == null || tt <= P.lift + P.dur)) return P.atEnds;
        const key = P.lift != null && tt <= P.lift + P.dur ? "L" : P.put != null && tt >= P.put ? "P" : null, t0 = key === "L" ? P.lift : key === "P" ? P.put + P.dur : tt;
        if (key && P.fl[key]) return P.fl[key];
        const a0 = key ? bearer25(S, P.A, t0) : a, b0 = key ? bearer25(S, P.B, t0) : b, ga = lift3(S, a0.st.x, a0.st.y, a0.s), gb = lift3(S, b0.st.x, b0.st.y, b0.s);
        let n = v3.sub(gb, ga); n[1] = 0; n = v3.norm(n);
        const fh = floorH(sp), R = { ea: v3.add(v3.add(ga, v3.mul(n, lerp(-12, 9, front25(P, "a", t0)))), [0, -fh, 0]), eb: v3.add(v3.sub(gb, v3.mul(n, lerp(-9, 12, front25(P, "a", t0)))), [0, -fh, 0]) };
        if (key) P.fl[key] = R; return R;
      };
      const F0 = floorAt(t), fa = F0.ea, fb = F0.eb;
      if (!ph) return { ea: fa, eb: fb, a, b };
      const mid = (B) => { const h0 = B.px(B.J.hand[0]), h1 = B.px(B.J.hand[1]); return lift3(S, (h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2, B.s); };
      const shp = (B) => { const side = B.J.view === "side", p = B.px([B.J.sh[0] + (side ? 1 : 5), B.J.sh[1] - 4.5]); return lift3(S, p[0], p[1], B.s); };
      let ea = mid(a), eb = mid(b);
      if (sp.grip === "shoulder" && ph.sh > 0) { ea = v3.lerp(ea, shp(a), ph.sh); eb = v3.lerp(eb, shp(b), ph.sh); }
      return { ea: v3.lerp(fa, ea, ph.k), eb: v3.lerp(fb, eb, ph.k), a, b };
    }
    // ---------- drawing
    const shade = (hex, k) => { const c = parseInt(hex.slice(1), 16), r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); return "#" + [f(r), f(g), f(b)].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join(""); };
    const PD = (pts, close = true) => pts.map((p, i) => `${i ? "L" : "M"}${n25(p[0])},${n25(p[1])}`).join("") + (close ? "Z" : "");
    function paths25(E, n) { while (E.P.length < n) E.P.push(el("path", { "stroke-linejoin": "round", "stroke-linecap": "round" }, E.G)); for (let i = n; i < E.P.length; i++) E.P[i].setAttribute("d", ""); }
    function draw25(E, o, t, on, S) {
      if (S && !E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
      E.G.setAttribute("opacity", on && S ? 1 : 0); if (!on || !S || !o._P25) return;
      const Q = ends25(S, o, t); if (!Q) return;
      drawQ25(E, S, o._P25.sp, Q);
      // sort: between the bearers when one is clearly nearer (a walk along the depth), else just in front of both
      const sMean = (Q.a.s + Q.b.s) / 2, ya = Q.a.st.y, yb = Q.b.st.y; o._z = o.z ?? (Math.abs(ya - yb) > 10 * sMean ? (ya + yb) / 2 : Math.max(ya, yb) + 0.3);
    }
    // the load drawn from its two ends Q.ea / Q.eb (3-D) — H2-E045 pass J: also for a load at rest (Q.sM = the line scale, no bearers)
    function drawQ25(E, S, sp, Q) {
      const cmds = [];
      let u = v3.sub(Q.eb, Q.ea); const len = Math.hypot(u[0], u[1], u[2]) || 1; u = v3.mul(u, 1 / len);
      let sd = v3.cross(u, [0, -1, 0]); if (Math.hypot(sd[0], sd[1], sd[2]) < 0.05) sd = [1, 0, 0]; sd = v3.norm(sd);
      let up = v3.norm(v3.cross(sd, u)); if (up[1] > 0) up = v3.mul(up, -1);
      const p0 = v3.sub(Q.ea, v3.mul(u, sp.over)), p1 = v3.add(Q.eb, v3.mul(u, sp.over));
      const sMean = Q.sM ?? (Q.a.s + Q.b.s) / 2, sw = clamp(1.05 * sMean, 1.1, 4.6), col = sp.color;
      const P3 = (a, j, k) => v3.add(v3.add(a, v3.mul(sd, j)), v3.mul(up, k));
      const vis = (n, c) => v3.dot(n, c) < 0;
      const face = (pts, n, fill) => { const c = pts.reduce((m, p) => v3.add(m, v3.mul(p, 1 / pts.length)), [0, 0, 0]); if (vis(n, c)) cmds.push({ d: PD(pts.map((p) => pj3(S, p))), fill, z: c[2] }); };
      const line = (a, b, w, stroke) => cmds.push({ d: PD([pj3(S, a), pj3(S, b)], false), stroke, sw: w, fill: "none", z: (a[2] + b[2]) / 2 - 0.01 });
      if (sp.draw) sp.draw({ S, sp, p0, p1, u, sd, up, len, sw, col, P3, face, line, vis, cmds, shade, v3 }); /* H2-E018 v13b: a load that draws itself (pair_carry bench, 99h_e018_v13b.js) */ else if (sp.kind === "box") {
        const hw = sp.w / 2, kt = sp.center ? sp.h / 2 : sp.h * 0.2, kb = sp.center ? -sp.h / 2 : -sp.h * 0.8;
        const C = (a, j, k) => P3(a === 0 ? p0 : p1, j * hw, k ? kt : kb);
        face([C(0, -1, 1), C(1, -1, 1), C(1, 1, 1), C(0, 1, 1)], up, shade(col, 0.2));
        face([C(0, -1, 0), C(0, 1, 0), C(1, 1, 0), C(1, -1, 0)], v3.mul(up, -1), shade(col, -0.35));
        face([C(0, 1, 0), C(0, 1, 1), C(1, 1, 1), C(1, 1, 0)], sd, col);
        face([C(0, -1, 0), C(1, -1, 0), C(1, -1, 1), C(0, -1, 1)], v3.mul(sd, -1), shade(col, -0.08));
        face([C(0, -1, 0), C(0, -1, 1), C(0, 1, 1), C(0, 1, 0)], v3.mul(u, -1), shade(col, -0.2));
        face([C(1, -1, 0), C(1, 1, 0), C(1, 1, 1), C(1, -1, 1)], u, shade(col, -0.2));
        const dk = shade(col, -0.45);
        for (const j of [-1, 1]) { const c = v3.add(v3.lerp(p0, p1, 0.5), v3.mul(sd, j * hw)); if (!vis(v3.mul(sd, j), c)) continue;
          if (sp.slats) for (const f of [0.36, 0.68]) { const k = lerp(kb, kt, f); line(P3(p0, j * hw, k), P3(p1, j * hw, k), sw * 0.55, dk); }
          if (sp.bands) for (const f of [0.22, 0.78]) { const a = v3.lerp(p0, p1, f); line(P3(a, j * hw, kb), P3(a, j * hw, kt), sw * 1.4, sp.bands); } }
        const ct = v3.add(v3.lerp(p0, p1, 0.5), v3.mul(up, kt));
        if (vis(up, ct)) {
          if (sp.grain) for (const j of [-0.4, 0.1, 0.5]) line(P3(p0, j * hw, kt), P3(p1, j * hw * 0.9, kt), sw * 0.4, dk);
          if (sp.bands) for (const f of [0.22, 0.78]) { const a = v3.lerp(p0, p1, f); line(P3(a, -hw, kt), P3(a, hw, kt), sw * 1.4, sp.bands); }
          if (sp.panel) for (const [f0, f1] of [[0.12, 0.45], [0.55, 0.88]]) { const q = (f, j) => P3(v3.lerp(p0, p1, f), j * hw * 0.62, kt); cmds.push({ d: PD([q(f0, -1), q(f1, -1), q(f1, 1), q(f0, 1)].map((p) => pj3(S, p))), fill: "none", stroke: dk, sw: sw * 0.5, z: ct[2] - 0.02 }); }
        }
      } else if (sp.kind === "log") {
        const N = 10, R = sp.r, ring = (a, k) => Array.from({ length: N }, (_, i) => { const th = (i / N) * 2 * Math.PI; return P3(a, Math.cos(th) * R * k, Math.sin(th) * R * k); });
        const r0 = ring(p0, 1), r1 = ring(p1, 1);
        for (let i = 0; i < N; i++) { const j = (i + 1) % N, th = ((i + 0.5) / N) * 2 * Math.PI, nrm = v3.norm(v3.add(v3.mul(sd, Math.cos(th)), v3.mul(up, Math.sin(th)))); face([r0[i], r1[i], r1[j], r0[j]], nrm, shade(col, 0.22 * Math.sin(th) - 0.05)); }
        for (const [a, rr, nn] of [[p0, r0, v3.mul(u, -1)], [p1, r1, u]]) if (vis(nn, a)) { cmds.push({ d: PD(rr.map((p) => pj3(S, p))), fill: sp.end, z: a[2] - 0.02 }); for (const k of [0.62, 0.3]) cmds.push({ d: PD(ring(a, k).map((p) => pj3(S, p))), fill: "none", stroke: shade(sp.end, -0.3), sw: sw * 0.45, z: a[2] - 0.03 }); }
        for (const f of [0.2, 0.55]) line(P3(v3.lerp(p0, p1, f), R * 0.2, R * 0.95), P3(v3.lerp(p0, p1, f + 0.22), R * 0.25, R * 0.95), sw * 0.45, shade(col, -0.4));
      } else if (sp.kind === "ladder" || sp.kind === "stretcher") {
        const hw = sp.w / 2, pc = sp.pole || col;
        if (sp.kind === "stretcher") {
          const c0 = v3.add(p0, v3.mul(u, sp.over * 0.8)), c1 = v3.sub(p1, v3.mul(u, sp.over * 0.8)), sag = (a) => v3.add(a, v3.mul(up, -2.6));
          const Pc = [P3(c0, -hw, -0.6), P3(c1, -hw, -0.6), P3(c1, hw, -0.6), P3(c0, hw, -0.6)].map((p) => pj3(S, p)), M = [pj3(S, sag(P3(v3.lerp(c0, c1, 0.5), -hw, -0.6))), pj3(S, sag(P3(v3.lerp(c0, c1, 0.5), hw, -0.6)))];
          const qc = (m, a, b) => `${n25(2 * m[0] - (a[0] + b[0]) / 2)},${n25(2 * m[1] - (a[1] + b[1]) / 2)}`;
          cmds.push({ d: `M${n25(Pc[0][0])},${n25(Pc[0][1])}Q${qc(M[0], Pc[0], Pc[1])} ${n25(Pc[1][0])},${n25(Pc[1][1])}L${n25(Pc[2][0])},${n25(Pc[2][1])}Q${qc(M[1], Pc[2], Pc[3])} ${n25(Pc[3][0])},${n25(Pc[3][1])}Z`, fill: col, z: (c0[2] + c1[2]) / 2 + 0.5 });
        }
        for (const j of [-1, 1]) { const a = P3(p0, j * hw, 0), b = P3(p1, j * hw, 0); line(a, b, sw * 2.6, INK25); line(a, b, sw * 1.5, pc); }
        if (sp.kind === "ladder") for (let d = 12; d < len + 2 * sp.over - 6; d += 16) { const a = v3.add(p0, v3.mul(u, d)); line(P3(a, -hw, 0), P3(a, hw, 0), sw * 1.9, INK25); line(P3(a, -hw, 0), P3(a, hw, 0), sw * 0.9, pc); }
      }
      cmds.sort((a, b) => b.z - a.z); // far first
      paths25(E, cmds.length);
      cmds.forEach((c, i) => { const p = E.P[i]; p.setAttribute("d", c.d); p.setAttribute("fill", c.fill || "none"); p.setAttribute("stroke", c.stroke || INK25); p.setAttribute("stroke-width", n25(c.sw || sw)); });
    }
    OBJ.pair_carry = {
      make(g) { return { G: el("g", {}, g), P: [] }; },
      draw: draw25,
      // the stretcher rider: lies along the canvas (side view: lie_back; along the depth: a front-view body foreshortened)
      seat(o, seat, t, S) {
        if (!o._P25 || !S) return { x: NaN, y: NaN };
        const Q = ends25(S, o, t); if (!Q) return { x: NaN, y: NaN };
        const a = pj3(S, v3.add(Q.ea, [0, -3.2, 0])), b = pj3(S, v3.add(Q.eb, [0, -3.2, 0])), s = (Q.a.s + Q.b.s) / 2;
        const ya = Q.a.st.y, yb = Q.b.st.y, z = (o.z ?? (Math.abs(ya - yb) > 10 * s ? (ya + yb) / 2 : Math.max(ya, yb) + 0.3)) + 0.1;
        const d3 = v3.sub(Q.eb, Q.ea), l3 = Math.hypot(d3[0], d3[1], d3[2]) || 1;
        if (Math.abs(d3[2]) > 0.35 * l3) { // along the depth: a front / back-view body shortened to the canvas on screen and turned along it
          const headB = !o.headFront, foot = headB ? a : b, head = headB ? b : a, far = (headB ? Q.eb : Q.ea)[2] > (headB ? Q.ea : Q.eb)[2];
          const hx = head[0] - foot[0], hy = head[1] - foot[1], L = Math.hypot(hx, hy) || 1, k = clamp(L / (92 * s), 0.12, 1.2);
          const ft = [foot[0] + (hx / L) * 4 * s * k, foot[1] + (hy / L) * 4 * s * k], th = Math.atan2(hx / L, -hy / L);
          // the canvas runs across the screen: a profile lying face up (the side figure shortened along its length, turned so the face points up);
          // it runs up / down the screen: seen from the feet (front view) or the head (back view)
          if (Math.abs(hx) >= Math.abs(hy)) return { x: ft[0], y: ft[1], s, face: -Math.sign(Math.sin(th)) || 1, z, rot: th / D2R, pose: { legs: [{ a: 3, k: 2 }, { a: -2, k: 4 }], arms: [{ a: 8, e: 6 }, { a: -4, e: 6 }], ht: -4, squashY: k, squashAt: [0, 0] } };
          return { x: ft[0], y: ft[1], s, face: 1, z, rot: th / D2R, pose: { view: far ? "front" : "back", legs: [{ a: 3, k: 0 }, { a: 3, k: 0 }], arms: [{ a: 7, e: 4 }, { a: 7, e: 4 }], squashY: k, squashAt: [0, 0] } };
        }
        const f = Math.sign(a[0] - b[0]) || 1, fc = (o.headFront ? -1 : 1) * f; // lie_back: feet at the origin, the body runs 100 units back from them
        return { x: (a[0] + b[0]) / 2 + fc * 49 * s, y: (a[1] + b[1]) / 2, s, face: fc, z, pose: "lie_back" };
      },
    };
    PC25 = { joints: joints25, LOAD: LOAD25, phase: phase25, ends: ends25, front: front25, posAt, floorH, lift3, pj3, groundTo3, v3, spec: spec25, drawQ: drawQ25 }; // H2-E045 pass J: + the 3-D helpers for 99zz_e045j_onto.js
  }
  // ---- motion 25 carry pass END
  // ===== motion 26 melee pass (2026-11-21, owner: "are the fights with long / short weapons varied enough in methods and stances?") =====
  // GATED: h2/cast.json motion >= 26 or the shot's stage.motion >= 26 (S._m26, decided at mount). guide/fight-variety.md "Motion 26".
  // (a) the variety engine also picks the new blows (rig H2.M26.V: bar overhead2 / whip / upper / lunge, knife icepick / under / backslash)
  // (b) a WALK / SNEAK with a melee weapon in hand inside a fight = guard stepping (shuffle under the family's guard), not a stroll
  // (c) step `fend: { target }` — the weapon shoves the dead off at the chest (driven back, no kill, no knock-down)
  // (d) step `pin: { target, to: [x, y] (the wall point it is driven to), hold? (0.9), kill?: true | "<ally key>" | false }` — a long
  //     weapon (staff / pitchfork / pole / sword / point) drives it back against the wall and holds it there; then the head blow (the same
  //     bearer's auto blow, or an ally's) · step `trip: { target, finish?: true }` — a low hooking sweep at the legs, it goes down on
  //     its back, `finish` = the floor blow 0.75 s later
  // (e) step `takedown: { target }` — from behind (walks / sneaks in behind it if needed): the free hand over the head, the knife
  //     driven down (reverse grip) into the skull, the body lowered to its knees · step `clinch: { target }` — the free hand grabs the
  //     collar, the knife up under the chin
  // (f) strike field `stuck: true | { hold? (0.55) }` — on a kill the weapon sticks: the hand follows the head down, bent over hauling,
  //     then a foot braced on the body and the yank back (a smear on the weapon)
  let CUR26 = null, G26 = null;
  const M26c = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 26); };
  const M26 = () => !!(M26c() || (CUR && CUR.shot && CUR.shot.stage && CUR.shot.stage.motion >= 26));
  {
    const R26 = H.M26 || {}, M = H.MATRIX;
    const hid26 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    // (a) more candidates for the variety engine
    if (M && M.candidates && R26.V) {
      const c0 = M.candidates;
      M.candidates = function (fam, headY, tol = 13, len, o14) {
        const out = c0.call(this, fam, headY, tol, len, o14);
        if (!(CUR26 && CUR26._m26) || !R26.V[fam]) return out;
        for (const [pz, w, k] of R26.V[fam]) { if (!POSE[pz]) continue; const sp = M.strikePoint(pz, M.famKind(fam), len ?? M.FLEN[fam]), d = Math.abs(sp[1] - headY); if (d <= tol) out.push({ pose: pz, wind: w, kind: k, sp, d }); }
        return out;
      };
    }
    const typeOf = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
    const propAt26 = (A, t) => { let p = A.prop ?? null; for (const q of A.do || []) { if (q.t > t + 1e-6) break; if (q.prop !== undefined) p = q.prop; } return p; };
    const prop2At26 = (A, t) => { let p = A.prop2 ?? null; for (const q of A.do || []) { if (q.t > t + 1e-6) break; if (q.prop2 !== undefined) p = q.prop2; } return p; };
    const KNIFE26 = new Set(["combat_knife", "kunai", "cake_knife", "pruning_shears"]);
    // a blade in hand 0 (a CQB `prop2` knife, or the prop held in hand 0) when hand 1 holds no knife → the left-hand knife (`knife_l`)
    const leftKnife = (A, t) => { const p = propAt26(A, t), ty = typeOf(p); if (KNIFE26.has(ty)) return !!(p && typeof p === "object" && p.hand === 0); return KNIFE26.has(typeOf(prop2At26(A, t))); };
    const famOf = (A, t) => { if (leftKnife(A, t)) return "knife_l"; const ty = typeOf(propAt26(A, t)); const w = ty && M && M.WEAPON[ty]; return w ? w.fam : ty === "pistol" ? null : !ty ? "boot" : null; };
    const handOf = (A, t) => { if (leftKnife(A, t)) return 0; const p = propAt26(A, t); return p && typeof p === "object" && p.hand != null ? p.hand : 1; };
    const L26 = (A, t, n) => (leftKnife(A, t) && POSE[(/_r(_wind)?$/.test(n) ? n.replace(/_r(_wind)?$/, "_l$1") : n + "_l")] ? (/_r(_wind)?$/.test(n) ? n.replace(/_r(_wind)?$/, "_l$1") : n + "_l") : n);
    const LONG = new Set(["staff", "pole", "sword", "point"]), SHORT = new Set(["knife", "knife_l", "spike"]);
    const TRIP = { staff: ["staff_sweep", "staff_sweep_wind"], pole: ["pole_low", "pole_low_wind"], bar: ["swing_low", "swing_wind"], bat: ["bat_swing_low", "bat_swing_wind"], clamp: ["bar_low", "bar_low_wind"], sledge: ["sledge_smash", "sledge_lift"], sword: ["sword_cut_low", "sword_high"], point: ["point_low", "point_wind"], longgun: ["butt_down", "butt_wind"], boot: ["sweep_kick", "roundhouse_load"] };
    const PIN = { staff: ["staff_thrust", "staff_ready"], pole: ["pole_mid", "pole_thrust_wind"], sword: ["sword_thrust", "sword_thrust_wind"], point: ["point_mid", "point_wind"] };
    function pre26(S) {
      const sst = S.shot.stage || {};
      hid26(S, "_m26", M26c() || !!(sst && sst.motion >= 26)); CUR26 = S;
      const warn = hid26(S, "_m26warn", []), MINE = (q) => q.fend || q.pin || q.trip || q.takedown || q.clinch || (q.strike && q.strike.stuck);
      if (!S._m26) { for (const A of S.list) if ((A.do || []).some(MINE)) warn.push(`${A.key}: fend / pin / trip / takedown / clinch / stuck need motion 26 (h2/cast.json motion ≥ 26 or stage.motion: 26) — ignored`); return; }
      for (const A of S.list) {
        if (!(A.do || []).some(MINE)) continue;
        const add = [];
        const keep = (A.do || []).filter((q) => {
          if (!(q.fend || q.pin || q.trip || q.takedown || q.clinch)) return true;
          const { fend, pin, trip, takedown, clinch, ...rest } = q, t = q.t;
          if (Object.keys(rest).length > 1) add.push(rest);
          const fam = famOf(A, t), B = (k) => S.actors[k], ty = typeOf(propAt26(A, t)), tl = ty && M && M.WEAPON[ty] && !SHORT.has(fam) ? { tool: M.WEAPON[ty].len } : {}; // the weapon's reach past the fist (step-in, reach-check)
          const faceTo = (k, tt) => { const T = B(k); if (!T) return; const [ax] = posBefore(A, tt), [tx] = posBefore(T, tt), d = Math.sign(tx - ax); if (d) add.push({ t: tt - 0.5, face: d }); }; // always written: steps added by this pass are not in A.do yet
          for (const m of [fend, pin, trip, clinch]) if (m && m.target) faceTo(m.target, t);
          // a long weapon keeps its range: too close for a thrust / sweep → a quick step back first (the shaft never passes through the body)
          const keepRange = (k, pose) => {
            const T = B(k); if (!T || !LONG.has(fam) || !POSE[pose]) return;
            const [ax, ay] = posBefore(A, t - 0.5), [tx] = posBefore(T, t), s = scaleAt(S.plate, ay, ax) * (A.spec.height || 1), dir = Math.sign(tx - ax) || 1;
            const want = Math.max(40, M.strikePoint(pose, M.famKind(fam), (M.WEAPON[ty] || {}).len ?? M.FLEN[fam])[0] - 5), dist = Math.abs(tx - ax) / s;
            if (dist < want - 6) add.push({ t: t - 0.62, go: { to: [tx - dir * want * s, ay], dur: 0.3, gait: "walk", face: dir } });
          };
          if (ty !== "pitchfork") { if (pin && pin.target) keepRange(pin.target, (PIN[fam] || PIN.staff)[0]); if (trip && trip.target) keepRange(trip.target, (TRIP[fam] || TRIP.staff)[0]); } // (the tines-first pitchfork draws along its aim from the rear fist, not like the staff poses: its auto blows place themselves)
          if (fend && B(fend.target)) { const F0 = (R26.FEND || {})[fam] || R26.FEND.bar, F = [L26(A, t, F0[0]), L26(A, t, F0[1])]; const push = fend.push ?? 18, T = B(fend.target), [ax] = posBefore(A, t), [tx, ty] = posBefore(T, t), dir = Math.sign(tx - ax) || faceBefore(A, t) || 1, s = scaleAt(S.plate, ty, tx) * (T.spec.height || 1);
            add.push({ t, strike: { target: fend.target, pose: F[0], wind: F[1], weight: "heavy", pt: "chest", down: false, vary: false, finisher: false, ...tl, hit: { push: 0, pose: "stagger" }, ...(fend.tempo ? { tempo: fend.tempo } : {}) } });
            // driven back: a real move of the dead one (its planned spot moves, so the next blow steps in to where it is), reeling
            T.do = (T.do || []).concat([{ t: t + 0.03, go: { to: [tx + dir * push * s, ty], dur: 0.34, gait: "walk", pose: "stagger", face: -dir } }, { t: t + 0.42, pose: "z_stand", blend: 0.3 }]).sort((p2, q2) => p2.t - q2.t); }
          if (pin && B(pin.target)) {
            const T = B(pin.target), [tx, ty] = posBefore(T, t), [ax, ay] = posBefore(A, t), to = pin.to || [tx + (tx > ax ? 60 : -60), ty], hold = pin.hold ?? 0.9, P = PIN[fam] || PIN.staff;
            if (!LONG.has(fam)) warn.push(`${A.key}: pin at ${t} wants a long weapon (staff / pitchfork / pole / sword / point) — the ${fam || "bare"} thrust is used`);
            add.push({ t, strike: { target: pin.target, ...(ty === "pitchfork" ? { pose: "auto" } : { pose: P[0], wind: P[1], ...tl }), weight: "heavy", pt: "chest", down: false, vary: false, finisher: false, recover: false, hit: { push: 0, pose: "z_pin_wall" } } });
            add.push({ t: t + 0.04, go: { to: [ax + (to[0] - tx), ay + (to[1] - ty)], dur: 0.22, gait: "walk", pose: P[0] } }, { t: t + 0.27, pose: P[0], blend: 0.05 });
            const kill = pin.kill ?? true;
            if (kill === true) add.push({ t: t + hold, strike: { target: pin.target, pose: "auto", weight: "kill", pt: "head", finisher: false } });
            else if (typeof kill === "string" && B(kill)) (B(kill).do ||= []).push({ t: t + hold, strike: { target: pin.target, pose: "auto", weight: "kill", pt: "head", finisher: false } });
            const tgtSteps = [{ t: t + 0.02, go: { to, dur: 0.22, pose: "z_pin_wall" } }, { t: t + 0.24, pose: "z_pin_wall", blend: 0.05, tremble: 0.6 }];
            T.do = (T.do || []).concat(tgtSteps).sort((p, q) => p.t - q.t);
          }
          if (trip && B(trip.target)) {
            const P = TRIP[fam] || TRIP.bar;
            add.push({ t, strike: { target: trip.target, ...(ty === "pitchfork" ? { pose: "auto" } : { pose: P[0], wind: P[1], ...tl }), weight: "heavy", pt: "knee", down: "back", vary: false, finisher: false, hit: { getup: trip.getup ?? 1.6, lie: true, push: trip.push ?? 4 } } });
            if (trip.finish !== false) add.push({ t: t + (trip.gap ?? 1.0), strike: { target: trip.target, pose: "auto", weight: "kill", pt: "head", finisher: false } }); // gap 1.0: on its back first
          }
          if (takedown && B(takedown.target)) {
            const T = B(takedown.target), [tx, ty] = posBefore(T, t - 0.35), [ax, ay] = posBefore(A, t - 0.35), s = scaleAt(S.plate, ty, tx) * (A.spec.height || 1);
            // the victim must not face the one sneaking in: one facing him turns away (distracted) as the sneak starts (`turn: false` = as written)
            let tf = faceBefore(T, t - 0.35) || 1; const away = Math.sign(tx - ax) || tf;
            // the sneak: from his last step before it (or the shot start), at most 3 s, slow and steady — no standing about first
            const last = (A.do || []).filter((r) => r.t < t - 0.4 && r !== q && !(r.fend || r.pin || r.trip || r.takedown || r.clinch)).reduce((m, r) => Math.max(m, r.t + ((r.go && r.go.dur) || 0)), 0);
            const t0 = Math.max(last, t - 0.35 - 3.0);
            if (takedown.turn !== false && tf !== away) { T.do = (T.do || []).concat([{ t: Math.max(0, t0 - 0.05), face: away }]).sort((p2, q2) => p2.t - q2.t); tf = away; }
            const spot = [tx - tf * 21 * s, ty + 0.5], d = Math.hypot(spot[0] - ax, spot[1] - ay);
            if (!SHORT.has(fam)) warn.push(`${A.key}: takedown at ${t} wants a knife / spike in hand — drawn as a knife blow`);
            if (d > 3) { const dur = Math.max(0.3, t - 0.35 - t0); add.push({ t: t0, go: { to: spot, dur, gait: "sneak", face: tf } }); }
            else add.push({ t: t - 0.36, face: tf });
            const G = { actor: takedown.target, at: "head", hand: 1 - handOf(A, t) };
            add.push({ t: t - 0.3, pose: L26(A, t, "stealth_hold"), blend: 0.22, grip: G });
            add.push({ t, strike: { target: takedown.target, pose: L26(A, t, "blade_icepick_r"), wind: L26(A, t, "stealth_hold"), weight: "kill", pt: "head", down: "knees", vary: false, finisher: false, grip: G, recover: "lower_body", hit: { push: 0 } } });
          }
          if (clinch && B(clinch.target)) {
            const G = { actor: clinch.target, at: "chest", hand: 1 - handOf(A, t) };
            add.push({ t: t - 0.32, grip: G, pose: L26(A, t, "knife_fend"), blend: 0.2 });
            add.push({ t, strike: { target: clinch.target, pose: L26(A, t, "blade_chin_r"), wind: L26(A, t, "blade_under_r_wind"), weight: "kill", pt: "head", down: "crumple", vary: false, finisher: false, grip: G } });
          }
          return false;
        });
        A.do = keep.concat(add).sort((p, q) => p.t - q.t);
      }
      // (f) stuck: after the kill the weapon hand follows the head down, the haul, the yank
      for (const A of S.list) {
        const extra = [];
        for (const q of A.do || []) {
          const K = q.strike; if (!K || !K.stuck || !K.target || !S.actors[K.target]) continue;
          const o = K.stuck === true ? {} : K.stuck, hold = o.hold ?? 0.55, wh = handOf(A, q.t);
          q.strike = { ...K, recover: false, weight: K.weight || "kill", vary: false, finisher: false }; delete q.strike.stuck;
          extra.push({ t: q.t + 0.06, grip: { actor: K.target, at: "head", hand: wh } }, { t: q.t + 0.14, pose: "pull_stuck", blend: 0.28 }, { t: q.t + hold, pose: "pull_free", blend: 0.1, grip: null }, { t: q.t + hold + 0.45, pose: R26.READY[famOf(A, q.t)] || "stand", blend: 0.35 });
        }
        if (extra.length) A.do = A.do.concat(extra).sort((p, q) => p.t - q.t);
      }
    }
    HOOKS.onMount("m26_melee", { pre: pre26 });
    // (b) guard stepping: the pose of a walk / sneak with a melee weapon inside a fight window (actorJoints moving branch)
    function guard26(A, st, t) {
      const mv = st.moving; if (!mv || mv.pose || mv.cycle || mv.depth || !(mv.gait === "walk" || mv.gait === "sneak") || A.spec.kind === "zombie" || !(CUR && CUR._m26)) return null;
      const fam = (() => { const ty = typeOf(st.prop); const w = ty && M && M.WEAPON[ty]; return w ? w.fam : null; })();
      const ready = fam && R26.READY[fam]; if (!ready || !POSE[ready]) return null;
      if (!fightNear(A, mv.t0 - 0.3, mv.t0 + mv.dur + 0.6)) return null;
      const units = (st.moveDist || 0) / Math.max(0.05, (st.sNow || 1) * (A.spec.height || 1));
      return CYCLE.guard_step(units / R26.STRIDE + (A.phase || 0), { ready });
    }
    G26 = guard26;
  }