  // ================================================================ H2-E037 ENGINE PASS C · 2. THE BALE WALL: A GAP THAT READS, A HEAP, FIRE ON THE FALLEN (2026-11-29)
  // Guide: pipeline/h2/guide/barricades.md "H2-E037 pass C". No motion level: every change is behind a new key, except the fire placement after
  // a break (a fix: the flames floated where the standing wall had been).
  // OBJ bale_wall (pass A) gains:
  //   gap.dir?: "out" (default, as before: the bale slides straight toward the camera) | "left" | "right" (out by the bale's depth, then
  //     sideways along the wall toward the `from` end (left) / the `to` end (right) — in front of its neighbour, so the hole shows from a camera
  //     in front of the wall) | "tip" (out 0.25 m, then it tips toward the camera onto its face, its top coming down: the hole opens above it).
  //     `out` keeps its meaning = metres travelled: "left" / "right" need ≈ depth + width (2.4 for a 1.3 m bale), "tip" 1.2 = flat on the floor.
  //   break.heap?: true — the toppled wall lands as a heap / scatter: each bale its own throw, turn and lean (a few stay standing or rest
  //     half-tipped, top-row bales land ON the fallen ones or roll beyond them), never one low row.
  //   burn after a break (break.at ≤ burn.smoke / burn.at): the smoke and the flames sit ON the fallen bales (on the floor), not in the air
  //     where the standing wall was.
  //   gripPt / "gap" point follow the new moves (hands on the hauled bale's end face for left / right, on its top edge for tip).
  // Actor step { t, haul_bale: { wall: "<bale_wall id>", stand?: m (0.55: feet from the face), gait? } } — the hauler takes the gap bale in
  //   both hands over its `gap.out` keys (from t, or the first key after t) and walks back with it (heaving it back in: walks forward), feet
  //   kept `stand` metres off the face it holds; lets go at the last key.
  {
    const X = typeof E37A !== "undefined" ? E37A : null, BW = OBJ.bale_wall;
    if (X && BW) {
      const { f1, sm, kv, shade, UPM } = X;
      const BC = ["#b08657", "#a67c4c", "#bb9466", "#9f7748", "#b78c5c"];
      function wallFrame(S, o) {
        const A = o.from || [700, 800], B = o.to || [1300, 800], A3 = X.g3(S, A[0], A[1]), B3 = X.g3(S, B[0], B[1]);
        const yaw = Math.atan2(B3[2] - A3[2], B3[0] - A3[0]) / D2R, Lm = Math.hypot(B3[0] - A3[0], B3[2] - A3[2]) / UPM;
        const bw = (o.bale && o.bale.w) || 1.5, bh = (o.bale && o.bale.h) || 1.1, bd = (o.bale && o.bale.d) || 1.0, n = Math.max(1, Math.round(Lm / bw)), w = Lm / n;
        return { Fm: X.frame(S, A[0], A[1], yaw), Lm, n, w, bh, bd, rows: o.rows ?? 2, yaw };
      }
      // the heap: each bale's own landing (seeded by the wall id + its cell)
      function heapOf(o, G, c, r) {
        const R = rng(hash(`heap37${o.id}|${c}|${r}`)), k = R(), k2 = R(), k3 = R(), k4 = R();
        const yaw = (k2 - 0.5) * (r ? 60 : 36), dx = (k3 - 0.5) * (r ? 0.9 : 0.45);
        if (r === 0) {
          if (k < 0.16) return { rot: 5 + 4 * k3, yaw: yaw * 0.2, dx: 0, dz: 0, perch: 0 }; // stays up, leaning
          if (k < 0.42) return { rot: 52 + 22 * k4, yaw, dx, dz: -0.05 - 0.2 * k4, perch: 0 }; // half tipped, propped on the fallen
          return { rot: 90, yaw, dx, dz: -0.1 - 0.35 * k4, perch: 0 };
        }
        if (k < 0.5) return { rot: 78 + 18 * k4, yaw, dx: dx * 0.6, dz: 0, perch: 1 }; // lands on the fallen bales
        return { rot: 90, yaw, dx, dz: -0.3 - 0.7 * k4, perch: 0 }; // rolls beyond them
      }
      // one bale's local transform at t (pass A's, + gap.dir and break.heap)
      function baleState(o, G, c, r, t) {
        let dz = 0, rot = 0, drop = 0, hide = false, dx = 0, yaw = 0, tipDir = 0;
        const n = G.n, u = (c + 0.5) / n, bow = kv(o.bow, t, 0);
        dz -= bow * Math.sin(Math.PI * u) * (r === 0 ? 0.75 : 1.15);
        for (const h of o.hits || []) { const a = t - h; if (a >= 0 && a < 0.5) dz -= 0.09 * Math.sin(Math.PI * u) * Math.exp(-a * 7) * Math.cos(a * 30) * (r ? 1.2 : 0.8); }
        const gp = o.gap;
        if (gp && gp.col === c && (gp.row ?? 0) === r) {
          const m = kv(gp.out, t, 0), dir = gp.dir || "out", sd = gp.side ?? -1;
          if (dir === "left" || dir === "right") { const clear = G.bd + 0.1, a = Math.min(m, clear); dz += sd * a; dx += (dir === "left" ? -1 : 1) * Math.max(0, m - clear); }
          else if (dir === "tip") { const a = Math.min(m, 0.25); dz += sd * a; const q = clamp((m - 0.25) / 0.95, 0, 1); rot = 90 * q * q; tipDir = sd; if (r > 0) { drop = G.bh * r * q; dz -= (G.bh + 0.08) * r * q; } }
          else dz += sd * m;
          if (gp.gone != null && t >= gp.gone) hide = true;
        }
        const bk = o.break;
        if (bk) {
          const mid = (n - 1) / 2, t0 = bk.at + (Math.abs(c - mid) / Math.max(1, mid)) * (bk.spread ?? 0.8) * 0.6 + (r === 0 ? 0.18 : 0) + ((c * 7 + r * 3) % 5) * 0.03, a = t - t0;
          if (!bk.heap) {
            if (a > 0) { const D = 0.55, q = Math.min(1, a / D), e = q * q; rot = 90 * e; if (a > D) rot = 90 - 7 * Math.exp(-(a - D) * 10) * Math.abs(Math.sin((a - D) * 26)); if (r > 0) { drop = G.bh * r * e; dz -= (G.bh + 0.08) * r * e; } }
          } else if (a > 0) {
            const H = heapOf(o, G, c, r), D = 0.5 + 0.25 * (H.rot / 90) + (r ? 0.12 : 0), q = Math.min(1, a / D), e = q * q, land = a > D ? 1 - 0.08 * Math.exp(-(a - D) * 9) * Math.abs(Math.sin((a - D) * 24)) : 1;
            rot = H.rot * e * land; yaw += H.yaw * sm(q); dx += H.dx * sm(q); dz += H.dz * sm(q);
            if (r > 0) { const yl = H.perch ? G.bd * 0.92 : 0; drop = (G.bh * r - yl) * e; dz -= (H.perch ? G.bh * 0.45 : G.bh + 0.08) * r * e; }
          }
        }
        return { dz, rot, drop, hide, dir: tipDir || (bk && bk.dir) || -1, dx, yaw };
      }
      function baleW(G, o, c, r, t) {
        const B = baleState(o, G, c, r, t), x0 = c * G.w + 0.02, x1 = (c + 1) * G.w - 0.02, y0 = r * G.bh, z0 = -G.bd / 2, z1 = G.bd / 2;
        const piv = [0, y0 - B.drop, B.dir < 0 ? z0 : z1], a = B.rot * D2R * (B.dir < 0 ? 1 : -1), ca = Math.cos(a), sa = Math.sin(a);
        const cx = (x0 + x1) / 2, ya = (B.yaw || 0) * D2R, cy = Math.cos(ya), sy = Math.sin(ya), czc = piv[2] + (B.dir < 0 ? -1 : 1) * (G.bh / 2) * Math.abs(sa) + B.dz;
        const W = (p) => {
          const dy = p[1] - y0, dz = p[2] - piv[2]; let y = piv[1] + dy * ca + dz * sa, z = piv[2] - dy * sa + dz * ca + B.dz, x = p[0] + B.dx;
          if (ya) { const lx = x - cx - B.dx, lz = z - czc; x = cx + B.dx + lx * cy - lz * sy; z = czc + lx * sy + lz * cy; }
          return G.Fm.W([x, y, z]);
        };
        return { W, x0, x1, y0, y1: y0 + G.bh, z0, z1, B };
      }
      // the face the hauler holds: the camera face (out / tip) or the end face (left / right)
      function haulFace(o, G, b) {
        const d = (o.gap && o.gap.dir) || "out";
        if (d === "left") return { x: b.x0 - 0.02, z: 0, end: -1 };
        if (d === "right") return { x: b.x1 + 0.02, z: 0, end: 1 };
        return { x: (b.x0 + b.x1) / 2, z: b.z0, end: 0 };
      }
      // left / right: the straight pull first (hands on the camera face), then the slide (hands on the end face)
      const sideOn = (o, G, t) => kv(o.gap.out, t, 0) > G.bd + 0.1 - 1e-3;
      BW.point = function (E, o, name, t, S) {
        S = S || o._stage; const G = wallFrame(S, o); t = t ?? 0;
        if (name === "gap" && o.gap) return G.Fm.P([(o.gap.col + 0.5) * G.w, 0, -G.bd / 2 - 0.3]);
        if (name === "top") return G.Fm.P([G.Lm / 2, G.rows * G.bh, 0]);
        return G.Fm.P([G.Lm / 2, 0, -G.bd / 2 - 0.3]);
      };
      BW.gripPt = function (o, t, S) {
        S = S || o._stage; const G = wallFrame(S, o), c = o.gap ? o.gap.col : Math.floor(G.n / 2), r = o.gap ? o.gap.row ?? 0 : 0, b = baleW(G, o, c, r, t), d = (o.gap && o.gap.dir) || "out";
        if ((d === "left" || d === "right") && sideOn(o, G, t)) { const h = haulFace(o, G, b); return X.pj(S, b.W([h.x, Math.min(b.y0 + 0.95, b.y1 - 0.1), 0])); }
        if (d === "tip") return X.pj(S, b.W([(b.x0 + b.x1) / 2, b.y1 - 0.05, b.z0]));
        return X.pj(S, b.W([(b.x0 + b.x1) / 2, Math.min(b.y0 + 0.95, b.y1 - 0.1), b.z0]));
      };
      BW.draw = function (E, o, t, on, S) {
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
          const NB = 11, wy = (k, j) => b.y0 + 0.02 + (k / NB) * (b.y1 - b.y0 - 0.04) + Math.sin(j * 1.9 + k * 2.3 + c * 1.1 + r) * 0.016;
          for (let k = 0; k < NB; k++) {
            const top = [], bot = []; for (let j = 0; j <= 6; j++) { const x = lerp(b.x0 + 0.01, b.x1 - 0.01, j / 6); bot.push([x, wy(k, j), zf2]); top.push([x, wy(k + 1, j), zf2]); }
            const tone = [0.07, -0.08, 0.0, -0.15, 0.12][(k + c * 2 + r) % 5], Q = [...bot, ...top.reverse()].map((p) => X.pj(S, b.W(p)));
            cmds.push({ d: X.polyD(Q), fill: shade(col, tone), stroke: null, sw: 0, z: zz - 0.002 });
            if (k) X.line3(S, cmds, b.W, bot, shade(col, -0.42), Math.max(0.5, 0.5 * sw), zz - face.z - 0.004);
          }
          for (let k = 0; k < 4; k++) { const kk = 1 + Math.floor(r1() * (NB - 2)), px = lerp(b.x0 + 0.05, b.x1 - 0.45, r1()), pw = 0.18 + r1() * 0.25, py = wy(kk, 2) + 0.006, ph = 0.012 + r1() * 0.008, pc = ["#ddd6c6", "#b95a48", "#4f78a8", "#d8c08a"][(k + c) % 4];
            const Q = [[px, py, zf2], [px + pw, py + 0.004, zf2], [px + pw, py + ph, zf2], [px, py + ph, zf2]].map((p) => X.pj(S, b.W(p))); cmds.push({ d: X.polyD(Q), fill: pc, stroke: null, sw: 0, z: zz - 0.005 }); }
          for (let k = 0; k < 4; k++) { const px = lerp(b.x0 + 0.08, b.x1 - 0.2, (k + r1() * 0.6) / 4), pw = 0.07 + r1() * 0.08, Q = [[px, b.y1 - 0.01, zf2], [px + pw * 0.4, b.y1 + 0.035 + r1() * 0.03, zf2], [px + pw, b.y1 - 0.01, zf2]].map((p) => X.pj(S, b.W(p))); cmds.push({ d: X.polyD(Q), fill: shade(col, 0.1), sw: 0.5 * sw, z: zz - 0.006 }); }
          const wOn = !wd ? 1 : sm((t - (wd.at + (c / G.n) * (wd.dur ?? 3))) / 0.4);
          if (wOn > 0) for (const bx of [0.18, 0.5, 0.82]) { const x = lerp(b.x0, b.x1, bx), yTop = b.y0 + (b.y1 - b.y0) * wOn; X.line3(S, cmds, b.W, [[x, b.y0, zf2], [x, yTop, zf2]], wireC, Math.max(0.9, 0.8 * sw), zz - face.z - 0.02); if (wOn >= 1) X.line3(S, cmds, b.W, [[x, b.y1 + 0.004, zf2], [x, b.y1 + 0.004, face.name === "front" ? b.z1 : b.z0]], wireC, Math.max(0.9, 0.8 * sw), -0.5); }
        }
        X.pool(E, E.BG, cmds);
        const puffs = [];
        for (const h of o.hits || []) for (let c = 1; c < G.n; c += 2) { const p = G.Fm.P([c * G.w, G.rows * G.bh * (0.4 + ((c * 3) % 4) * 0.15), -G.bd / 2]); puffs.push({ t: h, x: p[0], y: p[1], r: 9 * s0, dur: 0.6, seed: c, color: "#c9b48e" }); }
        if (o.break) for (let c = 0; c < G.n; c++) { const p = G.Fm.P([(c + 0.5) * G.w, 0, -G.bd * 1.6]), mid = (G.n - 1) / 2; puffs.push({ t: o.break.at + 0.55 + (Math.abs(c - mid) / Math.max(1, mid)) * (o.break.spread ?? 0.8) * 0.6, x: p[0], y: p[1], r: 22 * s0, dur: 0.9, seed: c, color: "#c9b48e" }); }
        if (o.gap && o.gap.dir === "tip" && Array.isArray(o.gap.out)) { const k = o.gap.out.find((q, i) => i && q[1] >= 1.1 && o.gap.out[i - 1][1] < 1.1); if (k) { const b = baleW(G, o, o.gap.col, o.gap.row ?? 0, k[0] + 0.01), p = X.pj(S, b.W([(b.x0 + b.x1) / 2, 0, b.z0 - G.bh])); puffs.push({ t: k[0], x: p[0], y: p[1], r: 20 * s0, dur: 0.8, seed: 3, color: "#c9b48e" }); } }
        X.puffs(E, E.DG, puffs, t);
      };
      // the fallen bales' top faces (screen points) once the heap has settled — the fire / smoke sit there
      function fallenTops(S, o, G) {
        const tEnd = o.break.at + (o.break.spread ?? 0.8) + 2.5, out = [];
        for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.n; c++) {
          const b = baleW(G, o, c, r, tEnd); if (b.B.hide) continue;
          const F = [[(b.x0 + b.x1) / 2, b.y1, 0], [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.z0], [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.z1]].map((p) => b.W(p));
          const top = F.reduce((m, p) => (p[1] < m[1] ? p : m)), floorFront = b.W([(b.x0 + b.x1) / 2, b.y0, b.z0]), base = b.W([(b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2]);
          out.push({ c, r, P: X.pj(S, top), zf: Math.max(X.pj(S, floorFront)[1], X.pj(S, base)[1]), h: -top[1] });
        }
        return out;
      }
      // runs before pass A's e037a_bales pre hook (registered later): a wall that broke before it burns gets its smoke / fire on the heap
      HOOKS.onMount("e037c_bales", {
        pre(S) {
          for (const ob of S.objs.slice()) {
            const o = ob.o; if (o.type !== "bale_wall" || !o.burn || !o.break || o._burn37) continue;
            const B = o.burn, first = Math.min(B.smoke ?? 1e9, B.at ?? 1e9); if (!(o.break.at <= first)) continue;
            X.hid(o, "_burn37", true);
            const G = wallFrame(S, o), zf = Math.max(o.from[1], o.to[1]), s0 = scaleAt(S.plate, zf, (o.from[0] + o.to[0]) / 2), tops = fallenTops(S, o, G);
            if (!tops.length) continue;
            const pick = (u) => tops.slice().sort((a, b) => Math.abs((a.c + 0.5) / G.n - u) - Math.abs((b.c + 0.5) / G.n - u) || a.P[1] - b.P[1])[0];
            const add = (o2, front) => { o2._stage = S; const g = el("g", {}, front ? S.front : null); try { const E2 = OBJ[o2.type].make(g, o2, `${S.shot.id}bw${S.objs.length}`); S.objs.push({ o: o2, g, E: E2, sortable: !front }); } catch (e) { /* */ } };
            if (B.smoke != null) for (const u of [0.25, 0.55, 0.8]) { const T = pick(u); add({ type: "smoke", x: T.P[0], y: T.P[1], w: 60 * s0, h: 420 * s0, n: 8, drift: 90 * s0, alpha: 0.55, at: B.smoke + u * 1.5, z: T.zf + 3 }); }
            if (B.at != null) { const nF = Math.max(2, Math.round(G.n * 0.75)); for (let k = 0; k < nF; k++) { const u = (k + 0.5) / nF, T = pick(u), d = Math.abs(u - 0.4); add({ type: "fire", x: T.P[0], y: T.P[1] + 4 * s0, w: (G.w * UPM * 1.2) * s0, h: B.h ?? 120 * s0, grow: 1.6, at: B.at + d * (B.spread ?? 4), z: T.zf + 3 }); } }
          }
        },
      });
      // ---------------------------------------------------------------- the hauler: step haul_bale
      HOOKS.onMount("e037c_haul", {
        pre(S) {
          if (S._hb37) return;
          const has = (S.list || []).some((A) => (A.do || []).some((q) => q && q.haul_bale)); if (!has) return; S._hb37 = true;
          for (const A of S.list) {
            if (!(A.do || []).some((q) => q && q.haul_bale)) continue;
            const add = [];
            A.do = A.do.map((q) => (q && typeof q === "object" ? Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)) : q));
            for (const q of A.do) {
              if (!q || !q.haul_bale || q._hb37) continue; X.hid(q, "_hb37", true);
              const H = q.haul_bale, ob = S.objs.find((x) => x.o.id === H.wall && x.o.type === "bale_wall"), o = ob && ob.o;
              if (!o || !o.gap) { (S._bk37warn ||= []).push(`${A.key}: haul_bale — no bale_wall "${H.wall}" with a gap`); continue; }
              const K = Array.isArray(o.gap.out) ? o.gap.out : [[q.t ?? 0, o.gap.out || 0]], t0 = Math.max(q.t ?? 0, K[0][0]), t1 = Math.max(t0 + 0.3, K[K.length - 1][0]);
              const G = wallFrame(S, o), st = H.stand ?? 0.55;
              const footAt = (t) => { // on the floor, off the held face (a tipping bale: off where its top edge comes down)
                const b = baleW(G, o, o.gap.col, o.gap.row ?? 0, t), B = b.B, cx = (b.x0 + b.x1) / 2, d = o.gap.dir || "out";
                if ((d === "left" || d === "right") && sideOn(o, G, t)) { const e = d === "left" ? -1 : 1; return G.Fm.P([cx + B.dx + e * ((b.x1 - b.x0) / 2 + st), 0, B.dz]); }
                const reach = d === "tip" ? G.bh * Math.sin(B.rot * D2R) : 0; return G.Fm.P([cx + B.dx, 0, b.z0 + B.dz - st - reach]);
              };
              const p0 = footAt(t0), gp0 = BW.gripPt(o, t0, S), face0 = Math.sign(gp0[0] - p0[0]) || A.face || 1;
              let here = null; try { const st0 = actorState(A, Math.max(0, t0 - 0.5), S.plate); if (Number.isFinite(st0.x)) here = st0; } catch (e) { /* */ }
              const dA = here ? Math.hypot(p0[0] - here.x, p0[1] - here.y) : 0, durA = here ? Math.max(0.35, dA / Math.max(95, 85 * (here.sNow || 1))) : 0.4;
              if (dA > 3) add.push({ t: +Math.max(0, t0 - durA - 0.05).toFixed(3), go: { to: [p0[0], p0[1]], dur: +durA.toFixed(3), gait: "walk" } });
              add.push({ t: t0 - 0.05, face: face0 }, { t: t0, grip: { obj: o.id, hand: "both" } });
              const T = []; for (let k = 0; k <= Math.max(1, Math.round((t1 - t0) / 0.5)); k++) T.push(t0 + (k * (t1 - t0)) / Math.max(1, Math.round((t1 - t0) / 0.5)));
              if (o.gap.dir === "left" || o.gap.dir === "right") { for (let k = 1; k < 40; k++) { const ta = t0 + (k / 40) * (t1 - t0); if (sideOn(o, G, ta)) { T.push(ta - 0.05, ta + 0.3); break; } } T.sort((a, b) => a - b); }
              let prev = p0;
              for (let i = 1; i < T.length; i++) {
                const ta = T[i - 1], tb = T[i]; if (tb - ta < 0.05) continue;
                const p = footAt(tb), d = Math.hypot(p[0] - prev[0], p[1] - prev[1]), g = BW.gripPt(o, tb, S), face = Math.sign(g[0] - p[0]) || face0;
                if (d > 2) { const away = (p[0] - prev[0]) * face < 0 || (Math.abs(p[0] - prev[0]) < 0.3 * d && p[1] > prev[1]); add.push({ t: +ta.toFixed(3), go: { to: [p[0], p[1]], dur: +(tb - ta).toFixed(3), gait: H.gait || (away ? "walk_back" : "walk"), face } }); }
                prev = p;
              }
              add.push({ t: t1 + 0.12, grip: null }, { t: t1 + 0.15, pose: "stand", blend: 0.3 });
            }
            for (const s of add) X.hid(s, "_hb37", true);
            A.do = A.do.concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          }
        },
      });
    }
  }
  // ---- H2-E037 engine pass C · 2. bales END
