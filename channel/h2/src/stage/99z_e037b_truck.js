  // ================================================================ H2-E037 ENGINE PASS B · 2. THE LINE TRUCK (stage, 2026-11-29)
  // Guide: pipeline/h2/guide/vehicles.md "H2-E037 pass B: the line truck". A new 3-D vehicle kind (the motion-24 kit; a line_truck written
  // without `mesh` gets mesh: true), so it turns, drives a `path` / `moves`, rolls and pitches like the other 3-D kinds. Opt-in by its name.
  // { type: "vehicle", kind: "line_truck", id, x, y | moves | path, s?, face?, yaw?, color? ("#eceee9" white body), boomColor? ("#e7b923"),
  //   bucketColor? ("#e7b923"), run?, lights?, beacon? (amber roof beacon flashing: [[t0, t1]]),
  //   boom?: { slew?: deg | [[t, deg]] (0 = stowed over the tail, 90 = out to the right side, −90 = left, 180 = over the cab), elev?: deg |
  //     keys (−3 stowed on its rest; 70 = up), ext?: 0..1 | keys (the upper section telescoping out: +4 m) } — the bucket stays level,
  //   rattle?: [[t0, t1]] (the boom rattles and the bucket shakes: a thrashing dead lineman), swing? (true: the bucket lags a little on a slew),
  //   lanyard?: true (a harness strap from the boom tip into the bucket: someone strapped in),
  //   bonnet?: 0..1 | keys | { at, dur? (0.8), close? } (the bonnet lifts at its front, hinged at the windscreen: the engine shows),
  //   bins?: 0..1 | keys | { at, dur?, close?, side?: "left" | "right" | "both" } (the side tool compartments' doors swing up, tools inside),
  //   outriggers?: 0..1 | keys (the two rear stabiliser legs come down to the road),
  //   start?: t | { at, cough? (1.1 s) } (the starter cranks, the engine coughs twice — black puffs + jolts — and catches: it runs from then
  //     on unless `run` is written), dead?: true (a flat battery: no lamps, no run) }
  // Seats (actor `ride`, `seat`): driver / passenger (cab) · bucket / bucket2 (standing in the bucket, cut at its rim, riding the boom;
  //   default pose stand — `bucket_ctrl` = hands on the controls) · bed (standing on the body deck). Boarding: `board { vehicle, entry:
  //   "bucket" }` (from behind the tail, stowed bucket), `entry: "front"` (the cab door).
  // H2Stage.E037B.truck: { bucketPt(S, id, t) (the bucket floor centre on screen), tipPt, boom(o, t) }.
  {
    if (V24 && V24.kit && !V24.KIND.line_truck) {
      const K3 = V24.kit, { v3, MV, TT2, TPt, Tl, Tpiv, RYl, RZl, RXl, PJ, loft, box, ring8, N8, cylY, shift, onBand, quadOn, cab, interior, wheelSet, mirrorArm, lampQ, faceZ, addFlat, archPts, circD, hid, PLASTIC, TYRE } = K3;
      const E037B = (window.H2Stage.E037B = window.H2Stage.E037B || {}), EVB = E037B._ev || (E037B._ev = []);
      const WH = "#eceee9", YEL = "#e7b923", DARK = "#15181b";
      const W2 = 62, PX = 30, PY = 162, L_OUT = 262, EXT = 220, L_IN = 238, BODY = [-228, 64], BTOP = 120;
      const hidT = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
      const kvT = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
      const winT = (w, t) => w === true || (Array.isArray(w) && w.some((r) => Array.isArray(r) && t >= r[0] && t < (r[1] ?? 1e9)));
      const smT = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
      const isLT = (o) => !!(o && o.type === "vehicle" && o.kind === "line_truck");
      // an opening key: v | keys | { at, dur, close }
      const openV = (k, t, du0) => { if (k == null) return 0; if (typeof k === "number" || Array.isArray(k)) return clamp(kvT(k, t, 0), 0, 1); const a = k.at ?? 0, du = k.dur ?? du0; let v = smT((t - a) / du); if (k.close != null) v *= 1 - smT((t - k.close) / du); return v; };
      // ---------------------------------------------------------------- the boom state at t (cached per t)
      function boomAt(o, t) {
        const c = o._bm37; if (c && c.t === t) return c.B;
        const b = o.boom || {}; let slew = kvT(b.slew, t, 0), elev = kvT(b.elev, t, -3), ext = clamp(kvT(b.ext, t, 0), 0, 1), roll = 0, pitch = 0;
        if (winT(o.rattle, t)) { slew += 1.1 * Math.sin(t * 23) * Math.sin(t * 7.1); elev += 0.9 * Math.sin(t * 19 + 1); roll += 4 * Math.sin(t * 17) * Math.sin(t * 5.3 + 0.4); pitch += 3 * Math.sin(t * 13 + 2); }
        if (o.swing !== false) { const dt = 0.2, v1 = kvT(b.slew, t, 0) - kvT(b.slew, Math.max(0, t - dt), 0), v0 = kvT(b.slew, Math.max(0, t - dt), 0) - kvT(b.slew, Math.max(0, t - 2 * dt), 0); roll += clamp((v0 - v1) * 1.6 - v1 * 0.4, -9, 9); const e1 = kvT(b.elev, t, -3) - kvT(b.elev, Math.max(0, t - dt), -3); pitch += clamp(-e1 * 0.8, -6, 6); }
        const yawR = (180 + slew) * D2R, Bm = TT2(Tl([PX, PY, 0], RYl(yawR)), Tl([0, 0, 0], RZl(elev * D2R)));
        const tipX = 10 + ext * EXT + L_IN, tip = TPt(Bm, [tipX, 0, 0]);
        const Bk = TT2(Tl(tip, RYl(yawR)), TT2(Tpiv(RXl(roll * D2R), [0, 0, 0]), Tpiv(RZl(pitch * D2R), [0, 0, 0])));
        const B = { slew, elev, ext, yawR, Bm, Bk, tip, tipX, In: TT2(Bm, Tl([10 + ext * EXT, 0, 0])) };
        hidT(o, "_bm37", { t, B }); return B;
      }
      const SEATB = { bucket: [28, -70, -14], bucket2: [28, -70, 14] };
      // ---------------------------------------------------------------- the 3-D kind
      const BIN_X = [[-222, -150], [-146, -74], [-70, 2]];
      V24.KIND.line_truck = { L: 450, W: 2 * W2, halfW: W2, foot: [-228, 224, -W2, W2], wb: 288, pivot: [0, 0, 0], vib: 0.55, sinkDepth: 20, color: WH,
        seats: { driver: [112, 50, -28], passenger: [112, 50, 28], bucket: [-250, 70, -14], bucket2: [-250, 70, 14], bed: [-120, BTOP, 0] },
        seatPose: { driver: "drive", bucket: "stand", bucket2: "stand", bed: "stand" }, front: ["bucket", "bucket2", "bed"], cabin: [110, 100, 0],
        points: { nose: [224, 60, 0], tail: [-228, 60, 0], engine: [184, 96, 0], bonnet: [214, 100, 0], battery: [196, 88, -28], roof: [110, 172, 0], door: (o) => [112, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 14)],
          bin_l: [-110, 70, -W2 - 18], bin_r: [-110, 70, W2 + 18], step: [-232, 30, 0] },
        exhaust: { p: [64, 186, W2 - 8], back: 10, up: 1.6, col: "#6a6a6e" }, beam: [224, 60], smokeAt: [190, 100, 0], hitch: [-232, 30, 0],
        build(o) {
          const col = o.color || WH, parts = [], lines = [], sh = shadeHex(col, 0.62), bcol = o.boomColor || YEL, kcol = o.bucketColor || YEL;
          // chassis rails + fuel tank + step
          parts.push({ M: box(-228, 222, 22, 36, -40, 40), mat: { fill: "#2a2c2f", lw: 1.4 } });
          parts.push({ M: box(10, 64, 26, 46, W2 - 2, W2 + 8, 4, 4), mat: { fill: "#8d9398", lw: 1.3 } });
          // the bonnet block (engine bay): closed = whole; open = no lid, the engine in the bay
          const nA = ring8(150, 222, -W2 + 4, W2 - 4, 36, 10, 0), nB = ring8(150, 222, -W2 + 4, W2 - 4, 92, 10, 0), nC = ring8(150, 214, -W2 + 8, W2 - 8, 104, 14, 0);
          const nDec = [
            { p: quadOn(nA, nB, 0, 0.06, 0.24, 0.55, 0.85), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 }, { p: quadOn(nA, nB, 0, 0.76, 0.94, 0.55, 0.85), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
            { p: quadOn(nA, nB, 0, 0.28, 0.72, 0.25, 0.95), n: [1, 0, 0], fill: "#1d2124", stroke: INK, sw: 0.7 }, ...[0.38, 0.5, 0.62, 0.74, 0.86].map((v) => ({ p: [onBand(nA, nB, 0, 0.3, v), onBand(nA, nB, 0, 0.7, v)], n: [1, 0, 0], open: true, stroke: "#9ba1a6", sw: 1.1 })),
            { p: quadOn(nA, nB, 1, 0.2, 0.8, 0.5, 0.7), n: [0.7, 0, -0.7], role: "ind", halo: 7 }, { p: quadOn(nA, nB, 7, 0.2, 0.8, 0.5, 0.7), n: [0.7, 0, 0.7], role: "ind", halo: 7 },
            ...[[2, -1], [6, 1]].map(([i, s]) => ({ p: [onBand(nA, nB, i, 0.05, 0.8), onBand(nA, nB, i, 0.95, 0.8)], n: [0, 0, s], open: true, stroke: sh, sw: 0.7 }))];
          const bon = (o2, t) => openV(o2.bonnet, t, 0.8);
          parts.push({ when: (o2, t) => bon(o2, t) <= 0.02, M: loft([nA, nB, nC], N8), mat: { fill: col, keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } }, dec: nDec });
          parts.push({ when: (o2, t) => bon(o2, t) > 0.02, M: loft([nA, nB, nC], N8), mat: { fill: col, inner: true, innerFill: "#25282b", skip: ["top"], keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } }, dec: nDec });
          parts.push({ when: (o2, t) => bon(o2, t) > 0.02, M: box(158, 208, 50, 96, -38, 38, 6, 6), mat: { fill: "#4a4f55", lw: 1.3, layer: "front" }, dec: [
            { p: [[176, 96.3, -34], [206, 96.3, -34], [206, 96.3, -18], [176, 96.3, -18]], n: [0, 1, 0], fill: "#1f2124", stroke: INK, sw: 0.5 }, // the battery
            { p: [[180, 96.5, -31], [184, 96.5, -31], [184, 96.5, -28], [180, 96.5, -28]], n: [0, 1, 0], fill: "#c8102e" },
            { p: [[198, 96.5, -31], [202, 96.5, -31], [202, 96.5, -28], [198, 96.5, -28]], n: [0, 1, 0], fill: "#9aa0a6" },
            { p: [[164, 96.3, 6], [200, 96.3, 6], [200, 96.3, 30], [164, 96.3, 30]], n: [0, 1, 0], fill: "#6b7178", stroke: INK, sw: 0.4 }] });
          parts.push({ when: (o2, t) => bon(o2, t) > 0.02, M: box(150, 214, 102, 106, -W2 + 8, W2 - 8, 10, 0), T: (o2, t) => Tpiv(RZl(bon(o2, t) * 62 * D2R), [150, 104, 0]), mat: { fill: col, lw: 1.8 } });
          // the crew cab
          cab(parts, o, { x0: 70, x1: 150, w: W2, y0: 36, belt: 106, roof: 172, xr: 138, tum: 4, col, door: [78, 146], mull: [], rearGlass: true, gcf: 6, gcr: 2 });
          parts.push({ M: box(96, 124, 172, 178, -20, 20, 3, 3), mat: { fill: "#c98a2e", lw: 1.2 }, dec: [{ p: [[124.2, 173, -14], [124.2, 173, 14], [124.2, 177, 14], [124.2, 177, -14]], n: [1, 0, 0], role: "beacon", halo: 16 }, { p: [[95.8, 173, -14], [95.8, 173, 14], [95.8, 177, 14], [95.8, 177, -14]], n: [-1, 0, 0], role: "beacon", halo: 16 }] });
          parts.push({ M: box(60, 68, 120, 190, W2 - 12, W2 - 4), mat: { fill: "#5a5e63", lw: 1.1 } }); // the exhaust stack
          for (const s of [-1, 1]) mirrorArm(parts, 140, 112, W2 + 4, s, PLASTIC);
          interior(o, parts, lines, { rows: [{ x: 104 }], sz: 26, sw: 28, y0: 56, h: 36, dx0: 136, dx1: 148, dy: 104, dz: W2 - 4 });
          // the utility body: three tool compartments a side, a deck on top
          const bA = ring8(BODY[0], BODY[1], -W2, W2, 38), bB = ring8(BODY[0], BODY[1], -W2, W2, BTOP);
          const uB = (x, i) => (i === 2 ? (BODY[1] - x) / (BODY[1] - BODY[0]) : (x - BODY[0]) / (BODY[1] - BODY[0]));
          const binV = (o2, t, s) => { const b = o2.bins; if (b == null) return 0; const side = typeof b === "object" && !Array.isArray(b) ? b.side || "both" : "both"; if (side !== "both" && (side === "left") !== (s < 0)) return 0; return openV(b, t, 0.6); };
          const bDec = (o2, t) => {
            const out = [lampQ(BODY[0] - 0.3, 52, 70, -W2 + 2, -W2 + 12, -1, "tail", 10), lampQ(BODY[0] - 0.3, 52, 70, W2 - 12, W2 - 2, -1, "tail", 10), lampQ(BODY[0] - 0.3, 44, 50, -W2 + 2, -W2 + 12, -1, "ind", 5), lampQ(BODY[0] - 0.3, 44, 50, W2 - 12, W2 - 2, -1, "rev", 5)];
            for (const [i, s] of [[2, -1], [6, 1]]) {
              const op = binV(o2, t, s);
              for (const [a, b] of BIN_X) {
                const q = quadOn(bA, bB, i, Math.min(uB(a + 2, i), uB(b - 2, i)), Math.max(uB(a + 2, i), uB(b - 2, i)), 0.1, 0.92);
                if (op > 0.02) { out.push({ p: q.map((p) => [p[0], p[1], p[2] * 1.002]), n: [0, 0, s], fill: "#1c1f22", stroke: INK, sw: 0.6 });
                  const m = (b + a) / 2, z = s * (W2 + 0.4); out.push({ p: [[m - 20, 60, z], [m + 18, 104, z]], n: [0, 0, s], open: true, stroke: "#8a5a32", sw: 2.2 }, { p: [[m + 14, 98, z], [m + 22, 106, z], [m + 26, 98, z]], n: [0, 0, s], open: true, stroke: "#9aa0a6", sw: 2 });
                  for (let k = 0; k < 3; k++) out.push({ p: Array.from({ length: 12 }, (_, j) => { const an = (j / 12) * 2 * Math.PI; return [a + 16 + 7 * Math.cos(an), 58 + k * 2 + 9 * Math.sin(an), z]; }), n: [0, 0, s], fill: "none", stroke: "#202224", sw: 1.6 }); }
                else { out.push({ p: q, n: [0, 0, s], fill: "none", stroke: sh, sw: 0.8 }); const hx = (a + b) / 2; out.push({ p: quadOn(bA, bB, i, Math.min(uB(hx - 5, i), uB(hx + 5, i)), Math.max(uB(hx - 5, i), uB(hx + 5, i)), 0.78, 0.84), n: [0, 0, s], fill: "#2a2d30" }); }
              }
            }
            return out;
          };
          parts.push({ M: loft([bA, bB], N8), mat: { fill: col, keys: { top: { fill: shadeHex(col, 0.9) } } }, dec: bDec });
          // the bin doors swung open (hinged at their front edge, outward 100°: a door standing out from the body)
          for (const s of [-1, 1]) for (const [a, b] of BIN_X) parts.push({ when: (o2, t) => binV(o2, t, s) > 0.02, M: box(a + 2, b - 2, 46, 113, -1.2, 1.2), T: (o2, t) => TT2(Tl([0, 0, s * (W2 + 1.5)]), Tpiv(RYl(s * binV(o2, t, s) * 100 * D2R), [b - 2, 0, 0])), mat: { fill: shadeHex(col, 0.94), lw: 1.5 }, dec: [{ p: [[a + 6, 74, 0], [a + 12, 74, 0], [a + 12, 86, 0], [a + 6, 86, 0]].map((p) => [p[0], p[1], s * 1.3]), n: [0, 0, s], fill: "#2a2d30" }] });
          // the deck rail + the boom rest at the tail
          lines.push({ pts: [[[BODY[0] + 4, BTOP + 12, -W2 + 3], [BODY[1] - 4, BTOP + 12, -W2 + 3]], [[BODY[0] + 4, BTOP + 12, W2 - 3], [BODY[1] - 4, BTOP + 12, W2 - 3]], ...[-210, -140, -70, 0, 56].flatMap((x) => [[[x, BTOP, -W2 + 3], [x, BTOP + 12, -W2 + 3]], [[x, BTOP, W2 - 3], [x, BTOP + 12, W2 - 3]]])], st: { col: "#8d9398", w: 1.2, inkW: 0.8 } });
          parts.push({ M: box(-206, -194, BTOP, 150, -14, 14), mat: { fill: "#5a5e63", lw: 1.3 } });
          // the outriggers
          const outV = (o2, t) => clamp(kvT(o2.outriggers, t, 0), 0, 1);
          for (const s of [-1, 1]) {
            parts.push({ M: box(-212, -188, 40, 76, s > 0 ? W2 : -W2 - 10, s > 0 ? W2 + 10 : -W2), mat: { fill: "#4a4f55", lw: 1.4 } });
            parts.push({ M: box(-206, -194, 0, 44, -5, 5), T: (o2, t) => Tl([0, lerp(40, 0, outV(o2, t)), s * (W2 + 5)]), mat: { fill: bcol, lw: 1.4 } });
            parts.push({ M: box(-214, -186, -2, 3, -10, 10), T: (o2, t) => Tl([0, lerp(40, 0, outV(o2, t)), s * (W2 + 5)]), mat: { fill: "#2a2c2f", lw: 1.2 } });
          }
          // the pedestal + turntable, the boom (outer + telescoping inner), the bucket
          parts.push({ M: shift(cylY(19, BTOP, 150, 14), [PX, 0, 0]), mat: { fill: "#5a5e63", lw: 1.5 } });
          parts.push({ M: cylY(25, -12, -2, 16), T: (o2, t) => Tl([PX, PY, 0], RYl(boomAt(o2, t).yawR)), mat: { fill: bcol, lw: 1.5 } });
          parts.push({ M: box(-22, 22, -26, -6, -14, 14), T: (o2, t) => Tl([PX, PY, 0], RYl(boomAt(o2, t).yawR)), mat: { fill: shadeHex(bcol, 0.85), lw: 1.4 } });
          parts.push({ M: box(-16, L_OUT, -10, 10, -10, 10, 0, 0), T: (o2, t) => boomAt(o2, t).Bm, mat: { fill: bcol, lw: 1.9 }, dec: [{ p: [[20, 10.3, -6], [L_OUT - 10, 10.3, -6], [L_OUT - 10, 10.3, 6], [20, 10.3, 6]], n: [0, 1, 0], fill: shadeHex(bcol, 1.08) }] });
          parts.push({ M: box(0, L_IN, -7, 7, -7, 7), T: (o2, t) => boomAt(o2, t).In, mat: { fill: o.innerColor || "#f1efe4", lw: 1.6 }, dec: [{ p: [[L_IN - 24, 7.3, -7], [L_IN - 4, 7.3, -7], [L_IN - 4, 7.3, 7], [L_IN - 24, 7.3, 7]], n: [0, 1, 0], fill: bcol }] });
          // the bucket (level): two-man fibreglass box, a darker rim, the control box on its lip, the hanger bracket
          parts.push({ M: box(4, 50, -70, -8, -32, 32, 4, 4), T: (o2, t) => boomAt(o2, t).Bk, mat: { fill: kcol, lw: 2 }, dec: [
            ...[[0, 1], [0, -1]].map(([, s]) => ({ p: [[6, -16, s * 32.3], [48, -16, s * 32.3], [48, -10, s * 32.3], [6, -10, s * 32.3]], n: [0, 0, s], fill: shadeHex(kcol, 0.72) })),
            { p: [[50.3, -16, -30], [50.3, -16, 30], [50.3, -10, 30], [50.3, -10, -30]], n: [1, 0, 0], fill: shadeHex(kcol, 0.72) }, { p: [[3.7, -16, -30], [3.7, -16, 30], [3.7, -10, 30], [3.7, -10, -30]], n: [-1, 0, 0], fill: shadeHex(kcol, 0.72) },
            { p: [[6, -7.7, -30], [48, -7.7, -30], [48, -7.7, 30], [6, -7.7, 30]], n: [0, 1, 0], fill: "#1a1c1e", stroke: INK, sw: 0.6 }] });
          parts.push({ M: box(-6, 8, -14, 4, -8, 8), T: (o2, t) => boomAt(o2, t).Bk, mat: { fill: "#4a4f55", lw: 1.4 } });
          parts.push({ M: box(4, 14, -6, 4, -22, -6), T: (o2, t) => boomAt(o2, t).Bk, mat: { fill: "#2a2c2f", lw: 1.1 } }); // the controls
          // the lift ram (pedestal → under the outer boom) + the lanyard
          lines.push({ pts: (o2, t) => { const B = boomAt(o2, t), a = TPt(Tl([PX, 0, 0], RYl(B.yawR)), [-30, 132, 0]), b = TPt(B.Bm, [92, -10, 0]); return [[a, b]]; }, st: { col: "#c7ccd0", w: 4.2, inkW: 1.2 } });
          lines.push({ when: (o2) => !!o2.lanyard, pts: (o2, t) => { const B = boomAt(o2, t), a = TPt(B.Bm, [B.tipX - 4, -6, 0]), b = TPt(B.Bk, [26, -26, 0]); return [[a, v3.lerp(a, b, 0.5).map((v, i) => (i === 1 ? v - 4 : v)), b]]; }, st: { col: "#d24a1c", w: 1.6, inkW: 0.6 } });
          const wheels = wheelSet([{ x: 176, r: 26, w: 22, z: W2 - 12, steer: 1, lug: true, spokes: 8 }, { x: 176, r: 26, w: 22, z: -W2 + 12, steer: 1, lug: true, spokes: 8 }, { x: -116, r: 26, w: 20, z: W2 - 22, dual: true, lug: true, spokes: 8 }, { x: -116, r: 26, w: 20, z: -W2 + 22, dual: true, lug: true, spokes: 8 }], o.tyre || TYRE, o.rims || "#c3c8cc");
          const extra = (E, o2, t, P, D) => {
            for (const w of wheels) { const s = Math.sign(w.z); addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.25, 22, s * (W2 + 0.3)), n: [0, 0, s], fill: "#17191b", stroke: INK, sw: 0.8 }], [w.x, w.r, w.z], 3); }
            exhaust37(o2, t, P, D);
          };
          return { parts, lines, wheels, extra, ownExhaust: true };
        } };
      // the exhaust: grey puffs while running, black coughs while starting
      function startOf(o) { if (o.start == null) return null; const S0 = typeof o.start === "number" ? { at: o.start } : o.start; return { at: S0.at ?? 0, cough: S0.cough ?? 1.1 }; }
      function exhaust37(o, t, P, D) {
        const K = V24.KIND.line_truck, ex = K.exhaust, base = TPt(P.T, ex.p), st = startOf(o);
        const puff = (age, k, size, colr, op) => { const w = v3.add(base, [0, age * 46 * P.kS, 0]), q = PJ(P.C, w), pxu = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]); D.fx.push({ d: circD([q[0] + (k % 2 ? 3 : -3) * pxu * age, q[1]], (3 + age * size) * pxu), fill: colr, op: op * (1 - age), stroke: "none", sw: 0 }); };
        if (st && t >= st.at && t < st.at + st.cough + 1.6) for (const b of [st.at + 0.35, st.at + 0.75, st.at + st.cough]) { const age = (t - b) / 1.4; if (age >= 0 && age < 1) for (let k = 0; k < 3; k++) puff(clamp(age + k * 0.08, 0, 0.99), k, 22, "#1f2022", 0.75); }
        if (P.run) for (let k = 0; k < 5; k++) { const age = (t * 1.3 + k / 5) % 1; puff(age, k, 10, ex.col, 0.45); }
      }
      // ---------------------------------------------------------------- 2-D table (seats for the runtime; the drawing is always 3-D)
      VEH.line_truck = { L: 450, color: WH, wheels: [[-116, 26], [176, 26]], seats: { driver: [112, -50], passenger: [112, -50], bucket: [-250, -70], bucket2: [-250, -70], bed: [-120, -BTOP] },
        seatPose: { driver: "drive", bucket: "stand", bucket2: "stand", bed: "stand" }, front: ["bucket", "bucket2", "bed"],
        body: "M-228,-38 L-228,-120 L64,-120 L70,-172 L138,-172 L150,-106 L214,-104 L222,-92 L222,-36 Z", glass: "M76,-166 L136,-166 L146,-110 L76,-110 Z", glassFill: "#1b2026", glassAlpha: 0.85,
        light: [222, -60], exhaust: [64, -190],
        riderCut(o, sk) { return /^bucket/.test(sk) ? { y: -70 - 62 } : null; } };
      Object.defineProperty(VEH.line_truck, "m24seats", { value: Object.keys(V24.KIND.line_truck.seats), enumerable: false, configurable: true });
      // every line truck is 3-D; `start` = runs after the cough; bonnet etc. need nothing more
      { const F = OBJ.vehicle, mk = F.make; F.make = (g, o, id) => { if (isLT(o)) { if (o.mesh == null) hidT(o, "mesh", true); const st = startOf(o); if (st && o.run == null && !o.dead) hidT(o, "run", [[st.at + st.cough, 1e9]]); if (st && !o._bump37) { hidT(o, "_bump37", true); hidT(o, "bump", [...(o.bump || []), st.at + 0.35, st.at + 0.75, st.at + st.cough]); } if (o.dead) { hidT(o, "lights", null); } } return mk(g, o, id); }; }
      // ---------------------------------------------------------------- the bucket riders: ride the boom (V24.rider wrapped for this kind)
      const bucketW = (o, sk, A, t) => { const P = V24.pose(o, t), B = boomAt(o, t), st = SEATB[sk] || SEATB.bucket, q = [st[0] + (A ? A.seatDx || 0 : 0), st[1] - (A ? A.seatDy || 0 : 0), st[2] + (A ? A.seatDz || 0 : 0)]; return { P, B, w: TPt(TT2(P.T, B.Bk), q) }; };
      { const r0 = V24.rider; V24.rider = function (o, sk, A, cur, t, S) {
        r0.call(this, o, sk, A, cur, t, S);
        if (!isLT(o) || !/^bucket/.test(String(sk || ""))) return;
        const { P, B, w } = bucketW(o, sk, A, t), sp = PJ(P.C, w);
        cur.x = sp[0]; cur.y = sp[1]; cur.rideS = (P.kS * P.C.F) / Math.max(P.C.dmin, w[2]); cur.rideRot = 0;
        const out = TPt(TT2(P.T, B.Bk), [80, -70, 0]), so = PJ(P.C, out); cur.face = (A.rideFace || 1) * (Math.sign(so[0] - sp[0]) || P.face || 1);
        cur.z = w[2] < P.c[2] ? P.z + 1 : P.z - 2;
      }; }
      const BOARD = window.H2Stage.BOARD;
      if (BOARD && BOARD.E24 && !BOARD.E24.line_truck) BOARD.E24.line_truck = () => ({ front: { type: "door", x: 112, y: 36, part: "cab", leaf: [78, 146, 36, 106], high: true, seats: ["driver", "passenger"] }, bucket: { type: "step", x: -250, y: 70, end: -1, high: true, seats: ["bucket", "bucket2"], stand: true }, bed: { type: "step", x: -150, y: BTOP, end: -1, high: true, seats: ["bed"], stand: true } });
      // ---------------------------------------------------------------- planners' helpers + foley
      const ltOf = (S, id) => { const ob = S && S.objs.find((x) => isLT(x.o) && x.o.id === id); return ob ? ob.o : null; };
      E037B.truck = {
        boom: (o, t) => { const B = boomAt(o, t); return { slew: B.slew, elev: B.elev, ext: B.ext }; },
        bucketPt: (S, id, t) => { const o = ltOf(S, id); if (!o || !o._v24) return null; const { P, w } = bucketW(o, "bucket", null, t), sp = PJ(P.C, [w[0], w[1], w[2]]); const c = PJ(P.C, TPt(TT2(P.T, boomAt(o, t).Bk), [28, -70, 0])); void sp; return c; },
        tipPt: (S, id, t) => { const o = ltOf(S, id); if (!o || !o._v24) return null; const P = V24.pose(o, t); return PJ(P.C, TPt(P.T, boomAt(o, t).tip)); },
        SEATB,
      };
      EVB.push((S) => {
        const out = [];
        for (const ob of S.objs) {
          const o = ob.o; if (!isLT(o)) continue; const x = o.x ?? 960, D = S.shotDur || 10, k = (n, t) => `lt37_${o.id || "lt"}_${n}_${Math.round(t * 100)}`;
          const st = startOf(o); if (st) { out.push({ T: st.at, g: "engine-crank", x, vol: 0.8, why: "starter cranks", key: k("crank", st.at) }, { T: st.at + st.cough, g: "engine-catch", x, vol: 0.85, why: "engine catches", key: k("catch", st.at) }); }
          // the boom moving: the hydraulics whine at the start of every change of slew / elev / ext
          const b = o.boom || {}; let was = false;
          for (let t = 0; t <= D; t += 0.1) { const mv = ["slew", "elev", "ext"].some((n) => Array.isArray(b[n]) && Math.abs(kvT(b[n], t + 0.1, 0) - kvT(b[n], t, 0)) > 0.01); if (mv && !was) out.push({ T: +t.toFixed(2), g: "forklift-hydraulic", x, vol: 0.7, why: "boom hydraulics", key: k("boom", t) }); was = mv; }
          for (const [a] of Array.isArray(o.rattle) ? o.rattle : []) out.push({ T: a, g: "boom-rattle", x, vol: 0.75, why: "boom rattles", key: k("rattle", a) });
          const edge = (key, g1, g0, du) => { const v = o[key]; if (v == null) return; let p = openV(v, 0, du); for (let t = 0.05; t <= D; t += 0.05) { const c = openV(v, t, du); if (c > 0.05 && p <= 0.05) out.push({ T: +t.toFixed(2), g: g1, x, vol: 0.6, why: key + " opens", key: k(key + "o", t) }); if (c < 0.05 && p >= 0.05 && g0) out.push({ T: +t.toFixed(2), g: g0, x, vol: 0.7, why: key + " shuts", key: k(key + "c", t) }); p = c; } };
          edge("bonnet", "bonnet-open", "bonnet-slam", 0.8); edge("bins", "bin-latch", "bin-latch", 0.6); edge("outriggers", "forklift-hydraulic", null, 1);
        }
        return out;
      });
    }
  }
  // ---- H2-E037 engine pass B · 2. the line truck END
