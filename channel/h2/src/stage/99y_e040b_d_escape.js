  // ---- H2-E040 engine pass B: escape bits (2026-11-25) START — guide/set-pieces.md "H2-E040 items (pass B)".
  // New names only (no motion level): OBJ `sky_flare` (a signal flare fired high: the rising trail, a pop at the top, the red star hanging and
  // drifting down on its smoke, lighting the figures red through the motion-29 light list + a red wash over the frame), step `pulled_off`
  // (a climber on a rope / a wall yanked down by the boots into the dead below), OBJ `drain_tunnel` (an old brick storm drain / a dug crawl
  // tunnel cut away along its length: brick courses, the arched roof in section, a trickle running downhill on the floor, a roof hatch the dead
  // drop through, the dark with torch beams). The dead's heads turning to the flare = crowd `look: [{ at, to: [x, y] }]` (existing).
  {
    const X = window.H2Stage && window.H2Stage.E040B; if (!X) throw new Error("e040b escape: the tide module must load first");
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0), kv = X.kv, fr = X.fr, hid = X.hid;
    const circ = (x, y, r) => `M${r1(x - r)},${r1(y)}a${r1(r)},${r1(r)} 0 1,0 ${r1(2 * r)},0a${r1(r)},${r1(r)} 0 1,0 ${r1(-2 * r)},0Z`;

    // ================================================================ OBJ sky_flare
    // { type: "sky_flare", from: [x, y] | actor: "<key>" (its hand), apex: [x, y], at, rise? (1.3 s), hang? (9 s burning), drift? ([60, 220] px
    //   over the hang: it sinks on its smoke), color? ("#ff3b2a"), size? (px 9), light?: false | { reach? (px 1500), k? (1.25) }, tint? (0.16: a red
    //   wash over the frame while it burns; 0 = none), seed? } — the shot's figures get the red rim / lit head (motion-29 lights) while it burns.
    function flareAt(o, t, S) {
      const a = o.at ?? 0, rise = o.rise ?? 1.3, hang = o.hang ?? 9, A = o.actor && S.actors[o.actor];
      const from = o.from || (A && A.handPx && A.handPx[1]) || (A && A.cur ? [A.cur.x, A.cur.y - 80] : [960, 900]), apex = o.apex || [from[0], from[1] - 600], dr = o.drift || [60, 220];
      if (t < a) return null;
      if (t < a + rise) { const u = (t - a) / rise, e = 1 - (1 - u) * (1 - u); return { ph: "rise", u, p: [lerp(from[0], apex[0], u), lerp(from[1], apex[1], e)], from, apex, k: 0.5 }; }
      const v = (t - a - rise) / hang; if (v > 1.15) return null;
      return { ph: "hang", u: v, p: [apex[0] + dr[0] * v + 6 * Math.sin(t * 2.3), apex[1] + dr[1] * v], from, apex, k: v < 1 ? 1 - 0.15 * v : Math.max(0, 1 - (v - 1) / 0.15) };
    }
    OBJ.sky_flare = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.tint = el("rect", { x: -4000, y: -4000, width: 9920, height: 9080, fill: o.color || "#ff3b2a", opacity: 0 }, E.G); E.smk = el("path", { fill: "#c9c4c0", stroke: "none" }, E.G); E.halo = el("path", { fill: o.color || "#ff3b2a" }, E.G); E.core = el("path", { fill: "#fff6e8", stroke: o.color || "#ff3b2a" }, E.G); E.pop = el("path", { fill: "none", stroke: "#ffd9c2" }, E.G); return E; },
      draw(E, o, t, on, S) {
        const F = on ? flareAt(o, t, S) : null; E.G.setAttribute("opacity", F ? 1 : 0); if (!F) return;
        const sz = o.size ?? 9, a = o.at ?? 0, rise = o.rise ?? 1.3, fl = 0.85 + 0.15 * Math.sin(t * 31 + 1.7) * Math.sin(t * 13);
        // the smoke trail: puffs left along the path, each rising a little and fading
        let sd = ""; const n = 26;
        for (let i = 0; i < n; i++) { const tb = a + ((t - a) * i) / n, Q = flareAt(o, tb, S); if (!Q) continue; const age = t - tb, r = (3 + age * 5) * (sz / 9), al = Math.exp(-age / 3.2); if (al < 0.05) continue; sd += circ(Q.p[0] + age * 6, Q.p[1] - age * 8, r * (0.6 + 0.4 * al)); }
        E.smk.setAttribute("d", sd); E.smk.setAttribute("opacity", 0.35);
        const k = F.k * fl, R = sz * (F.ph === "rise" ? 0.6 : 1);
        E.core.setAttribute("d", circ(F.p[0], F.p[1], R * 0.55)); E.core.setAttribute("stroke-width", r1(R * 0.35)); E.core.setAttribute("opacity", r1(Math.min(1, k + 0.1)));
        E.halo.setAttribute("d", circ(F.p[0], F.p[1], R * (3.2 + 0.6 * fl)) + circ(F.p[0], F.p[1], R * 7)); E.halo.setAttribute("opacity", r1(0.22 * k)); E.halo.setAttribute("fill-rule", "nonzero");
        const pu = (t - a - rise) / 0.45; if (pu >= 0 && pu < 1) { E.pop.setAttribute("d", circ(F.apex[0], F.apex[1], sz * (2 + 9 * pu))); E.pop.setAttribute("stroke-width", r1(3 * (1 - pu))); E.pop.setAttribute("opacity", r1(0.9 * (1 - pu))); } else E.pop.setAttribute("opacity", 0);
        E.tint.setAttribute("opacity", r1((o.tint ?? 0.16) * (F.ph === "hang" ? k : 0.3 * F.u)));
      },
      light29(o, t, S) { if (o.light === false) return null; const F = flareAt(o, t, S); if (!F) return null; const L = o.light || {}; return [{ x: F.p[0], y: F.p[1], c: o.color || "#ff5a3a", r: L.reach ?? 1500, k: (L.k ?? 1.25) * F.k }]; },
    };

    // ================================================================ step pulled_off — a climber yanked off a rope / a wall from below
    // { t, pulled_off: { to: [x, y] (where it lands among them), dur? (0.75), by?: ["<dead key>", …] (they reach up just before and stoop over
    //   it after), hide?: t (gone under them; default t + dur + 0.9) } } — on the rope: a jolt (one boot yanked: rope_hang_ankle), then the fall
    //   backward (pulled_down) onto `to`, a sprawl, then hidden under the dead. Keep it cartoon: no blood, the dead stoop over him.
    function mountPull(S) {
      for (const A of S.list || []) for (const q of (A.do || []).slice()) {
        if (!q || !q.pulled_off || typeof q.t !== "number") continue;
        const c = q.pulled_off, d = c.dur ?? 0.75, T = q.t, to = c.to || posBefore(A, T);
        A.do.push({ t: T, pose: "rope_hang_ankle", blend: 0.06 }, { t: T + 0.32, go: { to, dur: d, pose: "pulled_down", ease: "in" } }, { t: T + 0.32 + d, pose: "lie_back", blend: 0.12 }, { t: c.hide ?? T + 0.32 + d + 0.9, hide: true });
        A.do.sort((a, b) => a.t - b.t);
        for (const k of c.by || []) { const Z = S.actors[k]; if (!Z) continue; (Z.do ||= []).push({ t: T - 0.55, pose: "z_reach_up", blend: 0.2 }, { t: T + 0.32 + d, pose: "z_crouch_over", blend: 0.3 }); Z.do.sort((a, b) => a.t - b.t); }
        hid(A, "_po40", [...(A._po40 || []), { T, d }]);
      }
    }

    // ================================================================ OBJ drain_tunnel
    // { type: "drain_tunnel", id, from: [x, y], to: [x, y] (the floor line inside, on screen), h? (px inside height at `from`: 0.9 m crawl), style?:
    //   "brick" (an old storm drain: brick courses, an arched roof) | "dug" (earth walls, timber props), trickle?: true (water running toward
    //   `to`, or `flow: -1` toward `from`), hatch?: { u (0..1 along), w? (px 60), open?: [[t, 0..1]] (its grate lifts), light?: "#d9c9a0" (the
    //   room above) }, dark? (0.5: the dark inside), torch?: ["<actor key>" …] (beams from their heads the way they face), color?, z? } — the
    //   crawlers: actors with gait low_crawl along the floor line, sized ≈ 2.2 × h tall standing; the dead dropping in = step `drop_down`.
    function tunPts(o, S) {
      const A = o.from, B = o.to, s0 = scaleAt(S.plate, A[1]), h0 = o.h ?? 90, n = 16, fl = [], rf = [];
      for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(A[0], B[0], u), y = lerp(A[1], B[1], u), h = h0 * (scaleAt(S.plate, y) / s0); fl.push([x, y]); rf.push([x, y - h]); }
      return { fl, rf, h0 };
    }
    OBJ.drain_tunnel = {
      make(g, o) {
        const E = { G: el("g", {}, g) }, c = o.color || (o.style === "dug" ? "#6b5a45" : "#8a5a44");
        E.back = el("path", { fill: shadeHex(c, 0.55), stroke: "none" }, E.G); E.dbr = el("path", { fill: shadeHex(c, 0.4), stroke: "none", opacity: 0.8 }, E.G); E.brk = el("path", { fill: "none", stroke: shadeHex(c, 0.35), "stroke-width": 1.2 }, E.G); E.vault = el("path", { fill: "#0b0d10", stroke: "none", opacity: 0.45 }, E.G);
        E.floor = el("path", { fill: shadeHex(c, 0.42), stroke: "none" }, E.G); E.wat = el("path", { fill: "none", stroke: "#9fb6c2", "stroke-linecap": "round", opacity: 0.7 }, E.G);
        E.dark = el("path", { fill: "#06080a", stroke: "none" }, E.G); E.beam = el("path", { fill: "#fff2c6", stroke: "none" }, E.G);
        E.cut = el("path", { fill: c, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.G);
        E.hole = el("path", { fill: "#d9c9a0", stroke: INK, "stroke-width": 1.6 }, E.G); E.grate = el("path", { fill: "none", stroke: "#3a3f44", "stroke-linecap": "round" }, E.G); // over the roof band: the opening
        return E;
      },
      draw(E, o, t, on, S) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const T = tunPts(o, S), fl = T.fl, rf = T.rf, n = fl.length - 1, P = (q) => q.map((p) => `${r1(p[0])},${r1(p[1])}`).join("L");
        const inner = "M" + P(fl) + "L" + P(rf.slice().reverse()) + "Z";
        E.back.setAttribute("d", inner);
        // brick courses (or earth streaks) on the far wall
        let bd = ""; const rows = 6;
        for (let r = 1; r < rows; r++) { const v = r / rows; bd += "M" + P(fl.map((p, i) => [p[0], lerp(p[1], rf[i][1], v)])); if (o.style !== "dug") for (let i = 0; i < n; i++) { const a = fl[i], b = rf[i], m = [lerp(a[0], fl[i + 1][0], (r % 2) * 0.5), 0]; const y0 = lerp(a[1], b[1], v), y1 = lerp(a[1], b[1], v + 1 / rows); bd += `M${r1(m[0])},${r1(y0)}L${r1(m[0])},${r1(y1)}`; } }
        if (o.style === "dug") for (let i = 2; i < n; i += 4) bd += `M${r1(fl[i][0])},${r1(fl[i][1])}L${r1(rf[i][0])},${r1(rf[i][1])}`;
        E.brk.setAttribute("d", bd);
        // the vault: a dark band under the roof (the arch curving away) + a few darker / wet bricks
        let sh = "M" + P(rf) + "L" + P(rf.slice().reverse().map((p, j) => [p[0], p[1] + (fl[n - j][1] - rf[n - j][1]) * 0.24])) + "Z", db = "";
        if (o.style !== "dug") for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) { if (fr(`db${o.id}${i}:${r}`) > 0.16) continue; const v0 = r / rows, v1 = (r + 1) / rows, a = fl[i], b = fl[i + 1], u0 = (r % 2) * 0.5; const xa = lerp(a[0], b[0], u0), xb = xa + (b[0] - a[0]) * 0.5; db += `M${r1(xa)},${r1(lerp(a[1], rf[i][1], v0))}L${r1(xb)},${r1(lerp(a[1], rf[i][1], v0))}L${r1(xb)},${r1(lerp(a[1], rf[i][1], v1))}L${r1(xa)},${r1(lerp(a[1], rf[i][1], v1))}Z`; }
        E.vault.setAttribute("d", sh); E.dbr.setAttribute("d", db);
        // the floor strip + the trickle
        const thick = (i) => (fl[i][1] - rf[i][1]) * 0.12, fstrip = "M" + P(fl.map((p, i) => [p[0], p[1] - thick(i)])) + "L" + P(fl.slice().reverse()) + "Z";
        E.floor.setAttribute("d", fstrip);
        let wd = ""; if (o.trickle !== false) { const dir = o.flow ?? 1; for (let k = 0; k < 14; k++) { const v = ((t * 0.35 * dir + k / 14) % 1 + 1) % 1, i = Math.min(n - 1, Math.floor(v * n)), u = v * n - i, x = lerp(fl[i][0], fl[i + 1][0], u), y = lerp(fl[i][1], fl[i + 1][1], u) - thick(i) * 0.4, L = 10 * (scaleAt(S.plate, y)); wd += `M${r1(x)},${r1(y)}L${r1(x + L * dir)},${r1(y)}`; } }
        E.wat.setAttribute("d", wd); E.wat.setAttribute("stroke-width", 2);
        // the hatch in the roof
        let hd = "", gd = "", cutD;
        const sec = (i) => (fl[i][1] - rf[i][1]) * 0.16; // the roof / near wall thickness in section
        if (o.hatch) {
          const H = o.hatch, u = clamp(H.u ?? 0.5, 0, 1), x = lerp(o.from[0], o.to[0], u), yR = lerp(rf[0][1], rf[n][1], u), w = H.w ?? 60, op = clamp(kv(H.open, t, 0), 0, 1);
          hd = `M${r1(x - w / 2)},${r1(yR + 2)}L${r1(x + w / 2)},${r1(yR + 2)}L${r1(x + w / 2)},${r1(yR - sec(0) - 2)}L${r1(x - w / 2)},${r1(yR - sec(0) - 2)}Z`;
          const a = -op * 100 * D2R, gx = x - w / 2, gy = yR - sec(0); for (let k = 0; k <= 5; k++) { const v = k / 5; gd += `M${r1(gx)},${r1(gy)}L${r1(gx + Math.cos(a) * w * v)},${r1(gy + Math.sin(a) * w * v)}`; } gd += `M${r1(gx)},${r1(gy)}L${r1(gx + Math.cos(a) * w)},${r1(gy + Math.sin(a) * w)}`;
          hid(o, "_hatch40", { x, y: yR, w });
        }
        E.hole.setAttribute("d", hd); E.hole.setAttribute("fill", (o.hatch && o.hatch.light) || "#d9c9a0"); E.grate.setAttribute("d", gd); E.grate.setAttribute("stroke-width", 3);
        // the near cut edge: the roof band above the inside + the floor slab below (in section), never over the crawlers' bodies
        cutD = "M" + P(rf) + "L" + P(rf.slice().reverse().map((p, j) => [p[0], p[1] - sec(n - j)])) + "Z" + "M" + P(fl) + "L" + P(fl.slice().reverse().map((p, j) => [p[0], p[1] + sec(n - j) * 1.4])) + "Z";
        E.cut.setAttribute("d", cutD);
        // the dark + torch beams
        const dk = o.dark ?? 0.5; E.dark.setAttribute("d", dk > 0 ? inner : ""); E.dark.setAttribute("opacity", r1(dk));
        let bm = ""; for (const k of o.torch || []) { const A = S.actors[k]; if (!A || !A.cur || A.cur.hidden) continue; const hp = A.headPx || [A.cur.x, A.cur.y - 20]; const f = A.cur.face || 1, L = 420, sp = (fl[0][1] - rf[0][1]) * 0.45; bm += `M${r1(hp[0])},${r1(hp[1])}L${r1(hp[0] + f * L)},${r1(hp[1] - sp)}L${r1(hp[0] + f * L)},${r1(hp[1] + sp)}Z`; }
        E.beam.setAttribute("d", bm); E.beam.setAttribute("opacity", 0.22);
        o._z = o.z ?? Math.min(o.from[1], o.to[1]) - 1;
      },
    };

    HOOKS.onMount("e040b_escape", { pre: (S) => { mountPull(S); } });
    X.EVF.push((S) => {
      const ev = [];
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (o.type === "sky_flare") { const a = o.at ?? 0, r = o.rise ?? 1.3; ev.push({ T: a, g: "e40-flare-pop", vol: 0.85, why: "a flare fired high", key: `fl${a}`, x: (o.from || [960])[0] }, { T: a + r, g: "e40-flare-hiss", vol: 0.6, why: "the flare bursts and burns", key: `flh${a}`, x: (o.apex || [960])[0] }); }
        if (o.type === "drain_tunnel") {
          if (o.hatch && Array.isArray(o.hatch.open) && o.hatch.open.length > 1) ev.push({ T: o.hatch.open[1][0], g: "grate-clang", vol: 0.7, why: "the hatch grate flung open", key: `ht${o.id}`, x: (o.from[0] + o.to[0]) / 2 });
          for (const A of S.list || []) for (const q of A.do || []) if (q && q.go && /crawl/.test(String(q.go.gait || q.go.cycle || "")) && typeof q.t === "number") for (let T = q.t + 0.3; T < q.t + (q.go.dur || 2); T += 1.3) ev.push({ T, g: "e40-tunnel-scrape", vol: 0.4, why: `${A.key} crawls in the tunnel`, key: `${A.key}ts${T.toFixed(2)}`, actor: A.key });
        }
      }
      for (const A of S.list || []) for (const P of A._po40 || []) ev.push({ T: P.T + 0.32 + P.d, g: "fall-dirt", vol: 0.8, why: `${A.key} pulled off the rope`, key: `${A.key}po${P.T}`, actor: A.key });
      return ev;
    });
  }
  // ---- H2-E040 engine pass B: escape bits END
