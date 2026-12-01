  // ---- H2-E041 engine pass B, piece C (2026-12-01): the runway at night — guide/aircraft.md "H2-E041 items (pass B)".
  // New names only (no motion level): OBJ `edge_lights` (a runway's edge lamps: lit in perspective along a line, or the PAINTED lamps of a
  // night plate; going out one after another — "the runway edge lights went out one by one", Day 29 03:00 — or coming on).
  //   { type: "edge_lights", lines?: [[[x, y], [x, y]], …] (near end → far end of each lamp row, stage px), n? (24 per line), far? (0.18: the
  //     far lamp's size / spacing against the near one — perspective), points?: [[x, y, r?], …] (each lamp measured: `pipeline/h2/lamp_points.py`
  //     prints them for a painted plate), size? (px, 6 near), color? ("#ffcf7a"), glow? (3.4 × size), flicker? (0.08), painted?: "lit" (the plate
  //     shows them lit: lit draws nothing, out covers each lamp with the plate's own ground cloned from beside it), clone? ([dx, dy]: where the
  //     cover is cloned from; default half the way to the next lamp), cover? (5: the cover's radius × the lamp's r, feathered), state?: "lit" | "out" | [[t, state]], out?: { at, gap? (0.14 s per lamp), from? ("far" |
  //     "near"), lines?: "together" | "each" }, on?: { … the same, comes on } }
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0), r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0);
    const urlR = (id) => (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", id);
    const stOf = (v, t, d0) => { if (v == null) return d0; if (typeof v === "string") return v; let s = d0; for (const k of v) if (t >= k[0]) s = k[1]; return s; };
    function lampsOf(o) {
      if (o._el41 && o._el41.src === o) return o._el41.L;
      const L = [], sz = o.size ?? 6;
      if (Array.isArray(o.points) && o.points.length) o.points.forEach((p, i) => L.push({ x: p[0], y: p[1], r: p[2] ?? sz, line: 0, k: i, of: o.points.length }));
      (o.lines || []).forEach((ln, li) => {
        const n = Math.max(2, o.n ?? 24), Z = 1 / Math.max(0.03, Math.min(1, o.far ?? 0.18));
        for (let i = 0; i < n; i++) { const z = 1 + (i * (Z - 1)) / (n - 1), u = (1 - 1 / z) / (1 - 1 / Z); L.push({ x: lerp(ln[0][0], ln[1][0], u), y: lerp(ln[0][1], ln[1][1], u), r: sz / z, line: li, k: i, of: n }); }
      });
      // the clone offset: half the way to the next lamp of the same row
      L.forEach((q, i) => { const nx = L[i + 1] && L[i + 1].line === q.line ? L[i + 1] : L[i - 1] && L[i - 1].line === q.line ? L[i - 1] : null; q.cd = o.clone ? o.clone : nx ? [(nx.x - q.x) / 2, (nx.y - q.y) / 2] : [0, -q.r * 2.4]; });
      Object.defineProperty(o, "_el41", { value: { src: o, L }, enumerable: false, configurable: true, writable: true });
      return L;
    }
    function lampState(o, q, t) {
      let st = stOf(o.state, t, o.painted || "lit");
      for (const [O, to] of [[o.out, "out"], [o.on, "lit"]]) {
        if (!O) continue; const far = (O.from || "far") === "far", rank = far ? q.of - 1 - q.k : q.k, off = O.lines === "each" ? q.line * q.of : 0;
        if (t >= (O.at ?? 0) + (rank + off) * (O.gap ?? 0.14)) st = O.to || to;
      }
      return st;
    }
    OBJ.edge_lights = {
      make(g, o) {
        const E = { g: el("g", {}, g), L: lampsOf(o) }, uid = "el41" + String(o.id || "e").replace(/[^a-zA-Z0-9_-]/g, "") + Math.floor(Math.random() * 1e6);
        const plate = o.plate || (o._stage && o._stage.shot && o._stage.shot.stage && o._stage.shot.stage.plate) || null, col = o.color || "#ffcf7a";
        const defs = el("defs", {}, E.g), gr = el("radialGradient", { id: uid + "gl" }, defs);
        el("stop", { offset: "0", "stop-color": col, "stop-opacity": 0.55 }, gr); el("stop", { offset: "1", "stop-color": col, "stop-opacity": 0 }, gr);
        const fm = el("radialGradient", { id: uid + "fm" }, defs); el("stop", { offset: "0.55", "stop-color": "#fff", "stop-opacity": 1 }, fm); el("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": 0 }, fm);
        E.L.forEach((q, i) => {
          q.g = el("g", { opacity: 0 }, E.g);
          if (o.painted === "lit" && plate) { // the cover: the plate's own ground from beside the lamp, a soft-edged disc over lamp + halo
            // a feathered mask (solid to 55 %, fading out at the rim) so no ring shows where the painted halo ends
            const R = Math.max(9, q.r * (o.cover ?? 5)), mk = el("mask", { id: uid + "m" + i, maskUnits: "userSpaceOnUse", x: r1(q.x - R), y: r1(q.y - R), width: r1(2 * R), height: r1(2 * R) }, defs);
            el("circle", { cx: r1(q.x), cy: r1(q.y), r: r1(R), fill: `url(#${uid}fm)` }, mk);
            const gi = el("g", { mask: `url(#${uid}m${i})` }, q.g); el("image", { href: urlR(plate), x: r1(-7.5 - q.cd[0]), y: r1(-q.cd[1]), width: 1935, height: 1080, preserveAspectRatio: "none" }, gi);
            // the clone still carries some of the painted glow round it: a night dim over the cover (dim? 0.32, dimColor? "#0b1626")
            if ((o.dim ?? 0.32) > 0) el("circle", { cx: r1(q.x), cy: r1(q.y), r: r1(R), fill: o.dimColor || "#0b1626", opacity: o.dim ?? 0.32 }, gi);
            q.cover = true;
          } else {
            q.glow = el("circle", { cx: r1(q.x), cy: r1(q.y), r: r1(q.r * (o.glow ?? 3.4)), fill: `url(#${uid}gl)` }, q.g);
            q.dot = el("circle", { cx: r1(q.x), cy: r1(q.y), r: r1(q.r * 0.55), fill: "#fff3d0" }, q.g);
          }
        });
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const fk = o.flicker ?? 0.08;
        E.L.forEach((q, i) => {
          const st = lampState(o, q, t);
          // a lamp dies with a short flutter (0.12 s), comes on with one
          const O = st === "out" ? o.out : o.on; let flut = 1;
          if (O) { const far = (O.from || "far") === "far", rank = far ? q.of - 1 - q.k : q.k, off = O.lines === "each" ? q.line * q.of : 0, ts = (O.at ?? 0) + (rank + off) * (O.gap ?? 0.14), d = t - ts; if (d >= 0 && d < 0.12) flut = 0.5 + 0.5 * Math.sin(d * 160); }
          let op;
          if (q.cover) op = st === "out" ? 1 - (flut < 1 ? flut * 0.6 : 0) : 0;
          else op = st === "lit" ? (1 - fk + fk * Math.sin(t * 17 + i * 2.3)) * (flut < 1 ? flut : 1) : flut < 1 ? 1 - flut : 0;
          const v = r2(Math.max(0, Math.min(1, op))); if (q._op !== v) { q._op = v; q.g.setAttribute("opacity", v); }
        });
      },
    };
    const X = window.H2Stage && window.H2Stage.E041B;
    if (X && X._ev) X._ev.push((S) => { const out = []; for (const ob of S.objs || []) { const o = ob.o; if (!o || o.type !== "edge_lights") continue; for (const [O, g, why] of [[o.out, "lamps-out-clack", "edge lights go out"], [o.on, "lamps-on-hum", "edge lights come on"]]) if (O) { const L = lampsOf(o), n = L.length ? L[0].of : 1, gap = O.gap ?? 0.14; for (let k = 0; k < n; k += Math.max(1, Math.round(0.6 / gap))) out.push({ T: (O.at ?? 0) + k * gap, g, vol: 0.4, why, key: (o.id || "el") + g + k, x: L[k] ? L[k].x : 960 }); } } return out; });
  }
