  // ================================================================ H2-E042 ENGINE PASS B · 1. IRON BEAST + PLOW CRUSH (stage, 2026-12-02)
  // Day 17–30 armoured highway V-plow winter truck & viaduct Mass Kill #1 (~450 dead) — guide/vehicles.md "Iron Beast (H2-E042)".
  // Strictly opt-in (new kind `iron_beast` / alias `plow_truck`, new crowd key `plow_crush`): zero change to any existing shot.
  //   · Vehicle `{ type: "vehicle", kind: "iron_beast" | "plow_truck", id, x, y | path | moves, stage?: "stock" | "welding" | "armored",
  //     vplow?: true|false, grille?: true|false, flanks?: true|false, caged_lamps?: true|false, horn?: [[t0,t1]], flash_twice?: t,
  //     axle_snap?: t, run, lights, beacon, smoke, ... }`
  //     Seats: `driver`, `passenger`, `step_l`, `step_r`. Points: `nose`, `wing_l`, `wing_r`, `hitch`, `cab_step`, `horn`, `stack`, `door`.
  //   · Crowd `plow_crush: { vehicle: "<id>", band? (m, 4.0), wake? (m, 2.0), rail_y?: [yTop, yBot], frac? (1), vary?: true, heap?: true }`
  //     — V-plow parts outer ranks sideways & pins them along guardrails, folds centre ranks under the skirt, opens a clean smoking 3 m
  //     wake behind the dual tyres where motorcycles ride! Populates C._kills + varied rest poses + draped heaps (action-detail clean).
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const f2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hidB = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const frB = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
    const onRngB = (r, t) => r === true || (typeof r === "number" ? t >= r : Array.isArray(r) && r.some((w) => Array.isArray(w) ? t >= w[0] && t <= (w[1] ?? 1e9) : t >= w));

    // ================================================================ 1. 3-D VEHICLE `iron_beast` (alias `plow_truck`)
    if (V24 && V24.kit && V24.KIND && !V24.KIND.iron_beast) {
      const K3 = V24.kit, { loft, box, ring8, N8, cylX, cylY, shift, plateXY, lampQ, wheelSet, cab, interior, mirrorArm, circD, polyD, PLASTIC, TYRE } = K3;
      const W2 = 72, L = 474;
      const isBeast = (o) => !!(o && o.type === "vehicle" && (o.kind === "iron_beast" || o.kind === "plow_truck"));
      const stageOf = (o) => o.stage || "armored";
      const hasFlag = (o, key, armDef, weldDef) => (o[key] != null ? !!o[key] : stageOf(o) === "armored" ? armDef : stageOf(o) === "welding" ? weldDef : false);

      const K_BEAST = {
        L, W: 2 * W2, halfW: W2, foot: [-214, 260, -W2 - 14, W2 + 14], wb: 274, pivot: [0, 0, 0], vib: 0.72, sinkDepth: 22, color: "#c99224",
        seats: { driver: [44, 62, -32], passenger: [44, 62, 32], step_l: [44, 34, -W2 - 6], step_r: [44, 34, W2 + 6] },
        seatPose: { driver: "drive", passenger: "sit_chair", step_l: "z_climb_side", step_r: "z_climb_side" },
        front: ["step_l", "step_r"], cabin: [44, 92, 0],
        points: {
          nose: [262, 26, 0], wing_l: [198, 30, -W2 - 16], wing_r: [198, 30, W2 + 16],
          hitch: [194, 28, 0], cab_step: [44, 34, W2 + 6], horn: [46, 158, 0], stack: [-10, 186, -W2 + 10],
          roof: [36, 152, 0], tail: [-214, 66, 0],
          door: (o) => [44, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 16)],
        },
        exhaust: { p: [-10, 186, -W2 + 10], back: 14, up: 1.5, col: "#36383b", size: 1.25 },
        beam: [200, 58], smokeAt: [145, 96, 0], hitch: [-216, 32, 0],
        // axle_snap dynamics (Day 30 climax: axle snaps, nose drops sideways against tanker!)
        dyn(o, t, P) {
          if (o.axle_snap != null && t >= o.axle_snap) {
            const u = clamp((t - o.axle_snap) / 0.55, 0, 1), e = 1 - (1 - u) * (1 - u);
            const jolt = u < 0.3 ? Math.sin(u / 0.3 * Math.PI) * 5 : 0;
            P.pitch -= (9.5 * e + jolt);
            P.roll += (o.snap_roll ?? 13.5) * e;
            P.psi += (o.snap_yaw ?? 24) * e;
            P.c[1] -= 9 * e * P.kS;
          }
        },
        build(o) {
          const stg = stageOf(o), col = o.color || (stg === "stock" ? "#d69a24" : "#8b7340");
          const vplow = hasFlag(o, "vplow", true, true), grille = hasFlag(o, "grille", true, true);
          const flanks = hasFlag(o, "flanks", true, false), caged = hasFlag(o, "caged_lamps", true, false);
          const steel = "#4c5258", dkSteel = "#2d3136", railCol = "#7d848b", parts = [], lines = [];
          // heavy chassis rails
          parts.push({ M: box(-206, 198, 22, 40, -W2 + 10, W2 - 10, 4, 4), mat: { fill: "#232528", lw: 1.6 } });
          // tall heavy diesel hood + industrial vertical grille
          const hA = ring8(84, 192, -W2 + 6, W2 - 6, 36, 10, 0), hB = ring8(84, 188, -W2 + 8, W2 - 8, 92, 12, 0);
          parts.push({
            M: loft([hA, hB], N8),
            mat: { fill: col, lw: 2.0 },
            dec: [
              { p: [[191.6, 44, -44], [191.6, 44, 44], [191.6, 84, 44], [191.6, 84, -44]], n: [1, 0, 0], fill: "#26292d", stroke: INK, sw: 0.9 },
              ...[[-32], [-16], [0], [16], [32]].map(([z]) => ({ p: [[191.9, 46, z], [191.9, 82, z]], n: [1, 0, 0], open: true, stroke: "#697078", sw: 1.4 })),
              lampQ(191.8, 50, 64, -W2 + 10, -W2 + 24, 1, "head", 16), lampQ(191.8, 50, 64, W2 - 24, W2 - 10, 1, "head", 16),
            ],
          });
          // caged headlamps protection bars
          if (caged) {
            for (const s of [-1, 1]) {
              const z0 = s > 0 ? W2 - 26 : -W2 + 8, z1 = s > 0 ? W2 - 8 : -W2 + 26;
              lines.push({ pts: [[[194, 50, z0], [194, 65, z0], [194, 65, z1], [194, 50, z1], [194, 50, z0]], [[194, 57.5, z0], [194, 57.5, z1]]], st: { col: dkSteel, w: 1.8, inkW: 1.0 } });
            }
          }
          // tall armoured winter truck cab
          cab(parts, o, { x0: -4, x1: 86, w: W2 - 2, y0: 36, belt: 92, roof: 152, xr: 74, tum: 4, col, door: [8, 82], mull: [], rearGlass: false, gcf: 6, gcr: 2, roofC: col });
          // welded rebar window grilles with eye slits across windscreen & side cab windows
          if (grille) {
            const gPts = [];
            for (const y of [104, 118, 132, 144]) gPts.push([[84.5 - (y - 92) * 0.18, y, -W2 + 8], [84.5 - (y - 92) * 0.18, y, W2 - 8]]);
            for (const z of [-46, -24, 0, 24, 46]) gPts.push([[84, 96, z], [75, 148, z]]);
            for (const s of [-1, 1]) {
              for (const y of [106, 122, 138]) gPts.push([[4, y, s * (W2 - 1)], [76, y, s * (W2 - 1)]]);
              for (const x of [16, 36, 56]) gPts.push([[x, 96, s * (W2 - 1)], [x - 2, 146, s * (W2 - 1)]]);
            }
            lines.push({ pts: gPts, st: { col: dkSteel, w: 2.0, inkW: 1.1 } });
          }
          // dual chrome roof air-horn trumpets + amber snowplow roof beacon
          for (const z of [-22, 22]) parts.push({ M: shift(cylX(3.5, 34, 64, 8), [0, 157, z]), mat: { fill: "#b8bfc6", lw: 1.1 } });
          parts.push({ M: box(14, 28, 152, 160, -18, 18, 2, 2), mat: { fill: "#282b30", lw: 1.2 }, dec: [{ p: [[16, 160.2, -14], [26, 160.2, -14], [26, 160.2, 14], [16, 160.2, 14]], n: [0, 1, 0], role: "amber", halo: 16 }] });
          // vertical diesel exhaust stack behind cab
          parts.push({ M: shift(cylY(5.2, 48, 186, 10), [-10, 0, -W2 + 10]), mat: { fill: "#383c42", lw: 1.5 } });
          // heavy steel rear dump / salt-ballast bed
          parts.push({
            M: loft([ring8(-214, -8, -W2, W2, 42, 4, 4), ring8(-214, -8, -W2 + 2, W2 - 2, 118, 4, 4)], N8),
            mat: { fill: shadeHex(col, 0.85), lw: 2.0 },
            dec: [
              lampQ(-214.4, 52, 66, -W2 + 8, -W2 + 22, -1, "tail", 10), lampQ(-214.4, 52, 66, W2 - 22, W2 - 8, -1, "tail", 10),
              ...[-174, -130, -86, -42].flatMap((x) => [[1, W2 - 1], [-1, -W2 + 1]].map(([s, z]) => ({ p: [[x, 46, z + s * 1.4], [x, 114, z + s * 1.4]], n: [0, 0, s], open: true, stroke: dkSteel, sw: 2.2 }))),
            ],
          });
          // bolted highway guardrail flank plates along cab doors, wheel arches & rear bed (armoured skirt!)
          if (flanks) {
            for (const s of [-1, 1]) {
              const z0 = s > 0 ? W2 - 1 : -W2 - 6, z1 = s > 0 ? W2 + 6 : -W2 + 1;
              parts.push({
                M: box(-204, 184, 24, 52, z0, z1, 2, 2),
                mat: { fill: railCol, lw: 1.7 },
                dec: [
                  { p: [[-200, 32, s * (W2 + 6.3)], [180, 32, s * (W2 + 6.3)]], n: [0, 0, s], open: true, stroke: dkSteel, sw: 1.5 },
                  { p: [[-200, 44, s * (W2 + 6.3)], [180, 44, s * (W2 + 6.3)]], n: [0, 0, s], open: true, stroke: dkSteel, sw: 1.5 },
                ],
              });
              // armoured cab step under the door
              parts.push({ M: box(22, 68, 22, 28, s > 0 ? W2 + 4 : -W2 - 14, s > 0 ? W2 + 14 : -W2 - 4, 1, 1), mat: { fill: dkSteel, lw: 1.4 } });
            }
          }
          // massive flared angled steel V-PLOW wings out front (protrudes to x = 262, wings flare to z = ±88!)
          if (vplow) {
            // left & right angled plow wings meeting at sharp vertical V-prow (x = 262, z = 0)
            const wingL = loft([
              [[262, 6, 0], [202, 6, -W2 - 16], [192, 6, -W2 - 14], [250, 6, 0]],
              [[258, 44, 0], [196, 48, -W2 - 18], [186, 48, -W2 - 14], [246, 44, 0]],
              [[264, 72, 0], [204, 78, -W2 - 16], [194, 78, -W2 - 12], [252, 72, 0]],
            ], ["f", "o", "b", "i"]);
            const wingR = loft([
              [[262, 6, 0], [250, 6, 0], [192, 6, W2 + 14], [202, 6, W2 + 16]],
              [[258, 44, 0], [246, 44, 0], [186, 48, W2 + 14], [196, 48, W2 + 18]],
              [[264, 72, 0], [252, 72, 0], [194, 78, W2 + 12], [204, 78, W2 + 16]],
            ], ["f", "i", "b", "o"]);
            parts.push({ M: wingL, mat: { fill: steel, lw: 2.2 }, dec: [{ p: [[256, 14, -2], [200, 14, -W2 - 14]], n: [0.5, 0.2, -0.8], open: true, stroke: "#d99a24", sw: 2.6 }] });
            parts.push({ M: wingR, mat: { fill: steel, lw: 2.2 }, dec: [{ p: [[256, 14, 2], [200, 14, W2 + 14]], n: [0.5, 0.2, 0.8], open: true, stroke: "#d99a24", sw: 2.6 }] });
            // heavy steel push-frame beams bracing the V-plow back to the chassis
            lines.push({ pts: [[[192, 26, -34], [234, 26, -38]], [[192, 26, 34], [234, 26, 38]], [[192, 56, -24], [236, 56, -24]], [[192, 56, 24], [236, 56, 24]]], st: { col: dkSteel, w: 3.0, inkW: 1.4 } });
          } else {
            // stock winter truck straight yellow plow blade / mount bar
            parts.push({ M: box(196, 212, 12, 58, -W2 - 6, W2 + 6, 2, 2), mat: { fill: "#d69a24", lw: 1.8 } });
          }
          for (const s of [-1, 1]) mirrorArm(parts, 78, 98, W2 + 6, s, PLASTIC);
          interior(o, parts, lines, { rows: [{ x: 44 }], sz: 34, sw: 34, y0: 56, h: 46, dx0: 66, dx1: 80, dy: 96, dz: W2 - 8 });
          // massive winter-truck lugged tyres (front steer + heavy tandem dual rears)
          const wheels = wheelSet([
            { x: 146, r: 28, w: 24, z: W2 - 12, steer: 1, lug: true, spokes: 6 }, { x: 146, r: 28, w: 24, z: -W2 + 12, steer: 1, lug: true, spokes: 6 },
            { x: -104, r: 28, w: 28, z: W2 - 14, lug: true, spokes: 6 }, { x: -104, r: 28, w: 28, z: -W2 + 14, lug: true, spokes: 6 },
            { x: -166, r: 28, w: 28, z: W2 - 14, lug: true, spokes: 6 }, { x: -166, r: 28, w: 28, z: -W2 + 14, lug: true, spokes: 6 },
          ], o.tyre || TYRE, o.rims || "#595f66");
          return {
            parts, lines, wheels,
            extra(E, o2, t, P, D) {
              // Cole's two headlamp flashes (`flash_twice: t`)
              if (o2.flash_twice != null) {
                const dt = t - o2.flash_twice;
                const lit = (dt >= 0 && dt < 0.22) || (dt >= 0.42 && dt < 0.68);
                if (lit) {
                  for (const z of [-W2 + 17, W2 - 17]) {
                    const p = P.spt([195, 57, z]);
                    D.fx.push({ d: circD(p, 48 * P.s), fill: "#fff7c8", op: 0.72, stroke: "none", sw: 0 });
                    D.fx.push({ d: circD(p, 22 * P.s), fill: "#ffffff", op: 0.92, stroke: "none", sw: 0 });
                  }
                }
              }
              // roof air-horn blast acoustic rings (`horn: [[t0, t1]]`)
              if (onRngB(o2.horn, t)) {
                const hp = P.spt([52, 160, 0]);
                for (let k = 0; k < 3; k++) {
                  const age = (t * 2.2 + k / 3) % 1, R = (20 + 135 * age) * P.s;
                  D.fx.push({ d: `M${f1(hp[0] - R * 0.7)},${f1(hp[1] - R * 0.6)} Q${f1(hp[0])},${f1(hp[1] - R * 1.1)} ${f1(hp[0] + R * 0.7)},${f1(hp[1] - R * 0.6)}`, fill: "none", stroke: "#f4f2e8", sw: Math.max(1.5, 4.2 * (1 - age) * P.s), op: 0.65 * (1 - age) });
                }
              }
              // axle_snap spark + hood smoke burst
              if (o2.axle_snap != null && t >= o2.axle_snap) {
                const tau = t - o2.axle_snap;
                if (tau < 0.45) {
                  const c = P.gpt(146, 0);
                  for (let k = 0; k < 10; k++) {
                    const r = frB("ax" + k), a = -Math.PI * (0.05 + 0.9 * r), L0 = (18 + 65 * r) * P.s * (tau / 0.45);
                    D.fx.push({ d: `M${f1(c[0])},${f1(c[1])} L${f1(c[0] + Math.cos(a) * L0)},${f1(c[1] + Math.sin(a) * L0)}`, fill: "none", stroke: k % 2 ? "#ffd85a" : "#ffffff", sw: Math.max(1.2, 2.6 * P.s), op: 0.95 * (1 - tau / 0.45) });
                  }
                }
                const sm = P.spt([150, 96, 0]);
                for (let k = 0; k < 5; k++) {
                  const age = (tau * 0.8 + k / 5) % 1;
                  D.fx.push({ d: circD([sm[0] - P.face * age * 28 * P.s, sm[1] - age * 90 * P.s], (12 + 34 * age) * P.s), fill: "#4a4d52", op: 0.45 * (1 - age), stroke: "none", sw: 0 });
                }
              }
              // smoking 3-metre cleared wake behind dual rear tyres while ploughing fast
              if (P.run && Math.abs(P.v) > 25) {
                for (const sz of [-W2 + 14, W2 - 14]) {
                  const wp = P.gpt(-180, sz);
                  for (let k = 0; k < 3; k++) {
                    const age = (t * 1.9 + k / 3 + (sz > 0 ? 0.5 : 0)) % 1;
                    D.fx.push({ d: circD([wp[0] - P.face * age * 90 * P.s, wp[1] - age * 28 * P.s], (8 + 26 * age) * P.s), fill: "#9e988c", op: 0.34 * (1 - age), stroke: "none", sw: 0 });
                  }
                }
              }
            },
          };
        },
      };
      V24.KIND.iron_beast = K_BEAST;
      V24.KIND.plow_truck = K_BEAST;
      VEH.iron_beast = { L, seats: { driver: [44, -84], passenger: [44, -84], step_l: [44, -40], step_r: [44, -40] }, wheels: [[-166, 28], [-104, 28], [146, 28]], crushGeo: { nose: 262, tail: -214, wf: 146, wr: -166, half: 96, cl: L / 2, ch: 56 } };
      VEH.plow_truck = VEH.iron_beast;
      Object.defineProperty(VEH.iron_beast, "m24seats", { value: ["driver", "passenger", "step_l", "step_r"], enumerable: false, configurable: true });
      const Fv = OBJ.vehicle, mkV = Fv.make;
      Fv.make = (g, o, id) => { if (isBeast(o) && o.mesh == null) hidB(o, "mesh", true); return mkV(g, o, id); };
    }

    // ================================================================ 2. CROWD KILL `plow_crush` (V-plow parting & guardrail pinning)
    const SHUT = { eyes: "closed", mouth: "none", noBlink: true };
    const mapJ = (J, f) => { const o = { ...J }; for (const k of ["hip", "neck", "sh"]) if (J[k]) o[k] = f(J[k]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) if (J[k]) o[k] = J[k].map(f); if (J.head) o.head = { ...J.head, c: f(J.head.c) }; return o; };
    const rotJ = (J, deg, c) => { const a = deg * D2R, ca = Math.cos(a), sa = Math.sin(a); const o = mapJ(J, (p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]; }); o.head = { ...J.head, ang: (J.head.ang || 0) + deg }; return o; };
    const mirrorJ = (J) => { const o = mapJ(J, (p) => [-p[0], p[1]]); if (o.head) o.head = { ...o.head, ang: -(J.head.ang || 0) }; return o; };
    const RESTS = ["rest_back", "rest_back_arms", "rest_back_knee", "rest_curl", "rest_front_reach", "rest_front_leg", "rest_knees_fold", "lie_side"];
    const STYLES = ["thrown", "spin", "fold", "crumple", "fwd", "back"];
    const flailJ = (v) => joints({ lean: -34, ht: -20, air: true, legs: [{ a: -24 - 28 * v, k: 32 }, { a: 32 + 18 * v, k: 38 }], arms: [{ a: 152, e: 22 }, { a: 96 + 44 * v, e: 28 }] });

    function postPlow(S) {
      if (!V24 || !V24.pose) return;
      const evOut = [];
      for (let ci = 0; ci < (S.crowds || []).length; ci++) {
        const cw = S.crowds[ci], C = cw.C, PC = C && C.plow_crush;
        if (!PC || !PC.vehicle) continue;
        const vOb = (S.objs || []).find((x) => x.o && x.o.id === PC.vehicle);
        const vo = vOb && vOb.o;
        if (!vo || !vo._v24) continue;
        const dur = Math.max(0.5, S.shotDur || 8), dt = 1 / 30;
        // pre-sample V-plow nose & speed along the shot
        const samples = [];
        for (let t = 0; t <= dur + 1e-6; t += dt) {
          const P = V24.pose(vo, t), nose = P.spt([258, 22, 0]), ctr = P.spt([40, 22, 0]);
          samples.push({ t, nx: nose[0], ny: nose[1], cx: ctr[0], cy: ctr[1], s: P.s, dir: P.face || 1, v: Math.abs(P.v || 0) });
        }
        const frac = clamp(PC.frac ?? 1, 0, 1);
        const bandM = PC.band ?? 4.2, wakeM = PC.wake ?? 2.2;
        const kills = (C._kills && C._kills.slice()) || new Array(cw.m.length).fill(null);
        const hits = new Array(cw.m.length).fill(null);
        // find first V-plow contact per member
        cw.m.forEach((m, mi) => {
          const key = `pl42_${C.seed ?? ci}_${mi}`;
          if (frB(key + "|fr") > frac) return;
          for (let si = 0; si < samples.length; si++) {
            const sp = samples[si], tz = crowdClock(C, sp.t), q = crowdState(C, m, tz);
            if (!q || !Number.isFinite(q.x)) continue;
            const ppm = Math.max(20, 55.6 * sp.s), bandPx = bandM * ppm * 0.42;
            const dx = (q.x - sp.nx) * sp.dir, dy = q.y - sp.ny;
            if (dx <= 24 * sp.s && dx >= -110 * sp.s && Math.abs(dy) <= bandPx) {
              const style = STYLES[Math.floor(frB(key + "|st") * STYLES.length) % STYLES.length];
              const side = dy === 0 ? (frB(key + "|sd") < 0.5 ? -1 : 1) : Math.sign(dy);
              // part bodies OUTSIDE the 3-metre wake (and optional `clear_y: [yMin, yMax]` bike lane) toward the guardrails!
              const wakePx = wakeM * ppm * 0.38;
              let yEnd = sp.ny + side * (wakePx + (0.4 + 0.9 * frB(key + "|ly")) * 34 * sp.s);
              if (Array.isArray(PC.rail_y) && PC.rail_y.length === 2) {
                yEnd = side < 0 ? lerp(PC.rail_y[0], PC.rail_y[0] + 10 * sp.s, frB(key + "|ry")) : lerp(PC.rail_y[1] - 10 * sp.s, PC.rail_y[1], frB(key + "|ry"));
              }
              if (Array.isArray(PC.clear_y) && PC.clear_y.length === 2 && yEnd >= PC.clear_y[0] && yEnd <= PC.clear_y[1]) {
                yEnd = side < 0 ? PC.clear_y[0] - (8 + 10 * frB(key + "|cy")) * sp.s : PC.clear_y[1] + (8 + 10 * frB(key + "|cy")) * sp.s;
              }
              const xEnd = q.x + sp.dir * (65 + 140 * frB(key + "|lx")) * sp.s;
              const nm = RESTS[Math.floor(frB(key + "|rs") * RESTS.length) % RESTS.length];
              let Jr = joints((POSE[nm] || POSE.lie_side)(frB(key + "|rv")));
              const rf = frB(key + "|rf") < 0.5 ? -sp.dir : sp.dir;
              if (rf < 0) Jr = mirrorJ(Jr);
              const tAir = style === "thrown" || style === "fold" ? 0.52 + 0.2 * frB(key + "|ta") : 0.36 + 0.16 * frB(key + "|ta");
              const H = (style === "thrown" ? 90 : style === "fold" ? 115 : style === "spin" ? 55 : 28) * sp.s;
              hits[mi] = { t0: sp.t, tz0: tz, x0: q.x, y0: q.y, x1: xEnd, y1: yEnd, H, tAir, spin: style === "fold" ? sp.dir * 260 : style === "spin" ? sp.dir * 165 : sp.dir * 65, dir: sp.dir, side, style, Jr, rf, v: frB(key + "|fv"), drape: 0 };
              kills[mi] = { t: tz, style, fx: true, dur: tAir, _plow42: true };
              evOut.push({ T: sp.t, x: q.x, y: q.y });
              break;
            }
          }
        });
        // drape near bodies into natural roadside piles (motion-18 heap style)
        if (PC.heap !== false) {
          const landed = hits.filter(Boolean).sort((a, b) => (a.t0 + a.tAir) - (b.t0 + b.tAir));
          const done = [];
          for (const h of landed) {
            let stack = 0;
            for (const b of done) if (Math.abs(b.x1 - h.x1) < 42 && Math.abs(b.y1 - h.y1) < 16) stack++;
            h.drape = Math.min(2, stack) * 7;
            done.push(h);
          }
        }
        hidB(C, "_kills", kills);
        const prevHook = C._e25;
        hidB(C, "_e25", (C2, m, mi, tz, plate, z) => {
          const h = hits[mi];
          if (h && tz >= h.tz0) {
            const tau = tz - h.tz0, u = clamp(tau / h.tAir, 0, 1);
            const ms = scaleAt(plate, u < 1 ? lerp(h.y0, h.y1, u) : h.y1, u < 1 ? lerp(h.x0, h.x1, u) : h.x1, C2.ground) * (C2.scale || 1);
            if (u < 1) {
              const x = lerp(h.x0, h.x1, 1 - (1 - u) * (1 - u));
              const yBase = lerp(h.y0, h.y1, u);
              const lift = h.H * 4 * u * (1 - u);
              const J = rotJ(flailJ(h.v), h.spin * u, [0, -48]);
              m.cy = yBase + 4;
              draw(m.F, { x, y: yBase - lift, s: ms, face: h.dir, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.14 ? SHUT : null, t: tau, noShadow: lift > 2, alpha: 1 });
              bodyPuff(m.F, J, tau, true);
              return true;
            }
            m.cy = h.y1 + 0.1 * h.drape;
            draw(m.F, { x: h.x1, y: h.y1 - h.drape * ms, s: ms, face: 1, joints: h.Jr, expr: z ? "zombie" : "worried", exprOver: SHUT, t: tau, noShadow: false, alpha: 1 });
            return true;
          }
          return prevHook ? prevHook(C2, m, mi, tz, plate, z) : null;
        });
      }
      hidB(S, "_e42PlowEv", evOut);
    }

    HOOKS.onMount("e042b_plow", { post: (S) => { try { postPlow(S); } catch (e) { /* keep shot safe */ } } });

    function events42B1(S) {
      const out = [];
      if (!S) return out;
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o || o.type !== "vehicle" || (o.kind !== "iron_beast" && o.kind !== "plow_truck")) continue;
        if (o.axle_snap != null) out.push({ T: o.axle_snap, g: "chain-snap-taut", vol: 0.95, why: "iron_beast axle snaps", key: (o.id || "ib") + "_snap", x: o.x ?? 960 });
        if (Array.isArray(o.horn)) for (const w of o.horn) if (Array.isArray(w)) out.push({ T: w[0], g: "boat-ship-horn", vol: 0.85, why: "iron_beast air horn", key: (o.id || "ib") + "_horn_" + w[0], x: o.x ?? 960 });
      }
      // spaced plow impact thuds (at most 1 every 0.35 s so stems never clip)
      let lastT = -9;
      for (const e of (S._e42PlowEv || []).slice().sort((a, b) => a.T - b.T)) {
        if (e.T - lastT < 0.35) continue;
        lastT = e.T;
        out.push({ T: e.T, g: "hit-blunt", vol: 0.72, why: "V-plow crushes dead", key: `pl_${e.T.toFixed(2)}`, x: e.x });
      }
      return out;
    }
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E042B = window.H2Stage.E042B || { _ev: [] };
    window.H2Stage.E042B._ev.push(events42B1);
    window.H2Stage.E042B.events = (S) => (window.H2Stage.E042B._ev || []).flatMap((fn) => { try { return fn(S) || []; } catch (e) { return []; } });
  }
  // ---- H2-E042 engine pass B · 1. Iron Beast END
