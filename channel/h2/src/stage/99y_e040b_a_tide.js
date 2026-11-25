  // ---- H2-E040 engine pass B: the tide (2026-11-25) START — guide/water.md "H2-E040 items (pass B)".
  // New names only, no motion level (nothing that a shot already built draws changes):
  //  · OBJ `tidal_gate` — a row of steel gate leaves in 3-D in the plate's perspective (the motion-24 camera from plates_meta.ground) between
  //    concrete piers, an optional walkway deck with rails, a control house and pier ladders; each gate's hand brake is released at its own time
  //    (`brakes`, or a `wind_wheel` step's `release`) and the river's weight swings its two leaves open (slow start, gathering, a judder at the
  //    stop); the open bays pour white water (a tongue from the river level down to the sea, a standing wave, foam); `patch` paints over gates
  //    painted shut on the plate. E.layers sort its piers / leaves / deck against the figures.
  //  · OBJ `tide_flow` — the river's surface running toward the open bays (or a direction): streaks + foam patches + debris, by speed keys.
  //  · crowd key `swept` — the herd in the water: wading chest-deep (sink cut), then torn off the bed by the current (lifted, tumbling, arms up),
  //    carried through the open bays and out, and pulled under past the deep-water line (rings + bubbles), never back. Overlay OBJ `__sw40`.
  //  · step `wind_wheel` — both hands on a `sluice_wheel` rim, winding hand over hand (grips ride the rim, re-grip every quarter turn), the
  //    wheel turns; `release: { gate, i }` frees that gate's brake when the winding ends. Ratchet clicks for the foley.
  //  · H2Stage.E040B.events(S) → pipeline/h2/foley.mjs; H2Stage.E040B.tide = { gateOpen, bays, swept } for tools.
  let E40B = null;
  {
    const V = V24 && V24.kit;
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);
    const U40 = 100 / 1.8; // rig units per metre
    const hid40 = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const fr40 = (s) => (hash(String(s)) % 10007) / 10007;
    const kv40 = (k, t, d0) => { if (k == null) return d0; if (typeof k === "number") return k; if (!Array.isArray(k) || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smooth(seg(t, k[i][0], k[i + 1][0]))); return k[k.length - 1][1]; };
    const objOf40 = (S, id) => { const ob = S && S.objs && S.objs.find((q) => q.o.id === id); return ob ? ob.o : null; };
    const polyD40 = (q) => (q && q.length ? "M" + q.map((p) => r1(p[0]) + "," + r1(p[1])).join("L") + "Z" : "");
    const lineD40 = (q) => (q && q.length ? "M" + q.map((p) => r1(p[0]) + "," + r1(p[1])).join("L") : "");
    const hull40 = (P) => (H2_E032B && H2_E032B.kit && H2_E032B.kit.hull2 ? H2_E032B.kit.hull2(P) : P);
    const flush40 = V ? V.flush : null;
    // events for the foley (pipeline/h2/foley.mjs): each pass of this module adds a collector
    const EVF = [];

    // ================================================================ the plate camera (as motion 24's camOf)
    function cam40(S, x0, y0, s0opt, focal) {
      const m = (S && plateMeta(S.plate)) || {}, F = focal ?? m.focal ?? 1800, g = m.ground;
      let yh = null;
      if (Array.isArray(g) && g.length >= 2 && Array.isArray(g[0])) { const [[ya, pa], [yb, pb]] = g; if (Math.abs(pb - pa) >= 0.5 && Math.abs(yb - ya) > 1) { const k = (pb - pa) / (yb - ya), h = m.horizon ?? ya - pa / k; if (k > 0 && y0 - h > 0.03 * F && y0 - h < 2.5 * F && h > -1.6 * F) yh = h; } }
      if (yh == null) yh = y0 - F * Math.tan(12 * D2R);
      const s0 = Math.max(0.02, s0opt || (S ? scaleAt(S.plate, y0, M13() ? x0 : undefined) : 1));
      return { F, yh, Hc: (y0 - yh) / s0, dmin: 30 };
    }
    const toW40 = (C, x, y) => { const dy = Math.max(0.02 * C.F, y - C.yh), D = (C.F * C.Hc) / dy; return [((x - 960) * D) / C.F, D]; };
    const PJ40 = (C, p) => { const D = Math.max(C.dmin, p[2]); return [960 + (C.F * p[0]) / D, C.yh + (C.F * (C.Hc - p[1])) / D]; };
    const LIT40 = (() => { const v = [-0.42, 0.84, -0.5], l = Math.hypot(...v); return v.map((q) => q / l); })();

    // a solid (list of faces, world points) → visible faces shaded + one bold silhouette
    function solid40(C, faces, base, o2 = {}) {
      const cam = [0, C.Hc, 0], cmds = [], verts = [];
      let cx = 0, cy = 0, cz = 0, nv = 0; for (const f of faces) for (const p of f) { cx += p[0]; cy += p[1]; cz += p[2]; nv++; }
      const ctr = [cx / nv, cy / nv, cz / nv];
      for (const f of faces) {
        if (f.some((p) => p[2] < C.dmin)) continue;
        const a = f[0], b = f[1], c = f[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ln = Math.hypot(...n) || 1; n = n.map((q) => q / ln);
        const fc = [0, 0, 0]; for (const p of f) { fc[0] += p[0] / f.length; fc[1] += p[1] / f.length; fc[2] += p[2] / f.length; }
        if (n[0] * (fc[0] - ctr[0]) + n[1] * (fc[1] - ctr[1]) + n[2] * (fc[2] - ctr[2]) < 0) n = n.map((q) => -q);
        const vd = [cam[0] - fc[0], cam[1] - fc[1], cam[2] - fc[2]], dv = n[0] * vd[0] + n[1] * vd[1] + n[2] * vd[2];
        if (dv <= 0) continue;
        const q = f.map((p) => PJ40(C, p)), k = (o2.amb ?? 0.62) + 0.46 * Math.max(0, n[0] * LIT40[0] + n[1] * LIT40[1] + n[2] * LIT40[2]);
        const fill = shadeHex(f.fill || base, k);
        cmds.push({ d: polyD40(q), fill, stroke: shadeHex(f.fill || base, k * 0.62), sw: o2.seam ?? 0.8 });
        if (f.dec) for (const dc of f.dec) cmds.push({ d: dc.open ? lineD40(dc.p.map((p) => PJ40(C, p))) : polyD40(dc.p.map((p) => PJ40(C, p))), fill: dc.open ? "none" : dc.fill, stroke: dc.stroke || "none", sw: dc.sw ?? 0.8, op: dc.op });
        verts.push(...q);
      }
      if (verts.length > 2 && o2.ink !== false) cmds.push({ d: polyD40(hull40(verts)), fill: "none", stroke: INK, sw: o2.lw ?? 2.2 });
      return cmds;
    }
    // a box from a base quad (4 world points at y0, CCW) up to y1
    function prism40(Q, y0, y1, fill, tops) {
      const B = Q.map((p) => [p[0], y0, p[1]]), T = Q.map((p) => [p[0], y1, p[1]]), F = [];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, f = [B[i], B[j], T[j], T[i]]; f.fill = fill; f.side = i; F.push(f); }
      const tp = T.slice(); tp.fill = tops || fill; tp.top = true; F.push(tp);
      const bt = B.slice().reverse(); bt.fill = fill; F.push(bt);
      return F;
    }

    // ================================================================ OBJ tidal_gate
    // { type: "tidal_gate", id, from: [x, y], to: [x, y] (the gate row's foot on the water, left → right on the plate), n? (4 gates),
    //   h? (m, 9: leaf height above the water), pier? (m, 4.5), pierDepth? (m, 7), toward?: true (the leaves open toward the camera — the sea
    //   side; false = away), mitre?: true (two leaves per bay; false = one leaf hinged on its left pier), brakes?: [t …] (gate i's brake let go),
    //   swing? (s, 9: closed → open), maxAng? (deg, 76), head?: m | [[t, m]] (the river above the sea: 1.6, falls as the gates open by itself),
    //   deck?: true | { w (m, 3.2), rail?: true } (a walkway on the piers), house?: { at (pier index), w? (m, 6), h? (m, 3.2), door?: "near" } ,
    //   ladders?: [pier index …] (rung ladders down the piers' sea faces), patch?: true | { water, sky, far } (paint over gates painted SHUT on the
    //   plate: the open bay shows the river), color? ("#56656c"), pierColor? ("#a6a39a"), deckColor?, rust?: true, spill?: true, z? }
    function gateGeom(o, S) {
      if (o._gg40 && o._gg40.S === S) return o._gg40;
      const f = o.from || [600, 700], tt = o.to || [1300, 700], mid = [(f[0] + tt[0]) / 2, (f[1] + tt[1]) / 2];
      const C = cam40(S, mid[0], mid[1], o.s, o.focal), a = toW40(C, f[0], f[1]), b = toW40(C, tt[0], tt[1]);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      let nv = [u[1], -u[0]]; if (nv[1] > 0) nv = [-nv[0], -nv[1]]; // toward the camera (−z)
      const n = o.n ?? 4, Wb = L / n, pw = Math.min((o.pier ?? 4.5) * U40, Wb * 0.32), pd = Math.max(pw * 1.1, (o.pierDepth ?? 5.5) * U40), H = (o.h ?? 9) * U40;
      const at = (s, d) => [a[0] + u[0] * s + nv[0] * d, a[1] + u[1] * s + nv[1] * d];
      const G = { S, C, a, b, L, u, nv, n, Wb, pw, pd, H, at, deckY: H + 0.4 * U40, deckT: 0.55 * U40, dw: (o.deck && o.deck.w ? o.deck.w : 3.2) * U40, sgn: o.toward === false ? -1 : 1 };
      return hid40(o, "_gg40", G);
    }
    // brake times (o.brakes + released by wind_wheel steps) and each gate's opening 0..1 now
    const brakeOf = (o, i) => { const b = (o._br40 && o._br40[i] != null) ? o._br40[i] : Array.isArray(o.brakes) ? o.brakes[i] : null; return Number.isFinite(b) ? b : null; };
    function openAt(o, i, t) {
      const b = brakeOf(o, i); if (b == null || t < b) return { k: 0, a: 0, jolt: 0 };
      const sw = o.swing ?? 9, u = (t - b) / sw, mx = o.maxAng ?? 76;
      let k;
      if (u < 1) { const w = u < 0.06 ? 0 : (u - 0.06) / 0.94; k = w * w * (3 - 2 * w) * (0.55 + 0.45 * w); k = clamp(k / 1, 0, 1); }
      else { const v = u - 1; k = 1 - 0.035 * Math.exp(-v * 9 / Math.max(1, sw / 6)) * Math.cos(v * 26); }
      const jolt = t - b < 0.5 ? Math.exp(-(t - b) * 9) * Math.sin((t - b) * 60) * 0.025 : 0; // the brake let go: a jolt
      return { k: clamp(k, 0, 1.02), a: clamp(k, 0, 1.04) * mx + jolt * mx, jolt };
    }
    const meanOpen = (o, t) => { const n = o.n ?? 4; let s = 0; for (let i = 0; i < n; i++) s += openAt(o, i, t).k; return s / n; };
    const headAt = (o, t) => (Array.isArray(o.head) || typeof o.head === "number" ? kv40(o.head, t, 1.6) : 1.6 * (1 - 0.75 * Math.min(1, meanOpen(o, t - 4) * 1.15)));
    function leafFaces(G, hinge, dirSign, w, ang, H, th, fill, rust) {
      // the leaf in the row's plane, swung about the hinge by ang (deg) toward the camera side (G.sgn)
      const A = ang * D2R * G.sgn, u = G.u, n = G.nv, d = [u[0] * dirSign * Math.cos(A) + n[0] * Math.sin(A), u[1] * dirSign * Math.cos(A) + n[1] * Math.sin(A)];
      const nn = [-d[1] * dirSign, d[0] * dirSign]; // the leaf's own normal (thickness)
      const p0 = hinge, p1 = [hinge[0] + d[0] * w, hinge[1] + d[1] * w], q0 = [p0[0] + nn[0] * th, p0[1] + nn[1] * th], q1 = [p1[0] + nn[0] * th, p1[1] + nn[1] * th];
      const F = prism40([p0, p1, q1, q0], -6, H, fill, shadeHex(fill, 1.1));
      // stiffeners + a top beam + rust streaks on both broad faces (sides 0 and 2)
      for (const sd of [0, 2]) {
        const f = F[sd], dec = [], A0 = f[0], B0 = f[1];
        for (const yy of [0.22, 0.45, 0.68, 0.9]) dec.push({ p: [[A0[0], H * yy, A0[2]], [B0[0], H * yy, B0[2]]], open: true, stroke: shadeHex(fill, 0.55), sw: 1.6 });
        for (const xx of [0.33, 0.66]) dec.push({ p: [[lerp(A0[0], B0[0], xx), 0, lerp(A0[2], B0[2], xx)], [lerp(A0[0], B0[0], xx), H * 0.98, lerp(A0[2], B0[2], xx)]], open: true, stroke: shadeHex(fill, 0.68), sw: 1.1 });
        if (rust) for (const xx of [0.12, 0.52, 0.81]) { const x0 = lerp(A0[0], B0[0], xx), z0 = lerp(A0[2], B0[2], xx), x1 = lerp(A0[0], B0[0], xx + 0.03), z1 = lerp(A0[2], B0[2], xx + 0.03); dec.push({ p: [[x0, H * 0.9, z0], [x1, H * 0.9, z1], [x1, H * 0.35, z1], [x0, H * 0.48, z0]], fill: "#8a4a22", op: 0.32 }); }
        dec.push({ p: [[A0[0], H * 0.05, A0[2]], [B0[0], H * 0.05, B0[2]], [B0[0], 0, B0[2]], [A0[0], 0, A0[2]]], fill: "#2e3a34", op: 0.55 }); // the wet weed line at the water
        f.dec = dec;
      }
      return { F, tip: p1, base: [p0, p1, q1, q0] };
    }
    function makeGate(g, o) {
      const E = { g, L: {} };
      E.G0 = el("g", {}, g); E.pool0 = [];
      return E;
    }
    function layer40(E, key) { let L = E.L[key]; if (!L) { L = E.L[key] = { g: el("g", {}, null), pool: [] }; } return L; }
    function drawGate(E, o, t, on, S) {
      S = S || o._stage; if (!flush40) return;
      const all = Object.values(E.L);
      if (!on || !S) { E.g.setAttribute("opacity", 0); for (const L of all) L.g.setAttribute("opacity", 0); E.layers = []; return; }
      E.g.setAttribute("opacity", 1);
      const G = gateGeom(o, S), C = G.C, H = G.H, col = o.color || "#71818a", pc = o.pierColor || "#a6a39a", dc = o.deckColor || shadeHex(pc, 0.92), th = 0.7 * U40;
      const used = new Set(), lay = [], headM = headAt(o, t), Yr = Math.min(H * 0.7, headM * U40);
      const put = (key, z, cmds) => { const L = layer40(E, key); L.g.setAttribute("opacity", 1); flush40(L.pool, L.g, cmds); used.add(key); lay.push({ g: L.g, z }); };
      const ground = (pt) => PJ40(C, [pt[0], 0, pt[1]]);
      // the patch over gates painted shut + the water in each bay (behind everything of the row)
      const back = [];
      for (let i = 0; i < G.n; i++) {
        const s0 = i * G.Wb + G.pw / 2, s1 = (i + 1) * G.Wb - G.pw / 2, op = openAt(o, i, t);
        if (o.patch) {
          const P = o.patch === true ? {} : o.patch, A0 = G.at(s0, 0), B0 = G.at(s1, 0);
          const q = [[A0[0], -4, A0[1]], [B0[0], -4, B0[1]], [B0[0], H + 2, B0[1]], [A0[0], H + 2, A0[1]]].map((p) => PJ40(C, p)), qw = [[A0[0], -4, A0[1]], [B0[0], -4, B0[1]], [B0[0], Yr, B0[1]], [A0[0], Yr, A0[1]]].map((p) => PJ40(C, p));
          back.push({ d: polyD40(q), fill: P.sky || "#8d9aa0", stroke: "none", sw: 0 });
          if (P.far !== false) { const qf = [[A0[0], Yr, A0[1]], [B0[0], Yr, B0[1]], [B0[0], Yr + 0.9 * U40, B0[1]], [A0[0], Yr + 0.6 * U40, A0[1]]].map((p) => PJ40(C, p)); back.push({ d: polyD40(qf), fill: P.far || "#5d6b5e", stroke: "none", sw: 0, op: 0.9 }); }
          back.push({ d: polyD40(qw), fill: P.water || "#5b6c69", stroke: "none", sw: 0 });
        }
        if (o.spill !== false && op.k > 0.02) { // white water: a tongue from the river level (behind) down to the sea (in front), a standing wave, foam
          const k = op.k, wq = (s, d, y) => PJ40(C, [G.at(s, d)[0], y, G.at(s, d)[1]]), m0 = s0 + (s1 - s0) * 0.04, m1 = s1 - (s1 - s0) * 0.04, dd = G.sgn;
          const ylip = Yr * (1 - 0.45 * k);
          back.push({ d: polyD40([wq(m0, -G.pd * 0.6 * dd, ylip), wq(m1, -G.pd * 0.6 * dd, ylip), wq(m1, G.pd * 0.9 * dd, 0), wq(m0, G.pd * 0.9 * dd, 0)]), fill: "#8aa09c", stroke: "none", sw: 0, op: 0.95 });
          const ph = t * 1.6;
          for (let j = 0; j < 16; j++) { const fx = (j + 0.5) / 16, v = (ph + fr40(o.id + "f" + i + j)) % 1, s = lerp(m0, m1, fx), d1 = lerp(-G.pd * 0.5, G.pd * 0.9, v) * dd, d2 = d1 + G.pd * 0.25 * dd, y1 = lerp(ylip, 0, v), y2 = lerp(ylip, 0, Math.min(1, v + 0.2)); back.push({ d: lineD40([wq(s, d1, y1), wq(s, d2, y2)]), fill: "none", stroke: "#f4f8f6", sw: Math.max(1.4, 5 * k * (C.F / Math.max(C.dmin, G.at(s, d1)[1])) * 0.6), op: 0.9 * Math.sin(Math.PI * v) }); }
          // the standing wave below the bay + foam fanning out
          const wv = []; for (let j = 0; j <= 10; j++) { const s = lerp(m0, m1, j / 10); wv.push(wq(s, G.pd * (1.15 + 0.08 * Math.sin(t * 7 + j)) * dd, 0.25 * U40 * k * (0.7 + 0.3 * Math.sin(t * 9 + j * 1.7)))); }
          back.push({ d: lineD40(wv), fill: "none", stroke: "#f4f8f6", sw: Math.max(1.5, 6 * k), op: 0.85 });
          for (let j = 0; j < 14; j++) { const r = fr40(o.id + "w" + i + j), v = (t * 0.7 + r) % 1, s = lerp(s0 - G.pw * 0.6, s1 + G.pw * 0.6, fr40(o.id + "x" + i + j)), d = G.pd * (1.2 + 3.4 * v) * dd, p = wq(s, d, 0), rr = (3 + 9 * v) * (C.F / Math.max(C.dmin, G.at(s, d)[1])) * 0.04 * k; back.push({ d: `M${r1(p[0] - rr * 2)},${r1(p[1])}a${r1(rr * 2)},${r1(rr)} 0 1,0 ${r1(rr * 4)},0a${r1(rr * 2)},${r1(rr)} 0 1,0 ${r1(-rr * 4)},0Z`, fill: "#eef4f2", stroke: "none", sw: 0, op: 0.7 * (1 - v) }); }
        }
      }
      flush40(E.pool0, E.G0, back); // in the object's own group: behind the layers (its z = the row's far end)
      o._z = Math.min(ground(G.a)[1], ground(G.b)[1]) - 3;
      // leaves
      for (let i = 0; i < G.n; i++) {
        const s0 = i * G.Wb + G.pw / 2, s1 = (i + 1) * G.Wb - G.pw / 2, op = openAt(o, i, t), mitre = o.mitre !== false;
        const leaves = mitre ? [[G.at(s0, 0), 1, (s1 - s0) / 2], [G.at(s1, 0), -1, (s1 - s0) / 2]] : [[G.at(s0, 0), 1, s1 - s0]];
        leaves.forEach(([hg, ds, w], j) => {
          const Lf = leafFaces(G, hg, ds, w - 2, op.a, H, th, col, o.rust !== false), F = Lf.F.map((f) => { const q = f.map((p) => [p[0], p[1], p[2]]); q.fill = f.fill; q.dec = f.dec; return q; });
          const cmds = solid40(C, F, col, { lw: 2.2 });
          const zb = Math.max(...Lf.base.map((p) => ground(p)[1]));
          put(`l${i}_${j}`, zb, cmds);
        });
      }
      // piers
      for (let k = 0; k <= G.n; k++) {
        const s = k * G.Wb, Q = [G.at(s - G.pw / 2, -G.pd * 0.45), G.at(s + G.pw / 2, -G.pd * 0.45), G.at(s + G.pw / 2, G.pd * 0.55), G.at(s - G.pw / 2, G.pd * 0.55)];
        const F = prism40(Q, -10, G.deckY, pc, shadeHex(pc, 1.08));
        const nearF = F.find((f) => f.side === 2); if (nearF) nearF.dec = [{ p: [[nearF[0][0], 0, nearF[0][2]], [nearF[1][0], 0, nearF[1][2]], [nearF[1][0], 0.35 * U40, nearF[1][2]], [nearF[0][0], 0.35 * U40, nearF[0][2]]], fill: "#2e3a34", op: 0.5 }];
        const cmds = solid40(C, F, pc, { lw: 2.4 });
        if ((o.ladders || []).includes(k)) { // rungs down the pier's sea face to the water
          const xa = s - G.pw * 0.14, xb = s + G.pw * 0.14, d = G.pd * 0.55 * G.sgn + 4, top = G.deckY + 1.0 * U40, bot = -1.2 * U40, P1 = (sv, y) => PJ40(C, [G.at(sv, d)[0], y, G.at(sv, d)[1]]);
          const rails = [lineD40([P1(xa, top), P1(xa, bot)]), lineD40([P1(xb, top), P1(xb, bot)])].join(" ");
          let rungs = ""; for (let y = bot + 0.3 * U40; y < top - 0.2 * U40; y += 0.32 * U40) rungs += lineD40([P1(xa, y), P1(xb, y)]) + " ";
          const pxu = C.F / Math.max(C.dmin, G.at(s, d)[1]);
          cmds.push({ d: rails, fill: "none", stroke: INK, sw: Math.max(1.4, 7 * pxu) }, { d: rails, fill: "none", stroke: "#b9bfc3", sw: Math.max(0.8, 4.2 * pxu) }, { d: rungs, fill: "none", stroke: INK, sw: Math.max(1, 4.6 * pxu) }, { d: rungs, fill: "none", stroke: "#b9bfc3", sw: Math.max(0.6, 2.6 * pxu) });
        }
        put(`p${k}`, Math.max(...Q.map((p) => ground(p)[1])), cmds);
      }
      // the walkway deck, rails, the control house
      if (o.deck) {
        const dw = G.dw, Q = [G.at(-G.pw * 0.6, -dw / 2), G.at(G.L + G.pw * 0.6, -dw / 2), G.at(G.L + G.pw * 0.6, dw / 2), G.at(-G.pw * 0.6, dw / 2)];
        const Fd = prism40(Q, G.deckY, G.deckY + G.deckT, dc, shadeHex(dc, 1.12)), cmdsD = solid40(C, Fd, dc, { lw: 2 });
        const nearY = (s) => PJ40(C, [G.at(s, dw / 2 * G.sgn)[0], G.deckY + G.deckT, G.at(s, dw / 2 * G.sgn)[1]])[1];
        const zNear = Math.max(nearY(0), nearY(G.L)), farY = (s) => PJ40(C, [G.at(s, -dw / 2 * G.sgn)[0], G.deckY + G.deckT, G.at(s, -dw / 2 * G.sgn)[1]])[1], zFar = Math.min(farY(0), farY(G.L));
        const rail = (d) => { const top = G.deckY + G.deckT + 1.1 * U40, mid = G.deckY + G.deckT + 0.55 * U40, base = G.deckY + G.deckT, P1 = (s, y) => PJ40(C, [G.at(s, d)[0], y, G.at(s, d)[1]]); const pxu = C.F / Math.max(C.dmin, G.at(G.L / 2, d)[1]); let posts = ""; for (let s = 0; s <= G.L + 1; s += 2.2 * U40) posts += lineD40([P1(s, base), P1(s, top)]) + " "; const lines = lineD40([P1(-G.pw * 0.5, top), P1(G.L + G.pw * 0.5, top)]) + " " + lineD40([P1(-G.pw * 0.5, mid), P1(G.L + G.pw * 0.5, mid)]); return [{ d: posts + lines, fill: "none", stroke: INK, sw: Math.max(1.2, 6 * pxu) }, { d: posts + lines, fill: "none", stroke: "#c9ced2", sw: Math.max(0.7, 3.4 * pxu) }]; };
        put("deck", zFar - 3, cmdsD.concat(o.deck.rail === false ? [] : rail(-dw / 2 * G.sgn * 0.96)));
        if (o.house) {
          const Hh = o.house, s = (Hh.at ?? Math.floor(G.n / 2)) * G.Wb, hw = (Hh.w ?? 6) * U40, hd = dw * 0.78, hy = G.deckY + G.deckT, hh = (Hh.h ?? 3.2) * U40, Qh = [G.at(s - hw / 2, -hd / 2), G.at(s + hw / 2, -hd / 2), G.at(s + hw / 2, hd / 2), G.at(s - hw / 2, hd / 2)];
          const Fh = prism40(Qh, hy, hy + hh, Hh.color || "#d8d4c8", shadeHex(Hh.roof || "#4a4f54", 1));
          const nearH = Fh.find((f) => f.side === (G.sgn > 0 ? 2 : 0));
          if (nearH) { const A0 = nearH[0], B0 = nearH[1], L2 = (u, y) => [lerp(A0[0], B0[0], u), y, lerp(A0[2], B0[2], u)]; nearH.dec = [[0.1, 0.38], [0.62, 0.9]].map(([a, b]) => ({ p: [L2(a, hy + hh * 0.45), L2(b, hy + hh * 0.45), L2(b, hy + hh * 0.82), L2(a, hy + hh * 0.82)], fill: "#2b3842", stroke: INK, sw: 1.2 })).concat([{ p: [L2(0.43, hy), L2(0.57, hy), L2(0.57, hy + hh * 0.8), L2(0.43, hy + hh * 0.8)], fill: Hh.doorColor || "#5a6168", stroke: INK, sw: 1.2 }]); }
          put("house", Math.max(...Qh.map((p) => PJ40(C, [p[0], hy, p[1]])[1])) - 1, solid40(C, Fh, Hh.color || "#d8d4c8", { lw: 2.4 }));
          hid40(o, "_house40", { door: PJ40(C, [G.at(s, hd / 2 * G.sgn)[0], hy, G.at(s, hd / 2 * G.sgn)[1]]) });
        }
        if (o.deck.rail !== false) put("rail", zNear + 1, rail(dw / 2 * G.sgn * 0.96));
      }
      for (const [key, L] of Object.entries(E.L)) if (!used.has(key)) { L.g.setAttribute("opacity", 0); flush40(L.pool, L.g, []); }
      E.layers = lay;
    }
    OBJ.tidal_gate = { make: makeGate, draw: drawGate };

    // ================================================================ OBJ tide_flow
    // { type: "tide_flow", area: [x0, y0, x1, y1] | [[x, y], …] (the river surface on screen), gate?: "<tidal_gate id>" (streaks head for the open
    //   bays, by their opening) | to?: [x, y] | dir?: [dx, dy], speed?: px/s | [[t, v]] (180), n? (70 streaks), len? (px 46 at the scale 1), color?
    //   ("#eef2ee"), alpha? (0.7), foam?: true (foam patches), debris?: n (planks / branches carried along), seed? }
    const inPoly40 = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1] || 1e-9) + P[i][0]) c = !c; } return c; };
    const polyOf40 = (a) => (Array.isArray(a) && Array.isArray(a[0]) ? a : Array.isArray(a) ? [[a[0], a[1]], [a[2], a[1]], [a[2], a[3]], [a[0], a[3]]] : [[0, 600], [1920, 600], [1920, 1080], [0, 1080]]);
    function flowDir(S, o, p, t) {
      if (o.gate) {
        const go = objOf40(S, o.gate); if (go) { const G = gateGeom(go, S); let best = null, bw = 0; for (let i = 0; i < G.n; i++) { const k = openAt(go, i, t).k; if (k <= 0.01) continue; const c = PJ40(G.C, [G.at((i + 0.5) * G.Wb, G.pd * G.sgn)[0], 0, G.at((i + 0.5) * G.Wb, G.pd * G.sgn)[1]]), d = Math.hypot(c[0] - p[0], c[1] - p[1]) + 1, w = k / d; if (w > bw) { bw = w; best = c; } } if (best) { const dx = best[0] - p[0], dy = best[1] - p[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L, Math.min(1, meanOpen(go, t) * 2.2)]; } return [0, 0, 0]; }
      }
      if (o.to) { const dx = o.to[0] - p[0], dy = o.to[1] - p[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L, 1]; }
      const d = o.dir || [1, 0], L = Math.hypot(d[0], d[1]) || 1; return [d[0] / L, d[1] / L, 1];
    }
    OBJ.tide_flow = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.st = el("path", { fill: "none", stroke: o.color || "#eef2ee", "stroke-linecap": "round" }, E.G); E.fm = el("path", { fill: o.color || "#eef2ee", stroke: "none" }, E.G); E.db = el("path", { fill: "#5a4a3a", stroke: INK, "stroke-width": 1.2 }, E.G); return E; },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const P = polyOf40(o.area), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), bx = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        const vmax = Array.isArray(o.speed) ? Math.max(...o.speed.map((q) => q[1])) : o.speed ?? 180, v = kv40(o.speed, t, 180), n = o.n ?? 70;
        let sd = "", fd = "", dd = "", wsum = 0;
        for (let i = 0; i < n; i++) {
          const r = rng(hash(`tf${o.seed ?? o.id ?? ""}:${i}`)), x0 = lerp(bx[0], bx[2], r()), y0 = lerp(bx[1], bx[3], r()), life = 1.2 + 1.4 * r(), ph = r();
          const age = ((t / life + ph) % 1), s = scaleAt(S.plate, y0, M13() ? x0 : undefined), d0 = flowDir(S, o, [x0, y0], t), k = d0[2] * clamp(v / Math.max(1, vmax), 0, 1);
          if (k < 0.03) continue;
          const tr = v * k * life * age * 0.9, p = [x0 + d0[0] * tr, y0 + d0[1] * tr]; if (!inPoly40(p, P)) continue;
          const dn = flowDir(S, o, p, t), Lk = (o.len ?? 46) * s * (0.6 + 0.8 * k), a = Math.sin(Math.PI * age);
          sd += `M${r1(p[0])},${r1(p[1])}L${r1(p[0] + dn[0] * Lk)},${r1(p[1] + dn[1] * Lk * 0.7)}`; wsum += a;
          if (o.foam !== false && i % 4 === 0) { const rx = 10 * s * (0.6 + k), ry = rx * 0.32; fd += `M${r1(p[0] - rx)},${r1(p[1])}a${r1(rx)},${r1(ry)} 0 1,0 ${r1(2 * rx)},0a${r1(rx)},${r1(ry)} 0 1,0 ${r1(-2 * rx)},0Z`; }
        }
        E.st.setAttribute("d", sd); E.st.setAttribute("stroke-width", r1(2.2 * clamp(scaleAt(S.plate, (bx[1] + bx[3]) / 2) * 1.2, 0.6, 2.2))); E.st.setAttribute("opacity", (o.alpha ?? 0.7).toFixed(2));
        E.fm.setAttribute("d", fd); E.fm.setAttribute("opacity", ((o.alpha ?? 0.7) * 0.55).toFixed(2));
        for (let i = 0; i < (o.debris || 0); i++) { const r = rng(hash(`tfd${o.seed ?? o.id ?? ""}:${i}`)), x0 = lerp(bx[0], bx[2], r()), y0 = lerp(bx[1], bx[3], r()), life = 4 + 3 * r(), age = (t / life + r()) % 1, d0 = flowDir(S, o, [x0, y0], t), k = d0[2] * clamp(v / Math.max(1, vmax), 0, 1), p = [x0 + d0[0] * v * k * life * age, y0 + d0[1] * v * k * life * age]; if (!inPoly40(p, P) || k < 0.05) continue; const s = scaleAt(S.plate, p[1]), Lp = (24 + 30 * r()) * s, an = t * (1 + r()) * 1.4 + r() * 6, c = Math.cos(an), sn = Math.sin(an) * 0.35; dd += `M${r1(p[0] - c * Lp)},${r1(p[1] - sn * Lp)}L${r1(p[0] + c * Lp)},${r1(p[1] + sn * Lp)}L${r1(p[0] + c * Lp)},${r1(p[1] + sn * Lp + 4 * s)}L${r1(p[0] - c * Lp)},${r1(p[1] - sn * Lp + 4 * s)}Z`; }
        E.db.setAttribute("d", dd);
        void wsum;
      },
    };

    // ================================================================ crowd key `swept` — the herd torn off the river bed and carried out
    // crowd { kind: "zombie", …, swept: { depth? (0.66: chest-deep before), gate?: "<tidal_gate id>" | via?: [x, y] (where they go through),
    //   at?: t (release; default the gate's first brake + 1.2 s), spread? (s, 2.5: members go in order of their distance to the gate), speed?
    //   (px/s at scale 1, 300), out?: [x, y] (the stream past the gates: their paths fan out round it), fan? (px, 260), under: y | [[x, y], [x, y]]
    //   (the deep-water line: past it they go under and never come back), lift? (0.2), tumble?: true, keep?: [i …] (members that stay) } }
    const SW = [];
    function swCfg(C) { return C && C.swept && typeof C.swept === "object" ? C.swept : null; }
    function underPast(Q, p) { if (typeof Q === "number") return p[1] >= Q; if (Array.isArray(Q) && Array.isArray(Q[0])) { const [a, b] = Q; return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0; } return false; }
    function swPlan(S, cw, ci) {
      const C = cw.C, Q = swCfg(C); if (!Q) return null;
      if (C._sw40 && C._sw40.S === S) return C._sw40;
      const go = Q.gate ? objOf40(S, Q.gate) : null, G = go ? gateGeom(go, S) : null;
      const b0 = go ? Math.min(...Array.from({ length: G.n }, (_, i) => brakeOf(go, i) ?? 1e9)) : 1e9, T0 = Q.at ?? (Number.isFinite(b0) && b0 < 1e8 ? b0 + 1.2 : 0);
      const bays = G ? Array.from({ length: G.n }, (_, i) => ({ i, p: PJ40(G.C, [G.at((i + 0.5) * G.Wb, 0)[0], 0, G.at((i + 0.5) * G.Wb, 0)[1]]), w: Math.abs(PJ40(G.C, [G.at(i * G.Wb, 0)[0], 0, G.at(i * G.Wb, 0)[1]])[0] - PJ40(G.C, [G.at((i + 1) * G.Wb, 0)[0], 0, G.at((i + 1) * G.Wb, 0)[1]])[0]) * 0.6, b: brakeOf(go, i) })) : null;
      const via = Q.via || (bays ? null : [960, 700]);
      const members = cw.m.map((m, mi) => {
        const tz = crowdClock(C, T0), cs = crowdState(C, m, tz), p0 = [cs.x, cs.y];
        let B = via, bi = -1;
        if (bays) { let best = null; for (const b of bays) { if (b.b == null) continue; const d = Math.hypot(b.p[0] - p0[0], b.p[1] - p0[1]) + 400 * Math.max(0, b.b - T0) / 10; if (!best || d < best.d) best = { d, b }; } if (best) { B = [best.b.p[0] + (fr40(mi + "bx" + ci) - 0.5) * best.b.w, best.b.p[1] + (fr40(mi + "by" + ci) - 0.5) * 18]; bi = best.b.i; } else B = bays[0].p; }
        const dist = Math.hypot(B[0] - p0[0], B[1] - p0[1]);
        const bt = bi >= 0 ? Math.max(T0, (bays[bi].b ?? T0) + 1.0) : T0;
        const tr = bt + (Q.spread ?? 2.5) * clamp(dist / 700, 0, 1.4) + 0.5 * fr40(mi + "tr" + ci);
        const O = Q.out ? [Q.out[0] + (fr40(mi + "ox" + ci) - 0.5) * 2 * (Q.fan ?? 260), Q.out[1] + (fr40(mi + "oy" + ci) - 0.5) * (Q.fan ?? 260) * 0.5] : [B[0] + (B[0] - p0[0]), B[1] + (B[1] - p0[1]) * 1.4 + 160];
        const keep = (Q.keep || []).includes(mi);
        return { p0, B, O, tr, keep, spin: (fr40(mi + "sp" + ci) - 0.5) * 2, vk: 0.8 + 0.45 * fr40(mi + "vk" + ci) };
      });
      // integrate each path once (seek-safe table): distance along p0 → B → O, accelerating
      const sp = Q.speed ?? 300;
      for (const M of members) {
        const L1 = Math.hypot(M.B[0] - M.p0[0], M.B[1] - M.p0[1]), L2 = Math.hypot(M.O[0] - M.B[0], M.O[1] - M.B[1]);
        M.L1 = L1; M.L2 = L2;
        M.posAt = (r) => { const s = scaleAt(S.plate, M.p0[1]), v = sp * M.vk * clamp(s / 0.6, 0.35, 1.6), d = r < 1.2 ? (v * r * r) / 2.4 : v * (r - 0.6); if (d <= L1) { const u = d / Math.max(1, L1); return { p: [lerp(M.p0[0], M.B[0], u), lerp(M.p0[1], M.B[1], u)], seg: 0, d }; } const u = Math.min(1.6, (d - L1) / Math.max(1, L2)); return { p: [lerp(M.B[0], M.O[0], u), lerp(M.B[1], M.O[1], u)], seg: 1, d }; };
        // when it goes under: the first time past the line (or the end of its path)
        M.tu = null; if (!M.keep) for (let r = 0; r < 40; r += 0.1) { const q = M.posAt(r); if ((Q.under != null && q.seg === 1 && underPast(Q.under, q.p)) || (q.seg === 1 && q.d - L1 > L2 * 1.5)) { M.tu = M.tr + r; break; } }
      }
      return hid40(C, "_sw40", { S, Q, T0, members, ci });
    }
    function swState(S, cw, mi, t) {
      const Pl = cw.C._sw40, M = Pl && Pl.members[mi]; if (!M) return null;
      if (t < M.tr) return null;
      const r = t - M.tr, q = M.posAt(r), dep = Pl.Q.depth ?? 0.66, lift = Pl.Q.lift ?? 0.2;
      let depth = dep - lift * smooth(clamp(r / 0.8, 0, 1)) + 0.05 * Math.sin(t * 5 + mi), gone = false, ur = null;
      if (M.tu != null && t >= M.tu) { ur = t - M.tu; depth = lerp(depth, 1.35, smooth(clamp(ur / 1.1, 0, 1))); if (ur > 1.15) gone = true; }
      return { x: q.p[0], y: q.p[1], depth, gone, ur, r, seg: q.seg, M };
    }
    function swHook(S, ci) {
      return (C2, m, mi, tz, pl, zz) => {
        const cw = S.crowds[ci], Pl = swPlan(S, cw, ci), Q = Pl.Q, t = tz; // the crowd's own clock (= the shot's unless the crowd is warped)
        const sid = `${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}c${ci}m${mi}sw`;
        const st = swState(S, cw, mi, t);
        if (!st) { applySink(m.F, { depth: Q.depth ?? 0.66, edge: "water" }, t, S.sinkDefs, sid); return C2._swPrev ? C2._swPrev(C2, m, mi, tz, pl, zz) : null; }
        if (st.gone) { m.F.g.setAttribute("opacity", 0); m.cy = st.y; return true; }
        m.F.g.setAttribute("opacity", 1);
        const ms = scaleAt(pl, st.y, st.x, C2.ground) * (C2.scale || 1), w = Math.sin(t * 6 + mi * 1.7), w2 = Math.sin(t * 4.3 + mi);
        const dir = st.seg === 0 ? Math.sign(st.M.B[0] - st.M.p0[0]) || 1 : Math.sign(st.M.O[0] - st.M.B[0]) || 1;
        const tumble = Q.tumble === false ? 0 : (st.seg === 1 ? 1 : smooth(clamp(st.r / 1.4, 0, 1)) * 0.6);
        const rot = tumble * (28 * st.M.spin * Math.sin(st.r * 1.3 + mi) + 14 * w2);
        const pose = { lean: -10 + 18 * w2 * tumble, ht: -18 + 10 * w, rot, pivot: [0, -60], legs: [{ a: 20 + 20 * w, k: 30 }, { a: -14 - 16 * w, k: 24 }],
          arms: st.ur != null ? [{ a: 168 + 10 * w, e: -6 }, { a: 150 - 12 * w, e: -10 }] : [{ a: 120 + 50 * w, e: -20 + 10 * w2 }, { a: 95 - 55 * w2, e: -16 }] };
        draw(m.F, { x: st.x, y: st.y, s: ms, face: -dir, pose, expr: "zombie", t: tz, noShadow: true });
        applySink(m.F, { depth: st.depth, edge: "water" }, t, S.sinkDefs, sid);
        m.cy = st.y; m._sw40 = st;
        return true;
      };
    }
    // the overlay: a foam ring at each swept body's water line, bubbles + a ring where it went under
    OBJ.__sw40 = {
      // drawn in depth buckets (E.layers) so each body's foam sorts with it: never over a gate leaf in front of it
      make(g, o) { const E = { G: el("g", {}, g), B: [] }; return E; },
      draw(E, o, t0, on, S) {
        const NB = 14, items = [];
        for (const ci of on ? o.crowds : []) {
          const cw = S.crowds[ci]; if (!cw) continue; swPlan(S, cw, ci); const t = crowdClock(cw.C, t0);
          cw.m.forEach((m, mi) => {
            const st = swState(S, cw, mi, t); let x, y, dep;
            if (!st) { const cs = crowdState(cw.C, m, t); x = cs.x; y = cs.y; dep = (swCfg(cw.C).depth ?? 0.66); }
            else { x = st.x; y = st.y; dep = st.depth; }
            if (st && st.gone && !(st.ur != null && st.ur < 1.9)) return;
            const ms = scaleAt(S.plate, y, x, cw.C.ground) * (cw.C.scale || 1), h = 100 * ms * ((m.F.spec && m.F.spec.height) || 1), wl = y - Math.min(dep, 1) * h, rx = 13 * ms * (st ? 1.25 : 1), ry = rx * 0.3;
            let fd = "", bd = "";
            if (st && st.ur != null) { // going under: one widening ring + a few bubbles
              const u = clamp(st.ur / 1.9, 0, 1), R = rx * (1 + 1.2 * u); fd += `M${r1(x - R)},${r1(wl)}a${r1(R)},${r1(R * 0.3)} 0 1,0 ${r1(2 * R)},0a${r1(R)},${r1(R * 0.3)} 0 1,0 ${r1(-2 * R)},0Z`;
              for (let k = 0; k < 3; k++) { const v = (st.ur * 1.8 + k / 3) % 1, bx = x + (fr40(mi + "b" + k) - 0.5) * rx * 1.4, by = wl - v * 8 * ms, br = (1.4 + 1.6 * fr40(mi + "r" + k)) * ms * (1 - v * 0.5); bd += `M${r1(bx - br)},${r1(by)}a${r1(br)},${r1(br)} 0 1,0 ${r1(2 * br)},0a${r1(br)},${r1(br)} 0 1,0 ${r1(-2 * br)},0Z`; }
              items.push({ y: y + 0.5, fd, bd, op: 0.8 * (1 - u), sw: 1.8 * ms }); return;
            }
            fd += `M${r1(x - rx)},${r1(wl)}a${r1(rx)},${r1(ry)} 0 1,0 ${r1(2 * rx)},0a${r1(rx)},${r1(ry)} 0 1,0 ${r1(-2 * rx)},0Z`;
            if (st && st.r > 0.3) { const d = st.seg === 0 ? [st.M.B[0] - st.M.p0[0], st.M.B[1] - st.M.p0[1]] : [st.M.O[0] - st.M.B[0], st.M.O[1] - st.M.B[1]], L = Math.hypot(d[0], d[1]) || 1, bk = 26 * ms; fd += `M${r1(x - rx)},${r1(wl)}L${r1(x - (d[0] / L) * bk - rx * 1.3)},${r1(wl - (d[1] / L) * bk * 0.5)}M${r1(x + rx)},${r1(wl)}L${r1(x - (d[0] / L) * bk + rx * 1.3)},${r1(wl - (d[1] / L) * bk * 0.5)}`; }
            items.push({ y: y + 0.5, fd, bd, op: 0.8, sw: 2 * ms });
          });
        }
        items.sort((a, b) => a.y - b.y);
        const per = Math.max(1, Math.ceil(items.length / NB)); E.layers = [];
        for (let j = 0; j < NB; j++) {
          let B = E.B[j]; if (!B) { const g = el("g", {}, null); B = E.B[j] = { g, f: el("path", { fill: "none", stroke: "#eef4f2", "stroke-linecap": "round" }, g), u: el("path", { fill: "none", stroke: "#eef4f2" }, g), b: el("path", { fill: "#dfeaea", stroke: "#eef4f2", "stroke-width": 0.8 }, g) }; }
          const L = items.slice(j * per, (j + 1) * per);
          if (!L.length) { B.f.setAttribute("d", ""); B.u.setAttribute("d", ""); B.b.setAttribute("d", ""); continue; }
          const live = L.filter((q) => q.op >= 0.79), dying = L.filter((q) => q.op < 0.79), sw = Math.min(3, Math.max(1, ...L.map((q) => q.sw)));
          B.f.setAttribute("d", live.map((q) => q.fd).join("")); B.f.setAttribute("stroke-width", r1(sw)); B.f.setAttribute("opacity", 0.8);
          B.u.setAttribute("d", dying.map((q) => q.fd).join("")); B.u.setAttribute("stroke-width", r1(sw * 0.8)); B.u.setAttribute("opacity", r1(dying.length ? dying.reduce((a, q) => a + q.op, 0) / dying.length : 0));
          B.b.setAttribute("d", L.map((q) => q.bd).join(""));
          E.layers.push({ g: B.g, z: L[L.length - 1].y });
        }
      },
    };
    function mountSwept(S) {
      const cis = []; (S.crowds || []).forEach((cw, ci) => { if (!swCfg(cw.C) || cw.C.kind !== "zombie") return; if (!S.sinkDefs) S.sinkDefs = el("defs", {}, S.svg); cw.C._swPrev = cw.C._e25 || null; cw.C._e25 = swHook(S, ci); cis.push(ci); });
      if (!cis.length) return;
      const o = { type: "__sw40", crowds: cis, _stage: S, z: -1e6 }, g = el("g", {}, null);
      S.objs.push({ o, g, E: OBJ.__sw40.make(g, o), sortable: true });
    }

    // ================================================================ step `wind_wheel` — both hands winding a sluice_wheel
    // { t, wind_wheel: { wheel: "<sluice_wheel id>", dur? (6), turns? (the wheel's own `turns`, 3), rate? (quarter turns are the re-grips),
    //   release?: { gate: "<tidal_gate id>", i } | [ … ] (that gate's brake goes when the winding ends), pose? ("stand") } } — the actor stands in
    //   front of the wheel (feet below it); its wheel gets `turn` keys over the winding when it has none; both hands ride the rim and re-grip
    //   every quarter turn; the body leans into each pull. Ratchet clicks every quarter turn (foley).
    function mountWind(S) {
      for (const A of S.list || []) {
        const W = (A.do || []).filter((q) => q && q.wind_wheel && typeof q.t === "number"); if (!W.length) continue;
        const L = [];
        for (const q of W) {
          const c = typeof q.wind_wheel === "string" ? { wheel: q.wind_wheel } : q.wind_wheel, wo = objOf40(S, c.wheel); if (!wo) continue;
          const dur = c.dur ?? 6, t0 = q.t, t1 = t0 + dur;
          if (!wo.turn) wo.turn = [[t0, 0], [t1, 1]];
          L.push({ wo, t0, t1, c });
          for (const R of [].concat(c.release || [])) { const go = objOf40(S, R.gate); if (!go) continue; const br = go._br40 || hid40(go, "_br40", {}); if (br[R.i ?? 0] == null && !(Array.isArray(go.brakes) && go.brakes[R.i ?? 0] != null)) br[R.i ?? 0] = t1; }
        }
        if (!L.length) continue;
        hid40(A, "_ww40", L);
        // the body: the wheel_wind cycle for the lean / legs over each winding (the arms are laid on the rim by the joints hook)
        const add = []; for (const w of L) add.push({ t: w.t0, cycle: { name: "wheel_wind", rate: w.c.rate ?? 0.8, dur: w.t1 - w.t0 } }, { t: w.t1, pose: w.c.pose || "stand" });
        A.do = (A.do || []).concat(add).sort((a, b) => a.t - b.t);
      }
    }
    HOOKS.onJoints("e040b_wind", (A, st, t, depth, J) => {
      if (!A || !A._ww40 || depth || !st || !J || !J.sh || !J.hand) return J;
      const w = A._ww40.find((q) => t >= q.t0 - 0.25 && t < q.t1 + 0.2); if (!w) return J;
      const o = w.wo, r = o.r ?? 46, ti = o.tilt ?? 0.9, v = clamp(kv40(o.turn, t, 0), 0, 1), ang = v * (o.turns ?? 3) * 2 * Math.PI * (o.dir ?? 1);
      const k = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1, ent = smooth(clamp((t - w.t0 + 0.25) / 0.3, 0, 1)) * (1 - smooth(clamp((t - w.t1) / 0.2, 0, 1)));
      const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() }, side = !J.view || J.view === "side";
      const quarter = ang / (Math.PI / 2);
      for (const i of [0, 1]) {
        const ph = quarter + i * 0.5, fr = ph - Math.floor(ph), base = -Math.PI / 2 - 0.55 * (o.dir ?? 1) + (i ? 0.5 : -0.5); // grips start near the top, ride a quarter turn, re-grip
        const a = base + (fr < 0.85 ? fr : 0.85 - (fr - 0.85) * 5.67) * (Math.PI / 2) * (o.dir ?? 1), P = [o.x + Math.cos(a) * r * ti, o.y + Math.sin(a) * r];
        const T = [((P[0] - st.x) * f) / k, (P[1] - st.y) / k], H2r = [lerp(J.hand[i][0], T[0], ent), lerp(J.hand[i][1], T[1], ent)];
        const [e, hh] = H.ik(J.sh, H2r, 15, 14, side ? "down" : "down");
        out.elbow[i] = e; out.hand[i] = hh;
      }
      return out;
    });

    // ================================================================ mount + events
    HOOKS.onMount("e040b_tide", { pre: (S) => { for (const ob of S.objs || []) if (ob.o.type === "tidal_gate" && ob.o.layer !== "back") ob.sortable = true; mountWind(S); }, post: (S) => { mountSwept(S); } });
    EVF.push((S) => {
      const ev = [];
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (o.type === "tidal_gate") {
          const n = o.n ?? 4, sw = o.swing ?? 9; let first = null;
          for (let i = 0; i < n; i++) { const b = brakeOf(o, i); if (b == null) continue; first = first == null ? b : Math.min(first, b); const G = o._stage ? gateGeom(o, o._stage) : null, x = G ? PJ40(G.C, [G.at((i + 0.5) * G.Wb, 0)[0], 0, G.at((i + 0.5) * G.Wb, 0)[1]])[0] : 960; ev.push({ T: b, g: "e40-brake-clunk", vol: 0.8, why: `gate ${i + 1} brake let go`, key: `${o.id}b${i}`, x }, { T: b + 0.3, g: "e40-gate-groan", vol: 0.85, why: `gate ${i + 1} groans open`, key: `${o.id}g${i}`, x }, { T: b + sw * 0.55, g: "e40-gate-groan", vol: 0.7, why: `gate ${i + 1} swinging`, key: `${o.id}g2${i}`, x }, { T: b + sw, g: "e40-gate-slam", vol: 0.9, why: `gate ${i + 1} hits its stop`, key: `${o.id}s${i}`, x }); }
          if (first != null) for (let T = first + 1.5; T < first + 60; T += 2.6) ev.push({ T, g: "e40-river-roar", vol: 0.5 + 0.4 * Math.min(1, (T - first) / 8), why: "the river roaring out through the gates", key: `${o.id}r${T.toFixed(1)}`, x: 960 });
        }
      }
      for (const A of S.list || []) for (const w of A._ww40 || []) { const turns = w.wo.turns ?? 3; for (let q = 1; q <= turns * 4; q++) { const T = w.t0 + ((w.t1 - w.t0) * q) / (turns * 4); ev.push({ T, g: "e40-ratchet", vol: 0.55, why: `${A.key} winds the brake wheel`, key: `${A.key}rt${q}${w.t0}`, actor: A.key }); } }
      for (const cw of S.crowds || []) { const Pl = cw.C._sw40; if (!Pl) continue; let n = 0; for (const M of Pl.members) { if (M.tu == null) continue; if (n++ % 3) continue; ev.push({ T: M.tu, g: "splash-small", vol: 0.45, why: "a swept dead one goes under", key: `sw${Pl.ci}u${n}`, x: M.O[0] }); } const t0 = Math.min(...Pl.members.map((M) => M.tr)); if (Number.isFinite(t0)) ev.push({ T: t0, g: "e40-herd-swept", vol: 0.8, why: "the herd torn off the river bed", key: `sw${Pl.ci}h`, x: 960 }); }
      return ev;
    });

    E40B = { cam: cam40, toW: toW40, PJ: PJ40, solid: solid40, prism: prism40, kv: kv40, fr: fr40, hid: hid40, objOf: objOf40, EVF, U: U40, poly: polyD40, line: lineD40,
      tide: { gateGeom, openAt, brakeOf, headAt, swPlan, swState },
      events(S) { const out = []; for (const f of EVF) { try { out.push(...(f(S) || [])); } catch (e) { /* one collector failing never stops the rest */ } } return out.sort((a, b) => a.T - b.T); } };
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E040B = E40B;
  }
  // ---- H2-E040 engine pass B: the tide END
