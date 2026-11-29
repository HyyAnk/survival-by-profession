  // ================================================================ GUN RACK (2026-11-25, no motion level: a new furniture kind + opt-in keys only)
  // Guide: pipeline/h2/guide/barricades.md "gun_rack". H2-E039 Day 30 (owner): blind from tear gas, the hero drags two EMPTY gun racks off
  // the armoury wall into a heap under the 3-m ceiling vent, topples them and climbs the heap. This module:
  //  1. adds OBJ `furniture` `kind: "gun_rack"` to the motion-46 box model (H2Stage.B46.FUR): a free-standing empty armoury rack — two
  //     steel uprights on floor runners, a top bar, a back rail, a bottom bar and two forward cradle bars (barrel row high, butt row low)
  //     each with a row of empty U cradles; ≈ 1.9 m × 1.2 m × 0.45 m, steel grey (`color` default #6f7780). Everything the furniture kit
  //     does works on it (yaw / lay / tilt / stack / moves[].by push or `drag` / topple / assault pieces / crowd push); its topple lands
  //     with a metal clang (FUR spec `metal`: foley `fall-metal`).
  //  2. makes a gun_rack with an `id` (or any furniture with `obstacle: true`) a climbing-pass obstacle by itself — only in a shot whose
  //     cross / climb / press step names it (else nothing changes): the HEAP it belongs to (the piece + everything stacked on / under it)
  //     measured in 3-D at the time of the first step that names it — foot line = the heap's near bottom edge, top = its highest point
  //     (the frame's top when standing, its side when lying), w = its depth. Kind `gun_rack` (stands on top, metal climbing sound).
  {
    const B46 = window.H2Stage && window.H2Stage.B46, FURg = B46 && B46.FUR;
    if (FURg && !FURg.gun_rack) {
      // figure units (100 = a figure ≈ 1.8 m): x across the front, y up, z back (front face at z − d/2). W 66.7 = 1.2 m, H 105.5 = 1.9 m, D 25 = 0.45 m.
      const UX = 31.5, UZ = 4, IN = 2 * UX - 3.5, parts = [
        { c: [-UX, 0, 0], s: [4.5, 3, 25], col: "dark", nb: 1 }, { c: [UX, 0, 0], s: [4.5, 3, 25], col: "dark", nb: 1 }, // floor runners (nb: not a surface to stand on)
        { c: [-UX, 3, UZ], s: [3.5, 102.5, 3.5], col: "body" }, { c: [UX, 3, UZ], s: [3.5, 102.5, 3.5], col: "body" }, // the two uprights
        { c: [0, 102, UZ], s: [IN, 3, 3], col: "top" }, // top bar
        { c: [0, 48, UZ + 0.4], s: [IN, 2.4, 2.4], col: "body" }, // back rail
        { c: [0, 5, UZ], s: [IN, 3, 3], col: "body" }, // bottom bar
      ];
      // two cradle rows: a bar held forward of the uprights on two arms, a row of empty U cradles (two prongs each) on it
      for (const [y, ph] of [[66, 6], [13, 4.5]]) {
        const zb = -6.5, zf = UZ - 1.75; // the bar's z; the uprights' front face
        parts.push({ c: [0, y, zb], s: [2 * UX + 3.5, 2.6, 2.6], col: "top" });
        for (const sx of [-UX, UX]) parts.push({ c: [sx, y, (zb + 1.3 + zf) / 2], s: [3, 2.6, zf - (zb + 1.3)], col: "body" });
        for (let i = 0; i < 6; i++) { const x = -25 + i * 10; for (const d of [-2.9, 2.9]) parts.push({ c: [x + d, y + 2.6, zb], s: [1.4, ph, 1.4], col: "dark", nb: 1 }); }
      }
      FURg.gun_rack = { W: 2 * UX + 4.5, D: 25, H: 105.5, body: "#6f7780", top: "#858d96", dark: "#4b525a", metal: true, sink: 10, parts }; // sink: a rack stacked on another settles 10 units into the open frame
    }

    // ---- 2. the rack heap as a climbing obstacle
    const hidG = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const isRackOb = (o) => o && o.type === "furniture" && o.id && (o.kind === "gun_rack" ? o.obstacle !== false : o.obstacle === true);
    const stepRef = (q) => { const r = []; for (const k of ["cross", "climb", "press"]) { const W = q[k]; if (W && typeof W === "object") r.push(W.obstacle || W.obj); } return r; };
    function heapOf(S, o) { // the piece + everything stacked on it / under it (transitively)
      const F = S.objs.filter((x) => x.o && x.o.type === "furniture" && x.o.id).map((x) => x.o), set = new Set([o]);
      for (let grew = true; grew; ) { grew = false; for (const f of F) { if (set.has(f)) continue; if ((f.stack && [...set].some((m) => m.id === f.stack)) || [...set].some((m) => m.stack === f.id)) { set.add(f); grew = true; } } }
      return [...set];
    }
    function rackOb(S, o, T, KIND) {
      // the foot line runs along the near bottom edge of the whole heap, under the named piece's span; the top = the named piece's highest
      // point (it rides on what it is stacked on): `climb { obstacle: "<the upper rack>" }` = onto the top of the heap
      const B = window.H2Stage.B46, heap = heapOf(S, o), floor = B.geom(S, heap.find((m) => !m.stack) || o, T).G0[1], all = [], own = [];
      for (const m of heap) {
        const Gm = B.geom(S, m, T);
        const bear = Gm.K.parts.some((P) => !P.nb);
        for (const P of Gm.K.parts) for (const dx of [-0.5, 0.5]) for (const dy of [0, 1]) for (const dz of [-0.5, 0.5]) { const p = Gm.W3([P.c[0] + dx * P.s[0], P.c[1] + dy * P.s[1], P.c[2] + dz * P.s[2]]); all.push(p); if (m === o && (!P.nb || !bear)) own.push(p); }
      }
      if (!own.length) return null;
      const xs = own.map((p) => p[0]), zs = all.map((p) => p[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      // the top edge follows the piece (a tilted rack is higher at one end): the highest bearing point (bars / uprights, not the runner tips
      // or the cradle prongs) in each end quarter of its span (world y grows downward)
      const q = (x1 - x0) * 0.25, hiAt = (lo, hi) => Math.min(...own.filter((p) => p[0] >= lo && p[0] <= hi).map((p) => p[1]), Infinity);
      let t0 = hiAt(x0, x0 + q), t1 = hiAt(x1 - q, x1); const tAll = Math.min(...own.map((p) => p[1]));
      if (!Number.isFinite(t0)) t0 = tAll; if (!Number.isFinite(t1)) t1 = tAll;
      const hU = floor - Math.min(t0, t1);
      const line = [B.pj(S, [x0, floor, z0]), B.pj(S, [x1, floor, z0])], tp = [B.pj(S, [x0, t0, z0]), B.pj(S, [x1, t1, z0])];
      const standing = !heap.some((m) => m.lay || m.topple || m._top46) && hU > 80;
      return { name: o.id, src: "obj", kind: "gun_rack", K: KIND, line, top: tp, h: hU, see: standing ? "bars" : null, w: Math.min(40, Math.max(6, z1 - z0)), stand: true, obj: o, onto: o.onto, surface: o.surface };
    }
    HOOKS.onMount("gunrack", { pre: (S) => {
      const C = window.H2Stage && window.H2Stage.CLIMB; if (!C || !C.obstacles || !window.H2Stage.B46 || !window.H2Stage.B46.geom) return;
      const racks = S.objs.filter((x) => isRackOb(x.o)); if (!racks.length) return;
      const first = {}; // id → the time of the first step that names it
      for (const A of S.list) for (const q of A.do || []) for (const r of stepRef(q)) if (typeof r === "string" && typeof q.t === "number" && (first[r] == null || q.t < first[r])) first[r] = q.t;
      const want = racks.filter((x) => first[x.o.id] != null); if (!want.length) return;
      if (!C.KIND.gun_rack) C.KIND.gun_rack = { w: 25, stand: true, snd: "metal" };
      try {
        const obs = C.obstacles(S);
        for (const x of want) if (!obs[x.o.id] || obs[x.o.id].src === "obj") { const ob = rackOb(S, x.o, first[x.o.id], C.KIND.gun_rack); if (ob) obs[x.o.id] = ob; }
      } catch (e) { (S._clwarn || hidG(S, "_clwarn", [])).push("gun_rack obstacle: " + (e && e.message)); }
    } });
    // integration pass 2026-11-29: the heap measured at any time (cross-check reads the foot line frame by frame — before the topple the piece
    // stands where it stood, not where it will lie at the climb step)
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.GUNRACK = { obAt: (S, o, T) => { const C = window.H2Stage.CLIMB; if (!C || !window.H2Stage.B46 || !window.H2Stage.B46.geom) return null; try { return rackOb(S, o, T, C.KIND.gun_rack || { w: 25, stand: true, snd: "metal" }); } catch (e) { return null; } } };
  }
  // ---- gun rack END
