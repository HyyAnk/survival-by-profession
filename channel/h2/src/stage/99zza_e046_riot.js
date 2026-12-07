  // ================================================================ H2-E046 ENGINE PASS · RIOT POLICE, WATER CANNON, CANAL LOCK & SET-PIECES (stage, 2026-12-07)
  // Guide: pipeline/h2/guide/e046-pass.md.
  // Strictly 100% OPT-IN: shots without these new vehicle kinds / object types / opt-in keys render byte-identically.
  //   1. 3-D `vehicle` `kind: "water_cannon"`: white armoured police water cannon, cab grille, tank sight gauge (`tankLevel` / `gauge`),
  //      roof monitor turret (`pan`, `elev`, `aim`), `jet: [[t0, t1]]` high-pressure white water stream + spray cone, `ram_barrier`,
  //      `plow_crowd`, and `water_sweep` (sweeps bonnet/roof climbers off adjacent vans & knocks down crowd members under the jet).
  //   2. 3-D `vehicle` `kind: "riot_van"` when `mesh: true` (legacy 2-D `riot_van` without `mesh: true` is 100% untouched!): white police
  //      riot van, blue beacons, `ram_barrier`, `cage` (rear mesh partition + riders/dead silhouettes), `plow_crowd`, and 3-D rollover `tip`.
  //   3. 3-D `vehicle` `climbers` & `"bonnet"` seat support (dead climb onto parked/moving bonnets/roofs, tumble off on `swept_at` / `water_sweep`).
  //   4. Free `prop` opt-in `stand: true` (stands upright on floor at `o.x, o.y`, depth-sorted).
  //   5. OBJ `canal_lock` (stone chamber, animated `water` synced to docked `boat`, mitre `gates`, projecting `beam` with `seat` +
  //      `beam.crush`, paddle gear + step `crank_paddle`).
  //   6. Translucent murky water `floodwater { murk: true, alpha?, ripples?, shadow?: [[t, x0, x1]] }` & OBJ `water_murk`.
  //   7. Opt-in `bus` `overturned: true` (resting on its side at t=0 with clean `roof` seats + climbing dead) & step `fall_through { roof: true, depth? }`.
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const f2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hid46 = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const sm46 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const fr46 = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
    const kv46 = (k, t, d0) => {
      if (k == null) return d0;
      if (typeof k === "number") return k;
      if (!Array.isArray(k) || !k.length) return d0;
      if (t <= k[0][0]) return k[0][1];
      for (let i = 0; i < k.length - 1; i++) {
        if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], sm46((t - k[i][0]) / Math.max(0.01, k[i + 1][0] - k[i][0])));
      }
      return k[k.length - 1][1];
    };
    const inRng46 = (rs, t) => rs === true || (Array.isArray(rs) && rs.some((w) => Array.isArray(w) ? t >= w[0] && t < (w[1] ?? 1e9) : false));
    const normRng46 = (o, keys) => {
      for (const rk of keys) if (o[rk] === true) o[rk] = [[-1, 1e9]];
    };
    const objById46 = (S, id) => {
      const ob = S && S.objs && S.objs.find((x) => x.o && x.o.id === id);
      return ob ? ob.o : null;
    };
    const addM24Seats = (kindName, extraSeats) => {
      const M = VEH[kindName];
      if (!M) return;
      const cur = M.m24seats ? M.m24seats.slice() : Object.keys(M.seats || {});
      for (const s of extraSeats) if (!cur.includes(s)) cur.push(s);
      Object.defineProperty(M, "m24seats", { value: cur, enumerable: false, configurable: true });
    };

    // ================================================================ 1. 3-D `water_cannon`, 3-D `riot_van`, `ram_barrier`, `tip`, `climbers` & `bonnet`
    if (V24 && V24.kit && V24.KIND) {
      const K3 = V24.kit;
      const { v3, MV, TT2, TPt, Tl, Tpiv, RYl, RZl, RXl, PJ, loft, box, ring8, N8, cylX, cylY, cylZ, shift, plateXY, onBand, quadOn, cab, interior, wheelSet, mirrorArm, lampQ, faceZ, addFlat, archPts, circD, polyD, doorVP, doorSideP, PLASTIC, CHROME, TYRE, INT } = K3;

      const addRamBarrier = (parts, lines, xFront, yBot, yTop, halfW) => {
        // Heavy angled steel crowd-barrier plough across the front bumper with hazard chevrons
        const z0 = -halfW - 8, z1 = halfW + 8;
        const pA = [[xFront, yBot, z0], [xFront + 22, yBot, z0 + 6], [xFront + 22, yBot, z1 - 6], [xFront, yBot, z1]];
        const pB = [[xFront + 4, yTop, z0 + 2], [xFront + 26, yTop, z0 + 7], [xFront + 26, yTop, z1 - 7], [xFront + 4, yTop, z1 - 2]];
        parts.push({
          M: loft([pA, pB], ["L", "F", "R", "B"]),
          mat: { fill: "#343940", lw: 1.9, z: faceZ([1, 0, 0], [xFront + 14, (yBot + yTop) * 0.5, 0]) },
          dec: [
            { p: [[xFront + 23.2, yBot + 6, -halfW * 0.65], [xFront + 23.2, yBot + 6, halfW * 0.65], [xFront + 24.5, yTop - 6, halfW * 0.65], [xFront + 24.5, yTop - 6, -halfW * 0.65]], n: [1, 0, 0], fill: "#23262b", stroke: INK, sw: 0.7 },
            // Diagonal yellow/orange warning bars at the outer plough wings
            { p: [[xFront + 22.8, yBot + 4, z0 + 8], [xFront + 22.8, yBot + 14, z0 + 8], [xFront + 25, yTop - 4, z0 + 18], [xFront + 25, yTop - 12, z0 + 18]], n: [1, 0, 0], fill: "#e6a322", stroke: INK, sw: 0.45 },
            { p: [[xFront + 22.8, yBot + 4, z1 - 18], [xFront + 22.8, yBot + 14, z1 - 18], [xFront + 25, yTop - 4, z1 - 8], [xFront + 25, yTop - 12, z1 - 8]], n: [1, 0, 0], fill: "#e6a322", stroke: INK, sw: 0.45 },
          ],
        });
        lines.push({
          pts: [
            [[xFront - 8, yBot + 8, -halfW * 0.48], [xFront + 12, yBot + 8, -halfW * 0.48]],
            [[xFront - 8, yBot + 8, halfW * 0.48], [xFront + 12, yBot + 8, halfW * 0.48]],
            [[xFront - 8, yTop - 8, -halfW * 0.36], [xFront + 12, yTop - 8, -halfW * 0.36]],
            [[xFront - 8, yTop - 8, halfW * 0.36], [xFront + 12, yTop - 8, halfW * 0.36]],
          ],
          st: { col: "#25282c", w: 2.6, inkW: 1.2 },
        });
      };

      const applyTip3D = (o, t, P, K) => {
        const tp = o.tip;
        if (!tp) return;
        const dur = Math.max(0.05, tp.dur ?? 1.0);
        const at = tp.done ? -10 : (tp.at ?? 0);
        const toDeg = tp.to ?? 90;
        const dirSign = tp.dir === "toward" ? 1 : -1;
        let th = 0;
        if (tp.done || t >= at + dur) {
          const q = tp.done ? 10 : t - (at + dur);
          th = toDeg - (q > 0 && q < 1.2 ? 5.5 * Math.exp(-6 * q) * Math.abs(Math.sin(10 * q)) : 0);
        } else if (t > at) {
          const u = clamp((t - at) / dur, 0, 1);
          th = toDeg * Math.pow(u, 2.1);
        }
        if (tp.push) {
          for (const [a, b] of tp.push) {
            if (t >= a && t < b && t < at) {
              th += 6.5 * (0.5 - 0.5 * Math.cos((t - a) * 2 * Math.PI * 1.1)) * smooth(seg(t, a, a + 0.35));
            }
          }
        }
        if (Math.abs(th) > 0.01) {
          P.roll += dirSign * th;
          P.pv = [0, 0, dirSign * (K.halfW || 56)];
          if (tp.slide && (tp.done || t > at)) {
            const u = tp.done ? 1 : sm46((t - at) / dur);
            const rgt = [-Math.sin(P.psi * D2R), 0, -Math.cos(P.psi * D2R)];
            P.c[0] += rgt[0] * tp.slide * u * P.kS;
            P.c[2] += rgt[2] * tp.slide * u * P.kS;
          }
        }
      };

      const drawTipDust3D = (o, t, P, D, K) => {
        const tp = o.tip;
        if (!tp || tp.dust === false || tp.done) return;
        const dur = Math.max(0.05, tp.dur ?? 1.0), tHit = (tp.at ?? 0) + dur * 0.9, tau = t - tHit;
        if (tau < 0 || tau > 1.5) return;
        const u = tau / 1.5;
        const dirSign = tp.dir === "toward" ? 1 : -1;
        for (let k = 0; k < 9; k++) {
          const r = fr46(`tipd_${o.id || "rv"}_${k}`);
          const lx = lerp(-K.L * 0.38, K.L * 0.38, k / 8);
          const gp = P.gpt(lx, dirSign * (K.halfW + 18 + 38 * r * u));
          D.fx.push({
            d: circD([gp[0], gp[1] - (10 + 36 * r) * u * P.s], (12 + 30 * u * (0.6 + 0.5 * r)) * P.s),
            fill: k % 2 ? "#b4aa9a" : "#8f887d",
            op: 0.48 * (1 - sm46(u)),
            stroke: "none",
            sw: 0,
          });
        }
      };

      // -------------------------------- 1A. 3-D `water_cannon`
      if (!V24.KIND.water_cannon) {
        const W2 = 64, L = 400;
        const TURRET_BASE = [136, 156, 0];
        const BARREL_PIV = [136, 174, 0];

        const turretAimAt = (o, t, P) => {
          let pan = kv46(o.pan, t, 0);
          let elev = kv46(o.elev, t, 4);
          if (o.aim && !o.pan) {
            const pt = Array.isArray(o.aim[0]) ? (() => {
              let i = 0; while (i + 1 < o.aim.length && t >= o.aim[i + 1][0]) i++;
              const a = o.aim[i], b = o.aim[i + 1];
              if (!b || t <= a[0]) return a[1];
              const u = sm46((t - a[0]) / Math.max(0.01, b[0] - a[0]));
              return [lerp(a[1][0], b[1][0], u), lerp(a[1][1], b[1][1], u)];
            })() : o.aim;
            if (Array.isArray(pt) && P && P.C) {
              const wT = K3.toW(P.C, pt[0], pt[1]);
              const pivW = TPt(P.T, BARREL_PIV);
              const dx = wT[0] - pivW[0], dz = wT[1] - pivW[2];
              const locX = dx * P.fwd[0] + dz * P.fwd[2], locZ = dx * P.rgt[0] + dz * P.rgt[2];
              pan = Math.atan2(locZ, locX) / D2R;
              const dist = Math.hypot(locX, locZ);
              elev = Math.atan2(-pivW[1] * 0.45, Math.max(40, dist)) / D2R;
            }
          }
          return { pan, elev };
        };

        const turretYawT = (o, t, P) => {
          const { pan } = turretAimAt(o, t, P);
          return TT2(Tl([TURRET_BASE[0], 0, TURRET_BASE[2]]), Tl([0, 0, 0], RYl(-pan * D2R)));
        };

        const turretBarrelT = (o, t, P) => {
          const { pan, elev } = turretAimAt(o, t, P);
          return TT2(Tl([TURRET_BASE[0], 174, 0], RYl(-pan * D2R)), Tl([0, 0, 0], RZl(elev * D2R)));
        };

        const tankLevelAt = (o, t) => {
          const raw = o.tankLevel ?? o.gauge;
          if (raw != null) return clamp(kv46(raw, t, 0.85), 0.04, 0.98);
          let lv = 0.88;
          const jets = Array.isArray(o.jet) ? (Array.isArray(o.jet[0]) ? o.jet : [o.jet]) : [];
          for (const [a, b] of jets) {
            if (t > a) lv -= 0.045 * (Math.min(t, b ?? 1e9) - a);
          }
          return clamp(lv, 0.08, 0.96);
        };

        const wcJetWorld = (o, t, P) => {
          if (!inRng46(o.jet, t)) return null;
          const Tb = TT2(P.T, turretBarrelT(o, t, P));
          const muz = TPt(Tb, [44, 0, 0]);
          const dir = v3.norm(MV(Tb.R, [1, 0, 0]));
          const spd = (o.jet_speed ?? 720) * P.kS;
          const grav = (o.jet_grav ?? 210) * P.kS;
          const maxTau = o.jet_dur ?? 0.65;
          const pts3 = [];
          let hit3 = null;
          for (let i = 0; i <= 14; i++) {
            const tau = (i / 14) * maxTau;
            const p = [
              muz[0] + dir[0] * spd * tau,
              muz[1] + dir[1] * spd * tau - 0.5 * grav * tau * tau,
              muz[2] + dir[2] * spd * tau,
            ];
            if (p[1] <= 2 && i > 0) {
              const prev = pts3[pts3.length - 1];
              const u = clamp((prev[1] - 2) / Math.max(1e-4, prev[1] - p[1]), 0, 1);
              hit3 = v3.lerp(prev, p, u);
              pts3.push(hit3);
              break;
            }
            pts3.push(p);
          }
          if (!hit3) hit3 = pts3[pts3.length - 1];
          const pts2 = pts3.filter((p) => p[2] >= P.C.dmin).map((p) => PJ(P.C, p));
          if (pts2.length < 2) return null;
          return { muz, dir, hit3, pts3, pts2, p0: pts2[0], pHit: pts2[pts2.length - 1] };
        };

        const K_WC = {
          L, W: 2 * W2, halfW: W2, foot: [-198, 212, -W2, W2], wb: 254, pivot: [0, 0, 0], vib: 0.65, sinkDepth: 22, color: "#f2f3ef",
          seats: { driver: [112, 48, -28], passenger: [112, 48, 28], roof: [-20, 170, 0], bonnet: [176, 86, 0] },
          seatPose: { driver: "drive", passenger: "sit_chair", roof: "stand", bonnet: "crouch" },
          front: ["roof", "bonnet"],
          cabin: [112, 92, 0],
          points: {
            nose: [204, 42, 0], tail: [-198, 70, 0], roof: [0, 170, 0], turret: BARREL_PIV,
            gauge: [-30, 110, W2 + 1], door: (o) => [110, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 14)],
          },
          exhaust: { p: [58, 172, -W2 + 10], back: 12, up: 1.4, col: "#4a4d52" },
          beam: [202, W2], smokeAt: [174, 96, 0], hitch: [-206, 26, 0],
          jetWorld: wcJetWorld,
          dyn(o, t, P) {
            if (o.tip) applyTip3D(o, t, P, K_WC);
          },
          build(o) {
            const col = o.color || "#f2f3ef", stripe = o.band || "#2a4fa0", dark = "#282c32", parts = [], lines = [];
            // Heavy truck chassis frame
            parts.push({ M: box(-194, 198, 20, 42, -W2 + 10, W2 - 10, 4, 4), mat: { fill: dark, lw: 1.6, z: 22 } });

            // Armoured white rear water-tank body (x: -198..66, y: 40..170)
            const tA = ring8(-198, 66, -W2, W2, 40, 2, 6);
            const tB = ring8(-198, 66, -W2, W2, 166, 2, 6);
            const tC = ring8(-190, 62, -W2 + 8, W2 - 8, 172, 2, 6);
            const uT = (x, i) => (i === 2 ? (66 - x) / 264 : (x + 198) / 264);
            const vT = (y) => (y - 40) / 126;
            const tankDec = (o2, t) => {
              const dec = [
                lampQ(-198.4, 58, 78, -W2 + 4, -W2 + 16, -1, "tail", 11),
                lampQ(-198.4, 58, 78, W2 - 16, W2 - 4, -1, "tail", 11),
                lampQ(-198.4, 48, 56, -W2 + 4, -W2 + 14, -1, "ind", 6),
                lampQ(-198.4, 48, 56, W2 - 14, W2 - 4, -1, "rev", 6),
                { p: [[-198.4, 46, -24], [-198.4, 46, 24], [-198.4, 152, 24], [-198.4, 152, -24]], n: [-1, 0, 0], fill: "none", stroke: shadeHex(col, 0.68), sw: 1.1 },
              ];
              const lv = tankLevelAt(o2, t);
              for (const [i, s] of [[2, -1], [6, 1]]) {
                // Police blue side band + recessed equipment locker seams
                dec.push({ p: quadOn(tA, tB, i, 0, 1, vT(62), vT(78)), n: [0, 0, s], fill: stripe, stroke: INK, sw: 0.45 });
                dec.push({ p: quadOn(tA, tB, i, 0, 1, 0, vT(48)), n: [0, 0, s], fill: "#353940", stroke: "none" });
                for (const x of [-144, -84, 18]) dec.push({ p: [onBand(tA, tB, i, uT(x, i), 0.06), onBand(tA, tB, i, uT(x, i), 0.96)], n: [0, 0, s], open: true, stroke: shadeHex(col, 0.65), sw: 0.8 });
                // Tank sight gauge: dark vertical slot + live cyan water column + tick graduations
                const gx0 = -38, gx1 = -22, gy0 = 84, gy1 = 154;
                const u0 = uT(gx1, i), u1 = uT(gx0, i);
                dec.push({ p: quadOn(tA, tB, i, Math.min(u0, u1), Math.max(u0, u1), vT(gy0), vT(gy1)), n: [0, 0, s], fill: "#20252b", stroke: INK, sw: 0.85 });
                const wy1 = lerp(gy0 + 2, gy1 - 2, lv);
                if (wy1 > gy0 + 3) {
                  const ug0 = uT(gx1 - 2, i), ug1 = uT(gx0 + 2, i);
                  dec.push({ p: quadOn(tA, tB, i, Math.min(ug0, ug1), Math.max(ug0, ug1), vT(gy0 + 2), vT(wy1)), n: [0, 0, s], fill: "#69c6eb", stroke: "none" });
                }
                for (let k = 1; k <= 4; k++) {
                  const ty = lerp(gy0, gy1, k / 5);
                  dec.push({ p: [onBand(tA, tB, i, uT(gx0 + 2, i), vT(ty)), onBand(tA, tB, i, uT(gx0 + 8, i), vT(ty))], n: [0, 0, s], open: true, stroke: "#e8eef2", sw: 0.7 });
                }
              }
              return dec;
            };
            parts.push({ M: loft([tA, tB, tC], N8), mat: { fill: col, lw: 2.0 }, dec: tankDec });

            // Armoured cab (x: 68..198, sloped front windscreen)
            const cA = ring8(68, 198, -W2 + 1, W2 - 1, 36, 8, 0);
            const cB = ring8(68, 198, -W2 + 1, W2 - 1, 96, 8, 0);
            const gA = ring8(68, 194, -W2 + 2, W2 - 2, 96, 8, 0);
            const gB = ring8(72, 164, -W2 + 7, W2 - 7, 154, 6, 0);
            const cDec = [
              { p: quadOn(cA, cB, 0, 0.24, 0.76, 0.28, 0.88), n: [1, 0, 0], fill: "#1f2328", stroke: INK, sw: 0.8 },
              ...[0.4, 0.56, 0.72].map((v) => ({ p: [onBand(cA, cB, 0, 0.26, v), onBand(cA, cB, 0, 0.74, v)], n: [1, 0, 0], open: true, stroke: "#6a7178", sw: 1.0 })),
              { p: quadOn(cA, cB, 0, 0.05, 0.21, 0.35, 0.72), n: [1, 0, 0], role: "head", halo: 16, stroke: INK, sw: 0.7 },
              { p: quadOn(cA, cB, 0, 0.79, 0.95, 0.35, 0.72), n: [1, 0, 0], role: "head", halo: 16, stroke: INK, sw: 0.7 },
              { p: quadOn(cA, cB, 1, 0.2, 0.8, 0.35, 0.55), n: [0.7, 0, -0.7], role: "ind", halo: 7 },
              { p: quadOn(cA, cB, 7, 0.2, 0.8, 0.35, 0.55), n: [0.7, 0, 0.7], role: "ind", halo: 7 },
            ];
            for (const [i, s] of [[2, -1], [6, 1]]) {
              cDec.push({ p: quadOn(cA, cB, i, 0, 1, 0.43, 0.7), n: [0, 0, s], fill: stripe, stroke: INK, sw: 0.45 });
              cDec.push({ p: quadOn(cA, cB, i, 0.32, 0.42, 0.74, 0.82), n: [0, 0, s], fill: "#23262b" });
            }
            parts.push({ M: loft([cA, cB], N8), mat: { fill: col, inner: true, innerFill: INT, skip: ["top"], keys: { B0: { innerOnly: true } } }, dec: cDec });
            parts.push({
              M: loft([gA, gB], N8),
              mat: { fill: col, inner: true, innerFill: INT, glassFill: o.glassColor || "#9cc0cf", glassA: o.glass ?? 0.42, glassFrame: "#181c20", skip: ["bot"], keys: { F0: { glass: true }, L0: { glass: true }, R0: { glass: true }, B0: { fill: col }, top: { fill: col } } },
            });

            // Armoured cab windscreen & side-window protective steel mesh grilles
            if (o.grille !== false) {
              const gPts = [];
              for (const v of [0.22, 0.5, 0.78]) gPts.push([onBand(gA, gB, 0, 0.06, v), onBand(gA, gB, 0, 0.94, v)]);
              for (const u of [0.25, 0.5, 0.75]) gPts.push([onBand(gA, gB, 0, u, 0.06), onBand(gA, gB, 0, u, 0.94)]);
              for (const [i, s] of [[2, -1], [6, 1]]) {
                for (const v of [0.3, 0.65]) gPts.push([onBand(gA, gB, i, 0.12, v), onBand(gA, gB, i, 0.88, v)]);
                for (const u of [0.35, 0.65]) gPts.push([onBand(gA, gB, i, u, 0.08), onBand(gA, gB, i, u, 0.92)]);
                void s;
              }
              lines.push({ pts: gPts, st: { col: "#24282d", w: 1.6, inkW: 0.8 } });
            }

            // Blue police roof beacons on cab roof
            for (const s of [-1, 1]) {
              const bz = s * 42;
              parts.push({
                M: box(106, 120, 154, 163, bz - 7, bz + 7, 2, 2),
                mat: { fill: "#282c32", lw: 1.2 },
                dec: [
                  { p: [[107, 163.2, bz - 6], [119, 163.2, bz - 6], [119, 163.2, bz + 6], [107, 163.2, bz + 6]], n: [0, 1, 0], role: "blue", halo: 18 },
                  { p: [[120.2, 155, bz - 5], [120.2, 162, bz - 5], [120.2, 162, bz + 5], [120.2, 155, bz + 5]], n: [1, 0, 0], role: "blue", halo: 0 },
                  { p: [[105.8, 155, bz - 5], [105.8, 162, bz - 5], [105.8, 162, bz + 5], [105.8, 155, bz + 5]], n: [-1, 0, 0], role: "blue", halo: 0 },
                ],
              });
            }

            // Roof monitor turret (swivel pedestal + yoke + elevating cannon barrel & nozzle)
            parts.push({ M: shift(cylY(13, 154, 164, 12), [TURRET_BASE[0], 0, 0]), mat: { fill: "#3d4248", lw: 1.5 } });
            parts.push({ M: box(-7, 7, 164, 178, -9, 9, 2, 2), T: turretYawT, mat: { fill: "#4a5058", lw: 1.4 } });
            parts.push({ M: cylX(4.4, -10, 38, 10), T: turretBarrelT, mat: { fill: "#5f6670", smooth: true, lw: 1.5 } });
            parts.push({ M: cylX(6.2, 36, 44, 10), T: turretBarrelT, mat: { fill: "#c59836", smooth: true, lw: 1.3 } });

            // Front & rear bumpers + optional front ram barrier plough + mirrors + exhaust
            parts.push({ M: box(190, 203, 18, 36, -W2 - 2, W2 + 2, 6, 0), mat: { fill: "#383c42", lw: 1.6, z: faceZ([1, 0, 0], [198, 26, 0]) } });
            parts.push({ M: box(-204, -193, 22, 38, -W2 - 1, W2 + 1, 0, 4), mat: { fill: "#383c42", lw: 1.5, z: faceZ([-1, 0, 0], [-198, 28, 0]) } });
            if (o.ram_barrier) addRamBarrier(parts, lines, 202, 12, 56, W2);
            for (const s of [-1, 1]) mirrorArm(parts, 186, 100, W2 + 5, s, PLASTIC);
            parts.push({ M: shift(cylY(4.2, 154, 174, 8), [58, 0, -W2 + 10]), mat: { fill: "#383c42", lw: 1.3 } });

            interior(o, parts, lines, { rows: [{ x: 102 }], sz: 28, sw: 30, y0: 54, h: 42, dx0: 148, dx1: 162, dy: 94, dz: W2 - 6 });
            const wheels = wheelSet([
              { x: 130, r: 27, w: 22, z: W2 - 12, steer: 1, lug: true, spokes: 6 },
              { x: 130, r: 27, w: 22, z: -W2 + 12, steer: 1, lug: true, spokes: 6 },
              { x: -94, r: 27, w: 24, z: W2 - 13, lug: true, spokes: 6 },
              { x: -94, r: 27, w: 24, z: -W2 + 13, lug: true, spokes: 6 },
              { x: -152, r: 27, w: 24, z: W2 - 13, lug: true, spokes: 6 },
              { x: -152, r: 27, w: 24, z: -W2 + 13, lug: true, spokes: 6 },
            ], o.tyre || TYRE, o.rims || "#b8bec4");

            const extra = (E, o2, t, P, D) => {
              for (const w of wheels) {
                const s = Math.sign(w.z);
                addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.22, 36, s * (W2 + 0.3)), n: [0, 0, s], fill: "#17191b", stroke: INK, sw: 0.8 }], [w.x, w.r, w.z], 3);
              }
              const J = wcJetWorld(o2, t, P);
              if (J) {
                const pts = J.pts2;
                const sc = Math.max(0.2, P.s || 1);
                // High-pressure white water stream + soft cyan mist sheath + spray cone & impact fan
                let dMain = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
                for (let i = 1; i < pts.length; i++) dMain += ` L${f1(pts[i][0])},${f1(pts[i][1])}`;
                D.fx.push({ d: dMain, fill: "none", stroke: "#8fd2ec", sw: Math.max(4, 15 * sc), op: 0.42 });
                D.fx.push({ d: dMain, fill: "none", stroke: "#eefaff", sw: Math.max(2.5, 9 * sc), op: 0.92 });
                D.fx.push({ d: dMain, fill: "none", stroke: "#ffffff", sw: Math.max(1.2, 4.2 * sc), op: 0.98 });

                const p0 = J.p0, pH = J.pHit;
                const dx = pH[0] - p0[0], dy = pH[1] - p0[1], len = Math.hypot(dx, dy) || 1;
                const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
                // Spray cone streaks widening down the jet
                for (const sd of [-1, 1, -0.5, 0.5]) {
                  const sx = p0[0] + ux * len * 0.22, sy = p0[1] + uy * len * 0.22;
                  const ex = pH[0] + nx * sd * 24 * sc, ey = pH[1] + ny * sd * 24 * sc;
                  D.fx.push({ d: `M${f1(sx)},${f1(sy)} L${f1(ex)},${f1(ey)}`, fill: "none", stroke: "#e8f8ff", sw: Math.max(1, 2.2 * sc), op: 0.52 });
                }
                // Impact spray droplets + foaming mist cloud at jet target
                D.fx.push({ d: circD(pH, 24 * sc), fill: "#e6f7ff", op: 0.42, stroke: "none", sw: 0 });
                for (let k = 0; k < 12; k++) {
                  const ph = (t * 2.4 + fr46(`wcj_${o2.id || ""}_${k}`)) % 1;
                  const ang = Math.atan2(-uy, -ux) + (fr46(`wca_${k}`) - 0.5) * 2.1;
                  const dist = (10 + 58 * ph) * sc;
                  const px = pH[0] + Math.cos(ang) * dist, py = pH[1] + Math.sin(ang) * dist - 18 * sc * Math.sin(ph * Math.PI);
                  D.fx.push({ d: circD([px, py], (1.8 + 2.6 * (1 - ph)) * sc), fill: "#ffffff", op: 0.85 * (1 - ph), stroke: "none", sw: 0 });
                }
              }
              drawTipDust3D(o2, t, P, D, K_WC);
            };
            return { parts, lines, wheels, extra };
          },
        };
        V24.KIND.water_cannon = K_WC;
        VEH.water_cannon = {
          ...VEH.fire_engine, L, color: "#f2f3ef", wheels: [[-152, 27], [-94, 27], [130, 27]],
          seats: { driver: [112, -48], passenger: [112, -48], roof: [-20, -170], bonnet: [176, -86] },
          seatPose: { driver: "drive", passenger: "sit_chair", roof: "stand", bonnet: "crouch" },
          front: ["roof", "bonnet"],
        };
        addM24Seats("water_cannon", ["driver", "passenger", "roof", "bonnet"]);
      }

      // -------------------------------- 1B. 3-D `riot_van` (`mesh: true` ONLY; legacy 2-D `riot_van` stays 100% untouched!)
      if (!V24.KIND.riot_van) {
        const W2 = 58, L = 320;
        const DARK = "#15181b";
        const K_RV = {
          L, W: 2 * W2, halfW: W2, foot: [-158, 162, -W2, W2], wb: 204, pivot: [0, 0, 0], vib: 0.55, sinkDepth: 20, color: "#f4f4f0",
          seats: { driver: [98, 34, -28], passenger: [98, 34, 28], back: [-70, 36, -24], back2: [-110, 36, 24], cage: [-85, 36, 0], roof: [-20, 146, 0], bonnet: [138, 86, 0] },
          seatPose: { driver: "drive", passenger: "sit_chair", back: "sit_chair", back2: "sit_chair", cage: "sit_chair", roof: "stand", bonnet: "crouch" },
          front: ["roof", "bonnet"],
          cabin: [98, 84, 0],
          points: {
            nose: [160, 42, 0], tail: [-158, 60, 0], roof: [0, 146, 0],
            door: (o) => [98, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 14)],
            side_door: (o) => [25, 0, doorSideP(o, "side") * (W2 + 16)],
            rear_door: [-180, 0, 0],
          },
          exhaust: { p: [-154, 18, 32], back: 26, up: 0.5 },
          beam: [160, W2], smokeAt: [142, 72, 0], hitch: [-164, 22, 0],
          dyn(o, t, P) {
            if (o.tip) applyTip3D(o, t, P, K_RV);
          },
          build(o) {
            const col = o.color || "#f4f4f0", stripe = o.band || "#2a4fa0", parts = [], lines = [], sh = shadeHex(col, 0.62);
            const xA = ring8(-158, 72, -W2, W2, 18, 0, 6), xB = ring8(-158, 72, -W2, W2, 144, 0, 6);
            const uX = (x, i) => (i === 2 ? (72 - x) / 224 : (x + 152) / 224), vY = (y) => (y - 18) / 126;
            const dec = [];
            for (const [i, s] of [[2, -1], [6, 1]]) {
              for (const x of [-10, 60, -130]) dec.push({ p: [onBand(xA, xB, i, uX(x, i), 0.02), onBand(xA, xB, i, uX(x, i), 0.98)], n: [0, 0, s], open: true, stroke: sh, sw: 0.7 });
              dec.push({ p: quadOn(xA, xB, i, 0, 1, 0, vY(46)), n: [0, 0, s], fill: shadeHex(col, 0.85), stroke: "none" });
              dec.push({ p: quadOn(xA, xB, i, 0, 1, vY(70), vY(86)), n: [0, 0, s], fill: stripe, stroke: INK, sw: 0.45 });
              if (o.cage) {
                // Rear armored side mesh window showing cage bars
                dec.push({ p: quadOn(xA, xB, i, uX(-20, i), uX(-124, i), vY(94), vY(130)), n: [0, 0, s], fill: "#20272f", stroke: INK, sw: 0.7 });
              }
            }
            const nRear = dec.length;
            dec.push({ p: [[-158.3, 22, 0], [-158.3, 140, 0]], n: [-1, 0, 0], open: true, stroke: sh, sw: 0.8 });
            for (const z of [-8, 8]) dec.push({ p: [[-158.3, 78, z - 3], [-158.3, 78, z + 3], [-158.3, 84, z + 3], [-158.3, 84, z - 3]], n: [-1, 0, 0], fill: "#8c9196" });
            dec.push(lampQ(-158.3, 70, 106, -W2 + 1, -W2 + 8, -1, "tail", 10), lampQ(-158.3, 70, 106, W2 - 8, W2 - 1, -1, "tail", 10), lampQ(-158.3, 62, 69, -W2 + 1, -W2 + 8, -1, "ind", 5), lampQ(-158.3, 62, 69, W2 - 8, W2 - 1, -1, "rev", 5));

            // Rear wire-mesh cage window / open-door cage partition + silhouettes inside (`cage: true | { count, ... }`)
            const decShut = dec, decOpen = dec.filter((_, k) => k < nRear || k > nRear + 2);
            const cageCfg = o.cage ? (o.cage === true ? {} : o.cage) : null;
            const boxDec = (o2, t) => {
              const vs = doorVP(o2, t, "side"), vr = doorVP(o2, t, "rear");
              const out = vr < 0.01 ? decShut.slice() : decOpen.slice();
              if (vs >= 0.01) {
                const ds = doorSideP(o2, "side"), i = ds > 0 ? 6 : 2;
                out.push({ p: quadOn(xA, xB, i, uX(59, i), uX(-9, i), vY(22), vY(139)), n: [0, 0, ds], fill: DARK, stroke: INK, sw: 0.6 });
              }
              if (vr >= 0.01 || cageCfg) {
                const rearOpen = vr >= 0.01;
                const y0c = rearOpen ? 24 : 92, y1c = rearOpen ? 138 : 132, z0c = rearOpen ? -48 : -42, z1c = rearOpen ? 48 : 42;
                out.push({ p: [[-158.4, y0c, z0c], [-158.4, y0c, z1c], [-158.4, y1c, z1c], [-158.4, y1c, z0c]], n: [-1, 0, 0], fill: "#161b20", stroke: INK, sw: 0.6 });
                if (cageCfg) {
                  // Dead/rider silhouettes inside the rear cage behind the mesh!
                  const cnt = clamp(Math.round(cageCfg.count ?? 6), 1, 14);
                  const silCol = cageCfg.color || "#3a453c";
                  for (let k = 0; k < cnt; k++) {
                    const u = cnt === 1 ? 0.5 : k / (cnt - 1);
                    const sz = lerp(z0c + 8, z1c - 8, u) + Math.sin(t * 2.1 + k * 1.7) * 1.4;
                    const sy = y0c + (y1c - y0c) * (rearOpen ? 0.42 : 0.22) + (k % 2) * 5;
                    const hr = rearOpen ? 7.5 : 5.8;
                    out.push({ p: [[-158.45, sy, sz - hr * 0.9], [-158.45, sy, sz + hr * 0.9], [-158.45, sy + hr * 1.8, sz + hr * 0.7], [-158.45, sy + hr * 1.8, sz - hr * 0.7]], n: [-1, 0, 0], fill: silCol, stroke: INK, sw: 0.45 });
                    out.push({ p: [[-158.46, sy + hr * 1.9, sz - hr * 0.55], [-158.46, sy + hr * 1.9, sz + hr * 0.55], [-158.46, sy + hr * 3.0, sz + hr * 0.5], [-158.46, sy + hr * 3.0, sz - hr * 0.5]], n: [-1, 0, 0], fill: silCol, stroke: INK, sw: 0.45 });
                  }
                  // Steel mesh cage grid over the rear/side aperture
                  for (let z = z0c + 6; z < z1c - 4; z += 9) out.push({ p: [[-158.5, y0c, z], [-158.5, y1c, z]], n: [-1, 0, 0], open: true, stroke: "#69717a", sw: 0.9 });
                  for (let y = y0c + 8; y < y1c - 4; y += 10) out.push({ p: [[-158.5, y, z0c], [-158.5, y, z1c]], n: [-1, 0, 0], open: true, stroke: "#69717a", sw: 0.9 });
                }
              }
              return out;
            };
            parts.push({ M: loft([xA, xB], N8), mat: { fill: col, keys: { F0: { innerOnly: true } } }, dec: boxDec });

            // Side-cage mesh grid lines on side windows if `cage` is active
            if (cageCfg) {
              const cgPts = [];
              for (const [i, s] of [[2, -1], [6, 1]]) {
                for (let x = -118; x <= -24; x += 12) cgPts.push([onBand(xA, xB, i, uX(x, i), vY(94)), onBand(xA, xB, i, uX(x, i), vY(130))]);
                for (const y of [104, 118]) cgPts.push([onBand(xA, xB, i, uX(-124, i), vY(y)), onBand(xA, xB, i, uX(-20, i), vY(y))]);
                void s;
              }
              lines.push({ pts: cgPts, st: { col: "#69717a", w: 1.1, inkW: 0.4 } });
            }

            // Cab + doors + nose
            const nCab = parts.length;
            const CR = cab(parts, o, { x0: 72, x1: 122, w: W2, y0: 18, belt: 84, roof: 140, xr: 98, tum: 3, col, door: [74, 120], mull: [], rearHidden: true, gcf: 10, gcr: 0 });
            {
              const uR = (x, i, r) => (i === 2 ? (r[2][0] - x) / (r[2][0] - r[3][0]) : (x - r[6][0]) / (r[7][0] - r[6][0]));
              const tub = parts[nCab], gl = parts[nCab + 1], tub0 = tub.dec, gl0 = gl.dec;
              tub.dec = (o2, t) => { const v = doorVP(o2, t, "cab"); if (v < 0.01) return tub0; const ds = doorSideP(o2, "cab"), i = ds > 0 ? 6 : 2; return tub0.concat([{ p: quadOn(CR.tA, CR.tB, i, uR(118, i, CR.tA), uR(75, i, CR.tA), 0.05, 1).map((p) => [p[0], p[1], p[2] * 0.995]), n: [0, 0, ds], fill: DARK, stroke: INK, sw: 0.5 }]); };
              gl.dec = (o2, t) => { const v = doorVP(o2, t, "cab"); if (v < 0.01) return gl0; const ds = doorSideP(o2, "cab"), i = ds > 0 ? 6 : 2, a = uR(115, i, CR.gA), b = uR(75, i, CR.gA); return gl0.concat([{ p: [onBand(CR.gA, CR.gB, i, Math.min(a, b), 0), onBand(CR.gA, CR.gB, i, Math.max(a, b), 0), onBand(CR.gA, CR.gB, i, clamp(Math.max(a, b), 0, 1), 1), onBand(CR.gA, CR.gB, i, Math.min(a, b), 1)], n: [0, 0.2, ds], fill: DARK, fo: 0.85, stroke: INK, sw: 0.5 }]); };
            }
            // Windscreen mesh grille (riot police cab protection)
            if (o.grille !== false) {
              const gPts = [];
              for (const v of [0.25, 0.55, 0.82]) gPts.push([onBand(CR.gA, CR.gB, 0, 0.06, v), onBand(CR.gA, CR.gB, 0, 0.94, v)]);
              for (const u of [0.25, 0.5, 0.75]) gPts.push([onBand(CR.gA, CR.gB, 0, u, 0.06), onBand(CR.gA, CR.gB, 0, u, 0.94)]);
              lines.push({ pts: gPts, st: { col: "#25282c", w: 1.5, inkW: 0.7 } });
            }

            // Cab, side & rear doors (same mechanics as van)
            parts.push({ when: (o2, t) => doorVP(o2, t, "cab") > 0.01, M: box(75, 117, 21, 84, -1.5, 1.5), T: (o2, t) => { const ds = doorSideP(o2, "cab"), v = doorVP(o2, t, "cab"); return TT2(Tl([0, 0, ds * (W2 + 0.5)]), Tpiv(RYl(ds * v * 64 * D2R), [117, 0, 0])); }, mat: { fill: col, lw: 1.8 } });
            const slide = (v) => [-70 * clamp((v - 0.15) / 0.85, 0, 1), 4 * clamp(v / 0.15, 0, 1)];
            parts.push({ when: (o2, t) => doorVP(o2, t, "side") > 0.01, M: box(-9, 59, 22, 139, -1.2, 1.2), T: (o2, t) => { const ds = doorSideP(o2, "side"), [dx, dz] = slide(doorVP(o2, t, "side")); return Tl([dx, 0, ds * (W2 + 1.4 + dz)]); }, mat: { fill: col, lw: 1.8 } });
            for (const s of [-1, 1]) {
              parts.push({ when: (o2, t) => doorVP(o2, t, "rear") > 0.01, M: box(-160.8, -158.6, 23, 139, s > 0 ? 0.4 : -50, s > 0 ? 50 : -0.4), T: (o2, t) => { const d = K3.doorsOf(o2, "rear")[0], sw = (d && d.swing) || 100, v = doorVP(o2, t, "rear"), lag = s > 0 ? 0 : 0.12; return Tpiv(RYl(s * clamp((v - lag) / (1 - lag), 0, 1) * sw * D2R), [-159.7, 0, s * 50]); }, mat: { fill: col, lw: 1.8 } });
            }

            // Nose + headlamps + blue police roof beacons
            const nA = ring8(120, 158, -W2, W2, 18, 12, 0), nB = ring8(120, 156, -W2, W2, 64, 12, 0), nC = ring8(120, 140, -W2 + 2, W2 - 2, 84, 14, 0);
            parts.push({
              M: loft([nA, nB, nC], N8), mat: { fill: col, keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } },
              dec: [
                { p: quadOn(nA, nB, 0, 0.02, 0.24, 0.6, 0.95), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
                { p: quadOn(nA, nB, 0, 0.76, 0.98, 0.6, 0.95), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
                { p: quadOn(nA, nB, 0, 0.28, 0.72, 0.42, 0.9), n: [1, 0, 0], fill: "#1d2124", stroke: INK, sw: 0.7 },
                { p: quadOn(nA, nB, 1, 0.2, 0.8, 0.4, 0.58), n: [0.7, 0, -0.7], role: "ind", halo: 7 },
                { p: quadOn(nA, nB, 7, 0.2, 0.8, 0.4, 0.58), n: [0.7, 0, 0.7], role: "ind", halo: 7 },
              ],
            });
            // Blue roof light bar + rear beacon
            parts.push({
              M: box(82, 96, 140, 147, -32, 32, 2, 2),
              mat: { fill: "#282c32", lw: 1.3 },
              dec: [
                { p: [[83, 147.2, -30], [95, 147.2, -30], [95, 147.2, -4], [83, 147.2, -4]], n: [0, 1, 0], role: "blue", halo: 18 },
                { p: [[83, 147.2, 4], [95, 147.2, 4], [95, 147.2, 30], [83, 147.2, 30]], n: [0, 1, 0], role: "blue", halo: 18 },
                { p: [[96.2, 141, -28], [96.2, 146, -28], [96.2, 146, 28], [96.2, 141, 28]], n: [1, 0, 0], role: "blue", halo: 0 },
              ],
            });
            parts.push({
              M: box(-142, -130, 144, 151, -8, 8, 2, 2),
              mat: { fill: "#282c32", lw: 1.1 },
              dec: [{ p: [[-141, 151.2, -7], [-131, 151.2, -7], [-131, 151.2, 7], [-141, 151.2, 7]], n: [0, 1, 0], role: "blue", halo: 15 }],
            });

            // Bumpers + optional ram_barrier
            parts.push({ M: box(150, 162, 16, 28, -W2 - 1, W2 + 1, 10, 0), mat: { fill: "#3b3f44", lw: 1.6, z: faceZ([1, 0, 0], [156, 20, 0]) } });
            parts.push({ M: box(-164, -154, 16, 28, -W2 - 1, W2 + 1, 0, 6), mat: { fill: "#3b3f44", lw: 1.6, z: faceZ([-1, 0, 0], [-158, 20, 0]) } });
            if (o.ram_barrier) addRamBarrier(parts, lines, 160, 12, 52, W2);
            for (const s of [-1, 1]) mirrorArm(parts, 114, 84, W2 + 4, s, PLASTIC);
            interior(o, parts, lines, { rows: [{ x: 84 }], sz: 28, sw: 28, y0: 44, h: 40, dx0: 110, dx1: 122, dy: 82, dz: W2 - 4 });
            const wheels = wheelSet([
              { x: 102, r: 21, w: 20, z: W2 - 12, steer: 1 }, { x: 102, r: 21, w: 20, z: -W2 + 12, steer: 1 },
              { x: -102, r: 21, w: 20, z: W2 - 12 }, { x: -102, r: 21, w: 20, z: -W2 + 12 },
            ], o.tyre || TYRE, o.rims || "#b9bec2");
            const extra = (E, o2, t, P, D) => {
              for (const w of wheels) {
                const s = Math.sign(w.z);
                addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.25, 18, s * (W2 + 0.3)), n: [0, 0, s], fill: "#17191b", stroke: INK, sw: 0.8 }], [w.x, w.r, w.z], 3);
              }
              drawTipDust3D(o2, t, P, D, K_RV);
            };
            return { parts, lines, wheels, extra };
          },
        };
        V24.KIND.riot_van = K_RV;
        addM24Seats("riot_van", ["driver", "passenger", "back", "back2", "cage", "roof", "bonnet"]);
      }

      // Add `"bonnet"` & `"roof"` seat support to existing 3-D vehicles + `m24seats` for validator
      const BONNET_POS = {
        car: [86, 52, 0], police_car: [86, 52, 0], saloon: [94, 50, 0],
        pickup: [112, 68, 0], suv: [98, 60, 0], humvee: [96, 65, 0],
        van: [136, 80, 0], riot_van: [138, 86, 0], water_cannon: [176, 86, 0],
        box_truck: [178, 96, 0], lorry: [246, 112, 0], army_truck: [198, 98, 0],
        iron_beast: [142, 94, 0], plow_truck: [142, 94, 0],
      };
      for (const k of Object.keys(BONNET_POS)) {
        const K = V24.KIND[k];
        if (K) {
          if (!K.seats.bonnet) K.seats.bonnet = BONNET_POS[k];
          if (!K.front) K.front = ["bonnet"];
          else if (!K.front.includes("bonnet")) K.front.push("bonnet");
          if (!K.seatPose) K.seatPose = {};
          if (!K.seatPose.bonnet) K.seatPose.bonnet = "crouch";
        }
        addM24Seats(k, ["bonnet", "roof"]);
      }

      // Wrap V24.rider to handle `climbers` scrambling/riding/swept-off on 3-D vehicles + default zombie bonnet crouch
      if (V24.rider && !V24._e46Rider) {
        const rider0 = V24.rider;
        V24.rider = function (o, sk, A, cur, t, S) {
          rider0(o, sk, A, cur, t, S);
          if (!A || !A._cl46) {
            if (sk === "bonnet" && A && A.spec && A.spec.kind === "zombie" && !(A.do || []).some((s) => s.pose && s.t <= t)) {
              cur.pose = "z_crouch_over";
            }
            return;
          }
          const C = A._cl46, K = V24.KIND[o.kind || "van"] || V24.KIND.van;
          const P = V24.pose(o, t);
          const tClimb = C.at ?? 0, dur = Math.max(0.15, C.climbDur ?? 0.65);
          const tSwept = C.swept_at ?? C._sweptAt ?? 1e9;
          const baseSeat = (K.seats && (K.seats[C.zone] || K.seats.bonnet || K.seats.roof)) || [100, 75, 0];
          const targetLoc = [baseSeat[0] + (C.dx ?? 0), baseSeat[1] + (C.dy ?? 0), baseSeat[2] + (C.dz ?? 0)];
          const sideSign = C.side === "far" ? -1 : C.side === "near" ? 1 : ((C.dz ?? 0) < 0 ? -1 : 1);
          const edgeLoc = [baseSeat[0] * 0.88 + (C.dx ?? 0), 16, sideSign * ((K.halfW || 54) + 12)];

          if (t < tClimb) {
            // Waiting/lunging at vehicle bonnet edge before climbing up
            const pG = C.from && tClimb > 0.1
              ? [lerp(C.from[0], P.spt(edgeLoc)[0], sm46(t / tClimb)), lerp(C.from[1], P.spt(edgeLoc)[1], sm46(t / tClimb))]
              : P.spt(edgeLoc);
            cur.x = pG[0]; cur.y = pG[1];
            cur.rideS = P.s;
            cur.face = Math.sign(P.px[0] - cur.x) || P.face;
            cur.rideRot = 0;
            cur.pose = C.from && t < tClimb - 0.15 ? "z_shamble" : "z_climb_side";
            cur.z = Math.max(P.z + 1.2, cur.y);
          } else if (t < tClimb + dur) {
            // Scrambling onto the bonnet / roof
            const u = sm46((t - tClimb) / dur);
            const loc = [lerp(edgeLoc[0], targetLoc[0], u), lerp(edgeLoc[1], targetLoc[1], u) + Math.sin(u * Math.PI) * 10, lerp(edgeLoc[2], targetLoc[2], u)];
            const sp = P.spt(loc);
            cur.x = sp[0]; cur.y = sp[1];
            cur.rideS = (P.kS * P.C.F) / Math.max(P.C.dmin, TPt(P.T, loc)[2]);
            cur.face = P.face * (C.face || -1);
            cur.rideRot = -P.face * P.pitch * Math.abs(P.fwdS) * u;
            cur.pose = u < 0.72 ? "z_climb_side" : "z_crouch_over";
            cur.z = P.z + 1.2;
          } else if (t < tSwept) {
            // Perched/clawing on bonnet or roof
            const bob = Math.sin(t * 7.5 + fr46(A.key) * 6) * 2.2;
            const loc = [targetLoc[0] + bob * 0.4, targetLoc[1], targetLoc[2]];
            const sp = P.spt(loc);
            cur.x = sp[0]; cur.y = sp[1];
            cur.rideS = (P.kS * P.C.F) / Math.max(P.C.dmin, TPt(P.T, loc)[2]);
            cur.face = P.face * (C.face || -1);
            cur.rideRot = -P.face * P.pitch * Math.abs(P.fwdS);
            cur.pose = C.pose || (A.spec && A.spec.kind === "zombie" ? "z_crouch_over" : "crouch");
            cur.z = P.z + 1.2;
          } else {
            // Swept off by water cannon jet or explicit `swept_at`: ballistic tumble onto the ground!
            const P0 = V24.pose(o, tSwept);
            const p0 = P0.spt(targetLoc);
            const s0 = (P0.kS * P0.C.F) / Math.max(P0.C.dmin, TPt(P0.T, targetLoc)[2]);
            const fallDur = 0.62;
            const tau = t - tSwept;
            const dSign = C.dir ?? (C._sweepDir ? Math.sign(C._sweepDir[0]) || 1 : -P0.face);
            const landX = p0[0] + dSign * (115 * s0);
            const landY = Math.max(p0[1] + 55 * s0, P0.gpt(targetLoc[0] + dSign * 65, targetLoc[2])[1]);
            const u = clamp(tau / fallDur, 0, 1);
            const arc = Math.sin(u * Math.PI) * 34 * s0;
            cur.x = lerp(p0[0], landX, u);
            cur.y = lerp(p0[1], landY, u * u) - arc;
            cur.rideS = s0;
            cur.face = dSign;
            cur.rideRot = u < 1 ? dSign * u * 165 : 0;
            cur.pose = u < 1 ? "z_fall" : (C.rest || "rest_back");
            cur.expr = "dead";
            cur.z = cur.y;
          }
        };
        V24._e46Rider = true;
      }
    }

    // ================================================================ 2. OPT-IN `bus` `overturned: true` (and `OBJ.vehicle` gating for `riot_van`)
    if (OBJ.vehicle && !OBJ.vehicle._e46Veh) {
      const mkPrev = OBJ.vehicle.make;
      const drPrev = OBJ.vehicle.draw;

      const ovSeat = (o, sk) => {
        const dir = (o.overturned && o.overturned.dir) || "away";
        const S2 = {
          roof: [0, -104], roof2: [-92, -104], roof3: [88, -104],
          s1: [-45, -104], s2: [45, -104],
          climb: [-120, -48], climb2: [68, -48],
        };
        if (dir === "toward") { S2.roof = [0, -106]; S2.roof2 = [-92, -106]; }
        return S2[sk] || S2.roof;
      };
      if (VEH.bus) addM24Seats("bus", ["roof", "roof2", "roof3", "climb", "climb2"]);

      OBJ.vehicle.make = (g, o, id) => {
        if (o && o.type === "vehicle") {
          if (o.kind === "water_cannon" && o.mesh == null) hid46(o, "mesh", true);
          if (o.kind === "water_cannon" || (o.kind === "riot_van" && o.mesh === true)) {
            normRng46(o, ["run", "lights", "beacon", "hazard", "jet"]);
          }
          // CRITICAL: legacy 2-D `riot_van` without `mesh: true` MUST remain untouched!
          if (o.kind === "riot_van" && o.mesh !== true && V24 && V24.KIND && V24.KIND.riot_van) {
            const savedRV = V24.KIND.riot_van;
            V24.KIND.riot_van = undefined;
            try { return mkPrev(g, o, id); } finally { V24.KIND.riot_van = savedRV; }
          }
          if (o.overturned) {
            // Overturned 2-D bus resting flat on its side at t = 0
            const M = VEH[o.kind || "bus"] || VEH.bus;
            const G0 = el("g", {}, g);
            const col = o.color || M.color || "#f4f4f0";
            const band = o.band || M.bandColor || "#2c5aa0";
            const dir = (typeof o.overturned === "object" && o.overturned.dir) || "away";
            const sh = shadeHex(col, 0.78), dk = "#2b3036";
            el("ellipse", { cx: 0, cy: 2, rx: (M.L || 420) * 0.52, ry: 7, fill: "#000", opacity: 0.25 }, G0);
            const bodyG = el("g", {}, G0);
            // Side-lying bus hull (`y: -108 .. 0`, `x: -206 .. 208`)
            el("path", { d: "M-205,-4 L-205,-106 L124,-106 Q156,-104 176,-84 L204,-48 Q208,-40 208,-26 L208,-4 Z", fill: col, stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, bodyG);
            if (dir === "toward") {
              // Roof panel & hatch facing upward/camera
              el("path", { d: "M-202,-104 L126,-104 L154,-82 L-202,-82 Z", fill: sh, stroke: INK, "stroke-width": 2 }, bodyG);
              el("rect", { x: -30, y: -100, width: 58, height: 14, rx: 2, fill: dk, stroke: INK, "stroke-width": 1.6 }, bodyG);
              for (let x = -188; x <= 68; x += 68) {
                el("rect", { x, y: -72, width: 56, height: 34, rx: 3, fill: "#283846", stroke: INK, "stroke-width": 1.8 }, bodyG);
              }
              el("path", { d: "M-204,-30 L205,-30 L207,-18 L-204,-18 Z", fill: band, stroke: INK, "stroke-width": 1.2 }, bodyG);
            } else {
              // Underside chassis rails + 4 upturned wheels + top side-edge ridge for survivors
              el("path", { d: "M-200,-82 L152,-82 L174,-62 L-200,-62 Z", fill: sh, stroke: INK, "stroke-width": 1.8 }, bodyG);
              el("path", { d: "M-204,-62 L180,-62 L192,-46 L-204,-46 Z", fill: band, stroke: INK, "stroke-width": 1.2 }, bodyG);
              el("path", { d: "M-195,-44 L185,-44 L185,-10 L-195,-10 Z", fill: "#383d43", stroke: INK, "stroke-width": 2 }, bodyG);
              el("path", { d: "M-185,-27 L175,-27", stroke: "#5c626a", "stroke-width": 3.5 }, bodyG);
              for (const wx of [-130, 125]) {
                el("path", { d: `M${wx},-44 L${wx},-10`, stroke: "#5c626a", "stroke-width": 4.5 }, bodyG);
                for (const wy of [-84, -18]) {
                  el("ellipse", { cx: wx, cy: wy, rx: 21, ry: 12, fill: "#202224", stroke: INK, "stroke-width": 2.4 }, bodyG);
                  el("ellipse", { cx: wx, cy: wy, rx: 10, ry: 5.5, fill: "#9aa1a7", stroke: INK, "stroke-width": 1.3 }, bodyG);
                }
              }
            }
            return { g: G0, M, overturned46: true };
          }
        }
        return mkPrev(g, o, id);
      };

      OBJ.vehicle.draw = (V, o, t, on, S) => {
        if (V && V.overturned46) {
          const [x, y] = tractorAt(o, t);
          const s = o.s || (S ? scaleAt(S.plate, y, M13() ? x : undefined) : 1);
          const f = o.face || 1;
          o._z = o.z ?? y;
          V.g.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${(f * s).toFixed(3)},${s.toFixed(3)})`);
          V.g.setAttribute("opacity", on ? 1 : 0);
          return;
        }
        drPrev(V, o, t, on, S);
      };

      // Wrap VEH.bus.seatFor for overturned buses without altering normal buses
      if (VEH.bus) {
        const sf0 = VEH.bus.seatFor;
        VEH.bus.seatFor = (o, sk, t) => {
          if (o && o.overturned) return ovSeat(o, sk);
          return sf0 ? sf0(o, sk, t) : null;
        };
        const front0 = (VEH.bus.front || []).slice();
        for (const s of ["roof", "roof2", "roof3", "climb", "climb2"]) if (!front0.includes(s)) front0.push(s);
        VEH.bus.front = front0;
      }

      OBJ.vehicle._e46Veh = true;
    }

    // ================================================================ 3. FREE `prop` OPT-IN `stand: true`
    if (OBJ.prop && !OBJ.prop._e46Stand) {
      const pm0 = OBJ.prop.make;
      const pd0 = OBJ.prop.draw;
      const STAND_BASE = {
        riot_shield: 27, safety_screen: 11, splitting_axe: 47, riot_baton: 24,
        windlass: 18, jerrycan: 10.2, fuel_can: 9, cold_crate: 0.4,
      };
      const isE46Stand = (o) => o && o.stand && (STAND_BASE[o.prop] != null || (typeof o.stand === "object" && (o.stand.base != null || o.stand.lean != null)));
      OBJ.prop.make = (g, o, id) => {
        if (!isE46Stand(o)) return pm0(g, o, id);
        const outer = el("g", {}, g);
        const inner = el("g", {}, outer);
        const base = typeof o.stand === "object" && o.stand.base != null ? o.stand.base : (STAND_BASE[o.prop] ?? 0);
        const lean = typeof o.stand === "object" && o.stand.lean != null ? o.stand.lean : 0;
        inner.setAttribute("transform", `rotate(${f1(lean)}) translate(0,${f1(-base)})`);
        H.PROPS[o.prop](inner, o);
        if (inner.__tick) { outer.__tick = inner.__tick; outer.__tickFree = inner.__tickFree; }
        return { G: outer, inner, stand46: true };
      };
      OBJ.prop.draw = (E, o, t, on, S) => {
        if (!E || !E.stand46) return pd0(E, o, t, on, S);
        if (S && !E._ad46) {
          E._ad46 = true;
          const ob = S.objs.find((x) => x.E === E);
          if (ob) ob.sortable = true;
        }
        const sc = o.scale ?? o.s ?? (S ? scaleAt(S.plate, o.y, o.x) : 3);
        const o2 = { ...o, scale: sc };
        pd0(E, o2, t, on, S);
        o._z = o.z ?? o.y;
      };
      OBJ.prop._e46Stand = true;
    }

    // ================================================================ 4. OBJ `canal_lock` + `beam.crush` + `crank_paddle` + BOAT WATER SYNC
    if (!OBJ.canal_lock) {
      const lockGeom = (o, t, S) => {
        const cx = o.x ?? 960, cy = o.y ?? 860, w = o.w ?? 560, h = o.h ?? 300;
        const s = o.s || (S ? scaleAt(S.plate, cy, cx) : 1);
        const topY = cy - h, botY = cy;
        const farW = o.farW ?? w * 0.84, nearW = w;
        const wallT = Math.max(18, 28 * s);
        const wy = clamp(kv46(o.water, t, cy - h * 0.28), topY + 14, botY - 8);
        const gNearSpec = o.gates && o.gates.near != null ? o.gates.near : 0;
        const gFarSpec = o.gates && o.gates.far != null ? o.gates.far : 0;
        const openNear = clamp(typeof gNearSpec === "object" && !Array.isArray(gNearSpec) ? kv46(gNearSpec.open ?? gNearSpec.swing, t, 0) : kv46(gNearSpec, t, 0), 0, 1);
        const openFar = clamp(typeof gFarSpec === "object" && !Array.isArray(gFarSpec) ? kv46(gFarSpec.open ?? gFarSpec.swing, t, 0) : kv46(gFarSpec, t, 0), 0, 1);
        let beamDeg = 0;
        if (o.beam && o.beam.swing != null) {
          const sw = o.beam.swing;
          if (typeof sw === "number" || Array.isArray(sw)) beamDeg = kv46(sw, t, 0);
          else if (typeof sw === "object") beamDeg = lerp(sw.from ?? 0, sw.to ?? 58, sm46((t - (sw.at ?? 0)) / Math.max(0.05, sw.dur ?? 1.2)));
        } else if (openNear > 0) {
          beamDeg = openNear * 68;
        }
        const padSpec = o._paddle46 ?? o.paddle;
        const paddleVal = clamp(kv46(padSpec, t, 0), 0, 1);
        const padPos = o.paddlePos || [cx + nearW * 0.5 + wallT * 0.55, botY - h * 0.18];
        // Hinges for near mitre gates & projecting balance beams
        const nL = [cx - nearW * 0.5, botY - 12], nR = [cx + nearW * 0.5, botY - 12];
        const fL = [cx - farW * 0.5, topY + 16], fR = [cx + farW * 0.5, topY + 16];
        const beamLen = (o.beam && o.beam.len) || w * 0.32;
        const bSide = (o.beam && o.beam.side) || "right";
        const aL = (openNear * 72 + (bSide === "left" || bSide === "both" ? beamDeg : 0)) * D2R;
        const aR = (openNear * 72 + (bSide === "right" || bSide === "both" ? beamDeg : 0)) * D2R;
        // Beam projects outward over coping when closed, swings arc as gate opens
        const tipL = [nL[0] - Math.cos(aL) * beamLen, nL[1] + Math.sin(aL) * beamLen * 0.42];
        const tipR = [nR[0] + Math.cos(aR) * beamLen, nR[1] + Math.sin(aR) * beamLen * 0.42];
        const crushPt = [nR[0] + 10 * s, nR[1] - 4 * s];
        return { cx, cy, w, h, s, topY, botY, farW, nearW, wallT, wy, openNear, openFar, beamDeg, paddleVal, padPos, nL, nR, fL, fR, tipL, tipR, crushPt, beamLen };
      };

      OBJ.canal_lock = {
        make(g, o) {
          const E = { G: el("g", {}, g), back: el("g", {}, null), front: el("g", {}, null), layers: [] };
          const st = o.color || "#7c7a72", cpCol = "#9d9a90", wood = "#5c4430", iron = "#2a2e33";
          // Back layer: chamber inner stone walls + water + far gate + sluice boil
          E.chamber = el("path", { fill: "#363836", stroke: INK, "stroke-width": 2.2 }, E.back);
          E.water = el("path", { fill: o.waterColor || "#3e4d43", opacity: 0.92 }, E.back);
          E.moss = el("path", { fill: "#2b3b2d", opacity: 0.72 }, E.back);
          E.ripples = el("path", { fill: "none", stroke: "#8aa194", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.65 }, E.back);
          E.boil = el("path", { fill: "none", stroke: "#eef6f2", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.back);
          E.farGate = el("path", { fill: wood, stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, E.back);
          E.wallsBack = el("path", { fill: st, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.back);
          E.coping = el("path", { fill: cpCol, stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, E.back);
          E.mortar = el("path", { fill: "none", stroke: "#54524c", "stroke-width": 1.2 }, E.back);
          E.ladder = el("path", { fill: "none", stroke: iron, "stroke-width": 2.2, "stroke-linecap": "round" }, E.back);

          // Front layer: near mitre gates + balance beams + counterweight tips + paddle rack pedestal + crush star
          E.nearGate = el("path", { fill: wood, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.front);
          E.gateStraps = el("path", { fill: "none", stroke: iron, "stroke-width": 2.8, "stroke-linecap": "round" }, E.front);
          E.beams = el("path", { fill: "#6e5238", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.front);
          E.beamTips = el("path", { fill: "#ece8dc", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.front);
          E.paddleBase = el("path", { fill: "#383d42", stroke: INK, "stroke-width": 2 }, E.front);
          E.paddleRack = el("path", { fill: "#69717a", stroke: INK, "stroke-width": 1.6 }, E.front);
          E.crushFx = el("path", { fill: "#ffe26a", stroke: INK, "stroke-width": 1.6, opacity: 0 }, E.front);
          return E;
        },
        draw(E, o, t, on, S) {
          S = S || o._stage;
          const vis = on && S ? 1 : 0;
          E.back.setAttribute("opacity", vis);
          E.front.setAttribute("opacity", vis);
          if (!vis) { E.layers = []; return; }

          const G = lockGeom(o, t, S);
          const { cx, topY, botY, farW, nearW, wallT, wy, fL, fR, nL, nR, tipL, tipR, paddleVal, padPos, s } = G;

          // Chamber interior wall & water surface
          E.chamber.setAttribute("d", `M${f1(fL[0])},${f1(topY)} L${f1(fR[0])},${f1(topY)} L${f1(nR[0])},${f1(botY)} L${f1(nL[0])},${f1(botY)} Z`);
          const wL = lerp(fL[0], nL[0], clamp((wy - topY) / Math.max(1, botY - topY), 0, 1));
          const wR = lerp(fR[0], nR[0], clamp((wy - topY) / Math.max(1, botY - topY), 0, 1));
          E.water.setAttribute("d", `M${f1(wL)},${f1(wy)} L${f1(wR)},${f1(wy)} L${f1(nR[0])},${f1(botY)} L${f1(nL[0])},${f1(botY)} Z`);
          E.moss.setAttribute("d", `M${f1(wL)},${f1(wy - 9 * s)} L${f1(wR)},${f1(wy - 9 * s)} L${f1(wR)},${f1(wy + 3)} L${f1(wL)},${f1(wy + 3)} Z`);

          // Surface ripples & paddle sluice boil
          let ripD = "";
          for (let i = 0; i < 6; i++) {
            const u = (i + 0.5) / 6, ry = lerp(wy + 8, botY - 12, u);
            const rx0 = lerp(wL, nL[0], u) + 18 + Math.sin(t * 2 + i) * 10;
            const rw = lerp(wR - wL, nR[0] - nL[0], u) * 0.35;
            ripD += `M${f1(rx0)},${f1(ry)} Q${f1(rx0 + rw * 0.5)},${f1(ry - 3)} ${f1(rx0 + rw)},${f1(ry)} `;
          }
          E.ripples.setAttribute("d", ripD);
          if (paddleVal > 0.04) {
            let bd = "";
            for (let k = 0; k < 8; k++) {
              const ph = (t * 2.2 + k * 0.19) % 1;
              const bx = cx + (fr46("pb" + k) - 0.5) * nearW * 0.55;
              const by = wy + 18 + ph * 34;
              const br = (6 + 18 * ph) * paddleVal * s;
              bd += `M${f1(bx - br)},${f1(by)} Q${f1(bx)},${f1(by - br * 0.45)} ${f1(bx + br)},${f1(by)} `;
            }
            E.boil.setAttribute("d", bd);
            E.boil.setAttribute("opacity", f2(0.85 * paddleVal));
          } else {
            E.boil.setAttribute("opacity", 0);
          }

          // Left & right stone lock walls + stone coping + mortar lines + ladder rungs
          const wPath =
            `M${f1(fL[0] - wallT * 0.8)},${f1(topY)} L${f1(fL[0])},${f1(topY)} L${f1(nL[0])},${f1(botY)} L${f1(nL[0] - wallT)},${f1(botY)} Z ` +
            `M${f1(fR[0])},${f1(topY)} L${f1(fR[0] + wallT * 0.8)},${f1(topY)} L${f1(nR[0] + wallT)},${f1(botY)} L${f1(nR[0])},${f1(botY)} Z`;
          E.wallsBack.setAttribute("d", wPath);
          E.coping.setAttribute("d",
            `M${f1(fL[0] - wallT * 0.85)},${f1(topY - 8 * s)} L${f1(fL[0] + 3)},${f1(topY - 8 * s)} L${f1(nL[0] + 4)},${f1(botY - 12 * s)} L${f1(nL[0] - wallT * 1.05)},${f1(botY - 12 * s)} Z ` +
            `M${f1(fR[0] - 3)},${f1(topY - 8 * s)} L${f1(fR[0] + wallT * 0.85)},${f1(topY - 8 * s)} L${f1(nR[0] + wallT * 1.05)},${f1(botY - 12 * s)} L${f1(nR[0] - 4)},${f1(botY - 12 * s)} Z`
          );
          let mort = "";
          for (let k = 1; k < 6; k++) {
            const u = k / 6;
            const lx0 = lerp(fL[0] - wallT * 0.8, nL[0] - wallT, u), lx1 = lerp(fL[0], nL[0], u), ly = lerp(topY, botY, u);
            const rx0 = lerp(fR[0], nR[0], u), rx1 = lerp(fR[0] + wallT * 0.8, nR[0] + wallT, u);
            mort += `M${f1(lx0)},${f1(ly)} L${f1(lx1)},${f1(ly)} M${f1(rx0)},${f1(ly)} L${f1(rx1)},${f1(ly)} `;
          }
          E.mortar.setAttribute("d", mort);
          const ladX = lerp(fL[0], nL[0], 0.45) + 4;
          let ladD = `M${f1(ladX)},${f1(wy - 28 * s)} L${f1(ladX)},${f1(wy + 6)} M${f1(ladX + 12 * s)},${f1(wy - 28 * s)} L${f1(ladX + 12 * s)},${f1(wy + 6)} `;
          for (let k = 0; k < 4; k++) ladD += `M${f1(ladX)},${f1(wy - 24 * s + k * 8 * s)} L${f1(ladX + 12 * s)},${f1(wy - 24 * s + k * 8 * s)} `;
          E.ladder.setAttribute("d", ladD);

          // Far mitre gates
          const fOpen = G.openFar * 65 * D2R;
          const fgW = farW * 0.52, fgH = 34 * s;
          const fMidL = [fL[0] + Math.cos(fOpen) * fgW, fL[1] - Math.sin(fOpen) * fgW * 0.32 - 8 * s];
          const fMidR = [fR[0] - Math.cos(fOpen) * fgW, fR[1] - Math.sin(fOpen) * fgW * 0.32 - 8 * s];
          E.farGate.setAttribute("d",
            `M${f1(fL[0])},${f1(fL[1] - fgH)} L${f1(fMidL[0])},${f1(fMidL[1] - fgH)} L${f1(fMidL[0])},${f1(fMidL[1])} L${f1(fL[0])},${f1(fL[1])} Z ` +
            `M${f1(fR[0])},${f1(fR[1] - fgH)} L${f1(fMidR[0])},${f1(fMidR[1] - fgH)} L${f1(fMidR[0])},${f1(fMidR[1])} L${f1(fR[0])},${f1(fR[1])} Z`
          );

          // Near mitre gates + iron straps
          const nAngL = (G.openNear * 72 + ((o.beam && o.beam.side === "left") ? G.beamDeg : 0)) * D2R;
          const nAngR = (G.openNear * 72 + ((o.beam && (!o.beam.side || o.beam.side === "right" || o.beam.side === "both")) ? G.beamDeg : 0)) * D2R;
          const ngW = nearW * 0.52, ngH = 46 * s;
          const nMidL = [nL[0] + Math.cos(nAngL) * ngW, nL[1] - Math.sin(nAngL) * ngW * 0.36 - 10 * s];
          const nMidR = [nR[0] - Math.cos(nAngR) * ngW, nR[1] - Math.sin(nAngR) * ngW * 0.36 - 10 * s];
          E.nearGate.setAttribute("d",
            `M${f1(nL[0])},${f1(nL[1] - ngH)} L${f1(nMidL[0])},${f1(nMidL[1] - ngH)} L${f1(nMidL[0])},${f1(nMidL[1])} L${f1(nL[0])},${f1(nL[1])} Z ` +
            `M${f1(nR[0])},${f1(nR[1] - ngH)} L${f1(nMidR[0])},${f1(nMidR[1] - ngH)} L${f1(nMidR[0])},${f1(nMidR[1])} L${f1(nR[0])},${f1(nR[1])} Z`
          );
          E.gateStraps.setAttribute("d",
            `M${f1(nL[0])},${f1(nL[1] - ngH * 0.72)} L${f1(nMidL[0])},${f1(nMidL[1] - ngH * 0.72)} ` +
            `M${f1(nR[0])},${f1(nR[1] - ngH * 0.72)} L${f1(nMidR[0])},${f1(nMidR[1] - ngH * 0.72)}`
          );

          // Projecting timber balance beams with white-painted counterweight tips
          const bh = 13 * s, bTopL = nL[1] - ngH + 2 * s, bTopR = nR[1] - ngH + 2 * s;
          const tTopL = tipL[1] - ngH + 2 * s, tTopR = tipR[1] - ngH + 2 * s;
          E.beams.setAttribute("d",
            `M${f1(nMidL[0])},${f1(nMidL[1] - ngH)} L${f1(nL[0])},${f1(bTopL)} L${f1(tipL[0])},${f1(tTopL)} L${f1(tipL[0])},${f1(tTopL + bh)} L${f1(nL[0])},${f1(bTopL + bh)} L${f1(nMidL[0])},${f1(nMidL[1] - ngH + bh)} Z ` +
            `M${f1(nMidR[0])},${f1(nMidR[1] - ngH)} L${f1(nR[0])},${f1(bTopR)} L${f1(tipR[0])},${f1(tTopR)} L${f1(tipR[0])},${f1(tTopR + bh)} L${f1(nR[0])},${f1(bTopR + bh)} L${f1(nMidR[0])},${f1(nMidR[1] - ngH + bh)} Z`
          );
          const tipSplit = 0.78;
          const wL0 = [lerp(nL[0], tipL[0], tipSplit), lerp(bTopL, tTopL, tipSplit)];
          const wR0 = [lerp(nR[0], tipR[0], tipSplit), lerp(bTopR, tTopR, tipSplit)];
          E.beamTips.setAttribute("d",
            `M${f1(wL0[0])},${f1(wL0[1])} L${f1(tipL[0])},${f1(tTopL)} L${f1(tipL[0])},${f1(tTopL + bh)} L${f1(wL0[0])},${f1(wL0[1] + bh)} Z ` +
            `M${f1(wR0[0])},${f1(wR0[1])} L${f1(tipR[0])},${f1(tTopR)} L${f1(tipR[0])},${f1(tTopR + bh)} L${f1(wR0[0])},${f1(wR0[1] + bh)} Z`
          );

          // Cast-iron paddle gear pedestal + rising toothed rack
          const [px, py] = padPos, ph = 38 * s, pw = 10 * s, rackRise = paddleVal * 22 * s;
          E.paddleBase.setAttribute("d", `M${f1(px - pw)},${f1(py)} L${f1(px - pw * 0.7)},${f1(py - ph)} L${f1(px + pw * 0.7)},${f1(py - ph)} L${f1(px + pw)},${f1(py)} Z`);
          E.paddleRack.setAttribute("d",
            `M${f1(px - 2.6 * s)},${f1(py - ph + 6 * s - rackRise)} L${f1(px + 2.6 * s)},${f1(py - ph + 6 * s - rackRise)} L${f1(px + 2.6 * s)},${f1(py - 4 * s - rackRise)} L${f1(px - 2.6 * s)},${f1(py - 4 * s - rackRise)} Z ` +
            `M${f1(px - 6 * s)},${f1(py - ph * 0.68)} L${f1(px + 8 * s)},${f1(py - ph * 0.68)} L${f1(px + 8 * s)},${f1(py - ph * 0.68 + 4 * s)} L${f1(px - 6 * s)},${f1(py - ph * 0.68 + 4 * s)} Z`
          );

          // Beam crush comic impact star at `beam.crush.t`
          const cr = o.beam && o.beam.crush;
          if (cr && t >= cr.t && t < cr.t + 0.32) {
            const u = (t - cr.t) / 0.32, r = (8 + 20 * u) * s, cp = G.crushPt;
            let sd = "";
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2, rr = k % 2 ? r : r * 0.42;
              sd += `${k ? "L" : "M"}${f1(cp[0] + Math.cos(a) * rr)},${f1(cp[1] + Math.sin(a) * rr)}`;
            }
            E.crushFx.setAttribute("d", sd + "Z");
            E.crushFx.setAttribute("opacity", f2(1 - u));
          } else {
            E.crushFx.setAttribute("opacity", 0);
          }

          const zB = o.z != null ? o.z - 2 : G.topY - 2;
          const zF = o.z != null ? o.z + 2 : G.botY + 2;
          o._z = zB;
          E.layers = [{ g: E.back, z: zB }, { g: E.front, z: zF }];
        },
        seat(o, seat, t, S) {
          const G = lockGeom(o, t, S);
          const sk = String(seat || "beam");
          if (sk === "beam" || sk === "beam_r") {
            const bx = lerp(G.nR[0], G.tipR[0], 0.52);
            const by = lerp(G.nR[1], G.tipR[1], 0.52) - 42 * G.s;
            return { x: bx, y: by + 18 * G.s, s: G.s, face: -1, z: G.botY + 4, pose: "lock_sit" };
          }
          if (sk === "beam_l") {
            const bx = lerp(G.nL[0], G.tipL[0], 0.52);
            const by = lerp(G.nL[1], G.tipL[1], 0.52) - 42 * G.s;
            return { x: bx, y: by + 18 * G.s, s: G.s, face: 1, z: G.botY + 4, pose: "lock_sit" };
          }
          if (sk === "paddle") {
            return { x: G.padPos[0] - 24 * G.s, y: G.padPos[1], s: G.s, face: 1, z: G.botY + 4, pose: "stand" };
          }
          if (sk === "coping_l") {
            return { x: G.nL[0] - G.wallT * 0.5, y: G.botY - 12 * G.s, s: G.s, face: 1, z: G.botY + 4, pose: "stand" };
          }
          return { x: G.nR[0] + G.wallT * 0.5, y: G.botY - 12 * G.s, s: G.s, face: -1, z: G.botY + 4, pose: "stand" };
        },
      };
      OBJ.canal_lock._geom46 = lockGeom;
    }

    // ================================================================ 5. TRANSLUCENT MURKY WATER (`floodwater { murk: true }` & OBJ `water_murk`)
    {
      const mkMurk = (g, o, id) => {
        const E = { G: el("g", {}, g), murk46: true };
        const defs = el("defs", {}, E.G);
        const uid = String(id || "wm").replace(/[^a-zA-Z0-9_-]/g, "") + "wm46";
        const col = o.color || "#594930";
        const lg = el("linearGradient", { id: uid + "g", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        el("stop", { offset: "0%", "stop-color": shadeHex(col, 1.18), "stop-opacity": String(o.alpha ?? 0.62) }, lg);
        el("stop", { offset: "45%", "stop-color": col, "stop-opacity": String(clamp((o.alpha ?? 0.62) + 0.08, 0, 0.94)) }, lg);
        el("stop", { offset: "100%", "stop-color": shadeHex(col, 0.68), "stop-opacity": String(clamp((o.alpha ?? 0.62) + 0.16, 0, 0.96)) }, lg);
        E.body = el("path", { fill: `url(#${uid}g)` }, E.G);
        E.silt = Array.from({ length: 7 }, (_, i) => el("ellipse", { fill: shadeHex(col, 0.8), opacity: 0.22, "data-i": i }, E.G));
        E.shadow = el("path", { fill: "#14120e", opacity: 0 }, E.G);
        E.wake = el("path", { fill: "none", stroke: "#d9d2c0", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.G);
        E.edge = el("path", { fill: "none", stroke: shadeHex(col, 1.48), "stroke-width": 2.2, opacity: 0.78 }, E.G);
        E.rip = el("path", { fill: "none", stroke: shadeHex(col, 1.38), "stroke-width": 1.5, "stroke-linecap": "round", opacity: 0.55 }, E.G);
        return E;
      };
      const drawMurk = (E, o, t, on, S) => {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        const x0 = o.x0 ?? 0, x1 = o.x1 ?? 1920, y = o.y ?? 320, y1 = o.y1 ?? 1080;
        o._z = o.z ?? (y1 + 50);

        if (Array.isArray(o.area) && o.area.length > 2) {
          E.body.setAttribute("d", "M" + o.area.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" L") + " Z");
          E.edge.setAttribute("d", `M${f1(o.area[0][0])},${f1(o.area[0][1])} L${f1(o.area[1][0])},${f1(o.area[1][1])}`);
        } else {
          let edgeD = `M${f1(x0)},${f1(y)}`;
          for (let x = x0 + 28; x <= x1; x += 28) edgeD += ` L${f1(x)},${f1(y + 1.8 * Math.sin(x * 0.045 + t * 2.1))}`;
          E.edge.setAttribute("d", edgeD);
          E.body.setAttribute("d", `${edgeD} L${f1(x1)},${f1(y1)} L${f1(x0)},${f1(y1)} Z`);
        }

        E.silt.forEach((elS, i) => {
          const u = ((i * 0.37 + t * 0.03 * (1 + (i % 2))) % 1);
          elS.setAttribute("cx", f1(lerp(x0, x1, u)));
          elS.setAttribute("cy", f1(lerp(y + 40, y1 - 40, ((i * 0.61) % 1))));
          elS.setAttribute("rx", f1(90 + (i % 3) * 45));
          elS.setAttribute("ry", f1(22 + (i % 2) * 14));
        });

        if (o.ripples !== false) {
          let r = "";
          for (let i = 0; i < 20; i++) {
            const yy = lerp(y + 14, y1 - 14, (i * 0.43) % 1);
            const w = 36 + ((i * 0.61) % 1) * 95;
            const xx = x0 + (((i * 0.713) + t * 0.024 * (1 + (i % 3))) % 1) * Math.max(40, x1 - x0);
            r += `M${f1(xx)},${f1(yy)} q${f1(w * 0.25)},-3 ${f1(w * 0.5)},0 q${f1(w * 0.25)},3 ${f1(w * 0.5)},0 `;
          }
          E.rip.setAttribute("d", r);
        } else {
          E.rip.setAttribute("d", "");
        }

        // Passing boat silhouette shadow on the surface (`shadow: [[t, x0, x1]]` or `{ ... }` or `boat: "<id>"`)
        let bx0 = null, bx1 = null, by = o.shadowY ?? lerp(y, y1, 0.32);
        if (Array.isArray(o.shadow) && o.shadow.length) {
          const K = o.shadow;
          if (t >= K[0][0] - 0.1 && t <= K[K.length - 1][0] + 0.1) {
            let i = 0; while (i + 1 < K.length && t >= K[i + 1][0]) i++;
            const a = K[i], b = K[i + 1] || a;
            const u = b === a ? 0 : sm46((t - a[0]) / Math.max(0.01, b[0] - a[0]));
            bx0 = lerp(a[1], b[1], u);
            bx1 = lerp(a[2], b[2], u);
          }
        } else if (o.boat && S) {
          const bo = objById46(S, o.boat);
          if (bo) {
            const p = typeof boatXY === "function" ? boatXY(bo, t) : [bo.x, bo.y];
            const bs = bo.s || 1, bw = 200 * bs;
            bx0 = p[0] - bw; bx1 = p[0] + bw; by = p[1];
          }
        }
        if (bx0 != null && bx1 != null && bx1 > bx0) {
          const midX = (bx0 + bx1) * 0.5, hw = Math.max(20, (bx1 - bx0) * 0.5), bh = o.shadowH ?? Math.min(70, hw * 0.28);
          E.shadow.setAttribute("d", `M${f1(bx0)},${f1(by - bh * 0.45)} L${f1(midX + hw * 0.55)},${f1(by - bh * 0.5)} Q${f1(bx1 + hw * 0.08)},${f1(by)} ${f1(midX + hw * 0.55)},${f1(by + bh * 0.5)} L${f1(bx0)},${f1(by + bh * 0.45)} Z`);
          E.shadow.setAttribute("opacity", f2(o.shadowAlpha ?? 0.42));
          E.wake.setAttribute("d", `M${f1(bx1)},${f1(by)} L${f1(bx0 - 90)},${f1(by - bh * 0.9)} M${f1(bx1)},${f1(by)} L${f1(bx0 - 90)},${f1(by + bh * 0.9)}`);
          E.wake.setAttribute("opacity", f2(0.45));
        } else {
          E.shadow.setAttribute("opacity", 0);
          E.wake.setAttribute("opacity", 0);
        }
      };

      if (OBJ.floodwater && !OBJ.floodwater._e46Murk) {
        const fw0 = OBJ.floodwater;
        OBJ.floodwater = {
          ...fw0,
          make(g, o, id) {
            if (o && o.murk) return mkMurk(g, o, id);
            return fw0.make(g, o, id);
          },
          draw(E, o, t, on, S) {
            if (E && E.murk46) return drawMurk(E, o, t, on, S);
            return fw0.draw(E, o, t, on, S);
          },
          _e46Murk: true,
        };
      }
      if (!OBJ.water_murk) {
        OBJ.water_murk = { make: mkMurk, draw: drawMurk };
      }
    }

    // ================================================================ 6. MOUNT HOOKS (climbers, water_sweep, crank_paddle, beam.crush, canal_lock boat sync, fall_through { roof })
    function preE046(S) {
      if (!S) return;
      const cast = (window.H2_DATA && window.H2_DATA.cast) || {};
      const world = (window.H2_DATA && window.H2_DATA.world) || {};

      // A) Sync docked boats to `canal_lock` water level (`boat.lock` or `lock.boat` / `lock.boats`)
      const locks = (S.objs || []).filter((x) => x.o && x.o.type === "canal_lock").map((x) => x.o);
      if (locks.length) {
        for (const ob of S.objs || []) {
          const bo = ob.o;
          if (!bo || bo.type !== "boat") continue;
          const lk = locks.find((L) => L.id && (bo.lock === L.id || L.boat === bo.id || (Array.isArray(L.boats) && L.boats.includes(bo.id))));
          if (!lk) continue;
          const bx0 = bo.x ?? lk.x ?? 960;
          const bMoves = bo.moves ? bo.moves.slice() : null;
          const waterFn = (t) => {
            let x = bx0;
            for (const m of bMoves || []) {
              if (t < m.at) break;
              const u = (EASE[m.ease || "inOut"] || EASE.inOut)(seg(t, m.at, m.at + (m.dur || 2)));
              x = lerp(x, m.to[0], u);
              if (u < 1) break;
            }
            const wy = kv46(lk.water, t, (lk.y ?? 860) - (lk.h ?? 300) * 0.28) + (bo.lockDy ?? 0);
            return [x, wy];
          };
          hid46(bo, "_dv43", {
            water: waterFn,
            hull2d: waterFn,
            lift: () => 0,
            swing: () => 0,
            hanging: () => false,
            heads: () => [0, 0],
            hooks: () => null,
          });
          hid46(bo, "_tl49", null);
          hid46(bo, "_pz49", null);
          if (bo.steer === undefined) hid46(bo, "steer", false);
        }
      }

      // B) `canal_lock` `beam.crush` -> actor hurt + hand pinch
      for (const lk of locks) {
        const cr = lk.beam && lk.beam.crush;
        if (cr && cr.actor && S.actors && S.actors[cr.actor]) {
          const A = S.actors[cr.actor];
          const handIdx = cr.hand === 0 ? 0 : 1;
          const t0 = cr.t ?? 0, tFree = cr.freeAt ?? (t0 + (cr.dur ?? 0.85));
          hid46(A, "_crush46", { lk, t0, tFree, handIdx });
          const hasHurt = (A.do || []).some((q) => q.hurt && Math.abs((q.t ?? 0) - t0) < 0.2);
          if (!hasHurt) {
            A.do = (A.do || []).concat([{ t: t0, hurt: { at: handIdx === 0 ? "hand_l" : "hand_r", by: "crush" } }]).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          }
        }
      }

      // C) Step `crank_paddle` -> windlass prop + crank_paddle cycle + lock paddle animation
      for (const A of S.list || []) {
        const steps = (A.do || []).filter((q) => q && q.crank_paddle && typeof q.t === "number");
        if (!steps.length) continue;
        const crList = [];
        const add = [];
        for (const q of steps) {
          const spec = typeof q.crank_paddle === "string" ? { lock: q.crank_paddle } : q.crank_paddle;
          const lk = locks.find((L) => !spec.lock || L.id === spec.lock);
          if (!lk) continue;
          const dur = spec.dur ?? 2.4, t0 = q.t, t1 = t0 + dur;
          if (!lk.paddle && !lk._paddle46) {
            hid46(lk, "_paddle46", [[t0, 0], [t1, spec.paddleTo ?? 1]]);
          }
          crList.push({ lk, t0, t1, hand: spec.hand ?? 1, turns: spec.turns ?? 3 });
          const heldWindlass = (A.prop === "windlass" || (A.prop && A.prop.type === "windlass"));
          if (!heldWindlass) add.push({ t: t0, prop: "windlass" });
          add.push({ t: t0, cycle: { name: "crank_paddle", rate: spec.rate ?? 1.25, dur } });
          add.push({ t: t1, pose: spec.pose || "stand", blend: 0.2 });
        }
        if (crList.length) hid46(A, "_crank46", crList);
        if (add.length) {
          A.do = (A.do || []).filter((q) => !q.crank_paddle).concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        }
      }

      // D) `vehicle.climbers` -> spawn or bind actors riding bonnet/roof
      for (const ob of S.objs || []) {
        const vo = ob.o;
        if (!vo || vo.type !== "vehicle" || !Array.isArray(vo.climbers) || !vo.climbers.length) continue;
        vo.climbers.forEach((cl, idx) => {
          if (!cl) return;
          let A = cl.actor && S.actors && S.actors[cl.actor];
          if (!A) {
            const key = cl.actor || `__cl46_${vo.id || "v"}_${idx}`;
            const who = cl.who || "zombie";
            let spec;
            if (who === "generic") {
              spec = { ...generic(cast, 960 + idx), id: key };
            } else if (who === "zombie") {
              const pool = (world.crowd_mix && (world.crowd_mix.street || Object.values(world.crowd_mix)[0])) || Object.keys(world.variants || {});
              const ref = pool.length ? pool[idx % pool.length] : "generic@dead";
              spec = ref === "generic@dead" ? { ...generic(cast, 960 + idx), kind: "zombie", id: key } : { ...resolve(cast, ref, world, 4600 + idx), id: key };
            } else {
              spec = resolve(cast, who, world, (S.list || []).length + idx);
            }
            const F = figure(S.actL, spec, { tag: `:${S.seed}:cl46_${idx}` });
            A = {
              key,
              who,
              x: vo.x ?? 960,
              y: vo.y ?? 720,
              ride: vo.id,
              seat: cl.zone || "bonnet",
              spec,
              F,
              phase: idx * 0.7,
              do: [],
            };
            S.actors[key] = A;
            S.list.push(A);
          } else {
            A.ride = vo.id;
            A.seat = cl.zone || A.seat || "bonnet";
          }
          hid46(A, "_cl46", cl);
        });
      }

      // E) Step `fall_through { roof: true, depth? }` -> plywood roof collapse + `wood_break` object
      for (const A of S.list || []) {
        if (!A || !(A.do || []).some((q) => q && q.fall_through && typeof q.fall_through === "object" && q.fall_through.roof)) continue;
        const keep = [], add = [];
        for (const q of A.do) {
          if (!(q && q.fall_through && typeof q.fall_through === "object" && q.fall_through.roof)) {
            keep.push(q);
            continue;
          }
          const { fall_through: R0, ...rest } = q;
          if (Object.keys(rest).length > 1) keep.push(rest);
          const R = typeof R0.roof === "object" ? { ...R0, ...R0.roof } : R0;
          const t = q.t ?? 0;
          const P0 = posBefore(A, t), x = P0[0], y = P0[1];
          const hs = scaleAt(S.plate, y, x, A.ground) * ((A.spec && A.spec.height) || 1);
          const depth = R.depth ?? hs * 130;
          const pxm = (hs * 100) / 1.8;
          const dur = R.dur ?? clamp(Math.sqrt((2 * depth) / Math.max(1, 9.8 * pxm)), 0.34, 0.95);
          const isZ = A.spec && A.spec.kind === "zombie";
          const pose = R.pose || (isZ ? "z_fall" : "jump_air");
          const land = R.land || (isZ ? "rest_back" : "sit_floor");
          const tl = t + 0.08 + dur;
          const to = [x + (R.dx ?? 0), y + depth];
          add.push(
            { t, pose: "crouch", blend: 0.06 },
            { t: t + 0.08, pose, blend: 0.08 },
            { t: t + 0.08, go: { to, dur: +dur.toFixed(3), ease: "in", pose, offWalk: true, ...(R.ground !== undefined ? { ground: R.ground } : {}) } },
          );
          if (R.hide) {
            add.push({ t: t + 0.08, sink: { depth: 0, edge: "straight", to: 1.2, dur: dur * 0.9, at: 0 } }, { t: tl + 0.02, hide: true });
          } else {
            add.push({ t: tl, pose: "land", blend: 0.05 }, { t: tl + 0.16, pose: land, blend: 0.25 });
            if (R.cut) add.push({ t: t + 0.08, sink: { depth: 0, edge: "straight", to: 1.0, dur: dur * 0.85, at: 0 } });
          }
          if (R.hurt) add.push({ t: tl + 0.04, hurt: typeof R.hurt === "string" ? { at: R.hurt, by: "fall" } : { by: "fall", ...R.hurt } });

          if (OBJ.wood_break) {
            const o2 = { type: "wood_break", x, y, w: (R.hole && R.hole.w) || hs * 62, th: hs * 7, color: R.color || "#9b7a52", at: t, crack: R.crack !== false, hole: R.hole !== false, seed: hash(A.key || "rf") % 997, _stage: S };
            const g = el("g", {}, S.back || null);
            S.objs.push({ o: o2, g, E: OBJ.wood_break.make(g, o2), sortable: false });
          }
          (S._e46Roof || hid46(S, "_e46Roof", [])).push({ actor: A.key, t, tl, x, y });
        }
        A.do = [...keep, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      }
    }

    function postE046(S) {
      if (!S || !V24 || !V24.pose) return;
      const dur = Math.max(0.5, S.shotDur || 8);

      // A) `water_cannon` `water_sweep`: sweep bonnet/roof climbers off adjacent vehicles + knock down crowd zombies
      const cannons = (S.objs || []).map((x) => x.o).filter((o) => o && o.type === "vehicle" && o.kind === "water_cannon" && o._v24 && o.water_sweep);
      if (cannons.length) {
        const K_WC = V24.KIND.water_cannon;
        const climbers = (S.list || []).filter((A) => A && A._cl46 && A.ride);
        for (const wc of cannons) {
          const cfg = wc.water_sweep === true ? {} : wc.water_sweep;
          const radK = cfg.radius ?? 72;
          const samples = [];
          for (let t = 0; t <= dur + 1e-6; t += 1 / 30) {
            const P = V24.pose(wc, t);
            const J = K_WC.jetWorld ? K_WC.jetWorld(wc, t, P) : null;
            if (J) samples.push({ t, P, J });
          }
          hid46(wc, "_pz24", null);
          if (!samples.length) continue;

          // Sweep bonnet / roof climbers when jet polyline passes near them
          for (const A of climbers) {
            const cl = A._cl46;
            if (cl.swept_at != null || cl._sweptAt != null) continue;
            const vo = objById46(S, A.ride);
            if (!vo || !vo._v24) continue;
            const K = V24.KIND[vo.kind || "van"] || V24.KIND.van;
            const baseSeat = (K.seats && (K.seats[cl.zone] || K.seats.bonnet || K.seats.roof)) || [100, 75, 0];
            const loc = [baseSeat[0] + (cl.dx ?? 0), baseSeat[1] + (cl.dy ?? 0), baseSeat[2] + (cl.dz ?? 0)];
            for (const sp of samples) {
              if (sp.t < (cl.at ?? 0) + 0.15) continue;
              const Pv = V24.pose(vo, sp.t);
              const q = Pv.spt(loc);
              const thr = radK * Math.max(0.35, Pv.s);
              // Closest point on jet segment p0 -> pHit
              const ax = sp.J.p0[0], ay = sp.J.p0[1], bx = sp.J.pHit[0], by = sp.J.pHit[1];
              const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
              const u = clamp(((q[0] - ax) * vx + (q[1] - ay) * vy) / l2, 0, 1);
              const d = Math.hypot(q[0] - (ax + vx * u), q[1] - (ay + vy * u));
              if (d <= thr) {
                cl._sweptAt = Math.round(sp.t * 1000) / 1000;
                cl._sweepDir = [vx, vy];
                break;
              }
            }
            hid46(vo, "_pz24", null);
          }

          // Crowd sweep under water cannon jet impact
          if (cfg.crowd !== false && (S.crowds || []).length) {
            const cRad = cfg.crowdRadius ?? 86;
            for (const cw of S.crowds || []) {
              const C = cw.C, members = cw.m;
              if (!C || !members || !members.length) continue;
              const out = (C._kills && C._kills.length === members.length) ? C._kills.slice() : new Array(members.length).fill(null);
              members.forEach((m, i) => {
                if (out[i] != null) return;
                for (const sp of samples) {
                  const p = crowdState(C, m, crowdClock(C, sp.t));
                  const q = sp.J.pHit;
                  if (Math.hypot(p.x - q[0], (p.y - q[1]) * 1.6) <= cRad * Math.max(0.4, sp.P.s)) {
                    out[i] = { t: crowdClock(C, sp.t), style: i % 2 ? "thrown" : "back", fx: true, dur: 0.45 };
                    break;
                  }
                }
              });
              hid46(C, "_kills", out);
            }
          }
        }
      }

      // B) Front-bumper `ram_barrier` + `plow_crowd` check for 3-D `water_cannon` and `riot_van`
      const plowVehs = (S.objs || []).map((x) => x.o).filter((o) => o && o.type === "vehicle" && o._v24 && o.plow_crowd && (o.kind === "water_cannon" || o.kind === "riot_van"));
      if (plowVehs.length && (S.crowds || []).length) {
        const FALL = ["side", "back", "fwd", "spin"];
        for (const vo of plowVehs) {
          const cfg = vo.plow_crowd === true ? {} : vo.plow_crowd;
          const rad = cfg.radius ?? (vo.ram_barrier ? 115 : 95);
          const tFrom = cfg.from ?? 0;
          const K = V24.KIND[vo.kind] || {};
          const noseX = (K.foot ? K.foot[1] : 160) - 10;
          const pts = [];
          for (let ts = tFrom; ts <= dur; ts += 0.05) {
            const P = V24.pose(vo, ts);
            const nose = P.gpt(noseX, 0);
            pts.push([ts, nose[0], nose[1], rad * Math.max(0.4, P.s)]);
          }
          hid46(vo, "_pz24", null);
          for (const cw of S.crowds || []) {
            const C = cw.C, members = cw.m;
            if (!C || !members || !members.length) continue;
            const out = (C._kills && C._kills.length === members.length) ? C._kills.slice() : new Array(members.length).fill(null);
            members.forEach((m, i) => {
              if (out[i] != null) return;
              for (const [ts, nx, ny, r] of pts) {
                const p = crowdState(C, m, crowdClock(C, ts));
                if (Math.hypot(p.x - nx, (p.y - ny) * 1.8) <= r) {
                  out[i] = { t: crowdClock(C, ts), style: cfg.style || FALL[i % FALL.length], fx: true, dur: cfg.dur ?? 0.45 };
                  break;
                }
              }
            });
            hid46(C, "_kills", out);
          }
        }
      }
    }

    HOOKS.onMount("e046_riot", { pre: preE046, post: postE046 });

    // ================================================================ 7. JOINTS HOOK (`crank_paddle` spindle orbit & `beam.crush` hand lock)
    const ik46 = window.H2 && window.H2.ik;
    const L46 = window.H2 && window.H2.L;
    HOOKS.onJoints("e046_riot_joints", (A, st, t, depth, J) => {
      if (!A || depth || !st || !J || !J.sh || !J.hand || !ik46 || !L46) return J;

      // 1) `crank_paddle` hand orbit around lock paddle spindle
      if (A._crank46) {
        const cr = A._crank46.find((c) => t >= c.t0 - 0.15 && t < c.t1 + 0.15);
        if (cr && OBJ.canal_lock && OBJ.canal_lock._geom46) {
          const G = OBJ.canal_lock._geom46(cr.lk, t, A._crankS || CUR);
          const u = clamp((t - cr.t0) / Math.max(0.1, cr.t1 - cr.t0), 0, 1);
          const ang = u * cr.turns * Math.PI * 2;
          const sp = G.padPos, rPx = 10 * G.s;
          const tx = sp[0] + Math.cos(ang) * rPx, ty = sp[1] - 26 * G.s + Math.sin(ang) * rPx;
          const hs = (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1);
          const f = st.face || 1;
          const T = [((tx - st.x) * f) / hs, (ty - st.y) / hs];
          const w = sm46(clamp((t - cr.t0 + 0.15) / 0.2, 0, 1)) * (1 - sm46(clamp((t - cr.t1) / 0.15, 0, 1)));
          if (w > 0.01) {
            const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
            for (const i of [0, 1]) {
              const Ti = [T[0] + (i === 0 ? -2.5 : 0), T[1] + (i === 0 ? 1 : 0)];
              const [e, h] = ik46(J.sh, Ti, L46.upper, L46.lower, "down");
              out.elbow[i] = [lerp(J.elbow[i][0], e[0], w), lerp(J.elbow[i][1], e[1], w)];
              out.hand[i] = [lerp(J.hand[i][0], h[0], w), lerp(J.hand[i][1], h[1], w)];
            }
            return out;
          }
        }
      }

      // 2) `beam.crush` hand locked at the lock beam stop pinch point
      if (A._crush46) {
        const cr = A._crush46;
        if (t >= cr.t0 - 0.18 && t < cr.tFree + 0.2) {
          const G = OBJ.canal_lock && OBJ.canal_lock._geom46 ? OBJ.canal_lock._geom46(cr.lk, t, CUR) : null;
          if (G) {
            const hs = (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1);
            const f = st.face || 1;
            const T = [((G.crushPt[0] - st.x) * f) / hs, (G.crushPt[1] - st.y) / hs];
            const w = sm46(clamp((t - cr.t0 + 0.18) / 0.18, 0, 1)) * (1 - sm46(clamp((t - cr.tFree) / 0.2, 0, 1)));
            if (w > 0.01) {
              const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
              const i = cr.handIdx;
              const [e, h] = ik46(J.sh, T, L46.upper, L46.lower, "down");
              out.elbow[i] = [lerp(J.elbow[i][0], e[0], w), lerp(J.elbow[i][1], e[1], w)];
              out.hand[i] = [lerp(J.hand[i][0], h[0], w), lerp(J.hand[i][1], h[1], w)];
              return out;
            }
          }
        }
      }

      return J;
    });

    // ================================================================ 8. FOLEY EVENTS (`H2Stage.E046.events`, chained into `H2Stage.E039B.events`)
    function eventsE046(S) {
      const ev = [];
      if (!S) return ev;
      const dur = (S.shotDur || 30) + 0.5;
      for (const ob of S.objs || []) {
        const o = ob.o;
        if (!o) continue;
        const id = o.id || o.type || "o";
        try {
          // Water cannon high-pressure jet stream
          if (o.type === "vehicle" && o.kind === "water_cannon" && o.jet) {
            const jets = o.jet === true ? [[0, dur]] : (Array.isArray(o.jet[0]) ? o.jet : [o.jet]);
            for (const [a, b] of jets) {
              const t0 = Math.max(0.02, a ?? 0), t1 = Math.min(dur, b ?? dur);
              for (let t = t0; t < t1 - 0.1; t += 1.4) {
                ev.push({ T: t, g: "spray-ext", why: "water cannon blasts high-pressure water jet", key: `e46wcj_${id}_${t.toFixed(1)}`, x: o.x ?? 960, vol: 0.92 });
              }
            }
          }
          // 3-D rollover `tip` crash + dust
          if (o.type === "vehicle" && o.tip && o._v24 && !o.tip.done) {
            const tHit = (o.tip.at ?? 0) + (o.tip.dur ?? 1.0) * 0.9;
            if (tHit >= 0 && tHit < dur) {
              ev.push({ T: tHit, g: "cabin-crash", why: "riot van rolls onto its side", key: `e46tip_${id}`, x: o.x ?? 960, vol: 1.0 });
              ev.push({ T: tHit + 0.08, g: "dust-rumble", why: "impact dust billows under rolled van", key: `e46tipd_${id}`, x: o.x ?? 960, vol: 0.8 });
            }
          }
          // Canal lock paddles & beam crush
          if (o.type === "canal_lock") {
            const pad = o._paddle46 ?? o.paddle;
            if (Array.isArray(pad) && pad.length >= 2) {
              const t0 = Math.max(0.05, pad[0][0]), t1 = Math.min(dur, pad[pad.length - 1][0]);
              for (let t = t0; t < t1; t += 1.8) {
                ev.push({ T: t, g: "e40-river-roar", why: "canal lock sluice paddles churn water", key: `e46lkp_${id}_${t.toFixed(1)}`, x: o.x ?? 960, vol: 0.72 });
              }
            }
            if (o.beam && o.beam.crush && Number.isFinite(o.beam.crush.t) && o.beam.crush.t >= 0 && o.beam.crush.t < dur) {
              const tc = o.beam.crush.t;
              ev.push({ T: tc, g: "e40-gate-slam", why: "lock balance beam slams against masonry stop", key: `e46lkc_${id}`, x: o.x ?? 960, vol: 0.95 });
              ev.push({ T: tc + 0.04, g: "hurt-m", why: "hand caught by swinging lock beam", key: `e46lkh_${id}`, x: o.x ?? 960, actor: o.beam.crush.actor, vol: 0.88 });
            }
          }
        } catch (e) { /* safe */ }
      }
      // Climbers swept off bonnets
      for (const A of S.list || []) {
        if (A && A._cl46) {
          const ts = A._cl46.swept_at ?? A._cl46._sweptAt;
          if (ts != null && ts >= 0 && ts < dur) {
            ev.push({ T: ts, g: "splash-body", why: "climber blasted off bonnet by water cannon", key: `e46sw_${A.key}`, x: A.x ?? 960, vol: 0.85 });
          }
        }
        if (A && A._crank46) {
          for (const c of A._crank46) {
            for (let q = 1; q <= c.turns * 3; q++) {
              const T = c.t0 + ((c.t1 - c.t0) * q) / (c.turns * 3);
              if (T >= 0 && T < dur) ev.push({ T, g: "e40-ratchet", why: "windlass cranks canal lock paddle", key: `e46cr_${A.key}_${q}`, actor: A.key, vol: 0.6 });
            }
          }
        }
      }
      // Roof fall_through
      for (const rf of S._e46Roof || []) {
        if (rf.t >= 0 && rf.t < dur) {
          ev.push({ T: Math.max(0, rf.t - 0.04), g: "cp-creak", why: "plywood roof groans", key: `e46rfc_${rf.actor}`, x: rf.x, vol: 0.8 });
          ev.push({ T: rf.t, g: "cp-crash-wood", why: "plywood roof snaps underfoot", key: `e46rfb_${rf.actor}`, x: rf.x, vol: 1.0 });
          ev.push({ T: rf.tl, g: "fall-wood", why: "body drops into floor below", key: `e46rfl_${rf.actor}`, x: rf.x, vol: 0.9 });
        }
      }
      return ev;
    }

    const W46 = window.H2Stage || (window.H2Stage = {});
    W46.E046 = { events: eventsE046 };
    if (W46.E039B && !W46.E039B._e46) {
      const ev0 = W46.E039B.events;
      W46.E039B = { ...W46.E039B, events: (S) => (ev0 ? ev0(S) : []).concat(eventsE046(S)), _e46: true };
    }
  }
  // ---- H2-E046 stage pass END
