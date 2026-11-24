  // ================================================================ H2-E039 ENGINE PASS A · 1. THE HUMVEE (stage, 2026-11-23)
  // Guide: pipeline/h2/guide/vehicles.md "H2-E039 items: the Humvee". A new vehicle kind — always drawn in 3-D (the motion-24 kit;
  // a humvee written without `mesh` gets mesh: true), so it turns, drives a `path`, rolls and pitches like the other 3-D kinds. Opt-in
  // by its name: nothing else changes. Builders come from V24.kit (one export line in 96_motion_24_27_3d.js).
  // { type: "vehicle", kind: "humvee", id, x, y | path | legs | moves, s?, face?, view?, color? (#c2a878 sand), run, lights, brake,
  //   door / doors (part "cab" = front doors, "rear" = rear doors; as the van), smoke (a wreck's smoke from under the bonnet),
  //   gun?: false (no roof gun) | [[t, elev]] (− = up, default −4), pan?: deg | [[t, deg]] (the ring's traverse: 0 = over the nose,
  //   + = to the right side, ±180 = over the tail), shield?: true (a plain gun shield on the ring), belt?: n (rounds in the belt at the
  //   start; none = endless), feeds?: [[t, n]] (a new belt of n rounds fed at t — the `feed_belt` step writes these), dry?: t (the dry
  //   clack; automatic when the belt runs out), glow? | barrel_glow?: [[t, 0..1]] | "auto" (the barrel heating dull red; auto = with the
  //   rounds fired), hatch?: 0..1 | [[t, v]] (the roof hatch lid open; default open while someone rides ring / hatch), oil?: t | { at,
  //   rate? (1), steam? (true) } (a round in the engine: oil runs from under the bonnet into a spreading black pool, steam from the
  //   grille), lean? }
  // Seats: driver / passenger / back / back2 (inside, behind the glass) · ring (the gunner standing in the roof hatch, cut at the
  // hatch rim — waist up —, turning with the ring: side-on to the gun, seen from the front / back when the gun points at / away from
  // the lens, both hands on the spade grips by themselves unless a pose step is written) · hatch (the same place, any pose: a man
  // standing in the hatch with a shotgun; `face` steps turn him) · roof (standing on the roof deck behind the ring).
  // Gunfire: `gunfire { vehicle: "<id>", kind: "hmg", bursts, target(s) }` — rounds past the belt don't fire, tracers go AT targets.
  // Step `feed_belt: "<humvee id>" | { veh, n? (100), dur? (1.4) }` (an actor beside it): a full belt box lifted up to the gun's
  // left side, hands on it (IK to the feed point), the new belt in at t + 0.6 × dur.
  {
    if (V24 && V24.kit && !V24.KIND.humvee) {
      const K3 = V24.kit, { v3, MV, TT2, TPt, Tl, Tpiv, RYl, RZl, PJ, loft, box, ring8, N8, cylX, cylY, shift, onBand, quadOn, cab, interior, wheelSet, mirrorArm, lampQ, faceZ, addFlat, archPts, addPart, addLines, sortZ, flush, circD, doorVP, doorSideP, hid, PLASTIC, TYRE } = K3;
      const SAND = "#c2a878", OLIVE = "#55603c", GUNC = "#2b2e31", DARK = "#15181b";
      const W2 = 60, RX = -8, RY = 100, RIM = 108, PIV = 122; // half width, the ring's x, roof y, rim top, the gun's pivot height
      const hid39 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
      const kv39 = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
      const isHmv = (o) => !!(o && o.type === "vehicle" && o.kind === "humvee");
      // ---------------------------------------------------------------- rounds: the belt / feeds trim, kick, heat
      function myFire(o, S) { return ((S && S.objs) || []).filter((ob) => ob.o.type === "gunfire" && ob.o.vehicle === o.id).map((ob) => ob.o); }
      function trim39(o, S) { // once per mount: rounds past the belt (+ fed belts) dropped, the first missing round = the dry clack
        if (!o.id || (o._trim39 && o._trim39 === S)) return; hid39(o, "_trim39", S);
        const mine = myFire(o, S); if (!mine.length) return;
        mine.forEach((go) => { if (go.size == null) hid39(go, "size", 1.5); });
        const feeds = [...(o.feeds || []), ...(o._feeds39 || [])].filter((f) => Array.isArray(f) && Number.isFinite(f[0])).sort((a, b) => a[0] - b[0]);
        if (o.belt != null || o.dry != null) {
          const all = []; for (const go of mine) { go._ts = null; for (const ts of shotTimes(go)) all.push([ts, go]); }
          all.sort((a, b) => a[0] - b[0]);
          const keep = new Map(mine.map((go) => [go, []])); let used = 0, dry = o.dry ?? null, fi = 0, have = o.belt ?? Infinity;
          for (const [ts, go] of all) {
            while (fi < feeds.length && feeds[fi][0] <= ts) { have += feeds[fi][1] ?? 100; fi++; }
            const ok = used < have && (o.dry == null || ts < o.dry);
            if (ok) { used++; keep.get(go).push(ts); } else if (dry == null || (o.dry == null && ts > dry + 1.5 && used < have)) dry = ts;
          }
          for (const [go, ts] of keep) go._ts = ts;
          if (o.dry == null && dry != null) hid39(o, "_dry39", dry);
        }
        for (const go of mine) if (go.target != null || go.targets) go._tg = gunTargets(go);
        hid39(o, "_shots39", null);
      }
      function shots39(o, S) { if (o._shots39 && o._shots39.S === S) return o._shots39.ts; const ts = []; for (const go of myFire(o, S)) ts.push(...shotTimes(go)); ts.sort((a, b) => a - b); hid39(o, "_shots39", { S, ts }); return ts; }
      const fired39 = (o, S, t) => { let n = 0; for (const s of shots39(o, S)) if (s <= t) n++; else break; return n; };
      const dryAt = (o) => o.dry ?? o._dry39 ?? null;
      function kick39(o, S, t) {
        let k = 0; for (const s of shots39(o, S)) { const a = t - s; if (a >= 0 && a < 0.08) k = Math.min(k, -4 * (1 - a / 0.08)); }
        const d = dryAt(o); if (d != null) { const a = t - d; if (a >= 0 && a < 0.25) k += a < 0.05 ? 3 * (a / 0.05) : -5 * Math.exp(-(a - 0.05) * 18) * Math.cos((a - 0.05) * 30); }
        return k;
      }
      function glow39(o, S, t) {
        const g = o.barrel_glow ?? o.glow; if (g == null) return 0;
        if (g === "auto") { let h = 0, last = 0; for (const s of shots39(o, S)) { if (s > t) break; h = Math.max(0, h - (s - last) * 0.012) + 1 / 260; last = s; } return clamp(Math.max(0, h - (t - last) * 0.012), 0, 1); }
        return clamp(kv39(g, t, 0), 0, 1);
      }
      const pan39 = (o, t) => kv39(o.pan, t, 0), elev39 = (o, t) => (Array.isArray(o.gun) || typeof o.gun === "number" ? kv39(o.gun, t, -4) : -4);
      const hasGun = (o) => o.gun !== false;
      // the gun frame (vehicle local → the gun: pan about the ring's axis, elevation about the pivot, the kick along the bore)
      const ringT = (o, t) => Tl([RX, 0, 0], RYl(-pan39(o, t) * D2R));
      const gunT = (o, t, kick) => TT2(ringT(o, t), Tl([kick || 0, PIV, 0], RZl(-elev39(o, t) * D2R)));
      // ---------------------------------------------------------------- the 3-D kind
      const SEATS = { driver: [30, 34, -28], passenger: [30, 34, 28], back: [-30, 34, -28], back2: [-30, 34, 28], ring: [RX, 50, 0], hatch: [RX, 50, 0], roof: [-70, 96, 0] };
      V24.KIND.humvee = { L: 262, W: 2 * W2, halfW: W2, foot: [-130, 134, -W2, W2], wb: 184, pivot: [0, 0, 0], vib: 0.55, sinkDepth: 20, color: SAND,
        seats: SEATS, seatPose: { driver: "drive", ring: "gunner", hatch: "stand", roof: "stand" }, front: ["ring", "hatch", "roof"], cabin: [0, 64, 0],
        points: { nose: [134, 40, 0], tail: [-130, 50, 0], roof: [RX, RY, 0], hatch: [RX, RIM, 0], engine: [100, 46, 0], feed: [RX - 4, RY - 6, -W2 - 6], door: (o) => [34, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 14)], rear_door: (o) => [-26, 0, ((o._f0 ?? 1) > 0 ? 1 : -1) * (W2 + 14)] },
        exhaust: { p: [-118, 18, 46], back: 22, up: 0.6, col: "#5a5a58" }, beam: [134, 50], smokeAt: [110, 70, 0], hitch: [-136, 24, 0],
        build(o) {
          const col = o.color || SAND, parts = [], lines = [], sh = shadeHex(col, 0.62), dk = shadeHex(col, 0.78);
          // the bonnet: wide and flat, a grille of upright slots between round lamps
          const nA = ring8(60, 132, -W2, W2, 24, 10, 0), nB = ring8(60, 132, -W2, W2, 56, 10, 0), nC = ring8(60, 126, -W2 + 3, W2 - 3, 64, 12, 0);
          parts.push({ M: loft([nA, nB, nC], N8), mat: { fill: col, keys: { B0: { innerOnly: true }, B1: { innerOnly: true } } }, dec: [
            { p: quadOn(nA, nB, 0, 0.27, 0.73, 0.2, 0.92), n: [1, 0, 0], fill: "#2a2b26", stroke: INK, sw: 0.7 },
            ...[0.31, 0.37, 0.43, 0.49, 0.55, 0.61, 0.67].map((u) => ({ p: [onBand(nA, nB, 0, u, 0.26), onBand(nA, nB, 0, u, 0.86)], n: [1, 0, 0], open: true, stroke: dk, sw: 1.6 })),
            { p: quadOn(nA, nB, 0, 0.06, 0.2, 0.52, 0.86), n: [1, 0, 0], role: "head", halo: 14, stroke: INK, sw: 0.7 }, { p: quadOn(nA, nB, 0, 0.8, 0.94, 0.52, 0.86), n: [1, 0, 0], role: "head", halo: 14, stroke: INK, sw: 0.7 },
            { p: quadOn(nA, nB, 1, 0.2, 0.8, 0.3, 0.46), n: [0.7, 0, -0.7], role: "ind", halo: 6 }, { p: quadOn(nA, nB, 7, 0.2, 0.8, 0.3, 0.46), n: [0.7, 0, 0.7], role: "ind", halo: 6 },
            { p: [onBand(nB, nC, 0, 0.1, 0.96), onBand(nB, nC, 0, 0.9, 0.96)], n: [0.4, 1, 0], open: true, stroke: sh, sw: 0.7 },
            ...[[2, -1], [6, 1]].map(([i, s]) => ({ p: [onBand(nA, nB, i, 0.04, 0.72), onBand(nA, nB, i, 0.96, 0.72)], n: [0, 0, s], open: true, stroke: sh, sw: 0.7 })),
            { p: [[80, 64.3, -26], [118, 64.3, -26], [118, 64.3, -22], [80, 64.3, -22]], n: [0, 1, 0], fill: dk }, { p: [[80, 64.3, 22], [118, 64.3, 22], [118, 64.3, 26], [80, 64.3, 26]], n: [0, 1, 0], fill: dk }] });
          // the crew cab: a low door tub + a square glass house (two doors a side, a flat windscreen)
          const nCab = parts.length;
          const CR = cab(parts, o, { x0: -60, x1: 60, w: W2, y0: 22, belt: 64, roof: RY, xr: 50, tum: 3, col, door: [6, 58], mull: [4], rearHidden: true, gcf: 3, gcr: 0, roofC: col });
          { const uR = (x, i, r) => (i === 2 ? (r[2][0] - x) / (r[2][0] - r[3][0]) : (x - r[6][0]) / (r[7][0] - r[6][0]));
            const tub = parts[nCab], gl = parts[nCab + 1], tub0 = tub.dec || [], gl0 = gl.dec || [];
            const seams = []; for (const [i, s] of [[2, -1], [6, 1]]) for (const x of [-56, 2]) seams.push({ p: [onBand(CR.tA, CR.tB, i, uR(x, i, CR.tA), 0.04), onBand(CR.tA, CR.tB, i, uR(x, i, CR.tA), 0.99)], n: [0, 0, s], open: true, stroke: sh, sw: 0.7 });
            const openD = (o2, t, part, x0, x1) => { const v = doorVP(o2, t, part); if (v < 0.01) return []; const ds = doorSideP(o2, part), i = ds > 0 ? 6 : 2; return [{ p: quadOn(CR.tA, CR.tB, i, uR(x1, i, CR.tA), uR(x0, i, CR.tA), 0.05, 1).map((p) => [p[0], p[1], p[2] * 0.995]), n: [0, 0, ds], fill: DARK, stroke: INK, sw: 0.5 }]; };
            const openG = (o2, t, part, x0, x1) => { const v = doorVP(o2, t, part); if (v < 0.01) return []; const ds = doorSideP(o2, part), i = ds > 0 ? 6 : 2, a = uR(x1, i, CR.gA), b = uR(x0, i, CR.gA); return [{ p: [onBand(CR.gA, CR.gB, i, Math.min(a, b), 0), onBand(CR.gA, CR.gB, i, Math.max(a, b), 0), onBand(CR.gA, CR.gB, i, clamp(Math.max(a, b), 0, 1), 1), onBand(CR.gA, CR.gB, i, Math.min(a, b), 1)], n: [0, 0.2, ds], fill: DARK, fo: 0.85, stroke: INK, sw: 0.5 }]; };
            tub.dec = (o2, t) => tub0.concat(seams, openD(o2, t, "cab", 7, 57), openD(o2, t, "rear", -55, 1));
            gl.dec = (o2, t) => gl0.concat(openG(o2, t, "cab", 7, 50), openG(o2, t, "rear", -55, 1));
            // the doors: a flat steel panel + window frame hinged at the front edge, swinging out 70°
            for (const [part, x0, x1] of [["cab", 7, 57], ["rear", -55, 1]]) {
              parts.push({ when: (o2, t) => doorVP(o2, t, part) > 0.01, M: box(x0, x1, 24, 64, -1.5, 1.5), T: (o2, t) => { const ds = doorSideP(o2, part), v = doorVP(o2, t, part); return TT2(Tl([0, 0, ds * (W2 + 0.6)]), Tpiv(RYl(ds * v * 70 * D2R), [x1, 0, 0])); }, mat: { fill: col, lw: 1.8 },
                dec: (o2) => { const ds = doorSideP(o2, part); return [{ p: [[x1 - 14, 56, ds * 1.6], [x1 - 5, 56, ds * 1.6], [x1 - 5, 59, ds * 1.6], [x1 - 14, 59, ds * 1.6]], n: [0, 0, ds], fill: "#25292d" }, { p: [[x0 + 1, 26, -ds * 1.6], [x1 - 1, 26, -ds * 1.6], [x1 - 1, 63, -ds * 1.6], [x0 + 1, 63, -ds * 1.6]], n: [0, 0, -ds], fill: "#3d3f3a", stroke: INK, sw: 0.5 }]; } });
              parts.push({ when: (o2, t) => doorVP(o2, t, part) > 0.01, M: loft([[[x0 + 1, 64, -0.8], [x1 - 1, 64, -0.8], [x1 - 1, 97, -0.8], [x0 + 1, 97, -0.8]], [[x0 + 1, 64, 0.8], [x1 - 1, 64, 0.8], [x1 - 1, 97, 0.8], [x0 + 1, 97, 0.8]]], ["a", "b", "c", "d"]), T: (o2, t) => { const ds = doorSideP(o2, part), v = doorVP(o2, t, part); return TT2(Tl([0, 0, ds * (W2 - 3)]), Tpiv(RYl(ds * v * 70 * D2R), [x1, 0, ds * 3])); }, mat: { fill: col, glassFill: o.glassColor || "#a9c0c8", glassA: 0.42, glassFrame: "#1a1c1e", keys: { top: { glass: true }, bot: { glass: true } } } });
            } }
          // the rear body: a hard top over the cargo bay, sloped at the back; tail lamps, a spare wheel carrier
          const rA = ring8(-130, -59, -W2, W2, 24), rB = ring8(-130, -59, -W2, W2, 84), rC = ring8(-122, -59, -W2 + 2, W2 - 2, 96);
          parts.push({ M: loft([rA, rB, rC], N8), mat: { fill: col, keys: { F0: { innerOnly: true }, F1: { innerOnly: true } } }, dec: [
            lampQ(-130.3, 56, 70, -W2 + 2, -W2 + 10, -1, "tail", 9), lampQ(-130.3, 56, 70, W2 - 10, W2 - 2, -1, "tail", 9), lampQ(-130.3, 48, 54, -W2 + 2, -W2 + 10, -1, "ind", 5), lampQ(-130.3, 48, 54, W2 - 10, W2 - 2, -1, "rev", 5),
            { p: [[-130.3, 30, -30], [-130.3, 30, 30], [-130.3, 80, 30], [-130.3, 80, -30]], n: [-1, 0, 0], fill: "none", stroke: sh, sw: 0.8 },
            ...[[2, -1], [6, 1]].map(([i, s]) => ({ p: [onBand(rA, rB, i, 0.02, 0.62), onBand(rA, rB, i, 0.98, 0.62)], n: [0, 0, s], open: true, stroke: sh, sw: 0.7 })),
            ...[[2, -1], [6, 1]].map(([i, s]) => ({ p: quadOn(rA, rB, i, 0.1, 0.9, 0.7, 0.9), n: [0, 0, s], fill: dk, stroke: INK, sw: 0.4 }))] });
          // bumpers + tow eyes, mirrors, a whip aerial at the back corner
          parts.push({ M: box(128, 140, 18, 32, -W2 - 2, W2 + 2, 4, 0), mat: { fill: OLIVE, lw: 1.6, z: faceZ([1, 0, 0], [134, 24, 0]) }, dec: [{ p: [[140.2, 22, -40], [140.2, 22, -30], [140.2, 28, -30], [140.2, 28, -40]], n: [1, 0, 0], fill: "#2b2e22" }, { p: [[140.2, 22, 30], [140.2, 22, 40], [140.2, 28, 40], [140.2, 28, 30]], n: [1, 0, 0], fill: "#2b2e22" }] });
          parts.push({ M: box(-138, -128, 25, 32, -W2 - 2, W2 + 2, 0, 4), mat: { fill: OLIVE, lw: 1.6, z: faceZ([-1, 0, 0], [-134, 28, 0]) } }); // pass B: a slimmer rear bumper up at the body line (the tyres show under it from behind)
          for (const s of [-1, 1]) mirrorArm(parts, 56, 66, W2 + 4, s, PLASTIC);
          lines.push({ pts: [[[-118, 96, -W2 + 8], [-122, 210, -W2 + 8]]], st: { col: "#2a2c2e", w: 0.9, inkW: 0.8 } });
          // the ring mount on the roof: a short steel drum (the hatch opening dark on its top), the lid hinged at the back
          parts.push({ M: shift(cylY(30, RY - 1, RIM, 18), [RX, 0, 0]), mat: { fill: shadeHex(col, 0.92), lw: 1.6 }, dec: (o2, t) => [{ p: Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 2 * Math.PI; return [RX + 24 * Math.cos(a), RIM + 0.4, 24 * Math.sin(a)]; }), n: [0, 1, 0], fill: "#101214", stroke: INK, sw: 0.6 }] });
          parts.push({ when: (o2, t) => hatch39(o2, t) > 0.02, M: shift(cylY(23, -1.5, 1.5, 16), [24, 0, 0]), T: (o2, t) => TT2(Tl([RX - 24, RIM + 1.5, 0]), Tpiv(RZl(hatch39(o2, t) * 105 * D2R), [0, 0, 0])), mat: { fill: shadeHex(col, 0.9), lw: 1.4 } });
          parts.push({ when: (o2, t) => hatch39(o2, t) <= 0.02, M: shift(cylY(24, RIM, RIM + 2.5, 16), [RX, 0, 0]), mat: { fill: shadeHex(col, 0.9), lw: 1.4 } });
          interior(o, parts, lines, { rows: [{ x: 22 }, { x: -38 }], sz: 28, sw: 28, y0: 40, h: 40, dx0: 48, dx1: 60, dy: 62, dz: W2 - 4 });
          const wheels = wheelSet([{ x: 92, r: 27, w: 21, z: W2 - 11, steer: 1, lug: true, spokes: 6 }, { x: 92, r: 27, w: 21, z: -W2 + 11, steer: 1, lug: true, spokes: 6 }, { x: -92, r: 27, w: 21, z: W2 - 11, lug: true, spokes: 6 }, { x: -92, r: 27, w: 21, z: -W2 + 11, lug: true, spokes: 6 }], o.tyre || TYRE, o.rims || shadeHex(col, 0.7));
          const extra = (E, o2, t, P, D, S) => {
            for (const w of wheels) { const s = Math.sign(w.z); addFlat(D, P.T, [{ p: archPts(w.x, w.r, w.r * 1.22, 24, s * (W2 + 0.3)), n: [0, 0, s], fill: "#1a1b17", stroke: INK, sw: 0.8 }], [w.x, w.r, w.z], 3); }
            oil39(o2, t, P, D);
          };
          return { parts, lines, wheels, extra };
        } };
      const hatch39 = (o, t) => { if (o.hatch != null) return clamp(kv39(o.hatch, t, 0), 0, 1); const S = o._stage, L = (S && S.shot && S.shot.stage && S.shot.stage.actors) || []; return L.some((a) => a && a.ride === o.id && /^(ring|hatch)$/.test(String(a.seat || ""))) ? 1 : 0; };
      // the oil leak: a stream from under the engine, a black pool spreading on the ground, steam out of the grille
      function oil39(o, t, P, D) {
        if (o.oil == null) return; const L = typeof o.oil === "number" ? { at: o.oil } : o.oil, a = L.at ?? 0, u = t - a; if (u < 0) return;
        const rate = L.rate ?? 1, R = Math.min(70, 8 + 26 * Math.sqrt(u * rate)), c = [104, 0], gp = (x, z) => P.gpt(x, z), q = [];
        for (let i = 0; i < 16; i++) { const an = (i / 16) * 2 * Math.PI, wob = 1 + 0.16 * Math.sin(an * 3 + 1.3) + 0.1 * Math.sin(an * 5); q.push(gp(c[0] + R * 1.25 * wob * Math.cos(an), c[1] + R * 0.8 * wob * Math.sin(an))); }
        D.bg.push({ d: "M" + q.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") + "Z", fill: "#0c0d0e", op: 0.82, stroke: "none", sw: 0 });
        const top = P.spt([104, 24, 0]), bot = gp(104, 0), wob = Math.sin(t * 9) * 0.6;
        D.fx.push({ d: `M${top[0].toFixed(1)},${top[1].toFixed(1)} Q${(top[0] + wob * 3).toFixed(1)},${((top[1] + bot[1]) / 2).toFixed(1)} ${bot[0].toFixed(1)},${bot[1].toFixed(1)}`, fill: "none", stroke: "#0c0d0e", sw: Math.max(1.2, 2.4 * P.s), op: 0.9 });
        for (let k = 0; k < 3; k++) { const ph = (t * 1.7 + k / 3) % 1, y = lerp(top[1], bot[1], ph); D.fx.push({ d: circD([top[0] + wob * 2, y], Math.max(1, 1.6 * P.s)), fill: "#0c0d0e", op: 0.9, stroke: "none", sw: 0 }); }
        if (L.steam !== false) for (let k = 0; k < 7; k++) { const age = (t * 0.7 + k / 7) % 1; if (age > u * 0.7) continue; const w = P.spt([134 + age * 26, 46 + age * 90, (k % 3 - 1) * 16]); D.fx.push({ d: circD(w, (5 + age * 22) * P.s), fill: "#e9ecee", op: 0.5 * (1 - age), stroke: "none", sw: 0 }); }
      }
      // ---------------------------------------------------------------- 2-D side (riders' seat table, rider cut, the gun for gunfire / grips)
      VEH.humvee = { L: 262, color: SAND, wheels: [[-92, 27], [92, 27]], seats: { driver: [30, -34], passenger: [30, -34], back: [-30, -34], back2: [-30, -34], ring: [RX, -50], hatch: [RX, -50], roof: [-70, -96] },
        seatPose: { driver: "drive", ring: "gunner", hatch: "stand", roof: "stand" }, front: ["ring", "hatch", "roof"],
        body: "M-130,-24 L-130,-84 L-122,-96 L-60,-100 L50,-100 L60,-64 L126,-60 L132,-56 L132,-24 Z", glass: "M-56,-96 L2,-96 L2,-66 L-56,-66 Z M8,-96 L48,-96 L56,-66 L8,-66 Z", glassFill: "#1b2026", glassAlpha: 0.85,
        light: [130, -46], exhaust: [-120, -20],
        riderCut(o, sk) { return sk === "ring" || sk === "hatch" ? { y: -RIM } : null; },
        gunAt(o, t, S) { return hmvGun(o, t, S || CUR); } };
      Object.defineProperty(VEH.humvee, "m24seats", { value: Object.keys(SEATS), enumerable: false, configurable: true });
      // the gun now, on screen: muzzle, eject port, grips, the bore's screen angle, px per unit, the roof under it (the brass lands there)
      function hmvGun(o, t, S) {
        if (!o || !o._v24 || !hasGun(o) || !S) return null;
        trim39(o, S);
        const P = V24.pose(o, t), T = TT2(P.T, gunT(o, t, kick39(o, S, t))), w = (p) => TPt(T, p), sp = (p) => PJ(P.C, w(p));
        const m = sp([74, 0, 0]), b = sp([30, 0, 0]), dx = m[0] - b[0], dy = m[1] - b[1], wm = w([74, 0, 0]);
        return { p: m, eject: sp([0, 2, 6]), grip: sp([-21, 0, 0]), gripL: sp([-21, 0, -3]), gripR: sp([-21, 0, 3]), feed: sp([-4, 2, -9]), ang: Math.atan2(dy, dx) / D2R, k: (P.kS * P.C.F) / Math.max(P.C.dmin, wm[2]), f: dx >= 0 ? 1 : -1, floor: P.spt([RX, RY, 0])[1], P, T };
      }
      // every humvee is 3-D (the motion-24 kit) — its own kind has no flat drawing
      { const F = OBJ.vehicle, mk = F.make; F.make = (g, o, id) => { if (isHmv(o) && o.mesh == null) hid39(o, "mesh", true); return mk(g, o, id); }; }
      // ---------------------------------------------------------------- the roof gun: its own sortable layer (in front of the gunner when it
      // points at the lens, behind him when it points away; always over the roof)
      const GM = (() => {
        const M = [];
        M.push({ M: cylY(2.6, -14, 0, 8), mat: { fill: GUNC, lw: 1.2 }, frame: "ring", off: [0, PIV, 0] }); // the pintle post
        M.push({ M: box(-6, 6, -8, -3, -4, 4), mat: { fill: "#3a3e42", lw: 1.2 } }); // the cradle yoke
        M.push({ M: box(-16, 10, -5, 5, -5, 5, 2, 2), mat: { fill: GUNC, lw: 1.5 }, dec: [{ p: [[-12, 5.3, -4], [8, 5.3, -4], [8, 5.3, 4], [-12, 5.3, 4]], n: [0, 1, 0], fill: "#3a3e42", stroke: INK, sw: 0.4 }] }); // the receiver + feed cover
        M.push({ M: cylX(3.5, 10, 36, 10), mat: { fill: "#3a3e42", lw: 1.4 }, jacket: true }); // the perforated jacket
        M.push({ M: cylX(2.1, 36, 68, 8), mat: { fill: GUNC, lw: 1.2 }, barrel: true });
        M.push({ M: cylX(3, 66, 74, 8), mat: { fill: "#1c1e20", lw: 1.2 } }); // the muzzle brake
        M.push({ M: box(-14, 6, -15, -3, -17, -7), mat: { fill: OLIVE, lw: 1.3 }, dec: [{ p: [[-12, -2.7, -16], [4, -2.7, -16], [4, -2.7, -8], [-12, -2.7, -8]], n: [0, 1, 0], fill: shadeHex(OLIVE, 0.8) }] }); // the ammo can
        return M;
      })();
      const SHIELD = [{ M: loft([[[18, -14, -26], [18, -14, 26], [21, -14, 26], [21, -14, -26]], [[18, 22, -26], [18, 22, 26], [21, 22, 26], [21, 22, -26]]], ["a", "b", "c", "d"]), mat: { fill: shadeHex(SAND, 0.82), lw: 1.6 }, frame: "ring", off: [0, PIV, 0], dec: [{ p: [[17.7, 0, -3], [17.7, 0, 3], [17.7, 8, 3], [17.7, 8, -3]], n: [-1, 0, 0], fill: "#101214" }, { p: [[21.3, 0, -3], [21.3, 0, 3], [21.3, 8, 3], [21.3, 8, -3]], n: [1, 0, 0], fill: "#101214" }] },
        { M: loft([[[18, -14, 26], [8, -14, 38], [10, -14, 39], [21, -14, 26]], [[18, 18, 26], [8, 18, 38], [10, 18, 39], [21, 18, 26]]], ["a", "b", "c", "d"]), mat: { fill: shadeHex(SAND, 0.78), lw: 1.4 }, frame: "ring", off: [0, PIV, 0] },
        { M: loft([[[18, -14, -26], [8, -14, -38], [10, -14, -39], [21, -14, -26]], [[18, 18, -26], [8, 18, -38], [10, 18, -39], [21, 18, -26]]], ["a", "b", "c", "d"]), mat: { fill: shadeHex(SAND, 0.78), lw: 1.4 }, frame: "ring", off: [0, PIV, 0] }];
      const mix39 = (a, b, u) => "#" + [0, 2, 4].map((i) => Math.round(lerp(parseInt(a.slice(1 + i, 3 + i), 16), parseInt(b.slice(1 + i, 3 + i), 16), u)).toString(16).padStart(2, "0")).join("");
      if (OBJ.__hmv39) throw new Error("H2 stage: E039 object name taken: __hmv39");
      OBJ.__hmv39 = {
        make(g) { const E = { G: el("g", {}, g), pool: [], fxG: el("g", {}, g), fxPool: [] }; return E; },
        draw(E, o, t, on, S) {
          S = S || o._stage; const v = o._veh; if (!v || !v._v24 || !on) { E.G.setAttribute("opacity", 0); E.fxG.setAttribute("opacity", 0); return; }
          E.G.setAttribute("opacity", 1); E.fxG.setAttribute("opacity", 1);
          const P = V24.pose(v, t), kick = kick39(v, S, t), Tr = TT2(P.T, ringT(v, t)), Tg = TT2(P.T, gunT(v, t, kick)), gl = glow39(v, S, t);
          const D = { C: P.C, cam: [0, P.C.Hc, 0], front: [], back: [], fx: [], bg: [], lamp: () => null, cabD: null };
          const list = GM.concat(v.shield ? SHIELD : []);
          for (const Q of list) {
            const T = Q.frame === "ring" ? TT2(Tr, Tl(Q.off || [0, 0, 0])) : Tg;
            const mat = Q.barrel || Q.jacket ? { ...Q.mat, fill: mix39(Q.mat.fill, Q.barrel ? "#ff6a24" : "#b8431c", gl * (Q.barrel ? 1 : 0.55)) } : Q.mat;
            addPart(D, Q.M, T, mat, Q.dec);
          }
          // the belt: brass links from the can up into the receiver's left side, shrinking as it runs out; gone when the belt is empty
          const fired = fired39(v, S, t), left = v.belt == null ? 1 : (() => { let have = v.belt; for (const f of [...(v.feeds || []), ...(v._feeds39 || [])]) if (f[0] <= t) have += f[1] ?? 100; return clamp((have - fired) / Math.max(1, v.belt), 0, 1); })();
          if (left > 0.001) {
            const n = Math.max(2, Math.round(10 * Math.min(1, left + 0.15))), off = ((fired * 0.5) % 1), pts = [];
            for (let i = 0; i < n; i++) { const u = (i + off) / 10; pts.push([[-4 - 6 * u, -2 - 6 * u * u, -6 - 6 * u], [-4 - 6 * u - 0.7, -2 - 6 * u * u - 0.6, -6 - 6 * u - 0.7]]); }
            addLines(D, Tg, pts, { col: "#d9a63a", w: 2.2, inkW: 0.6 });
          }
          flush(E.pool, E.G, sortZ(D.front.concat(D.back)));
          // the hot barrel's halo
          const fxc = [];
          if (gl > 0.25) { const a = PJ(P.C, TPt(Tg, [38, 0, 0])), b = PJ(P.C, TPt(Tg, [68, 0, 0])); fxc.push({ d: `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}`, fill: "none", stroke: "#ff5a1a", sw: Math.max(2, 7 * P.s), op: 0.35 * gl }); }
          flush(E.fxPool, E.fxG, fxc);
          // depth: in front of the gunner (z + 1) when the bore comes at the lens, else between the roof and him
          const ring = TPt(P.T, [RX, RIM, 0]), mz = TPt(Tg, [50, 0, 0]);
          hid39(o, "_z", P.z + (mz[2] < ring[2] - 2 ? 1.5 : 0.5));
        },
      };
      // ---------------------------------------------------------------- mount: the gun layer, feed_belt steps
      function pre39h(S) {
        const st = S.shot.stage || {};
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (!isHmv(o) || !hasGun(o) || !o.id) continue;
          // feed_belt steps (any actor) → the vehicle's fed belts + the feeder's lift
          for (const A of S.list) for (const q of A.do || []) {
            const fb = q.feed_belt; if (!fb || typeof q.t !== "number") continue;
            const F = typeof fb === "string" ? { veh: fb } : fb; if ((F.veh || F.vehicle) !== o.id) continue;
            const dur = F.dur ?? 1.4; (o._feeds39 || hid39(o, "_feeds39", [])).push([q.t + 0.6 * dur, F.n ?? 100]);
            if (!A._feed39) hid39(A, "_feed39", []);
            A._feed39.push({ t: q.t, dur, veh: o });
          }
          for (const A of S.list) if (A._feed39 && !A._feed39done) {
            hid39(A, "_feed39done", true);
            const add = [];
            for (const fd of A._feed39) add.push({ t: fd.t, prop: { type: "belt_box", full: true }, pose: "feed_up", blend: 0.3 }, { t: fd.t + fd.dur, prop: A.prop ?? null, pose: "stand", blend: 0.4 });
            A.do = [...(A.do || []), ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          }
          trim39(o, S);
          const go = { type: "__hmv39" }; hid39(go, "_veh", o); go._stage = S;
          const g = el("g", {}, null); S.objs.push({ o: go, g, E: OBJ.__hmv39.make(g, go), sortable: true });
        }
        void st;
      }
      HOOKS.onMount("e039_humvee", { pre: (S) => { try { pre39h(S); } catch (e) { /* a broken opt-in field must not stop the shot */ } } });
      // ---------------------------------------------------------------- the gunner's view / facing / hands, the feeder's hands
      const vehOf = (S, id) => { const ob = S && S.objs && S.objs.find((x) => x.o.type === "vehicle" && x.o.id === id); return ob ? ob.o : null; };
      function armsTo(J, tg, side) {
        const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() }, reach = H.L.upper + H.L.lower - 0.8;
        for (const i of [0, 1]) {
          const T0 = tg[i], d = [T0[0] - J.sh[0], T0[1] - J.sh[1]], L = Math.hypot(d[0], d[1]) || 1, k = Math.min(1, reach / L), G = [J.sh[0] + d[0] * k, J.sh[1] + d[1] * k];
          const [e, h] = H.ik(J.sh, G, H.L.upper, H.L.lower, side || "down"); out.elbow[i] = e; out.hand[i] = h;
        }
        return out;
      }
      HOOKS.onJoints("e039_humvee", (A, st, t, depth, J) => {
        if (!A || !st || !J || !J.sh) return J;
        const S = CUR; if (!S) return J;
        // the feeder: hands on the box, up at the gun's left side
        if (A._feed39) for (const fd of A._feed39) {
          if (t < fd.t + 0.15 || t > fd.t + fd.dur - 0.15) continue;
          const g = hmvGun(fd.veh, t, S); if (!g) continue;
          const hs = (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1), f = st.face || 1, loc = (p) => [(p[0] - st.x) / (hs * f), (p[1] - st.y) / hs];
          const tg = loc(g.feed); return armsTo(J, [[tg[0] - 2, tg[1] + 4], [tg[0] + 2, tg[1] + 4]], "down");
        }
        if (typeof A.ride !== "string" || !/^(ring|hatch)$/.test(String(A.seat || ""))) return J;
        const o = vehOf(S, A.ride); if (!isHmv(o) || !o._v24) return J;
        const posed = !!A.do && A.do.some((q) => q.pose && q.t <= t);
        const fs = (A.do || []).filter((q) => q.face !== undefined && q.t <= t); if (fs.length && A.seat === "hatch") st.face = fs[fs.length - 1].face;
        if (A.seat !== "ring" || posed || !hasGun(o)) return J;
        const g = hmvGun(o, t, S); if (!g) return J;
        // the bore's direction against the lens: side-on, or seen head-on / from behind
        const P = g.P, c0 = TPt(g.T, [0, 0, 0]), c1 = TPt(g.T, [60, 0, 0]), dw = v3.norm(v3.sub(c1, c0)), toCam = v3.norm(v3.sub([0, P.C.Hc, 0], c0)), along = v3.dot(dw, toCam);
        const a0 = PJ(P.C, c0), a1 = PJ(P.C, c1), sx = a1[0] - a0[0], sl = Math.hypot(sx, a1[1] - a0[1]) || 1;
        const hs = (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1);
        let J2;
        if (Math.abs(along) > 0.78 || (Math.abs(sx / sl) < 0.42 && Math.abs(along) > 0.55)) { J2 = joints({ view: along > 0 ? "front" : "back", ht: 2, legs: [{ a: 4, k: 2 }, { a: -4, k: 2 }], arms: [{ ik: [-3.5, -63] }, { ik: [3.5, -63] }] }); st.face = 1; } // pass B: elbows out wide, the hands forward together on the grips (from behind they meet in front of the chest)
        else { st.face = sx >= 0 ? 1 : -1; J2 = joints(POSE.gunner()); }
        if (J2.view && J2.view !== "side") return J2; // head-on / from behind: both hands forward on the grips (the pose)
        const f = st.face || 1, loc = (p) => [(p[0] - st.x) / (hs * f), (p[1] - st.y) / hs];
        return armsTo(J2, [loc(g.gripL), loc(g.gripR)], "down");
      });
      H2Stage.HMV39 = { gun: hmvGun, shots: shots39, dry: dryAt, glow: glow39, RX, RIM };
    }
  }
  // ---- H2-E039 engine pass A · 1. the Humvee END
