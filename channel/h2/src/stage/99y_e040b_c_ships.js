  // ---- H2-E040 engine pass B: the fishing boat + the hospital ship (2026-11-25) START — guide/boats.md "H2-E040 items (pass B)".
  // New names only (no motion level; a 3-D boat needs motion ≥ 49 or `mesh: true` as every motion-49 kind, the new kind exists only in 3-D):
  //  · boat kind `hospital_ship` — a big white ship (≈ 130 m, L 7200): white hull with a green band, red crosses on both sides (a symbol on a
  //    hull, never clothing), three white decks of windows (warm with `lights`), a white funnel with a red band, masts, rails; seats `bridge`,
  //    `bow`, `deck1`…`deck4` (the main-deck rail), + `pack`. A hull wall alongside (close) or a far silhouette (small `s`).
  //  · boat key `pack: n | { n, x0?, x1? (boat units along the deck), y? (the deck), zs? (0.8 of the half beam), rows? }` — n standing seats
  //    `p1`…`pN` packed on the deck (any 3-D boat): 29 people on a deck = 29 riders with seats p1…p29.
  //  · trawler `nets: true | "#colour"` — a heaped net on the stern with floats; `deckColor`, `house` (wheelhouse colour).
  //  · boat `ladders: [{ at, side, rope: true, len? }]` — a ROPE ladder (two side ropes + wooden rungs) hanging from the rail down into the water,
  //    swaying and twisting a little (drawn by the auto OBJ `rope_ladder`; climbing it = the motion-49 step `climb_aboard`). OBJ `rope_ladder`
  //    also stands alone: `{ type: "rope_ladder", top: [x, y], len (px) | bottom: [x, y], w? (px, 26), rungs? (px between, 22), sway? (1),
  //    color?, rung?, water?: y (it ends at the water line), z? }` (down a wall, from a helicopter door, …).
  {
    const X = window.H2Stage && window.H2Stage.E040B, B = window.H2Stage && window.H2Stage.B49;
    const V = V24 && V24.kit;
    if (X && B && B.kit && B.KB && V) {
      const { hullRings, hullM, deckM, house, houseWin, bandDec, sheerLine, sheerAt, hullZ, boxM, shiftM, cylYM, linesW, ladders49, NEWK } = B.kit;
      const KB = B.KB, r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);
      // ================================================================ kind hospital_ship
      const W = "#f4f4f0", GRN = "#3f8f5a", RED = "#c8322a", DARK = "#2d3a44";
      KB.hospital_ship = { L: 7200, B: 1150, vMax: 300, tau: 3, sway: 0.12, big: true, color: W,
        H: { L: 7200, B: 1150, fs: 560, sb: 130, ss: 30, D: 430, tr: 0.75, bs: 0.6, bp: 0.6, rake: 300, cw: 0.9, ch: 0.6, flare: 0.05, n: 16 },
        seats: { bridge: [1250, 1340, 0, "stand"], bow: [3300, 640, 0, "stand"], deck1: [-1800, 566, 480, "stand"], deck2: [-1200, 566, 480, "stand"], deck3: [-600, 566, 480, "stand"], deck4: [0, 566, 480, "stand"] },
        alias: { helm: "bridge" }, cleats: { bow: [3450, 640, 0], stern: [-3500, 600, 0] }, exhaust: [-1500, 1580, 0], horn: true, rail: [[-1800, 566, 520], [0, 566, 520]],
        build(o, K) {
          const HR = hullRings(K.H), col = o.color || K.color, fs = K.H.fs, band = o.band || GRN, glass = o.glass || DARK;
          const parts = [{ M: hullM(HR), mat: { fill: col, skipRe: /^deck|^top$/, lw: 4, seam: 0.4 }, dec: bandDec(HR, -2, fs * 0.1, o.boot || "#8a2f28").concat(bandDec(HR, fs * 0.5, fs * 0.6, band)) }];
          // red crosses on both sides of the hull (and the decks' front)
          for (const side of [1, -1]) for (const xc of o.crosses || [-K.L * 0.2, K.L * 0.18]) {
            const yc = fs * 0.74, a = fs * 0.2, b = a * 0.34, z = (x, y) => hullZ(HR, x, y, side, 4);
            const P = [[xc - b, yc + a], [xc + b, yc + a], [xc + b, yc + b], [xc + a, yc + b], [xc + a, yc - b], [xc + b, yc - b], [xc + b, yc - a], [xc - b, yc - a], [xc - b, yc - b], [xc - a, yc - b], [xc - a, yc + b], [xc - b, yc + b]].map(([x, y]) => [x, y, z(x, y)]);
            parts[0].dec.push({ p: P, n: [0, 0, side], fill: RED, stroke: "none" });
          }
          parts.push({ M: deckM(HR, 10), mat: { fill: "#c9c6bc", layer: "back", noClip: true, lw: 2 } });
          const hw = K.B / 2 - 40, deckH = [[-2700, 2100, fs, fs + 300, hw - 105, { wt: hw - 115, rk: 160, ra: 40, n: 14 }], [-2300, 1600, fs + 300, fs + 560, hw - 145, { wt: hw - 155, rk: 140, ra: 40, n: 11 }], [800, 1700, fs + 560, fs + 780, hw - 210, { wt: hw - 220, rk: 90, ra: 20, n: 4 }]];
          for (const [x0, x1, y0, y1, w, O] of deckH) parts.push({ M: house(x0, x1, y0, y1, w, O), mat: { fill: col, lw: 3 }, dec: houseWin(x0, x1, y0, y1, w, { ...O, a: 0.38, b: 0.72, glass }) });
          parts.push({ M: shiftM(cylYM(170, fs + 560, fs + 1020, 12, 150), [-1500, 0, 0]), mat: { fill: col, smooth: true, lw: 2.6 }, dec: [] });
          parts.push({ M: shiftM(cylYM(174, fs + 900, fs + 960, 12, 160), [-1500, 0, 0]), mat: { fill: RED, smooth: true, lw: 1.6 } });
          const lines = [{ pts: [sheerLine(HR, 1, 50, 8), sheerLine(HR, -1, 50, 8), sheerLine(HR, 1, 24, 8), sheerLine(HR, -1, 24, 8)], st: { w: 3, col: "#cfd5da", inkW: 1.4 } },
            { pts: [[[1300, fs + 780, 0], [1300, fs + 1400, 0]], [[1180, fs + 1250, 0], [1420, fs + 1250, 0]], [[-2900, fs, 0], [-2900, fs + 820, 0]]], st: { w: 6, col: "#d9dcde", inkW: 2 } }];
          return { parts, lines, HR };
        } };
      KB.hospital_ship.kind = "hospital_ship"; KB.hospital_ship.halfB = KB.hospital_ship.B / 2;
      NEWK.add("hospital_ship"); if (B.kinds && !B.kinds.includes("hospital_ship")) B.kinds.push("hospital_ship");
      if (!BOAT.hospital_ship) { const K = KB.hospital_ship; BOAT.hospital_ship = { L: K.L, lw: 3, color: K.color, wl: [-K.L / 2, K.L / 2], keel: K.H.D, sway: K.sway, vRef: K.vMax / 3, exhaust: [-K.L / 2, -K.H.fs], navR: 3, seats: Object.fromEntries(Object.entries(K.seats).map(([n, q]) => [n, [q[0], -q[1]]])), alias: K.alias, hooks: [], nav: [], b49: true }; }

      // ================================================================ trawler nets on the stern
      if (KB.trawler && !KB.trawler.__e40) {
        const b0 = KB.trawler.build;
        KB.trawler.build = (o, K) => {
          const R = b0(o, K); if (!o.nets && !o.deckColor && !o.house) return R;
          if (o.deckColor) for (const p of R.parts) if (p.mat && p.mat.layer === "back" && p.mat.noClip) p.mat = { ...p.mat, fill: o.deckColor };
          if (o.house) { const p = R.parts.find((q) => q.mat && q.mat.fill === "#e9e8e2"); if (p) p.mat = { ...p.mat, fill: o.house }; }
          if (o.nets) { // a heap of net on the stern deck: a lumpy mound + floats on its top edge
            const nc = typeof o.nets === "string" ? o.nets : "#2f5d4a", rings = [];
            for (let j = 0; j <= 4; j++) { const y = 90 + j * 16, k = 1 - (j / 4) * (j / 4) * 0.85; const ring = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * Math.PI, w = 1 + 0.12 * Math.sin(a * 3 + j * 1.7); ring.push([-430 + Math.cos(a) * 75 * k * w, y, Math.sin(a) * 120 * k * w]); } rings.push(ring); }
            R.parts.push({ M: V.loft(rings, null, true), mat: { fill: nc, lw: 2, seam: 1.2 } });
            const fl = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI; fl.push([[-430 + Math.cos(a) * 66, 140, Math.sin(a) * 100], [-430 + Math.cos(a) * 66 + 1, 141, Math.sin(a) * 100 + 1]]); }
            R.lines.push({ pts: fl, st: { w: 7, col: "#e8a33a", inkW: 1.6 } });
          }
          return R;
        };
        KB.trawler.__e40 = true;
      }

      // ================================================================ boat key `pack` — n standing seats packed on the deck
      function packSeats(o) {
        const K = KB[o.kind]; if (!K || !o.pack) return;
        const P = typeof o.pack === "number" ? { n: o.pack } : o.pack, n = Math.max(1, P.n | 0);
        const st = Object.values(K.seats).find((q) => q[3] === "stand") || [0, K.H.fs, 0], y = P.y ?? st[1];
        const x0 = P.x0 ?? (o.kind === "trawler" ? -500 : -K.L * 0.3), x1 = P.x1 ?? (o.kind === "trawler" ? 110 : K.L * 0.3), zs = (P.zs ?? 0.8) * K.halfB;
        const rows = P.rows ?? Math.max(1, Math.round(Math.sqrt((n * (2 * zs)) / Math.max(1, x1 - x0)))), cols = Math.ceil(n / rows);
        const seats = {};
        for (let i = 0; i < n; i++) { const r = i % rows, c = Math.floor(i / rows), jx = (X.fr(`${o.id}px${i}`) - 0.5) * ((x1 - x0) / cols) * 0.35, jz = (X.fr(`${o.id}pz${i}`) - 0.5) * ((2 * zs) / rows) * 0.3; seats[`p${i + 1}`] = [lerp(x0, x1, cols > 1 ? c / (cols - 1) : 0.5) + jx, y, rows > 1 ? lerp(-zs, zs, r / (rows - 1)) + jz : jz, "stand"]; }
        o.seats = { ...seats, ...(o.seats || {}) };
      }

      // ================================================================ OBJ rope_ladder
      // Supports animated `drop: { at, dur }` (unrolls smoothly rung-by-rung from top to bottom with whip + water splash!).
      const ladderD = (top, bot, w, gap, sw, tw, frac = 1) => {
        const L = Math.hypot(bot[0] - top[0], bot[1] - top[1]) || 1, n = Math.max(2, Math.floor(L / gap));
        const bNow = [lerp(top[0], bot[0], frac), lerp(top[1], bot[1], frac)];
        const P = (u, side) => {
          const s = Math.sin(Math.PI * u) * sw * u;
          const x = lerp(top[0], bNow[0], u) + s + side * (w / 2) * (1 - 0.3 * Math.abs(tw) * u);
          const y = lerp(top[1], bNow[1], u);
          return [x, y];
        };
        let ropes = "", rungs = "";
        for (const side of [-1, 1]) { let d = ""; for (let i = 0; i <= 14; i++) { const p = P(i / 14, side); d += `${i ? "L" : "M"}${r1(p[0])},${r1(p[1])}`; } ropes += d; }
        for (let i = 1; i <= n; i++) {
          const uFull = i / (n + 0.4);
          if (uFull > frac) break;
          const u = uFull / Math.max(0.01, frac), a = P(u, -1), b = P(u, 1);
          rungs += `M${r1(a[0])},${r1(a[1] + tw * 2 * u)}L${r1(b[0])},${r1(b[1] - tw * 2 * u)}`;
        }
        return { ropes, rungs, bNow };
      };
      OBJ.rope_ladder = {
        make(g, o) { const E = { G: el("g", {}, g) }; E.ri = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G); E.r = el("path", { fill: "none", stroke: o.color || "#d8cfb4", "stroke-linecap": "round" }, E.G); E.gi = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G); E.g2 = el("path", { fill: "none", stroke: o.rung || "#9a6b43", "stroke-linecap": "round" }, E.G); E.f = el("path", { fill: "none", stroke: "#eef4f2", opacity: 0.8 }, E.G); return E; },
        draw(E, o, t, on, S) {
          let top = o.top, bot = o.bottom, k = 1;
          if (o.boat) { // on a 3-D boat's hull: the ladder entry `ladder` of that boat
            const bo = X.objOf(S, o.boat); if (!bo || !bo._b49) { E.G.setAttribute("opacity", 0); return; }
            const P = B.pose(bo, t), LD = ladders49(bo)[o.ladder ?? 0], HR = bo._HR49; if (!LD || !HR) { E.G.setAttribute("opacity", 0); return; }
            const topL = [LD.x, sheerAt(HR, LD.x).y + 6, hullZ(HR, LD.x, sheerAt(HR, LD.x).y, LD.side, 4)], botL = [LD.x, -6, hullZ(HR, LD.x, 0, LD.side, 10)];
            top = V.PJ(P.C, P.wpt(topL)); bot = V.PJ(P.C, P.wpt(botL)); k = (P.kS * P.C.F) / Math.max(P.C.dmin, P.wpt(topL)[2]);
            o._z = P.z + 0.55; // just in front of the near hull side (a climber on it sorts at P.z + 0.6)
          } else {
            if (!top) { E.G.setAttribute("opacity", 0); return; }
            if (!bot) bot = [top[0], top[1] + (o.len ?? 300)];
            k = o.s != null ? o.s : scaleAt(S.plate, bot[1]);
            if (o.water != null) bot = [bot[0], Math.min(bot[1], o.water + 4)];
            if (o.z != null) o._z = o.z;
          }
          if (!on) { E.G.setAttribute("opacity", 0); return; }
          let frac = 1, dropWhip = 0;
          if (o.drop) {
            const da = o.drop.at ?? 0, dd = Math.max(0.2, o.drop.dur ?? 1.4);
            if (t < da) { E.G.setAttribute("opacity", 0); return; }
            const u = Math.min(1, (t - da) / dd);
            frac = 0.04 + 0.96 * (u * u * (3 - 2 * u));
            dropWhip = u < 1 ? Math.sin(u * Math.PI * 3.5) * 14 * (1 - u * 0.4) : Math.sin((t - da - dd) * 7) * 9 * Math.exp(-(t - da - dd) * 2.4);
          }
          E.G.setAttribute("opacity", 1);
          const w = (o.w ?? (o.boat ? 30 : 26)) * k, gap = (o.rungs ?? 22) * k;
          const sw = ((o.sway ?? 1) * 6 * k * Math.sin(t * 1.4 + (o.seed ?? 0))) + dropWhip * k;
          const tw = (o.sway ?? 1) * 0.4 * Math.sin(t * 0.9 + 1.3);
          const D = ladderD(top, bot, w, gap, sw, tw, frac), lw = Math.max(1.4, (o.lw ?? 2.6) * k);
          E.ri.setAttribute("d", D.ropes); E.ri.setAttribute("stroke-width", r1(lw + 2.4)); E.r.setAttribute("d", D.ropes); E.r.setAttribute("stroke-width", r1(lw));
          E.gi.setAttribute("d", D.rungs); E.gi.setAttribute("stroke-width", r1(lw * 1.65 + 2.4)); E.g2.setAttribute("d", D.rungs); E.g2.setAttribute("stroke-width", r1(lw * 1.65));
          const splashOn = !o.drop || frac >= 0.94;
          const sRad = o.drop && splashOn ? w * (0.9 + 0.55 * Math.min(1, (t - (o.drop.at ?? 0) - (o.drop.dur ?? 1.4) + 0.1) / 0.8)) : w;
          E.f.setAttribute("opacity", splashOn ? "0.75" : "0");
          E.f.setAttribute("d", `M${r1(D.bNow[0] - sRad)},${r1(D.bNow[1])}a${r1(sRad)},${r1(sRad * 0.25)} 0 1,0 ${r1(2 * sRad)},0a${r1(sRad)},${r1(sRad * 0.25)} 0 1,0 ${r1(-2 * sRad)},0Z`);
          E.f.setAttribute("stroke-width", r1(Math.max(1.2, 1.6 * k)));
        },
      };

      HOOKS.onMount("e040b_ships", { pre: (S) => {
        for (const ob of (S.objs || []).slice()) {
          const o = ob.o; if (o.type !== "boat") continue;
          if (o.pack) packSeats(o);
          (o.ladders || []).forEach((L, i) => { if (!L || !L.rope) return; const lo = { type: "rope_ladder", boat: o.id, ladder: i, sway: L.sway, color: L.color, drop: L.drop, _stage: S }, g = el("g", {}, null); S.objs.push({ o: lo, g, E: OBJ.rope_ladder.make(g, lo), sortable: true }); });
        }
        for (const ob of S.objs || []) if (ob.o.type === "rope_ladder" && !ob.o.boat && ob.o.layer !== "back") ob.sortable = true;
      } });
      X.EVF.push((S) => {
        const ev = [];
        for (const ob of S.objs || []) {
          const o = ob.o;
          if (o.type === "boat" && o.kind === "hospital_ship" && !(o.horn && o.horn.length)) ev.push({ T: 0.6, g: "boat-ship-horn", vol: 0.5, why: "the hospital ship far off", key: `hs${o.id}`, x: o.x });
          if (o.type === "rope_ladder") for (let T = 0.8; T < 12; T += 2.8) ev.push({ T, g: "rs-rope-creak", vol: 0.25, why: "the rope ladder creaking against the hull", key: `rl${o.boat || ""}${T.toFixed(1)}`, x: o.top ? o.top[0] : 960 });
        }
        for (const A of S.list || []) for (const q of A.do || []) if (q && q.radio_call) ev.push({ T: q.t, g: "e40-radio-static", vol: 0.6, why: `${A.key} on the boat's radio`, key: `${A.key}rc${q.t}`, actor: A.key });
        return ev;
      });
    }
  }
  // ---- H2-E040 engine pass B: ships END
