  // ================================================================ H2-E037 pass A · 3. GARDEN-CENTER LIGHTS (2026-11-29, no motion level) — guide/set-pieces.md "H2-E037 items"
  // OBJ yard_lights { rows?: [{ from: [x, y], to: [x, y] (a floor line), n, kind?: "reindeer" | "tree" | "mix" ("mix"), size? (m: reindeer
  //   1.35, tree 2.2), face?: 1 | -1 | "mix" }], items?: [{ kind, x, y, size?, face?, graze? }], blaze?: t (they blaze on — a wave from each row's
  //   `from` end, each one blinking twice then steady; NOT `on`: that is every object's visibility), stagger? (s, 1.6: how long the wave takes), out?: t (all off), color? ("#ffe6a6" warm; "#eef6ff"
  //   cold white), colors?: true (the trees in mixed bulbs), twinkle? (true), glow? (1: the halo over the plate and the pools on the floor;
  //   0 = none), dark? (0.65: how dark the unlit plastic reads), dazzle?: true | [crowd index, …] (those crowds: the heads snap up at `blaze`, then
  //   they drift slowly in among the lights, `dazzleDur` (12 s) — a slow shamble with a wide spread), seed? }
  //   Light-up wire reindeer (a white frame, bulbs along every wire: body, legs, neck, head, antlers; some grazing, head down) and lit
  //   Christmas trees (three tiers, bulbs along a spiral garland, a star). Every piece sorts on its own foot line: the dead walk between them.
  //   Unlit (before `blaze`) = the plastic frames / dark trees, barely seen. H2Stage.E037A.events → lights-blaze-hum (the click-hum of the blaze).
  {
    const X = E37A, { f1, f2, f3, sm, shade, UPM } = X;
    X.guard("yard_lights");
    // a reindeer (side view, facing +x), metres from the feet midpoint: polylines (each one wire of bulbs)
    const DEER = (graze) => {
      const hd = graze ? [[0.36, 0.86], [0.55, 0.55], [0.66, 0.42], [0.72, 0.48], [0.6, 0.6], [0.5, 0.62]] : [[0.36, 0.9], [0.5, 1.2], [0.68, 1.18], [0.72, 1.12], [0.55, 1.07], [0.46, 1.1]];
      const ant = graze ? [[[0.6, 0.62], [0.62, 0.85], [0.56, 0.95]], [[0.61, 0.76], [0.72, 0.84]], [[0.55, 0.6], [0.5, 0.82], [0.44, 0.88]]] : [[[0.53, 1.22], [0.47, 1.44], [0.39, 1.52]], [[0.48, 1.37], [0.6, 1.47]], [[0.47, 1.2], [0.38, 1.39], [0.3, 1.43]], [[0.4, 1.33], [0.47, 1.43]]];
      return [
        [[-0.5, 0.62], [-0.53, 0.8], [-0.36, 0.95], [0.24, 0.95], [0.4, 0.88], [0.45, 0.68], [0.3, 0.6], [-0.35, 0.6], [-0.5, 0.62]],
        hd, ...ant,
        [[0.3, 0.62], [0.34, 0.3], [0.32, 0]], [[0.4, 0.66], [0.47, 0.3], [0.46, 0]], [[-0.36, 0.62], [-0.39, 0.3], [-0.37, 0]], [[-0.27, 0.6], [-0.23, 0.3], [-0.25, 0]],
        [[-0.52, 0.84], [-0.6, 0.9]],
      ];
    };
    const D_UP = DEER(false), D_GRAZE = DEER(true);
    // a tree: three tiers (outline polygons) + the garland spiral (bulb wire) + a trunk
    function treeGeo() {
      const tiers = [[0.62, 0.25, 1.0], [0.48, 0.85, 1.55], [0.32, 1.35, 2.05]]; // [half width, bottom y, top y]
      const outl = tiers.map(([w, y0, y1]) => [[-w, y0], [w, y0], [w * 0.12, y1], [-w * 0.12, y1]]);
      const sp = []; for (let k = 0; k <= 60; k++) { const u = k / 60, y = 0.3 + u * 1.65, w = (0.6 - u * 0.48) * Math.cos(u * Math.PI * 2 * 3.2); sp.push([w, y]); }
      return { outl, sp, trunk: [[-0.07, 0], [0.07, 0], [0.07, 0.27], [-0.07, 0.27]] };
    }
    const TREE = treeGeo();
    const bulbsOn = (pl, step) => { const out = []; for (const L of pl) { for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / step)); for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } out.push(L[L.length - 1]); } return out; };
    const D_UPB = bulbsOn(D_UP, 0.075), D_GRB = bulbsOn(D_GRAZE, 0.075), TR_B = bulbsOn([TREE.sp], 0.07);
    function itemsOf(o) {
      if (o._it37) return o._it37;
      const r = rng(hash("yl" + (o.seed ?? 1))), out = [];
      for (const R of o.rows || []) { const n = R.n ?? 6; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0.5, kind = R.kind === "tree" || R.kind === "reindeer" ? R.kind : r() < 0.62 ? "reindeer" : "tree", face = R.face === 1 || R.face === -1 ? R.face : r() < 0.5 ? 1 : -1; out.push({ kind, x: lerp(R.from[0], R.to[0], u) + (r() - 0.5) * 14, y: lerp(R.from[1], R.to[1], u) + (r() - 0.5) * 6, size: R.size, face, graze: kind === "reindeer" && r() < 0.33, wave: u, ph: r() * 6.28 }); } }
      for (const it of o.items || []) out.push({ wave: 0.5, ph: r() * 6.28, face: 1, ...it });
      return X.hid(o, "_it37", out);
    }
    // 0..1 lit level of item i at t (the wave + two blinks)
    function litK(o, it, t) {
      if (o.blaze == null) return 0; if (o.out != null && t >= o.out) return 0;
      const t0 = o.blaze + it.wave * (o.stagger ?? 1.6) + ((it.ph * 7) % 1) * 0.18, a = t - t0;
      if (a < 0) return 0; if (a < 0.08) return 1; if (a < 0.16) return 0.15; if (a < 0.26) return 1; if (a < 0.33) return 0.3; return 1;
    }
    OBJ.yard_lights = {
      keys: X.keys("rows", "items", "blaze", "stagger", "out", "color", "colors", "twinkle", "glow", "dark", "dazzle", "dazzleDur"),
      make(g, o, id) {
        const E = { G: el("g", {}, g), layers: [], uid: String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "yl" }, defs = el("defs", {}, E.G);
        const gr = el("radialGradient", { id: E.uid + "h" }, defs); el("stop", { offset: 0, "stop-color": o.color || "#ffe6a6", "stop-opacity": 0.55 }, gr); el("stop", { offset: 0.45, "stop-color": o.color || "#ffe6a6", "stop-opacity": 0.18 }, gr); el("stop", { offset: 1, "stop-color": o.color || "#ffe6a6", "stop-opacity": 0 }, gr);
        E.HG = el("g", {}, E.G); // halos + floor pools (behind everything: z −1e6)
        E.halo = []; E.pool = [];
        for (const it of itemsOf(o)) {
          const L = { g: el("g", {}, null), z: it.y, px: it.x, py: it.y }; E.layers.push(L);
          it._e = { frame: el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, L.g), fill: el("path", { stroke: "#0d1a12", "stroke-width": 1 }, L.g), glow: el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, L.g), bulbs: el("path", { fill: "none", "stroke-linecap": "round" }, L.g), bulbs2: el("path", { fill: "none", "stroke-linecap": "round" }, L.g), star: el("path", { stroke: "none" }, L.g) };
          E.pool.push(el("ellipse", { fill: `url(#${E.uid}h)`, opacity: 0 }, E.HG)); E.halo.push(el("ellipse", { fill: `url(#${E.uid}h)`, opacity: 0 }, E.HG));
        }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; X.sortWith(S, o, E); X.hid(o, "_z", -1e6);
        E.G.setAttribute("opacity", on ? 1 : 0); for (const L of E.layers) L.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const warm = o.color || "#ffe6a6", gk = o.glow ?? 1, dk = o.dark ?? 0.65, MC = ["#ff5a4a", "#ffd24a", "#5ad26a", "#5aa8ff", warm];
        itemsOf(o).forEach((it, i) => {
          const s = scaleAt(S.plate, it.y, it.x), k = s * UPM, f = it.face || 1, Ee = it._e, lit = litK(o, it, t);
          const sz = (it.size ?? (it.kind === "tree" ? 2.2 : 1.35)) / (it.kind === "tree" ? 2.05 : 1.35), K = k * sz;
          const P = (p) => [it.x + f * p[0] * K, it.y - p[1] * K], pd = (L, close) => "M" + L.map((p) => { const q = P(p); return f1(q[0]) + "," + f1(q[1]); }).join(" L") + (close ? " Z" : "");
          const tw = o.twinkle === false ? 1 : 0.82 + 0.18 * Math.sin(t * 5.3 + it.ph * 3) * Math.sin(t * 2.1 + it.ph);
          const bw = Math.max(1.6, 0.034 * K), lv = lit * tw;
          let wires, bulbs;
          if (it.kind === "tree") {
            Ee.fill.setAttribute("d", TREE.outl.map((L) => pd(L, true)).join(" ") + " " + pd(TREE.trunk, true)); Ee.fill.setAttribute("fill", lit ? "#1f4a2c" : shade("#1d3a26", -dk * 0.6)); Ee.fill.setAttribute("stroke-width", f2(Math.max(0.8, 0.012 * K)));
            wires = [TREE.sp]; bulbs = TR_B; Ee.frame.setAttribute("d", "");
            const st = P([0, 2.12]), sr = 0.09 * K; Ee.star.setAttribute("d", `M${f1(st[0])},${f1(st[1] - sr)} L${f1(st[0] + sr * 0.3)},${f1(st[1] - sr * 0.3)} L${f1(st[0] + sr)},${f1(st[1])} L${f1(st[0] + sr * 0.3)},${f1(st[1] + sr * 0.3)} L${f1(st[0])},${f1(st[1] + sr)} L${f1(st[0] - sr * 0.3)},${f1(st[1] + sr * 0.3)} L${f1(st[0] - sr)},${f1(st[1])} L${f1(st[0] - sr * 0.3)},${f1(st[1] - sr * 0.3)} Z`); Ee.star.setAttribute("fill", lit ? "#fff2b0" : "#6a6448"); Ee.star.setAttribute("opacity", f3(lit ? 0.6 + 0.4 * lv : 0.6));
          } else {
            wires = it.graze ? D_GRAZE : D_UP; bulbs = it.graze ? D_GRB : D_UPB; Ee.fill.setAttribute("d", ""); Ee.star.setAttribute("d", "");
            Ee.frame.setAttribute("d", wires.map((L) => pd(L)).join(" ")); Ee.frame.setAttribute("stroke", lit ? "#fffaf0" : shade("#d8d6cc", -dk)); Ee.frame.setAttribute("stroke-width", f2(Math.max(1, 0.022 * K)));
          }
          // the glow along the wires (wide, soft), then the bulbs (round dots: one path, two passes so the trees get mixed colours)
          Ee.glow.setAttribute("d", wires.map((L) => pd(L)).join(" ")); Ee.glow.setAttribute("stroke", warm); Ee.glow.setAttribute("stroke-width", f2(Math.max(4, 0.16 * K))); Ee.glow.setAttribute("opacity", f3(0.32 * lv * gk));
          let b1 = "", b2 = ""; bulbs.forEach((b, j) => { const q = P(b), seg2 = `M${f1(q[0])},${f1(q[1])} l0.01,0 `; if (it.kind === "tree" && o.colors !== false && j % 2) b2 += seg2; else b1 += seg2; });
          Ee.bulbs.setAttribute("d", b1); Ee.bulbs.setAttribute("stroke-width", f2(bw)); Ee.bulbs.setAttribute("stroke", lit ? "#fffdf2" : shade("#b9b6a8", -dk)); Ee.bulbs.setAttribute("opacity", f3(lit ? 0.55 + 0.45 * lv : 0.5));
          Ee.bulbs2.setAttribute("d", b2); Ee.bulbs2.setAttribute("stroke-width", f2(bw)); Ee.bulbs2.setAttribute("stroke", lit ? MC[(i + Math.floor(t * 1.3)) % 4] : shade("#8a8670", -dk)); Ee.bulbs2.setAttribute("opacity", f3(lit ? 0.6 + 0.4 * lv : 0.45));
          // the halo round it and the pool on the floor
          const hc = P([0, it.kind === "tree" ? 1.1 : 0.8]), hr = (it.kind === "tree" ? 1.6 : 1.3) * K;
          E.halo[i].setAttribute("cx", f1(hc[0])); E.halo[i].setAttribute("cy", f1(hc[1])); E.halo[i].setAttribute("rx", f1(hr)); E.halo[i].setAttribute("ry", f1(hr * 0.9)); E.halo[i].setAttribute("opacity", f3(0.55 * lv * gk));
          E.pool[i].setAttribute("cx", f1(it.x)); E.pool[i].setAttribute("cy", f1(it.y)); E.pool[i].setAttribute("rx", f1(1.4 * K)); E.pool[i].setAttribute("ry", f1(0.32 * K)); E.pool[i].setAttribute("opacity", f3(0.7 * lv * gk));
        });
      },
      // motion 29 / darkness: each lit piece is a light (stage.dark auto finds glow objects; these are listed for it)
      light29(o, t, S) { const out = []; for (const it of itemsOf(o)) { const lk = litK(o, it, t); if (lk > 0.5) out.push({ x: it.x, y: it.y - 60 * scaleAt(S.plate, it.y, it.x), c: o.color || "#ffe6a6", r: 160 * scaleAt(S.plate, it.y, it.x), k: 0.35 }); } return out.slice(0, 24); },
    };
    // dazzle: the named crowds' heads snap up at the blaze, then they drift in among the lights, slowly
    HOOKS.onMount("e037a_lights", {
      pre(S) {
        for (const ob of S.objs) {
          const o = ob.o; if (o.type !== "yard_lights" || !o.dazzle || o.blaze == null) continue;
          const its = itemsOf(o); if (!its.length) continue;
          const cx = its.reduce((m, it) => m + it.x, 0) / its.length, cy = its.reduce((m, it) => m + it.y, 0) / its.length;
          S.crowds.forEach((cw, ci) => {
            if (!(o.dazzle === true || (Array.isArray(o.dazzle) && o.dazzle.includes(ci)))) return;
            const C = cw.C; if (C.kind !== "zombie" || C._dz37) return; X.hid(C, "_dz37", true);
            C.jerk = [...(C.jerk || []), o.blaze + 0.15];
            const ph = Array.isArray(C.phases) ? C.phases : (C.phases = []);
            ph.push({ at: o.blaze + 0.9, behavior: "move", go: { to: [Math.round(cx), Math.round(cy)], dur: o.dazzleDur ?? 12, gait: "shamble", spread: 1.6 }, face: [Math.round(cx), Math.round(cy - 200)] });
            ph.sort((a, b) => (a.at ?? 0) - (b.at ?? 0)); X.hid(C, "_kills", null);
          });
        }
      },
    });
    X.lightEvents = (S) => { const ev = []; for (const ob of S.objs || []) { const o = ob.o; if (o.type === "yard_lights" && o.blaze != null) ev.push({ T: o.blaze, g: "lights-blaze-hum", why: "the garden-center lights blaze on", dur: (o.stagger ?? 1.6) + 1 }); } return ev; };
  }
