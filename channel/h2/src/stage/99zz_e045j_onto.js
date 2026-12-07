  // ================================================================ H2-E045 ENGINE PASS J · pair_carry set-down ONTO furniture (stage, 2026-12-07, no motion level: new keys)
  // Guide: pipeline/h2/guide/everyday-acting.md "Motion 25" → "Set down onto furniture (pass J)" + barricades.md "pass C" (stretcher45 `look`).
  // Shots without `onto` / `look: "carry"` draw exactly as before (the hook lines in 96_motion_24_27_3d.js read P.cMax / P.ontoH / P.ontoEnds /
  // Q.sM, unset unless these keys are written; draw25's drawing moved into drawQ25 unchanged).
  //   pair_carry `onto: { x, y (the floor point under the middle of where it ends up), lift? (25: a pew / bench seat; a table 42; 0 = the floor),
  //     rot? (deg, screen tilt like stretcher45), z?, walk? (false: no grip walks) }` with `put: t` — at `put` the bearers lower the load to
  //     `lift` at that spot instead of to the floor where they stand: they bend only as far as the height needs (P.cMax), the hands stop at
  //     the top of the furniture (P.ontoH), the load's ends land on the spot (at put + 0.58 × liftDur) and stay there. Before `put` each
  //     bearer walks to his grip spot at his end (a's end = the end nearer to a), facing the way they carried it — or, with no time for
  //     a walk, his last walk before `put` is aimed there.
  //   The landed load keeps the carry's 3-D drawing (no swap, no pop) with its line scale frozen to the spot's scale; it sorts by the
  //     carry's own z until the bearers have let go (put + liftDur), then at onto.z ?? y + 1.
  //   load "stretcher" + a rider (`ride: <id>, seat: "bed"`): during the lowering the rider glides from the carry seat to the stretcher45
  //     rider rule and is EXACTLY on it from the landing: pose lie_back, x = x + face × 49 × s (along rot), y = y − lift × s, s = scaleAt(y),
  //     face = feet toward a's end (× −1 with `headFront`), z = (onto.z ?? y + 1) + 1.
  //   OBJ stretcher45 `look: "carry"` — the same stretcher drawn with the pair_carry 3-D drawing from { x, y, lift, rot, len (the whole
  //     length, default 124 = a carried stretcher), color, pole } — the continuation of a set-down in the next shot / take: the same keys
  //     give the same pixels. H2Stage.ONTO45.rest(S, id) → { stretcher, rider } (the keys the next shot writes).
  {
    const hidJ = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const smJ = (u) => smooth(clamp(u, 0, 1));
    // the resting place of a load: its two ends (the centre line) in 3-D at the spot's depth; a stretcher: its NEAR pole on the stretcher45
    // pole line (y − lift × s − 1.5 s), the centre line half its width behind it
    function restGeo(S, sp, N) {
      const K = PC25, V = K.v3, X = +N.x, Y = +N.y, isSt = sp.kind === "stretcher", lift = Math.max(0, +(N.lift ?? 25) || 0), rot = +N.rot || 0, r = rot * D2R, ca = Math.cos(r), sa = Math.sin(r);
      const s = scaleAt(S.plate, Y, X), half = sp.span / 2, h = lift + (isSt ? 1.5 : K.floorH(sp));
      const scr = (u) => [X + u * ca * s, Y + u * sa * s - h * s];
      const end3 = (u) => { const q = scr(u), p = K.lift3(S, q[0], q[1], s); return isSt ? V.add(p, [0, 0, sp.w / 2]) : p; };
      return { X, Y, s, lift, rot, ca, sa, half, h, isSt, e1: end3(half), e2: end3(-half), g1: [X + half * ca * s, Y + half * sa * s], g2: [X - half * ca * s, Y - half * sa * s] };
    }
    function prepOnto(S) {
      if (!PC25 || !PC25.lift3) return;
      const K = PC25, V = K.v3;
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o || o.type !== "pair_carry" || !o.onto || typeof o.onto !== "object") continue;
        const P = o._P25; if (!P || P.put == null || P.ontoEnds) continue;
        const N = o.onto; if (!Number.isFinite(+N.x) || !Number.isFinite(+N.y)) continue;
        const sp = P.sp, G = restGeo(S, sp, N), { X, Y, s, lift, rot, ca, sa, h } = G;
        // a's end = the one nearer a when the set-down starts
        const pa = K.posAt(P.A, P.put), aFirst = Math.hypot(pa.x - G.g1[0], pa.y - G.g1[1]) <= Math.hypot(pa.x - G.g2[0], pa.y - G.g2[1]);
        const ea = aFirst ? G.e1 : G.e2, eb = aFirst ? G.e2 : G.e1;
        const hH = Math.max(h, K.floorH(sp)); // the hands never go lower than for a floor set-down
        P.ontoEnds = { ea, eb }; P.ontoH = hH;
        P.cMax = clamp((45 - hH - 1.5) / (45 - K.floorH(sp) - 1.5), 0.12, 1);
        // the grip spots (the floor rest's own geometry turned round: 9 / 12 units outside the ends) + a short walk there before `put`
        let n = V.sub(eb, ea); n[1] = 0; n = V.norm(n);
        const fa = K.front(P, "a", P.put), gr = (e) => V.add(e, [0, h, 0]);
        const ga = V.sub(gr(ea), V.mul(n, lerp(-12, 9, fa))), gb = V.add(gr(eb), V.mul(n, lerp(-9, 12, fa)));
        const tdir = fa >= 0.5 ? -n[0] : n[0], fc = Math.abs(tdir) > 0.25 ? (tdir > 0 ? 1 : -1) : null; // the way they carried it
        const grips = [];
        for (const [Xa, g3] of [[P.A, ga], [P.B, gb]]) {
          const sp2 = K.pj3(S, g3), to = [Math.round(sp2[0] * 10) / 10, Math.round(sp2[1] * 10) / 10]; grips.push(to);
          if (N.walk === false) continue;
          const here = K.posAt(Xa, P.put - 0.13), dpx = Math.hypot(sp2[0] - here.x, sp2[1] - here.y);
          if (dpx <= 6) continue;
          const need = Math.max(0.45, dpx / (SPEED.walk || 95)), t1 = P.put - 0.12, t0 = Math.max(here.end + 0.02, 0, t1 - need);
          if (t1 - t0 <= 0.15) {
            // no time for a walk of its own: the bearer's last walk before the set-down (ending close to it) is aimed at the grip spot instead
            const last = (Xa.do || []).filter((q) => q.go && q.go.to && !q.go.cycle && q.t < P.put && q.t + (q.go.dur || 0) <= P.put + 0.05).sort((p, q) => p.t - q.t).pop();
            if (last && last.t + (last.go.dur || 0) >= P.put - 0.9 && dpx < 50 * s) Xa.do = Xa.do.map((q) => (q === last ? { ...q, go: { ...q.go, to }, _j45: 1 } : q));
            continue;
          }
          const go = { to, dur: Math.round((t1 - t0) * 100) / 100, gait: "walk" };
          if (fc != null) go.face = fc;
          Xa.do = (Xa.do || []).concat([{ t: Math.round(t0 * 100) / 100, go, _j45: 1 }]).sort((p, q) => (p.t ?? 0) - (q.t ?? 0));
        }
        const D = P.dur, J = { e1: G.e1, e2: G.e2, put: P.put, tLand: P.put + 0.58 * D, tFree: P.put + D, X, Y, s, lift, rot, z45: N.z ?? Y + 1, zSet: N.z, R: null, grips, sp };
        if (G.isSt) {
          // the rider on it: the stretcher45 rule (barricades.md pass C)
          const fA = Math.sign(K.pj3(S, ea)[0] - K.pj3(S, eb)[0]) || 1, face = (o.headFront ? -1 : 1) * fA;
          J.R = { x: X + face * 49 * s * ca, y: Y + face * 49 * s * sa - lift * s, s, face, z: J.z45 + 1, pose: "lie_back" };
          if (rot) J.R.rot = rot;
        }
        hidJ(P, "onto45", J);
      }
    }
    HOOKS.onMount("e045j_onto", { post: prepOnto });

    if (OBJ.pair_carry && !OBJ.pair_carry._j45) {
      const draw0 = OBJ.pair_carry.draw, seat0 = OBJ.pair_carry.seat;
      OBJ.pair_carry = { ...OBJ.pair_carry, _j45: true,
        draw(E, o, t, on, S) {
          const J = o._P25 && o._P25.onto45;
          if (!J || !S || t < J.put) { if (J) { hidJ(o, "x", undefined); hidJ(o, "y", undefined); } return draw0.call(this, E, o, t, on, S); }
          // the set-down: the carry's own drawing, its line scale easing to the spot's scale (frozen there once it lies on the furniture)
          if (!E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
          E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
          const Q = PC25.ends(S, o, t); if (!Q) return;
          const w = t >= J.tLand ? 1 : smJ((t - J.put) / Math.max(0.05, J.tLand - J.put)), sB = (Q.a.s + Q.b.s) / 2;
          const Qd = t >= J.tLand ? { ea: J.e1, eb: J.e2, a: Q.a, b: Q.b, sM: J.s } /* the stretcher45 look: "carry" order — same paths */ : { ...Q, sM: lerp(sB, J.s, w) };
          PC25.drawQ(E, S, o._P25.sp, Qd);
          if (t >= J.tLand) { hidJ(o, "x", J.X); hidJ(o, "y", J.Y); } else { hidJ(o, "x", undefined); hidJ(o, "y", undefined); } // a stretcher45's parallax / sort point
          const ya = Q.a.st.y, yb = Q.b.st.y;
          o._z = t >= J.tFree ? J.z45 : o.z ?? (Math.abs(ya - yb) > 10 * sB ? (ya + yb) / 2 : Math.max(ya, yb) + 0.3);
        },
        seat(o, seat, t, S) {
          const J = o._P25 && o._P25.onto45, p = seat0.call(this, o, seat, t, S);
          if (!J || !J.R || t < J.put) return p;
          const R = J.R, w = t >= J.tLand ? 1 : smJ((t - J.put) / Math.max(0.05, J.tLand - J.put));
          if (!(Number.isFinite(p.x) && Number.isFinite(p.y)) || (w >= 1 && t >= J.tFree)) return { ...R };
          const z = t >= J.tFree ? R.z : p.z;
          if (w >= 1) return { ...R, z };
          // the lowering: the carry seat → the stretcher45 rider spot (a side-view carry is already lie_back; a depth carry turns on landing)
          return { ...p, x: lerp(p.x, R.x, w), y: lerp(p.y, R.y, w), s: lerp(p.s, R.s, w), z, ...(R.rot || p.rot ? { rot: lerp(p.rot || 0, R.rot || 0, w) } : {}) };
        },
      };
    }

    // OBJ stretcher45 `look: "carry"`: the pair_carry drawing of a stretcher at rest (the continuation of a set-down)
    if (OBJ.stretcher45 && !OBJ.stretcher45._j45) {
      const make0 = OBJ.stretcher45.make, drawS0 = OBJ.stretcher45.draw;
      OBJ.stretcher45 = { ...OBJ.stretcher45, _j45: true,
        make(g, o) { const E = make0.call(this, g, o); if (o && o.look === "carry") E.C = { G: el("g", {}, E.G), P: [] }; return E; },
        draw(E, o, t, on, S) {
          if (!(o && o.look === "carry" && E.C && PC25 && PC25.drawQ)) return drawS0.call(this, E, o, t, on, S);
          S = S || o._stage; E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S || E.dC) return;
          const sp = PC25.spec({ load: "stretcher", ...(o.len != null ? { len: o.len } : {}), ...(o.color ? { color: o.color } : {}), ...(o.pole ? { pole: o.pole } : {}) });
          const G = restGeo(S, sp, o);
          PC25.drawQ(E.C, S, sp, { ea: G.e1, eb: G.e2, sM: G.s });
          E.dC = true;
        },
      };
    }

    // the stage keys that continue a set-down in the next shot (a stretcher45 with the carry look + a lying rider)
    const W = window.H2Stage || (window.H2Stage = {});
    W.ONTO45 = {
      rest(S, id) {
        const ob = (S.objs || []).find((x) => x.o && x.o.type === "pair_carry" && (id == null || x.o.id === id)); const J = ob && ob.o._P25 && ob.o._P25.onto45; if (!J) return null;
        const r1 = (v) => Math.round(v * 10) / 10, r3 = (v) => Math.round(v * 1000) / 1000, sp = J.sp;
        const st = sp.kind === "stretcher" ? { type: "stretcher45", look: "carry", x: J.X, y: J.Y, lift: J.lift, len: sp.span + 2 * sp.over, ...(J.rot ? { rot: J.rot } : {}), ...(J.zSet != null ? { z: J.zSet } : {}), color: sp.color, pole: sp.pole } : null;
        const r2 = (v) => Math.round(v * 100) / 100, rider = J.R ? { x: r2(J.R.x), y: r2(J.R.y), s: r3(J.R.s), z: r1(J.R.z), face: J.R.face, pose: "lie_back" } : null;
        return { stretcher: st, rider, grips: J.grips, land: r3(J.tLand), free: r3(J.tFree) };
      },
    };
  }
