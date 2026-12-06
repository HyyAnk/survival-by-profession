  // ================================================================ H2-E042 ENGINE PASS E · V-PLOW STALLED-CAR PARTING (`plow_shove`) & 3-D `suv` (stage, 2026-12-06)
  // Highway breakout scenes (Day 30 Viaduct Mass Kill #1): stalled 3-D vehicles (`car`, `suv`, `van`, `pickup`, `saloon`, `police_car`, etc.)
  // violently shoved aside into the guardrails by the oncoming `iron_beast` V-plow, opening a clear lane for the trailing motorcycles.
  // Strictly 100% opt-in (new `plow_shove` key on `vehicle` + new 3-D kind `suv`): zero diff on any existing shot.
  //   · Vehicle opt-in key `plow_shove`:
  //     `{ by?: "<plow_vehicle_id>", at?: number, to: [x, y], yawTo?: deg, roll?: deg, jolt_roll?: deg, dur?: 0.62, hit_dist?: px, done?: false, sparks?: true }`
  //   · Vehicle kind `suv`: 3-D boxy 5-door highway SUV (`driver`, `passenger`, `back`, `back2` seats, roof rails, rear hatch glass).
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const hidE = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const frE = (s) => {
      let h = 2166136261; s = String(s);
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
      return (h >>> 0) / 4294967296;
    };
    const VIEW_YAW = { front: 90, rear: -90, three_quarter: 32, rear_quarter: -32, side: 0 };

    // ================================================================ 1. OPT-IN 3-D VEHICLE KIND `suv`
    if (V24 && V24.kit && V24.KIND && !V24.KIND.suv) {
      const K3 = V24.kit;
      const { loft, box, ring8, N8, onBand, quadOn, lampQ, wheelSet, mirrorArm, interior, archPts, addFlat, faceZ, PLASTIC, CHROME, TYRE, INT } = K3;
      const W2 = 54, L = 278;
      const K_SUV = {
        L, W: 2 * W2, halfW: W2, foot: [-138, 140, -W2, W2], wb: 184, pivot: [0, 0, 0], vib: 0.45, sinkDepth: 18, color: "#3d5368",
        cabin: [-12, 58, 0],
        seats: { driver: [18, 16, -25], passenger: [18, 16, 25], back: [-36, 17, -25], back2: [-36, 17, 25] },
        seatPose: { driver: "drive" }, front: [],
        points: {
          nose: [140, 28, 0], tail: [-138, 34, 0], roof: [-18, 98, 0],
          wheel: [92, 21, W2], window: [16, 72, W2],
          door: (o) => [20, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 14)],
        },
        exhaust: { p: [-136, 15, 28], back: 24, up: 0.45 }, beam: [140, W2], smokeAt: [112, 58, 0], hitch: [-144, 20, 0],
        build(o) {
          const col = o.color || this.color, roofC = o.roof || col, parts = [], lines = [];
          const clr = 16, fas = 46, belt = 58, roof = 98;
          // sculpted SUV hood + front grille & headlamps
          const nA = ring8(54, 140, -W2, W2, clr, 14, 0), nB = ring8(54, 139, -W2, W2, fas, 14, 0), nC = ring8(54, 130, -W2 + 2, W2 - 2, belt, 16, 0);
          parts.push({
            M: loft([nA, nB, nC], N8),
            mat: { fill: col, keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } },
            dec: [
              { p: quadOn(nA, nB, 0, 0.03, 0.25, 0.52, 0.92), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
              { p: quadOn(nA, nB, 0, 0.75, 0.97, 0.52, 0.92), n: [1, 0, 0], role: "head", halo: 15, stroke: INK, sw: 0.7 },
              { p: quadOn(nA, nB, 0, 0.28, 0.72, 0.36, 0.92), n: [1, 0, 0], fill: "#1d2126", stroke: INK, sw: 0.7 },
              ...[0.50, 0.66, 0.82].map((v) => ({ p: [onBand(nA, nB, 0, 0.30, v), onBand(nA, nB, 0, 0.70, v)], n: [1, 0, 0], open: true, stroke: CHROME, sw: 0.9 })),
              { p: quadOn(nA, nB, 1, 0.2, 0.8, 0.3, 0.5), n: [0.7, 0, -0.7], role: "ind", halo: 7 },
              { p: quadOn(nA, nB, 7, 0.2, 0.8, 0.3, 0.5), n: [0.7, 0, 0.7], role: "ind", halo: 7 },
            ],
          });
          // full-length 5-door SUV lower body tub + rear tailgate lower panel
          const tA = ring8(-138, 54, -W2, W2, clr, 0, 10), tB = ring8(-137, 54, -W2, W2, belt, 0, 10);
          const uT = (x, i) => (i === 2 ? (tA[2][0] - x) / (tA[2][0] - tA[3][0]) : (x - tA[6][0]) / (tA[7][0] - tA[6][0]));
          const tDec = [
            lampQ(-138.2, 38, 55, -W2 + 3, -W2 + 16, -1, "tail", 11),
            lampQ(-138.2, 38, 55, W2 - 16, W2 - 3, -1, "tail", 11),
            { p: [[-138.2, 34, -18], [-138.2, 34, 18], [-138.2, 44, 18], [-138.2, 44, -18]], n: [-1, 0, 0], fill: "#23272c", stroke: INK, sw: 0.5 },
          ];
          for (const [i, s] of [[2, -1], [6, 1]]) {
            for (const x of [-4, -64]) tDec.push({ p: [onBand(tA, tB, i, uT(x, i), 0.08), onBand(tA, tB, i, uT(x, i), 0.98)], n: [0, 0, s], open: true, stroke: shadeHex(col, 0.56), sw: 0.7 });
            for (const x of [10, -48]) tDec.push({ p: quadOn(tA, tB, i, uT(x + 6, i), uT(x - 6, i), 0.78, 0.85), n: [0, 0, s], fill: "#23272c", stroke: "none" });
            tDec.push({ p: quadOn(tA, tB, i, 0, 1, 0, 0.14), n: [0, 0, s], fill: PLASTIC, stroke: INK, sw: 0.4 });
          }
          parts.push({ M: loft([tA, tB], N8), mat: { fill: col, inner: true, innerFill: INT, skip: ["top"], keys: { F0: { innerOnly: true } } }, dec: tDec });
          // tall station-wagon / SUV glass greenhouse with B & C pillars + rear hatch glass
          const gA = ring8(-136, 54, -W2 + 1, W2 - 1, belt, 8, 8), gB = ring8(-122, 24, -W2 + 7, W2 - 7, roof, 6, 6);
          const uG = (x, i, r) => (i === 2 ? (r[2][0] - x) / (r[2][0] - r[3][0]) : (x - r[6][0]) / (r[7][0] - r[6][0]));
          const gDec = [];
          for (const [i, s] of [[2, -1], [6, 1]]) {
            for (const xp of [-4, -64]) {
              const a1 = uG(xp + 3.5, i, gA), b1 = uG(xp - 3.5, i, gA), a2 = clamp(uG(xp + 3, i, gB), 0, 1), b2 = clamp(uG(xp - 3, i, gB), 0, 1);
              gDec.push({ p: [onBand(gA, gB, i, Math.min(a1, b1), 0), onBand(gA, gB, i, Math.max(a1, b1), 0), onBand(gA, gB, i, Math.max(a2, b2), 1), onBand(gA, gB, i, Math.min(a2, b2), 1)], n: [0, 0.22, s], fill: col, stroke: INK, sw: 0.65 });
            }
          }
          parts.push({
            M: loft([gA, gB], N8),
            mat: { fill: col, inner: true, innerFill: INT, glassFill: o.glassColor || "#9fc0cf", glassA: o.glass ?? 0.42, glassFrame: "#181b1f", skip: ["bot"], keys: { F0: { glass: true }, L0: { glass: true }, R0: { glass: true }, B0: { glass: true }, top: { fill: roofC } } },
            dec: gDec,
          });
          // roof luggage rails + rugged dark bumpers
          for (const s of [-1, 1]) {
            const zr = s * (W2 - 11);
            lines.push({ pts: [[[-114, roof + 0.5, zr], [-110, roof + 4, zr], [14, roof + 4, zr], [18, roof + 0.5, zr]]], st: { col: "#2a2e33", w: 1.8, inkW: 0.9 } });
            mirrorArm(parts, 46, belt + 1, W2 + 4, s, PLASTIC);
          }
          parts.push({ M: loft([ring8(132, 144, -W2 - 1, W2 + 1, 14, 10, 0), ring8(132, 144, -W2 - 1, W2 + 1, 27, 10, 0)], N8), mat: { fill: "#383d43", lw: 1.6, z: faceZ([1, 0, 0], [138, 20, 0]) } });
          parts.push({ M: loft([ring8(-142, -131, -W2 - 1, W2 + 1, 15, 0, 8), ring8(-142, -131, -W2 - 1, W2 + 1, 27, 0, 8)], N8), mat: { fill: "#383d43", lw: 1.6, z: faceZ([-1, 0, 0], [-138, 20, 0]) } });
          interior(o, parts, lines, { rows: [{ x: 10 }, { x: -44, bench: true }], sz: 25, sw: 26, y0: 30, h: 34, dx0: 40, dx1: 52, dy: 56, dz: W2 - 4 });
          const wheels = wheelSet([
            { x: 92, r: 21, w: 20, z: W2 - 12, steer: 1 }, { x: 92, r: 21, w: 20, z: -W2 + 12, steer: 1 },
            { x: -92, r: 21, w: 20, z: W2 - 12 }, { x: -92, r: 21, w: 20, z: -W2 + 12 },
          ], o.tyre || TYRE, o.rims || "#b8bec5");
          const extra = (E, o2, t, P, D) => {
            for (const w of wheels) {
              const s = Math.sign(w.z);
              addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.22, clr, s * (W2 + 0.3)), n: [0, 0, s], fill: "#17191b", stroke: INK, sw: 0.8 }], [w.x, w.r, w.z], 3);
            }
          };
          return { parts, lines, wheels, extra };
        },
      };
      V24.KIND.suv = K_SUV;
      if (!VEH.suv) {
        VEH.suv = { ...VEH.car, L, color: "#3d5368", wheels: [[-92, 21], [92, 21]], seats: { driver: [18, -18], passenger: [-18, -18], back: [-46, -18], back2: [-72, -18] } };
        Object.defineProperty(VEH.suv, "m24seats", { value: ["driver", "passenger", "back", "back2"], enumerable: false, configurable: true });
      }
    }

    // ================================================================ 2. `plow_shove` KINEMATICS, SPARKS & FOLEY
    function applyPlowShoveDyn(o, t, P, K) {
      const Q = o._ps42;
      if (!Q || !V24 || !V24.kit) return;
      let u = 0, e = 0, jolt = 0;
      if (Q.done) {
        u = 1; e = 1;
      } else if (Q.tHit != null && t > Q.tHit) {
        if (t >= Q.tHit + Q.dur) {
          u = 1; e = 1;
        } else {
          u = clamp((t - Q.tHit) / Q.dur, 0, 1);
          e = 1 - Math.pow(1 - u, 3); // heavy expoOut shove into guardrail
          jolt = Math.sin(u * Math.PI) * Q.joltRoll;
        }
      }
      const gx = lerp(Q.x0, Q.x1, e);
      const gy = lerp(Q.y0, Q.y1, e);
      const S = o._stage, C = P.C;
      const lift = P.ground ? P.ground[2] : 0;
      const w = V24.kit.toW(C, gx, gy), sCam = C.F / Math.max(1e-3, w[1]);
      const sReq = o.s || (S ? scaleAt(S.plate, gy, M13() ? gx : undefined) : sCam);
      const kS = sReq / sCam;
      P.kS = kS;
      P.ground = [gx, gy, lift];
      P.c = [w[0], lift / sCam, w[1] + K.halfW * kS];
      const yawCur = lerp(Q.yaw0, Q.yaw1, e);
      P.psi = Q.f0 > 0 ? (Q.vYaw + yawCur) : (180 - (Q.vYaw + yawCur));
      P.roll = Q.roll1 * e + jolt;
      if (u > 0 && u < 1) P.pitch += Math.sin(u * Math.PI * 2) * 1.6 * (1 - u);
      P.steer = 0;
      // Keep ground x/y synced on the mounted clone so PLX28 depth & z-sorting stay locked to the shoved footprint
      o.x = gx;
      o.y = gy;
    }

    function wrapKindDyn(K) {
      if (!K || K._e42eShove) return;
      const dyn0 = K.dyn;
      K.dyn = function (o, t, P, K2) {
        if (dyn0) dyn0.call(this, o, t, P, K2);
        if (o && o._ps42) applyPlowShoveDyn(o, t, P, K2 || K);
      };
      hidE(K, "_e42eShove", true);
    }

    if (V24 && V24.KIND) {
      for (const k of Object.keys(V24.KIND)) wrapKindDyn(V24.KIND[k]);
    }

    function drawPlowShoveSparks(E, o, t, P, D) {
      const Q = o._ps42;
      if (!Q || Q.done || !Q.sparks || Q.tHit == null || !V24 || !V24.kit) return;
      const tau = t - Q.tHit, sDur = 0.42;
      if (tau < 0 || tau > sDur) return;
      const u = tau / sDur, sc = Math.max(0.15, P.s || 1);
      const { circD, polyD } = V24.kit;
      const imp = P.spt(Q.impLocal || [0, 26, 0]);
      if (!Number.isFinite(imp[0]) || !Number.isFinite(imp[1])) return;
      const ox = Q.outX, oy = Q.outY;

      // 1) Initial white-hot steel crunch flash at V-plow / fender contact (0..0.09 s)
      if (tau < 0.09) {
        const kF = 1 - tau / 0.09;
        D.fx.push({ d: circD(imp, 28 * sc * (0.6 + 0.4 * kF)), fill: "#ff9d2e", op: 0.55 * kF, stroke: "none", sw: 0 });
        D.fx.push({ d: circD(imp, 13 * sc * (0.5 + 0.5 * kF)), fill: "#fffbe6", op: 0.92 * kF, stroke: "none", sw: 0 });
      }

      // 2) Grey-brown tyre-skid dust + scraped paint puffs billowing from impact fender & tyres
      const baseG = P.gpt(0, 0);
      for (let k = 0; k < 6; k++) {
        const rk = frE(Q.seed + "|dp" + k);
        const age = clamp((u - k * 0.06) / 0.82, 0, 1);
        if (age <= 0 || age >= 1) continue;
        const src = k < 3 ? imp : baseG;
        const px = src[0] + (ox * (12 + 54 * rk) + (rk - 0.5) * 28) * sc * age;
        const py = src[1] + (oy * (8 + 32 * rk) - (14 + 24 * rk) * age) * sc;
        const rad = (7 + (22 + 12 * rk) * age) * sc;
        D.fx.push({ d: circD([px, py], rad), fill: k % 2 ? "#8c8479" : "#5c6168", op: 0.46 * (1 - age), stroke: "none", sw: 0 });
      }

      // 3) Sheared dark steel / paint trim chips tumbling away
      for (let k = 0; k < 4; k++) {
        const ra = frE(Q.seed + "|fa" + k), rs = frE(Q.seed + "|fs" + k);
        const ang = Math.atan2(oy - 0.45, ox) + (ra - 0.5) * 1.3;
        const spd = (85 + 125 * rs) * sc;
        const fx = imp[0] + Math.cos(ang) * spd * tau;
        const fy = imp[1] + Math.sin(ang) * spd * tau + 0.5 * 520 * sc * tau * tau;
        const sz = (2.4 + 2.8 * rs) * sc * (1 - u * 0.3);
        const rot = tau * 18 + k * 1.7;
        const tri = [
          [fx + Math.cos(rot) * sz, fy + Math.sin(rot) * sz],
          [fx + Math.cos(rot + 2.1) * sz * 1.2, fy + Math.sin(rot + 2.1) * sz * 1.2],
          [fx + Math.cos(rot + 4.2) * sz * 0.9, fy + Math.sin(rot + 4.2) * sz * 0.9],
        ];
        D.fx.push({ d: polyD(tri), fill: k % 2 ? (o.color || "#4a5562") : "#262a30", stroke: INK, sw: Math.max(0.6, 0.85 * sc), op: 0.9 * (1 - u * 0.8) });
      }

      // 4) Crisp bright orange / yellow / white grinding metal sparks spraying off fender edge
      const baseAng = Math.atan2(oy - 0.52, ox);
      for (let k = 0; k < 14; k++) {
        const ra = frE(Q.seed + "|sa" + k), rv = frE(Q.seed + "|sv" + k);
        const tStart = (k % 4) * 0.035;
        const tk = tau - tStart;
        if (tk <= 0) continue;
        const uk = clamp(tk / (sDur - tStart), 0, 1);
        const ang = baseAng + (ra - 0.5) * 1.75;
        const spd = (130 + 210 * rv) * sc;
        const x1 = imp[0] + Math.cos(ang) * spd * tk;
        const y1 = imp[1] + Math.sin(ang) * spd * tk + 0.5 * 480 * sc * tk * tk;
        const tailDt = Math.max(0.012, tk - 0.045 * (1 - uk * 0.4));
        const x0 = imp[0] + Math.cos(ang) * spd * tailDt;
        const y0 = imp[1] + Math.sin(ang) * spd * tailDt + 0.5 * 480 * sc * tailDt * tailDt;
        const col = k % 3 === 0 ? "#ffffff" : k % 3 === 1 ? "#ffd85a" : "#ff7a1f";
        D.fx.push({
          d: `M${f1(x0)},${f1(y0)} L${f1(x1)},${f1(y1)}`,
          fill: "none",
          stroke: col,
          sw: Math.max(1.1, (2.7 - 1.1 * uk) * sc),
          op: 0.96 * (1 - uk * 0.85),
        });
      }
    }

    function wrapShoveExtra(m) {
      if (!m || m._e42eExtra) return;
      const ex0 = m.extra;
      m.extra = function (E, o2, t, P, D, S) {
        if (ex0) ex0.call(this, E, o2, t, P, D, S);
        if (o2 && o2._ps42) drawPlowShoveSparks(E, o2, t, P, D);
      };
      hidE(m, "_e42eExtra", true);
    }

    if (OBJ.vehicle && !OBJ.vehicle._e42eShoveMake) {
      const mkV0 = OBJ.vehicle.make;
      OBJ.vehicle.make = (g, o, id) => {
        if (o && (o.plow_shove || o.kind === "suv") && o.mesh == null) hidE(o, "mesh", true);
        if (o && (o.plow_shove || o.kind === "suv" || o.kind === "iron_beast" || o.kind === "plow_truck")) {
          for (const rk of ["run", "lights", "beacon", "hazard"]) if (o[rk] === true) o[rk] = [[-1, 1e9]];
        }
        if (o && o.plow_shove) {
          hidE(o, "_psOrigX", o.x);
          hidE(o, "_psOrigY", o.y);
          hidE(o, "_psOrigYaw", o.yaw);
          hidE(o, "steer", false);
        }
        const E = mkV0(g, o, id);
        if (o && o.plow_shove && E) {
          if (E.K) wrapKindDyn(E.K);
          if (E.m) wrapShoveExtra(E.m);
        }
        return E;
      };
      hidE(OBJ.vehicle, "_e42eShoveMake", true);
    }

    function postPlowShove(S) {
      if (!V24 || !V24.pose || !S) return;
      const evOut = [];
      const Tmax = Math.max(0.5, S.shotDur || 8, (S.shot && S.shot.stage && S.shot.stage.time && S.shot.stage.time.dur) || 0);
      for (let idx = 0; idx < (S.objs || []).length; idx++) {
        const ob = S.objs[idx], o = ob && ob.o;
        if (!o || o.type !== "vehicle" || !o.plow_shove || !o._v24) continue;
        const ps = o.plow_shove;
        // Prime camera & baseline timeline cache at the pre-shove origin before attaching _ps42
        hidE(o, "_ps42", null);
        const P0 = V24.pose(o, 0);
        hidE(o, "_pz24", null);

        const x0 = Number.isFinite(o._psOrigX) ? o._psOrigX : (Number.isFinite(o.x) ? o.x : 960);
        const y0 = Number.isFinite(o._psOrigY) ? o._psOrigY : (Number.isFinite(o.y) ? o.y : 720);
        const rawYaw = o._psOrigYaw;
        const yaw0 = typeof rawYaw === "number" ? rawYaw : Array.isArray(rawYaw) ? keyAt(rawYaw, 0, 0) : 0;
        const hasTo = Array.isArray(ps.to) && ps.to.length >= 2 && Number.isFinite(ps.to[0]) && Number.isFinite(ps.to[1]);
        const x1 = hasTo ? ps.to[0] : x0;
        const y1 = hasTo ? ps.to[1] : y0;
        const yaw1 = typeof ps.yawTo === "number" ? ps.yawTo : yaw0;
        const roll1 = typeof ps.roll === "number" ? ps.roll : 0;
        const joltRoll = typeof ps.jolt_roll === "number" ? ps.jolt_roll : (ps.roll != null ? (ps.roll >= 0 ? 6 : -6) : (y1 < y0 ? -6 : 6));
        const dur = Math.max(0.05, typeof ps.dur === "number" ? ps.dur : 0.62);
        const done = ps.done === true;

        let tHit = null, srcPt = null;
        const byOb = ps.by ? (S.objs || []).find((x) => x.o && x.o.id === ps.by && x.o._v24) : null;
        const byObj = byOb ? byOb.o : null;

        if (!done) {
          if (typeof ps.at === "number") {
            tHit = ps.at;
            if (byObj) {
              const Pb = V24.pose(byObj, Math.max(0, tHit));
              srcPt = Pb.spt([256, 22, 0]);
              hidE(byObj, "_pz24", null);
            }
          } else if (byObj) {
            for (let t = 0; t <= Tmax + 1e-6; t += 1 / 30) {
              const Pb = V24.pose(byObj, t);
              const prow = Pb.spt([256, 22, 0]);
              const wingL = Pb.spt([198, 22, -86]);
              const wingR = Pb.spt([198, 22, 86]);
              const thr = typeof ps.hit_dist === "number" ? ps.hit_dist : 92 * Pb.s;
              const dP = Math.hypot(prow[0] - x0, prow[1] - y0);
              const dL = Math.hypot(wingL[0] - x0, wingL[1] - y0);
              const dR = Math.hypot(wingR[0] - x0, wingR[1] - y0);
              const dMin = Math.min(dP, dL, dR);
              if (dMin <= thr) {
                tHit = Math.round(t * 1000) / 1000;
                srcPt = dL <= dP && dL <= dR ? wingL : dR <= dP ? wingR : prow;
                break;
              }
            }
            hidE(byObj, "_pz24", null);
          }
        }

        // Pick closest 3-D fender/bumper edge on the stalled vehicle facing the plow impact
        const K = (ob.E && ob.E.K) || (V24.KIND && V24.KIND[o.kind || "car"]) || { foot: [-125, 125, -50, 50], halfW: 50 };
        const dxS = x1 - x0, dyS = y1 - y0, lenS = Math.hypot(dxS, dyS) || 1;
        const outX = Math.hypot(dxS, dyS) > 1 ? dxS / lenS : 0;
        const outY = Math.hypot(dxS, dyS) > 1 ? dyS / lenS : -1;
        const refPt = srcPt || [x0 - outX * 70, y0 - outY * 70];
        let impLocal = [K.foot[0] * 0.82, 26, 0], bestD = Infinity;
        if (P0 && P0.spt) {
          const xs = [K.foot[0] * 0.85, 0, K.foot[1] * 0.85];
          const zs = [-K.halfW, 0, K.halfW];
          for (const lx of xs) {
            for (const lz of zs) {
              if (lx === 0 && lz === 0) continue;
              const sp = P0.spt([lx, 26, lz]);
              const d = Math.hypot(sp[0] - refPt[0], sp[1] - refPt[1]);
              if (d < bestD) { bestD = d; impLocal = [lx, 26, lz]; }
            }
          }
        }

        const Q = {
          done,
          tHit,
          dur,
          x0, y0,
          x1, y1,
          yaw0, yaw1,
          roll1,
          joltRoll,
          sparks: ps.sparks !== false,
          impLocal,
          outX,
          outY,
          seed: `ps42_${S.seed || ""}_${o.id || idx}`,
          f0: o._f0 ?? o.face ?? 1,
          vYaw: VIEW_YAW[o.view] ?? 0,
        };
        hidE(o, "_ps42", Q);
        hidE(o, "_pz24", null);
        // Prime t = 0 pose so initial o.x/o.y/o._z reflect done:true immediately
        V24.pose(o, 0);
        hidE(o, "_pz24", null);

        if (!done && tHit != null && ps.sound !== false) {
          evOut.push({
            T: tHit,
            g: "cp-scrape-metal",
            vol: 0.9,
            why: "V-plow rams stalled car aside",
            key: `ps42_${o.id || idx}_${tHit.toFixed(2)}`,
            x: x0,
          });
        }
      }
      hidE(S, "_e42eShoveEv", evOut);
    }

    HOOKS.onMount("e042e_plow_shove", { post: (S) => { try { postPlowShove(S); } catch (e) { /* keep shot safe */ } } });

    function events42E(S) {
      return (S && S._e42eShoveEv) ? S._e42eShoveEv.slice() : [];
    }

    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E042B = window.H2Stage.E042B || { _ev: [] };
    window.H2Stage.E042B._ev = window.H2Stage.E042B._ev || [];
    window.H2Stage.E042B._ev.push(events42E);
    window.H2Stage.E042B.events = (S) => (window.H2Stage.E042B._ev || []).flatMap((fn) => { try { return fn(S) || []; } catch (e) { return []; } });
    window.H2Stage.E042E = {
      shoveOf: (S, id) => {
        const ob = (S && S.objs || []).find((x) => x.o && (id ? x.o.id === id : !!x.o._ps42));
        return ob && ob.o ? ob.o._ps42 || null : null;
      },
    };
  }
  // ---- H2-E042 engine pass E · V-Plow Stalled-Car Parting END
