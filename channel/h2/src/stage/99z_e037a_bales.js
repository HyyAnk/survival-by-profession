  // ================================================================ H2-E037 pass A · 2. THE BALE WALL + THE BALER (2026-11-29, no motion level) — guide/barricades.md "H2-E037 items"
  // The barricade kit has no pressed-cardboard bale (furniture kinds are household pieces): a new object.
  // OBJ bale_wall { id, from: [x, y], to: [x, y] (the FLOOR line under the wall's face, across the swing doors), rows? (2), bale?: { w? (m, 1.5),
  //   h? (1.1), d? (1.0) }, color? ("#b08657" pressed cardboard), wire? ("#a9b0b5" the steel bands), wired?: true | { at, dur? (3) } (the bands
  //   appear bale by bale — Sol wires them), gap?: { col (0 = the `from` end), row? (0), out?: m | [[t, m], …] (how far that bale is pulled
  //   out toward the camera: 0 = in the wall, ≈ 1.2 = clear of it — "one bale out = a gap one body wide"), side? (−1 toward the camera | 1
  //   away), gone?: t (dragged off: hidden from t) }, bow?: m | [[t, m], …] (the middle bows toward the camera — "the wall BOWS and holds"),
  //   hits?: [t, …] (each a shove from behind: a pulse through the wall + dust off the seams), break?: { at, dir? (−1 toward the camera),
  //   spread? (0.8 s from the middle out) } (the bales topple inward and lie on the floor: the dead pour through), burn?: { smoke?: t (smoke
  //   curls from the seams), at?: t (flames along the top, column by column), spread? (4 s), h? (px flame height) }, z? }
  //   Points: "gap" (the floor in the gap), "mid" (the floor at the wall's middle), "top" (the top edge's middle); gripPt = the gap bale's face
  //   at hand height (actor `grip: { obj: "<wall id>", hand: "both" }` + walk_back = hauling it out; push = heaving it back).
  //   Hands through the wall / pounding over the top: reuse `gap_arms` (guide/barricades.md) — shape "over" along the top line.
  // OBJ baler { id, x, y (the floor under its front middle), yaw?, color? ("#3f7a52" machine green), press?: [[t0, t1], …] (the platen
  //   pumps down / up behind the window), eject?: t (the door swings, a finished bale slides out onto the floor), bale? (the colour) }
  //   H2Stage.E037A.events → bale-drag-scrape, bale-thud, wire-twist, bale-wall-creak, bale-wall-collapse, fire-catch, baler-press, baler-eject.
  {
    const X = E37A, { f1, sm, kv, shade, UPM } = X;
    X.guard("bale_wall"); X.guard("baler");
    const BC = ["#b08657", "#a67c4c", "#bb9466", "#9f7748", "#b78c5c"];
    function wallFrame(S, o) {
      const A = o.from || [700, 800], B = o.to || [1300, 800], A3 = X.g3(S, A[0], A[1]), B3 = X.g3(S, B[0], B[1]);
      const yaw = Math.atan2(B3[2] - A3[2], B3[0] - A3[0]) / D2R, Lm = Math.hypot(B3[0] - A3[0], B3[2] - A3[2]) / UPM;
      const bw = (o.bale && o.bale.w) || 1.5, bh = (o.bale && o.bale.h) || 1.1, bd = (o.bale && o.bale.d) || 1.0, n = Math.max(1, Math.round(Lm / bw)), w = Lm / n;
      return { Fm: X.frame(S, A[0], A[1], yaw), Lm, n, w, bh, bd, rows: o.rows ?? 2, yaw };
    }
    // one bale's local transform at t: { dz (toward −z = the camera), drop, rot (deg about its bottom camera-side edge), hide }
    function baleState(o, G, c, r, t) {
      let dz = 0, rot = 0, drop = 0, hide = false;
      const n = G.n, u = (c + 0.5) / n, bow = kv(o.bow, t, 0);
      dz -= bow * Math.sin(Math.PI * u) * (r === 0 ? 0.75 : 1.15);
      for (const h of o.hits || []) { const a = t - h; if (a >= 0 && a < 0.5) dz -= 0.09 * Math.sin(Math.PI * u) * Math.exp(-a * 7) * Math.cos(a * 30) * (r ? 1.2 : 0.8); }
      const gp = o.gap; if (gp && gp.col === c && (gp.row ?? 0) === r) { dz += (gp.side ?? -1) * kv(gp.out, t, 0); if (gp.gone != null && t >= gp.gone) hide = true; }
      const bk = o.break; if (bk) {
        // the top row tips first and lands beyond the bottom row's fall (each lies on its face, its height now along the floor)
        const mid = (n - 1) / 2, t0 = bk.at + (Math.abs(c - mid) / Math.max(1, mid)) * (bk.spread ?? 0.8) * 0.6 + (r === 0 ? 0.18 : 0) + ((c * 7 + r * 3) % 5) * 0.03, a = t - t0;
        if (a > 0) { const D = 0.55, q = Math.min(1, a / D), e = q * q; rot = 90 * e; if (a > D) rot = 90 - 7 * Math.exp(-(a - D) * 10) * Math.abs(Math.sin((a - D) * 26)); if (r > 0) { drop = G.bh * r * e; dz -= (G.bh + 0.08) * r * e; } }
      }
      return { dz, rot, drop, hide, dir: (bk && bk.dir) || -1 };
    }
    function baleW(G, o, c, r, t) {
      const B = baleState(o, G, c, r, t), x0 = c * G.w + 0.02, x1 = (c + 1) * G.w - 0.02, y0 = r * G.bh, z0 = -G.bd / 2, z1 = G.bd / 2;
      const piv = [0, y0 - B.drop, B.dir < 0 ? z0 : z1], a = B.rot * D2R * (B.dir < 0 ? 1 : -1), ca = Math.cos(a), sa = Math.sin(a);
      const W = (p) => { let dy = p[1] - y0, dz = p[2] - piv[2]; const y = piv[1] + dy * ca + dz * sa, z = piv[2] - dy * sa + dz * ca + B.dz; return G.Fm.W([p[0], y, z]); };
      return { W, x0, x1, y0, y1: y0 + G.bh, z0, z1, B };
    }
    OBJ.bale_wall = {
      keys: X.keys("from", "to", "rows", "bale", "color", "wire", "wired", "gap", "bow", "hits", "break", "burn"),
      make(g, o, id) { const E = { G: el("g", {}, g) }; E.BG = el("g", {}, E.G); E.DG = el("g", {}, E.G); return E; },
      point(E, o, name, t, S) {
        S = S || o._stage; const G = wallFrame(S, o); t = t ?? 0;
        if (name === "gap" && o.gap) return G.Fm.P([(o.gap.col + 0.5) * G.w, 0, -G.bd / 2 - 0.3]);
        if (name === "top") return G.Fm.P([G.Lm / 2, G.rows * G.bh, 0]);
        return G.Fm.P([G.Lm / 2, 0, -G.bd / 2 - 0.3]);
      },
      gripPt(o, t, S) { S = S || o._stage; const G = wallFrame(S, o), c = o.gap ? o.gap.col : Math.floor(G.n / 2), r = o.gap ? o.gap.row ?? 0 : 0, b = baleW(G, o, c, r, t); return X.pj(S, b.W([(b.x0 + b.x1) / 2, Math.min(b.y0 + 0.95, b.y1 - 0.1), b.z0])); },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return;
        X.sortWith(S, o, E); E.G.setAttribute("opacity", on ? 1 : 0);
        const G = wallFrame(S, o), zf = Math.max(o.from[1], o.to[1]); X.hid(o, "_z", o.z ?? zf + 2);
        if (!on) return;
        const s0 = scaleAt(S.plate, zf, (o.from[0] + o.to[0]) / 2), sw = clamp(1.0 * s0, 0.9, 2.6), cmds = [], wireC = o.wire || "#a9b0b5";
        const wd = o.wired === true || o.wired == null ? null : o.wired;
        for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.n; c++) {
          const b = baleW(G, o, c, r, t); if (b.B.hide) continue;
          const col = o.color ? shade(o.color, ((c * 5 + r * 3) % 5 - 2) * 0.04) : BC[(c * 3 + r * 2) % BC.length];
          const F = X.box(S, cmds, b.W, [b.x0, b.y0, b.z0], [b.x1, b.y1, b.z1], { top: shade(col, 0.06), side: shade(col, -0.1), front: col }, sw, 0);
          const face = F.find((f) => f.name === "front" || f.name === "back"); if (!face) continue;
          const zf2 = face.name === "front" ? b.z0 - 0.005 : b.z1 + 0.005, zz = face.z - 0.02, r1 = rng(hash(`bale${o.id}${c}${r}`));
          // the pressed layers: crushed sheets in bands of three browns with wavy edges, a dark seam between them
          const NB = 11, wy = (k, j) => b.y0 + 0.02 + (k / NB) * (b.y1 - b.y0 - 0.04) + Math.sin(j * 1.9 + k * 2.3 + c * 1.1 + r) * 0.016;
          for (let k = 0; k < NB; k++) {
            const top = [], bot = []; for (let j = 0; j <= 6; j++) { const x = lerp(b.x0 + 0.01, b.x1 - 0.01, j / 6); bot.push([x, wy(k, j), zf2]); top.push([x, wy(k + 1, j), zf2]); }
            const tone = [0.07, -0.08, 0.0, -0.15, 0.12][(k + c * 2 + r) % 5], Q = [...bot, ...top.reverse()].map((p) => X.pj(S, b.W(p)));
            cmds.push({ d: X.polyD(Q), fill: shade(col, tone), stroke: null, sw: 0, z: zz - 0.002 });
            if (k) X.line3(S, cmds, b.W, bot, shade(col, -0.42), Math.max(0.5, 0.5 * sw), zz - face.z - 0.004);
          }
          // a few thin slivers of printed box caught in the layers (white, faded red, blue) — long and thin: sheet edges, never labels
          for (let k = 0; k < 4; k++) { const kk = 1 + Math.floor(r1() * (NB - 2)), px = lerp(b.x0 + 0.05, b.x1 - 0.45, r1()), pw = 0.18 + r1() * 0.25, py = wy(kk, 2) + 0.006, ph = 0.012 + r1() * 0.008, pc = ["#ddd6c6", "#b95a48", "#4f78a8", "#d8c08a"][(k + c) % 4];
            const Q = [[px, py, zf2], [px + pw, py + 0.004, zf2], [px + pw, py + ph, zf2], [px, py + ph, zf2]].map((p) => X.pj(S, b.W(p))); cmds.push({ d: X.polyD(Q), fill: pc, stroke: null, sw: 0, z: zz - 0.005 }); }
          // ragged flaps along the top front edge
          for (let k = 0; k < 4; k++) { const px = lerp(b.x0 + 0.08, b.x1 - 0.2, (k + r1() * 0.6) / 4), pw = 0.07 + r1() * 0.08, Q = [[px, b.y1 - 0.01, zf2], [px + pw * 0.4, b.y1 + 0.035 + r1() * 0.03, zf2], [px + pw, b.y1 - 0.01, zf2]].map((p) => X.pj(S, b.W(p))); cmds.push({ d: X.polyD(Q), fill: shade(col, 0.1), sw: 0.5 * sw, z: zz - 0.006 }); }
          // the steel bands: down the face and over the top
          const wOn = !wd ? 1 : sm((t - (wd.at + (c / G.n) * (wd.dur ?? 3))) / 0.4);
          if (wOn > 0) for (const bx of [0.18, 0.5, 0.82]) { const x = lerp(b.x0, b.x1, bx), yTop = b.y0 + (b.y1 - b.y0) * wOn; X.line3(S, cmds, b.W, [[x, b.y0, zf2], [x, yTop, zf2]], wireC, Math.max(0.9, 0.8 * sw), zz - face.z - 0.02); if (wOn >= 1) X.line3(S, cmds, b.W, [[x, b.y1 + 0.004, zf2], [x, b.y1 + 0.004, face.name === "front" ? b.z1 : b.z0]], wireC, Math.max(0.9, 0.8 * sw), -0.5); }
        }
        X.pool(E, E.BG, cmds);
        // dust off the seams on each hit, off the floor where the bales land
        const puffs = [];
        for (const h of o.hits || []) for (let c = 1; c < G.n; c += 2) { const p = G.Fm.P([c * G.w, G.rows * G.bh * (0.4 + ((c * 3) % 4) * 0.15), -G.bd / 2]); puffs.push({ t: h, x: p[0], y: p[1], r: 9 * s0, dur: 0.6, seed: c, color: "#c9b48e" }); }
        if (o.break) for (let c = 0; c < G.n; c++) { const p = G.Fm.P([(c + 0.5) * G.w, 0, -G.bd * 1.6]), mid = (G.n - 1) / 2; puffs.push({ t: o.break.at + 0.55 + (Math.abs(c - mid) / Math.max(1, mid)) * (o.break.spread ?? 0.8) * 0.6, x: p[0], y: p[1], r: 22 * s0, dur: 0.9, seed: c, color: "#c9b48e" }); }
        X.puffs(E, E.DG, puffs, t);
      },
    };
    // burning: smoke out of the seams, then fire along the top — the existing `smoke` / `fire` objects, added at mount (sorted with the wall)
    HOOKS.onMount("e037a_bales", {
      pre(S) {
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "bale_wall" || !o.burn || o._burn37) continue; X.hid(o, "_burn37", true);
          const G = wallFrame(S, o), B = o.burn, zf = Math.max(o.from[1], o.to[1]), s0 = scaleAt(S.plate, zf, (o.from[0] + o.to[0]) / 2);
          const add = (o2, front) => { o2._stage = S; const g = el("g", {}, front ? S.front : null); try { const E2 = OBJ[o2.type].make(g, o2, `${S.shot.id}bw${S.objs.length}`); S.objs.push({ o: o2, g, E: E2, sortable: !front }); } catch (e) { /* */ } };
          if (B.smoke != null) for (const u of [0.25, 0.55, 0.8]) { const p = G.Fm.P([G.Lm * u, G.rows * G.bh, 0]); add({ type: "smoke", x: p[0], y: p[1], w: 60 * s0, h: 420 * s0, n: 8, drift: 90 * s0, alpha: 0.55, at: B.smoke + u * 1.5, z: zf + 3 }); }
          if (B.at != null) { const nF = Math.max(2, Math.round(G.n * 0.75)); for (let k = 0; k < nF; k++) { const u = (k + 0.5) / nF, p = G.Fm.P([G.Lm * u, G.rows * G.bh, 0]), d = Math.abs(u - 0.4); add({ type: "fire", x: p[0], y: p[1] + 4 * s0, w: (G.w * UPM * 1.2) * s0, h: B.h ?? 120 * s0, grow: 1.6, at: B.at + d * (B.spread ?? 4), z: zf + 3 }); } }
        }
      },
    });
    // ---------------------------------------------------------------- the baler
    OBJ.baler = {
      keys: X.keys("x", "y", "yaw", "color", "press", "eject", "bale"),
      make(g, o, id) { const E = { G: el("g", {}, g) }; E.BG = el("g", {}, E.G); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; X.sortWith(S, o, E); X.hid(o, "_z", o.z ?? o.y); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const Fm = X.frame(S, o.x, o.y, o.yaw ?? 0), W = Fm.W, col = o.color || "#3f7a52", s0 = scaleAt(S.plate, o.y, o.x), sw = clamp(s0, 0.9, 2.4), cmds = [];
        let ph = 0; for (const [a, b] of o.press || []) if (t >= a && t < b) ph = 0.5 - 0.5 * Math.cos((t - a) * Math.PI * 2 / 3.2);
        const run = (o.press || []).some(([a, b]) => t >= a && t < b), jit = run ? 0.006 * Math.sin(t * 50) : 0;
        X.box(S, cmds, (p) => W([p[0] + jit, p[1], p[2]]), [-0.9, 0, -0.6], [0.9, 2.9, 0.6], { top: shade(col, 0.1), side: shade(col, -0.15), front: col }, sw, 0);
        X.box(S, cmds, W, [-0.35, 2.9, -0.2], [0.35, 3.5, 0.2], { top: "#55606a", side: "#3c444b", front: "#47515a" }, sw, 0); // the ram cylinder head
        // the chamber window (dark), the platen inside it (pumping), the cardboard under it
        const win = [[-0.7, 0.55, -0.61], [0.7, 0.55, -0.61], [0.7, 2.2, -0.61], [-0.7, 2.2, -0.61]].map((p) => X.pj(S, W(p))); cmds.push({ d: X.polyD(win), fill: "#1d2226", sw, z: -1e3 });
        const py = 2.15 - 0.9 * ph, pl = [[-0.66, py, -0.62], [0.66, py, -0.62], [0.66, py - 0.16, -0.62], [-0.66, py - 0.16, -0.62]].map((p) => X.pj(S, W(p))); cmds.push({ d: X.polyD(pl), fill: "#8d969d", sw: sw * 0.8, z: -1e3 - 1 });
        const fill = [[-0.66, 0.58, -0.62], [0.66, 0.58, -0.62], [0.66, Math.min(py - 0.17, 1.25), -0.62], [-0.66, Math.min(py - 0.17, 1.35), -0.62]].map((p) => X.pj(S, W(p))); cmds.push({ d: X.polyD(fill), fill: o.bale || "#b08657", sw: sw * 0.6, z: -1e3 - 0.5 });
        // the chamber gate's steel bars over the window, its frame and handle; the control box on the side
        for (let k = 1; k < 7; k++) { const x = -0.7 + (1.4 * k) / 7; X.line3(S, cmds, W, [[x, 0.55, -0.625], [x, 2.2, -0.625]], "#9aa3aa", Math.max(1, 1.6 * s0), -5000); }
        X.line3(S, cmds, W, [[-0.74, 0.5, -0.63], [0.74, 0.5, -0.63], [0.74, 2.25, -0.63], [-0.74, 2.25, -0.63], [-0.74, 0.5, -0.63]], shade(col, -0.35), Math.max(1.4, 2.4 * s0), -5001);
        X.line3(S, cmds, W, [[0.62, 1.2, -0.66], [0.62, 1.55, -0.66]], "#202326", Math.max(2, 3.4 * s0), -5002);
        X.box(S, cmds, W, [0.92, 1.2, -0.45], [1.08, 1.75, -0.05], { top: "#4a525a", side: "#3a4148", front: "#434b52" }, sw * 0.8, 0);
        // the warning lamp
        const lp = X.pj(S, W([0.75, 2.75, -0.61])); cmds.push({ d: `M${f1(lp[0] - 4 * s0)},${f1(lp[1])} a${f1(4 * s0)},${f1(4 * s0)} 0 1,0 ${f1(8 * s0)},0 a${f1(4 * s0)},${f1(4 * s0)} 0 1,0 ${f1(-8 * s0)},0`, fill: run && Math.sin(t * 8) > 0 ? "#ffb43a" : "#6a4a1c", sw: sw * 0.6, z: -1e3 - 2 });
        // the finished bale sliding out
        if (o.eject != null && t >= o.eject) { const e = sm((t - o.eject) / 1.2), bz = -0.6 - 1.15 * e; X.box(S, cmds, W, [-0.72, 0, bz - 1.0], [0.72, 1.05, bz], { top: shade(o.bale || "#b08657", 0.06), side: shade(o.bale || "#b08657", -0.1), front: o.bale || "#b08657" }, sw, -0.4); }
        X.pool(E, E.BG, cmds);
      },
    };
    X.baleEvents = (S) => {
      const ev = [];
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (o.type === "bale_wall") {
          if (o.gap && Array.isArray(o.gap.out)) for (let i = 1; i < o.gap.out.length; i++) { const a = o.gap.out[i - 1], b = o.gap.out[i]; if (Math.abs(b[1] - a[1]) > 0.2) ev.push({ T: a[0], g: "bale-drag-scrape", why: b[1] > a[1] ? "a bale hauled out of the wall" : "the bale heaved back in", dur: +(b[0] - a[0]).toFixed(2), x: o.from[0] }, { T: b[0], g: "bale-thud", why: "the bale settles", x: o.from[0] }); }
          if (o.wired && o.wired !== true) ev.push({ T: o.wired.at, g: "wire-twist", why: "the bales wired together", dur: o.wired.dur ?? 3 });
          for (const h of o.hits || []) ev.push({ T: h, g: "bale-wall-creak", why: "the wall bows under a shove", x: o.from[0] });
          if (o.break) ev.push({ T: o.break.at, g: "bale-wall-collapse", why: "the bale wall goes", x: o.from[0] });
          if (o.burn && o.burn.at != null) ev.push({ T: o.burn.at, g: "fire-catch", why: "the bales catch", x: o.from[0] });
        }
        if (o.type === "baler") { for (const [a, b] of o.press || []) ev.push({ T: a, g: "baler-press", why: "the baler presses", dur: +(b - a).toFixed(2), x: o.x }); if (o.eject != null) ev.push({ T: o.eject, g: "baler-eject", why: "a bale slides out", x: o.x }); }
      }
      return ev;
    };
  }
