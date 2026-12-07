  // ================================================================ H2-E045 ENGINE PASS I · TOP-DOWN FIRE (stage, 2026-12-07, no motion level: opt-in keys)
  // Guide: pipeline/h2/guide/set-pieces.md "Top-down fire (H2-E045 pass I)"; docs/h2-engine-passes.md "H2-E045 pass I".
  // The fuel_sheet / path_fire flames are drawn for a side / three-quarter camera (rows of upright tongues); seen from straight above
  // (Day 27 MK1: the bell chamber looking down on the candle chapels) they read as scattered flame stickers. New OPT-IN keys:
  //   fuel_sheet { view: "top", top?: { … } } and path_fire { view: "top", top?: { … } } (every path sheet of it) — the sheet keeps its
  //     wet film (drawn by the old code with the flames taken out) and gets a PLAN-VIEW fire instead of the side-view one:
  //     a continuous burning bed (overlapping cells, each lit when the front reaches it: a flare, a roar, then a lower burn), flame tongues
  //     seen from above (lobed radial flicker, hot white-yellow core, orange, a dark-red rim on the outside of the sheet), the bright
  //     advancing front, char behind it, a warm glow spilling onto the floor (and `walls`), drifting embers and soft smoke puffs that grow,
  //     drift and thin as they rise toward the camera. `ignite.edge: [[x, y], …]` = the front starts along a line (a wall of fuel lit
  //     along its edge) instead of the point `ignite.from`. persp defaults to 1 (plan view: no foreshortening of the spread).
  //   crowd_sea { view: "top" } (automatic when its kill.fire names a top sheet; `kill.top: false` = old behaviour) — the dead caught by
  //     the front SLUMP (knees give), TIP OVER sideways and LIE where they fell (eyes closed), sooting darker; nobody vanishes (the old
  //     kill sank them a few px and removed them, which reads as a pop from above).
  // Shots without these keys draw exactly as before (no DOM is added for them).
  {
    const E45 = (window.H2Stage && window.H2Stage.E045B) || {};
    const E45I = {}; if (window.H2Stage) window.H2Stage.E045I = E45I;
    const fI = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const hidI = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const hzI = (s) => (hash(String(s)) % 100003) / 100003;
    const smI = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const inPolyI = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi) c = !c; } return c; };
    const bbI = (P) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of P) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
    const polyDI = (P) => (P && P.length ? "M" + P.map((p) => fI(p[0]) + "," + fI(p[1])).join("L") + "Z" : "M0,0");
    const circI = (x, y, r) => `M${fI(x - r)},${fI(y)}a${fI(r)},${fI(r)} 0 1,0 ${fI(2 * r)},0a${fI(r)},${fI(r)} 0 1,0 ${fI(-2 * r)},0`;
    const hexI = (c) => (/^#[0-9a-f]{6}$/i.test(String(c)) ? [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16)) : null);
    const mixI = (a, b, k) => { const A = hexI(a), B = hexI(b); if (!A || !B || k <= 0.001) return a; return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, k)).toString(16).padStart(2, "0")).join(""); };
    const INKI = "#141414";

    // ---------------------------------------------------------------- which sheets are top-down
    function topOf(o, S) {
      if (!o) return null;
      if (o._top45i !== undefined) return o._top45i;
      let T = null;
      if (o.view === "top") T = { ...(o.top || {}) };
      else if (S && o.id != null && String(o.id).includes("#")) {
        const pid = String(o.id).slice(0, String(o.id).lastIndexOf("#")), pf = (S.objs || []).find((q) => q.o && q.o.type === "path_fire" && q.o.id === pid);
        if (pf && pf.o.view === "top") { T = { ...(pf.o.top || {}) }; hidI(o, "view", "top"); if (o.persp == null) hidI(o, "persp", pf.o.persp ?? 1); }
      }
      return hidI(o, "_top45i", T);
    }
    // nearest point of a polyline under the sheet's persp metric (y distances ÷ persp)
    function nearOnLine(L, p, k) {
      let best = null, bd = 1e18;
      for (let i = 0; i < L.length - 1 || (L.length === 1 && i === 0); i++) {
        const a = L[i], b = L[i + 1] || L[i], ax = a[0], ay = a[1] / k, bx = b[0], by = b[1] / k, px = p[0], py = p[1] / k, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
        const u = l2 > 1e-9 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0, qx = ax + dx * u, qy = ay + dy * u, d = (px - qx) ** 2 + (py - qy) ** 2;
        if (d < bd) { bd = d; best = [qx, qy * k]; }
        if (L.length === 1) break;
      }
      return best;
    }

    // one flame cell seen from above: lobes round a hot core, tips flickering out and leaning
    function lobe(cx, cy, R, n, ph, t, lx, ly, fr) {
      let d = "";
      const v = (j) => { const a = ph + (j + 0.5) * 6.2832 / n; return [cx + Math.cos(a) * R * 0.74 + lx * R * 0.25, cy + Math.sin(a) * R * 0.74 + ly * R * 0.25]; };
      let p0 = v(0); d += `M${fI(p0[0])},${fI(p0[1])}`;
      for (let j = 0; j < n; j++) {
        const a = ph + (j + 1) * 6.2832 / n + 0.2 * Math.sin(t * 2.7 + j * 1.9 + ph), fl = 0.5 + 0.5 * Math.sin(t * fr * (1 + j * 0.13) + ph * 3 + j * 2.1);
        const rt = R * (0.95 + 0.4 * fl) * 1.2, q = [cx + Math.cos(a) * rt + lx * R * (0.35 + 0.75 * fl), cy + Math.sin(a) * rt + ly * R * (0.35 + 0.75 * fl)], p1 = v(j + 1);
        d += `Q${fI(q[0])},${fI(q[1])} ${fI(p1[0])},${fI(p1[1])}`;
      }
      return d + "Z";
    }

    // ---------------------------------------------------------------- fuel_sheet view "top"
    const FS0 = OBJ.fuel_sheet;
    if (FS0 && !FS0._e045i) {
      const ign0 = FS0.ignAt;
      const ignAt = (o, x, y) => {
        if (!o || o.view !== "top") return ign0(o, x, y);
        const I = o.ignite; if (!I) return null;
        const k = o.persp ?? 1, prox = { ...o, persp: k };
        if (Array.isArray(I.edge) && I.edge.length && Array.isArray(I.edge[0])) { const q = nearOnLine(I.edge, [x, y], k); prox.ignite = { ...I, from: q }; }
        return ign0(prox, x, y);
      };
      // a sheet without its flames for the old drawing (wet film, sheen, edge): the flames are drawn here
      const bare = (o) => { if (o._bare45i) return o._bare45i; const b = { ...o, ignite: undefined, persp: o.persp ?? 1 }; b._stage = o._stage; return hidI(o, "_bare45i", b); };

      function cellsOf(o, S, T) {
        const poly = o.poly, bb = bbI(poly), I = o.ignite || {};
        const scl = (x, y) => { try { return S && S.plate ? scaleAt(S.plate, y, x) : 0.45; } catch (e) { return 0.45; } };
        const rAt = (x, y) => (T.r != null ? T.r : Math.max(4, (I.h ?? 1) * 100 * scl(x, y) * 0.42 * (T.size ?? 1.3)));
        const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, rAv = rAt(cx, cy);
        let step = rAv * (T.gap ?? 1.0), out = [];
        const maxN = T.max ?? 420, r = rng(hash("tf45i" + (o.id ?? "") + (o.seed ?? 0)));
        for (let pass = 0; pass < 4; pass++) {
          out = []; const rs = rng(hash("tf45i" + (o.id ?? "") + ":" + (o.seed ?? 0)));
          let row = 0;
          for (let y = bb[1] + step * 0.4; y <= bb[3]; y += step * 0.87, row++) {
            for (let x = bb[0] + step * 0.4 + (row % 2 ? step * 0.5 : 0); x <= bb[2]; x += step) {
              const jx = x + (rs() - 0.5) * step * 0.55, jy = y + (rs() - 0.5) * step * 0.5;
              if (inPolyI(poly, jx, jy)) out.push([jx, jy]);
            }
          }
          if (out.length <= maxN) break;
          step *= Math.sqrt(out.length / maxN) * 1.02;
        }
        if (!out.length) { // a sliver: one cell per vertex mid
          for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
        }
        const rag = T.ragged ?? 0.18, C = [];
        for (const [x, y] of out) {
          let ti = null; try { ti = ignAt(o, x, y); } catch (e) { ti = null; }
          if (!Number.isFinite(ti)) continue;
          const rc = Math.max(rAt(x, y), step * 0.62);
          C.push({ x, y, r: rc, ti: ti + (r() - 0.5) * 2 * rag, ph: r() * 6.283, ph2: r() * 6.283, n: 6 + Math.floor(r() * 3), w: 0.85 + r() * 0.3 });
        }
        let t0 = Infinity; for (const c of C) t0 = Math.min(t0, c.ti);
        return { C, bb, step, cx, cy, rAv, t0 };
      }

      function make(g, o, id) {
        const S = o._stage, T = topOf(o, S);
        if (!T) return FS0.make(g, o, id);
        const E = { top45i: true, T };
        E.base = FS0.make(g, bare(o), id); // the wet sheet as before, no flames
        const I = o.ignite;
        if (!I || !Array.isArray(o.poly) || o.poly.length < 3) return E;
        const u = String(id || "tf").replace(/[^a-zA-Z0-9_-]/g, "") + "t45i", geo = cellsOf(o, S, T); Object.assign(E, geo);
        const bb = geo.bb, pad = Math.max(80, geo.rAv * 6), reg = { filterUnits: "userSpaceOnUse", x: fI(bb[0] - pad), y: fI(bb[1] - pad), width: fI(bb[2] - bb[0] + 2 * pad), height: fI(bb[3] - bb[1] + 2 * pad) };
        // the floor layer (behind the figures): glow spill, walls lit, char, the burning bed
        const B = el("g", {}, g), defs = el("defs", {}, B); E.B = B;
        el("path", { d: polyDI(o.poly) }, el("clipPath", { id: u + "p" }, defs));
        const gb = el("filter", { id: u + "gb", ...reg }, defs); el("feGaussianBlur", { stdDeviation: fI(T.spill ?? geo.rAv * 1.4) }, gb);
        const glowOn = T.glow !== false && I.glow !== false;
        if (Array.isArray(T.walls) && T.walls.length && glowOn) {
          const wb = el("filter", { id: u + "wb", filterUnits: "userSpaceOnUse", x: -400, y: -400, width: 2720, height: 1880 }, defs); el("feGaussianBlur", { stdDeviation: fI(T.wallSpill ?? geo.rAv * 3.2) }, wb);
          el("path", { d: T.walls.map(polyDI).join(" ") }, el("clipPath", { id: u + "wc" }, defs));
          E.walls = el("path", { d: "", fill: T.wallColor || "#ffa046", opacity: 0, filter: `url(#${u}wb)` }, el("g", { "clip-path": `url(#${u}wc)`, style: "mix-blend-mode:screen" }, B));
        }
        E.glow = glowOn ? el("path", { d: "", fill: T.glowColor || "#ff8a2a", opacity: 0, filter: `url(#${u}gb)`, style: "mix-blend-mode:screen" }, B) : null;
        E.rim = el("path", { d: "", fill: T.rim || "#5c1a0a", opacity: 0.9 }, B);
        const CL = el("g", { "clip-path": `url(#${u}p)` }, B);
        E.char = o.burnt === false ? null : el("path", { d: "", fill: T.char || "#1b1411", opacity: 0.84 }, CL);
        E.bed = el("path", { d: "", fill: T.bed || "#c23a16", opacity: 0.92 }, CL);
        E.ash = el("path", { d: "", fill: "#ff8a2a", opacity: 0.85 }, CL); // glowing specks left in the char
        // keep the floor layer under the crowd seas it burns (a path_fire sheet is appended after them at mount)
        try {
          const par = g.parentNode, kids = par && par.children ? Array.prototype.slice.call(par.children) : [];
          if (T.under !== false && kids.length) {
            const me = kids.indexOf(g); let first = -1;
            for (const q of (S && S.objs) || []) if (q.o && q.o.type === "crowd_sea" && q.g && q.g.parentNode === par) { const i = kids.indexOf(q.g); if (i >= 0 && (first < 0 || i < first)) first = i; }
            if (first >= 0 && me > first) par.insertBefore(g, kids[first]);
          }
        } catch (e) { /* validator */ }
        // the flames + smoke + embers: sorted with the figures (over the burning bodies, under a near occluder)
        const zF = T.z ?? bb[3] + 1;
        const mkBand = (z) => { const bg = el("g", {}, null); if (S && S.objs) S.objs.push({ o: { type: "__fs_band", z, _stage: S }, g: bg, E: {}, sortable: true }); else g.appendChild(bg); return bg; };
        // flames: under the crowd seas by default (the bodies read on the fire bed, each dying one carries its own flame), `flames: "over"`
        // = sorted with the figures over them
        const FB = T.flames === "over" ? mkBand(zF) : el("g", {}, B); E.FB = FB;
        E.outer = el("path", { d: "", fill: T.outer || "#e4471c" }, FB);
        E.mid = el("path", { d: "", fill: T.mid || "#ff9628" }, FB);
        E.core = el("path", { d: "", fill: T.core || "#ffd84e" }, FB);
        E.hot = el("path", { d: "", fill: "#fff5cc", opacity: 0.9 }, FB);
        const smokeOn = T.smoke != null ? T.smoke !== false : I.smoke !== false, SM = typeof T.smoke === "object" && T.smoke ? T.smoke : {};
        const embOn = T.embers !== false;
        if (smokeOn || embOn) {
          const SB = mkBand(zF + 0.5); E.SB = SB; const sd = el("defs", {}, SB);
          if (smokeOn) {
            const sb = el("filter", { id: u + "sb", filterUnits: "userSpaceOnUse", x: fI(bb[0] - pad * 3), y: fI(bb[1] - pad * 3), width: fI(bb[2] - bb[0] + 6 * pad), height: fI(bb[3] - bb[1] + 6 * pad) }, sd);
            el("feGaussianBlur", { stdDeviation: fI(geo.rAv * 0.55) }, sb);
            const SG = el("g", { filter: `url(#${u}sb)` }, SB), n = SM.n ?? clamp(Math.round(geo.C.length / 9), 8, 34), rS = rng(hash(u + "sm"));
            E.smk = Array.from({ length: n }, (_, j) => ({ e: el("circle", { cx: 0, cy: 0, r: 0, fill: SM.color || "#3b3532", opacity: 0 }, SG), L: (SM.life ?? 3.4) * (0.75 + rS() * 0.5), ph: rS(), j }));
            E.SM = SM;
          }
          if (embOn) { E.embA = el("path", { d: "", fill: "#fff0b0" }, SB); E.embB = el("path", { d: "", fill: "#ff9a3a", opacity: 0.85 }, SB); E.nE = typeof T.embers === "number" ? T.embers : clamp(Math.round(geo.C.length / 3), 18, 110); }
        }
        return E;
      }

      function draw(E, o, t, on) {
        if (!E || !E.top45i) return FS0.draw(E, o, t, on);
        if (E.base) FS0.draw(E.base, bare(o), t, on);
        const I = o.ignite; if (!I || !E.C) return;
        const show = (v) => { const op = v ? 1 : 0; E.B.setAttribute("opacity", op); if (E.FB.parentNode !== E.B) E.FB.setAttribute("opacity", op); if (E.SB) E.SB.setAttribute("opacity", op); };
        const ia = I.at ?? 0;
        if (!on || !(t >= Math.min(ia, E.t0) - 0.05)) { show(false); return; }
        show(true);
        const T = E.T, low = T.low ?? Math.max(I.low ?? 0.45, 0.5), burn = T.burn ?? I.burn ?? 5, die = I.die ? 1 - smI((t - I.die[0]) / (I.die[1] ?? 2)) : 1;
        const lean = T.lean || [0, -0.3], wind = T.wind != null ? T.wind : [((I.wind ?? 40) / 160) * 0.5, 0], lx = lean[0] + (Array.isArray(wind) ? wind[0] : wind), ly = lean[1] + (Array.isArray(wind) ? wind[1] : 0);
        const fr = 7.5 * (T.flicker ?? 1);
        const grow = (a) => (a < 0 ? 0 : a < 0.25 ? smI(a / 0.25) * 1.3 : a < 1.0 ? 1.3 - 0.3 * smI((a - 0.25) / 0.75) : 1 - (1 - low) * smI((a - 1) / burn));
        let bed = "", ch = "", ash = "", gl = "", wl = "", rim = "", ou = "", mi = "", co = "", ho = "", sum = 0, nLit = 0;
        for (const c of E.C) {
          const a = t - c.ti; if (a < 0) continue;
          const k = grow(a) * die, fl = 0.92 + 0.16 * Math.sin(t * 6.3 + c.ph);
          if (E.char && a > 0.5) { const cr = c.r * 1.12 * smI((a - 0.5) / 1.4); if (cr > 0.6) ch += circI(c.x, c.y, cr); }
          if (a > 1.6 && (c.ph * 7) % 1 < 0.45 && Math.sin(t * 3.1 + c.ph2 * 4) > -0.2) ash += circI(c.x + Math.cos(c.ph2) * c.r * 0.5, c.y + Math.sin(c.ph2) * c.r * 0.4, Math.max(0.6, c.r * 0.07) * (0.3 + 0.7 * die));
          if (k <= 0.02) continue;
          nLit++; sum += k;
          const R = c.r * k * fl * c.w;
          bed += circI(c.x, c.y, c.r * 1.02 * Math.max(Math.min(k, 1), die * 0.7) * smI(a / 0.18));
          if (E.glow && (c.ph2 * 5) % 1 < 0.6) gl += circI(c.x, c.y, c.r * 2.3 * Math.min(1.2, k));
          if (R < 0.8) continue;
          if (E.walls) wl += circI(c.x, c.y, c.r * 2.6 * Math.min(1.2, k));
          rim += lobe(c.x, c.y, R * 1.25, c.n, c.ph, t, lx, ly, fr);
          ou += lobe(c.x, c.y, R, c.n, c.ph, t, lx, ly, fr);
          mi += lobe(c.x + lx * R * 0.12, c.y + ly * R * 0.12, R * 0.7, c.n, c.ph + 0.7, t * 1.1, lx, ly, fr * 1.15);
          co += lobe(c.x + lx * R * 0.2, c.y + ly * R * 0.2, R * 0.44, Math.max(5, c.n - 1), c.ph2, t * 1.25, lx * 0.6, ly * 0.6, fr * 1.3);
          if (a < 0.6 || k > 1.08) ho += circI(c.x + lx * R * 0.22, c.y + ly * R * 0.22, R * 0.24 * (a < 0.6 ? 1.3 - a : 1));
        }
        E.bed.setAttribute("d", bed); E.ash.setAttribute("d", ash); if (E.char) E.char.setAttribute("d", ch);
        E.rim.setAttribute("d", rim); E.outer.setAttribute("d", ou); E.mid.setAttribute("d", mi); E.core.setAttribute("d", co); E.hot.setAttribute("d", ho);
        const share = E.C.length ? Math.min(1, sum / E.C.length) : 0, flick = 0.88 + 0.12 * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 0.7);
        if (E.glow) { E.glow.setAttribute("d", gl); E.glow.setAttribute("opacity", fI((T.glowAlpha ?? 0.8) * flick * 10) / 10); }
        if (E.walls) { E.walls.setAttribute("d", wl); E.walls.setAttribute("opacity", Math.round((T.wallAlpha ?? 0.5) * flick * 1000) / 1000); }
        E45I.lastShare = share;
        // smoke puffs: born on burning cells, drift with the wind and outward (rising toward the lens), grow and thin out
        if (E.smk) {
          const SM = E.SM, wv = SM.wind || [Array.isArray(wind) ? wind[0] * 60 : wind * 60, -14], dens = SM.dens ?? 0.5, gr = SM.grow ?? 2.4;
          for (const P of E.smk) {
            const cyc = Math.floor((t + P.ph * P.L) / P.L), birth = cyc * P.L - P.ph * P.L, age = t - birth, uu = age / P.L;
            let c = null; for (let tr = 0; tr < 3 && !c; tr++) { const q = E.C[Math.floor(hzI(P.j * 31 + cyc * 7 + tr) * E.C.length) % E.C.length]; if (q && q.ti <= birth) c = q; }
            if (!c || birth < ia - 0.01) { P.e.setAttribute("opacity", 0); continue; }
            const dx = c.x - E.cx, dy = c.y - E.cy, dl = Math.hypot(dx, dy) || 1, out = age * E.rAv * 0.35;
            const x = c.x + wv[0] * age + (dx / dl) * out + Math.sin(age * 1.7 + P.j) * E.rAv * 0.3, y = c.y + wv[1] * age + (dy / dl) * out;
            const rr = E.rAv * (0.9 + gr * uu), op = dens * smI(uu / 0.15) * Math.pow(1 - uu, 1.6) * die;
            P.e.setAttribute("cx", fI(x)); P.e.setAttribute("cy", fI(y)); P.e.setAttribute("r", fI(rr)); P.e.setAttribute("opacity", Math.round(op * 1000) / 1000);
            P.e.setAttribute("fill", uu < 0.22 ? SM.under || "#5a3322" : SM.color || "#3b3532");
          }
        }
        // embers: sparks off the burning cells, spiralling up and out (growing as they rise toward the lens)
        if (E.embA) {
          let ea = "", eb = ""; const n = E.nE;
          for (let j = 0; j < n; j++) {
            const L = 1.3 + 1.1 * hzI("e" + j), ph = hzI("p" + j) * L, cyc = Math.floor((t + ph) / L), birth = cyc * L - ph, age = t - birth, uu = age / L;
            const c = E.C[Math.floor(hzI(j * 13 + cyc * 5) * E.C.length) % E.C.length]; if (!c || c.ti > birth || birth < ia) continue;
            const ka = grow(birth - c.ti) * die; if (ka < 0.25) continue;
            const dx = c.x - E.cx, dy = c.y - E.cy, dl = Math.hypot(dx, dy) || 1, sp = E.rAv * (0.6 + hzI("s" + j) * 0.9);
            const x = c.x + (dx / dl) * sp * age + Math.sin(age * 4 + j) * E.rAv * 0.35 + (Array.isArray(wind) ? wind[0] : wind) * 30 * age, y = c.y + (dy / dl) * sp * age - E.rAv * 0.9 * age + Math.cos(age * 3.3 + j) * E.rAv * 0.2;
            const rr = Math.max(0.7, E.rAv * 0.05) * (1 + 0.9 * uu) * (1 - uu * 0.4);
            if (Math.sin(t * 13 + j * 2.3) > 0.1 && uu < 0.7) ea += circI(x, y, rr); else eb += circI(x, y, rr * 0.85);
          }
          E.embA.setAttribute("d", ea); E.embB.setAttribute("d", eb);
        }
      }

      OBJ.fuel_sheet = { ...FS0, ignAt, make, draw, _e045i: true };
      E45I.topOf = topOf;
    }

    // ---------------------------------------------------------------- crowd_sea view "top": the dead in the fire tip over and stay down
    const GARM45I = ["#3b6fb6", "#c8572e", "#e58a7a", "#7a4a2e", "#2f7a46", "#e9e4d6", "#d9a43a", "#8a3d6e", "#2c3442", "#6aa3d8", "#b8322c", "#5d6b3a"];
    const CS0 = OBJ.crowd_sea;
    if (CS0 && !CS0._e045i) {
      function isTopSea(E, o, S) {
        if (E._top45i !== undefined) return E._top45i;
        const K = o.kill; let v = false;
        if (K && K.fire != null && K.top !== false) {
          if (o.view === "top" || K.top === true) v = true;
          else { const ids = Array.isArray(K.fire) ? K.fire : [K.fire]; for (const q of (S && S.objs) || []) if (q.o && q.o.type === "fuel_sheet" && ids.some((id) => q.o.id === id || String(q.o.id || "").startsWith(id + "#")) && topOf(q.o, S)) { v = true; break; } }
        }
        E._top45i = v; return v;
      }
      function layersOf(E) {
        if (E.f45i) return E.f45i;
        const par = E.G && E.G.parentNode; if (!par) return null;
        const G = el("g", {}, par), L = { G, gar: {}, legs: el("path", { fill: "none", stroke: INKI, "stroke-linecap": "round", "stroke-linejoin": "round" }, null) };
        G.appendChild(L.legs); // garments are made on demand (one path per colour), then arms, heads, soot, eyes on top
        L.garG = el("g", {}, G);
        L.arms = el("path", { fill: "none", stroke: INKI, "stroke-linecap": "round" }, G);
        L.head = el("path", { fill: "#fbfaf6", stroke: INKI }, G);
        L.zh = el("path", { fill: "#9fb08f", stroke: INKI }, G);
        L.soot = [0.18, 0.32, 0.45].map((op) => el("path", { fill: "#1d1714", opacity: op }, G));
        L.eyes = el("path", { fill: "none", stroke: INKI, "stroke-linecap": "round" }, G);
        L.fo = el("path", { fill: "#e4471c", opacity: 0.95 }, G); L.fm = el("path", { fill: "#ff9628" }, G); L.fc = el("path", { fill: "#ffd84e" }, G); // its own flame
        return (E.f45i = L);
      }
      function draw(E, o, t, on) {
        const S = o && o._stage;
        if (!E || !o || !o.kill || !isTopSea(E, o, S)) return CS0.draw(E, o, t, on);
        const L = layersOf(E);
        const all = E.all || E.P || [];
        const FT = on && E45.seaFireTimes ? E45.seaFireTimes(S, o) || new Map() : new Map();
        const dying = new Set(); if (on) for (const P of all) { const tI = FT.get(P); if (tI != null && t >= tI) dying.add(P); }
        // the living with the old draw (the fallen taken out for this frame, the kill handled here)
        let saved = null; const K = o.kill;
        if (dying.size) {
          if (E.L) { saved = E.L.map((Ly) => Ly.rows); E.L.forEach((Ly) => { Ly.rows = Ly.rows.map((r) => r.filter((P) => !dying.has(P))); }); }
          else if (E.P) { saved = E.P; E.P = E.P.filter((P) => !dying.has(P)); }
        }
        try { o.kill = undefined; CS0.draw(E, o, t, on); } finally {
          o.kill = K;
          if (saved) { if (E.L) E.L.forEach((Ly, i) => { Ly.rows = saved[i]; }); else E.P = saved; }
          for (const P of all) if (P.x0 != null) { P.x = P.x0; P.y = P.y0; }
        }
        if (!L) return;
        L.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const su = o.surge, GA = o.colors || GARM45I, D = o.dead;
        let legs = "", arms = "", head = "", zh = "", eyes = "", soot = ["", "", ""], sMax = 0, fo = "", fm = "", fc = ""; const gar = {}, flm = K.flame !== false;
        for (const P of dying) {
          const tI = FT.get(P), a = t - tI, s = P.sz || 30, hr = s * 0.11;
          let x = P.x0 ?? P.x, y = P.y0 ?? P.y;
          if (su && Array.isArray(su.to)) { // where the surge had carried it when the fire came
            const lag = (1 - (P.v ?? 0)) * 0.9 + (P.w ?? 0) * 0.3, uu = smooth(clamp((tI - su.at - lag) / (su.dur ?? 2.5), 0, 1)), dx = su.to[0] - x, dy = su.to[1] - y, Ld = Math.hypot(dx, dy) || 1, d = (su.dist ?? 60) * (s / 60) * uu;
            x += (dx / Ld) * d; y += (dy / Ld) * d * 0.5;
          }
          const side = P.side || (hzI((o.id || "sea") + (P.k ?? 0) + "sd") < 0.5 ? -1 : 1), thM = side * (72 + 26 * hzI((P.k ?? 0) + "th")) * Math.PI / 180;
          const hk = 1 - 0.2 * smI(a / 0.25), uf = clamp((a - 0.18) / 0.42, 0, 1), bo = a > 0.6 ? 0.07 * Math.sin((a - 0.6) * 18) * Math.exp(-(a - 0.6) * 6) : 0;
          const th = thM * (uf * uf + bo * (uf >= 1 ? 1 : 0)), ax = Math.sin(th), ay = -Math.cos(th), px = Math.cos(th), py = Math.sin(th);
          const Lb = s * 0.78 * hk, at = (f) => [x + ax * Lb * f, y + ay * Lb * f];
          const hip = at(0.42), nk = at(0.72), sh = at(0.68), hc = at(1 - hr / Math.max(1, Lb)), spr = s * (0.05 + 0.03 * uf);
          legs += `M${fI(x - px * spr)},${fI(y - py * spr)}L${fI(hip[0])},${fI(hip[1])}L${fI(x + px * spr)},${fI(y + py * spr)}M${fI(hip[0])},${fI(hip[1])}L${fI(nk[0])},${fI(nk[1])}`;
          const g0 = at(0.38), g1 = at(0.76), gw = s * 0.1, gq = `M${fI(g0[0] - px * gw)},${fI(g0[1] - py * gw)}L${fI(g0[0] + px * gw)},${fI(g0[1] + py * gw)}L${fI(g1[0] + px * gw * 0.9)},${fI(g1[1] + py * gw * 0.9)}L${fI(g1[0] - px * gw * 0.9)},${fI(g1[1] - py * gw * 0.9)}Z`;
          const gc = P.g != null ? (D ? mixI(GA[P.g % GA.length], "#4a4d45", 0.5) : GA[P.g % GA.length]) : "#4a4d45";
          gar[gc] = (gar[gc] || "") + gq;
          // arms: hanging (zombie reach, forward) → flung out as it lands
          const aL = s * 0.3, sp1 = lerp(0.35, 1.1 + 0.4 * hzI((P.k ?? 0) + "a1"), uf), sp2 = lerp(0.35, 0.8 + 0.6 * hzI((P.k ?? 0) + "a2"), uf);
          const dirA = (ang) => [Math.cos(th + Math.PI / 2 + ang) , Math.sin(th + Math.PI / 2 + ang)]; // along the body toward the feet = th + 90°
          const d1 = dirA(-sp1), d2 = dirA(sp2);
          arms += `M${fI(sh[0])},${fI(sh[1])}l${fI(d1[0] * aL)},${fI(d1[1] * aL)}M${fI(sh[0])},${fI(sh[1])}l${fI(d2[0] * aL)},${fI(d2[1] * aL)}`;
          const zombie = !!(D && (P.w ?? 0) < (D.share ?? 0.3));
          if (zombie) zh += circI(hc[0], hc[1], hr); else head += circI(hc[0], hc[1], hr);
          if (s >= 24) { const e = s * 0.032, el2 = s * 0.022; for (const sg of [-1, 1]) { const cx = hc[0] + px * e * sg + ax * hr * 0.15, cy = hc[1] + py * e * sg + ay * hr * 0.15; eyes += `M${fI(cx - px * el2 * 0.5)},${fI(cy - py * el2 * 0.5)}l${fI(px * el2)},${fI(py * el2)}`; } }
          const b = a < 0.5 ? -1 : a < 1.6 ? 0 : a < 3.2 ? 1 : 2; if (b >= 0) soot[b] += gq + circI(hc[0], hc[1], hr * 0.95);
          if (flm && a < 2.6) { // the body's own flame: catches at once, licks over the torso while it falls, sinks into the bed
            const kf = smI(a / 0.2) * (1 - smI((a - 1.3) / 1.3)), R = s * 0.3 * kf, c = at(0.55), ph = (P.k ?? 0) * 1.37;
            if (R > 0.8) { fo += lobe(c[0], c[1], R, 6, ph, t, 0, -0.35, 8); fm += lobe(c[0], c[1] - R * 0.08, R * 0.66, 6, ph + 0.7, t * 1.1, 0, -0.3, 9); fc += lobe(c[0], c[1] - R * 0.12, R * 0.36, 5, ph + 1.9, t * 1.2, 0, -0.2, 10); }
          }
          sMax = Math.max(sMax, s);
        }
        const lw = Math.max(0.55, sMax * 0.026), ow = Math.max(0.35, sMax * 0.015);
        L.legs.setAttribute("d", legs); L.legs.setAttribute("stroke-width", fI(lw * 10) / 10 || 1);
        L.arms.setAttribute("d", arms); L.arms.setAttribute("stroke-width", fI(lw * 8.5) / 10 || 1);
        for (const c in L.gar) if (!gar[c]) L.gar[c].setAttribute("d", "");
        for (const c in gar) { if (!L.gar[c]) L.gar[c] = el("path", { fill: c, stroke: INKI, "stroke-linejoin": "round" }, L.garG); L.gar[c].setAttribute("d", gar[c]); L.gar[c].setAttribute("stroke-width", fI(ow * 10) / 10 || 0.4); }
        L.head.setAttribute("d", head); L.zh.setAttribute("d", zh); L.head.setAttribute("stroke-width", fI(ow * 10) / 10 || 0.4); L.zh.setAttribute("stroke-width", fI(ow * 10) / 10 || 0.4);
        L.soot.forEach((p, i) => p.setAttribute("d", soot[i]));
        L.eyes.setAttribute("d", eyes); L.eyes.setAttribute("stroke-width", fI(ow * 10) / 10 || 0.4);
        L.fo.setAttribute("d", fo); L.fm.setAttribute("d", fm); L.fc.setAttribute("d", fc);
      }
      OBJ.crowd_sea = { ...CS0, draw, _e045i: true };
    }
  }
