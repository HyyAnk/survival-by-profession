  // ---- motion 18 pass A (action detail: trample + heaps, 2026-11-19) — guides: animals-farm-site.md "Motion 18 A: trample contact, herd
  // gallop, body heaps" (stampede, crowd kill `trample`) and ground-fights.md (same title: the heaps). GATED on motion 18 (S.m18 / crowd
  // C._m18): a shot without it is built and drawn exactly as before. Hooks outside this block (one line each, inert without motion 18):
  // OBJ.stampede.draw → A18.stpDraw (the herd at a real gallop) and the `OBJ.__stp38` export after OBJ.stampede (herd geometry).
  // Mount: wraps H2_E025.mount — after it, on an m18 shot: (1) every crowd `trample` wave is re-made as contact events (react → struck by
  // ONE beast → thrown / spun / over / under / into → tumble → rest; the beast jolts), (2) the shot's heap registry S._h18 (every dead
  // body's rest: shape, orientation, slide, drape over the bodies under it and over `heap.over` obstacles), (3) a member hook (C._e25)
  // that draws trampled, killed and lying (`rest` / `heap`) members from it, plus a dust + debris burst layer per trample hit.
  {
    const A18 = {};
    const q1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), q3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hidA = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const fr = (k) => (hash(String(k)) % 10007) / 10007;
    const UMA = 100 / 1.75; // figure units per metre
    const SHUT = { eyes: "closed", mouth: "none", noBlink: true };
    const mapJ = (J, f) => { const o = { ...J }; for (const k of ["hip", "neck", "sh"]) if (J[k]) o[k] = f(J[k]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) if (J[k]) o[k] = J[k].map(f); if (J.head) o.head = { ...J.head, c: f(J.head.c) }; return o; };
    const lowY = (J) => { let y = J.head.c[1] + 9.5; for (const k of ["hip", "neck", "sh"]) y = Math.max(y, J[k][1]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) for (const p of J[k]) y = Math.max(y, p[1]); return y; };
    const pts = (J) => [J.hip, J.neck, J.sh, ...J.knee, ...J.foot, ...J.toe, ...J.elbow, ...J.hand, J.head.c];
    const ell = (cx, cy, rx, ry) => `M${q1(cx - rx)},${q1(cy)} a${q1(rx)},${q1(ry)} 0 1,0 ${q1(2 * rx)},0 a${q1(rx)},${q1(ry)} 0 1,0 ${q1(-2 * rx)},0 Z`;
    if (!OBJ.__l18a) Object.defineProperty(OBJ, "__l18a", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    const layerA = (S) => { const o = { type: "__l18a", z: -1e4 }, g = el("g", { opacity: 0 }, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; };

    // ================================================================ (1) the herd at a real gallop (stampede, motion 18)
    // A four-beat gallop (hind far, hind near, fore far, fore near; each hoof on the ground 42 % of the stride, folded high in the swing),
    // the body rising and dipping on the planted leg and rocking nose-down / nose-up, head and neck LOW and pumping, tail streaming.
    function gallop(u) {
      const leg = (off, fore) => { const w = (((u - off) % 1) + 1) % 1, st = 0.42, A1 = fore ? 44 : 30, A2 = fore ? -26 : -46;
        if (w < st) { const v = w / st; return { a: A1 + (A2 - A1) * v, k: 10 * Math.sin(Math.PI * v) }; }
        const v = (w - st) / (1 - st), e = v * v * (3 - 2 * v); return { a: A2 + (A1 - A2) * e, k: (fore ? 104 : 80) * Math.sin(Math.PI * v) }; };
      const th = 2 * Math.PI * u;
      return { legs: [leg(0.57, true), leg(0.45, true), leg(0.12, false), leg(0, false)], neck: -20 + 9 * Math.sin(th + 1.2), tilt: 5 * Math.sin(th - 0.9), tail: 1.3 + 0.3 * Math.sin(th) };
    }
    // leg state for the code front / back views: { st: on the ground?, v: 0..1 through that phase }
    const legPh = (u, off) => { const w = (((u - off) % 1) + 1) % 1; return w < 0.42 ? { st: true, v: w / 0.42 } : { st: false, v: (w - 0.42) / 0.58 }; };
    function x18(M) { // extra nodes of a beast (made on its first m18 frame)
      if (M._x18) return M._x18;
      const X = { back: el("path", { fill: M.col.body, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, M.fv), hoofB: el("path", { fill: "#2a2420" }, M.fv), hoofF: el("path", { fill: "#2a2420" }, M.fv), sole: el("path", { fill: "#d6c9ab", stroke: INK, "stroke-width": 0.8 }, M.fv) };
      M.fv.insertBefore(X.back, M.fv.firstChild); M.fv.insertBefore(X.hoofB, M.body);
      for (const L of [M.legB, M.legF]) { L.i.setAttribute("stroke-width", 6.2); L.c.setAttribute("stroke-width", 3.4); } // slimmer legs than the pass-B drawing
      X.dust = [0, 1, 2, 3].map(() => { const d = el("ellipse", { fill: "#cbbd9b", opacity: 0 }, M.L.g); M.L.g.insertBefore(d, M.side); return d; });
      return hidA(M, "_x18", X);
    }
    A18.stpDraw = (E, o, t, on, S, X) => {
      const T = X.stpPrep(o, S), dk = o.dust ?? 1, a0 = o.at ?? 0;
      for (const M of E.M) {
        const q = on || t >= a0 ? X.stpMember(o, T, M, t) : null;
        if (!q) { X.vis(M.L.g, false); M.L.o.z = -1e4; continue; }
        X.vis(M.L.g, true);
        const xx = x18(M), v1 = (M.ph * 7.31) % 1, v2 = (M.ph * 3.17 + 0.37) % 1, sz = 0.9 + 0.2 * v1, s = q.s * sz;
        let jolt = 0; for (const th of M._h18 || []) { const a = t - th; if (a >= 0 && a < 0.5) jolt = Math.max(jolt, a < 0.06 ? a / 0.06 : Math.pow(1 - (a - 0.06) / 0.44, 1.5)); }
        const pl = Math.hypot(q.dx, q.dy) || 1, ux = q.dx / pl, uy = q.dy / pl, pxm = pl / 0.6; // screen px per metre along the run
        const x = q.x - ux * pxm * 0.3 * jolt, y = q.y - uy * pxm * 0.3 * jolt;
        M.L.o.z = y;
        const u = q.d / (3.0 * sz) + M.ph, th = 2 * Math.PI * u;
        const r = Math.abs(q.dy) / (Math.abs(q.dx) + 1e-6), depth = r > 1.1 && !T.GM.flat;
        xx.back.setAttribute("d", ""); xx.hoofB.setAttribute("d", ""); xx.hoofF.setAttribute("d", ""); xx.sole.setAttribute("d", "");
        if (!depth) {
          X.vis(M.side, true); X.vis(M.fv, false);
          const kit = H.animalKit(M.spec.species), face = q.dx >= 0 ? 1 : -1, hs = (M.spec.height || 1);
          let pose = kit.bird ? kit.cycle("run")(u) : gallop(u);
          if (jolt > 0.01 && !kit.bird) pose = { ...pose, neck: pose.neck + 30 * jolt, tilt: (pose.tilt || 0) + (v2 < 0.5 ? 8 : -6) * jolt, legs: pose.legs.map((L, i) => (i < 2 ? { a: L.a - 12 * jolt, k: L.k + 46 * jolt } : L)) };
          // a run across the depth at a slant: the side view foreshortened (three-quarter)
          const kx = r <= 0.45 || T.GM.flat ? 1 : clamp(1 - ((r - 0.45) / 0.65) * 0.42, 0.58, 1), yb = y - 1.2 * Math.abs(Math.sin(th)) * s;
          draw(M.F, { x, y: yb, s, face, pose, t: t + M.ph, noShadow: false });
          if (kx < 1) M.F.g.setAttribute("transform", `translate(${q1(x)},${q1(yb)}) scale(${q3(face * s * kx * hs)},${q3(s * hs)})`);
        } else {
          X.vis(M.side, false); X.vis(M.fv, true);
          const toward = q.dy > 0, c = M.col, g41 = !!S.m41 && !toward; // motion 41 (animals packages 2 + 3): the gallop from behind works — the rump bobs and rolls harder, sways, each haunch rises over its planted leg, the hind hooves kick higher
          const b = (g41 ? -4.4 : -2.2) * Math.abs(Math.sin(th)) + 3 * jolt, roll = (g41 ? 6.5 : 3.5) * Math.sin(th + 0.4) + (v2 < 0.5 ? 9 : -9) * jolt, sw41 = g41 ? 2.4 * Math.sin(th + 0.4) : 0;
          M.fv.setAttribute("transform", `translate(${q1(x + sw41 * s)},${q1(y)}) scale(${q3(s)}) rotate(${q1(roll)} 0 -30)`);
          const lg = (L, d) => { L.i.setAttribute("d", d); L.c.setAttribute("d", d); };
          const P2 = (p) => q1(p[0]) + "," + q1(p[1]);
          if (toward) { // ---- coming AT the camera: chest and shoulders, the head held LOW in front, forelegs pumping
            const fore = [0.57, 0.45].map((off, i) => { const sx = i ? 1 : -1, L = legPh(u, off), top = [sx * 10, -36 + b];
              let hy, kn, hx = sx * 10.5;
              if (L.st) { hy = 3 - 5 * L.v; kn = [sx * 10.8, (top[1] + hy) / 2 + 1]; }
              else { const lf = Math.sin(Math.PI * L.v); hy = -2 + 5 * L.v - 17 * lf; kn = [sx * (11 + 1.6 * lf), (top[1] + hy) / 2 + 7 * lf]; hx = sx * (9.6 - 1.2 * lf); }
              return { top, kn, hf: [hx, hy] }; });
            const hind = [0.12, 0].map((off, i) => { const sx = i ? 1 : -1, L = legPh(u, off), top = [sx * 7, -34 + b], hy = L.st ? -4 + 2 * L.v : -4 - 9 * Math.sin(Math.PI * L.v); return { top, kn: [sx * 7.6, (top[1] + hy) / 2], hf: [sx * 7, hy] }; });
            lg(M.legF, fore.map((l) => `M${P2(l.top)} L${P2(l.kn)} L${P2(l.hf)}`).join(" "));
            lg(M.legB, hind.map((l) => `M${P2(l.top)} L${P2(l.kn)} L${P2(l.hf)}`).join(" "));
            xx.hoofF.setAttribute("d", fore.map((l) => ell(l.hf[0], l.hf[1] + 0.6, 3.7, 2.1)).join(" "));
            xx.hoofB.setAttribute("d", hind.map((l) => ell(l.hf[0], l.hf[1] + 0.4, 2.8, 1.6)).join(" "));
            xx.back.setAttribute("d", ell(0, -64.5 + b, 14, 6.5));
            M.body.setAttribute("d", `M-20,${q1(-58 + b)} C-21,${q1(-66 + b)} 21,${q1(-66 + b)} 20,${q1(-58 + b)} C19,${q1(-46 + b)} 15,${q1(-36 + b)} 9,${q1(-33 + b)} C4,${q1(-31 + b)} -4,${q1(-31 + b)} -9,${q1(-33 + b)} C-15,${q1(-36 + b)} -19,${q1(-46 + b)} -20,${q1(-58 + b)} Z`);
            M.patch.setAttribute("d", ell(10, -54 + b, 6.5, 5));
            M.tail.setAttribute("d", ""); M.tuft.setAttribute("rx", 0); M.tuft.setAttribute("ry", 0);
            const hy = -41 + b + 2.2 * Math.sin(th + 1.2) - 7 * jolt;
            M.ears.setAttribute("d", [-1, 1].map((sx) => `M${sx * 9},${q1(hy - 11)} Q${sx * 16},${q1(hy - 15)} ${sx * 21},${q1(hy - 9)} Q${sx * 15},${q1(hy - 7)} ${sx * 9},${q1(hy - 8)} Z`).join(" "));
            const hd = [-1, 1].map((sx) => `M${sx * 7},${q1(hy - 14)} Q${sx * 15},${q1(hy - 17)} ${sx * 17},${q1(hy - 24)}`).join(" "); M.hornI.setAttribute("d", hd); M.horn.setAttribute("d", hd);
            M.head.setAttribute("d", `M-9.5,${q1(hy - 13)} C-11,${q1(hy)} -7.5,${q1(hy + 8)} -6.8,${q1(hy + 12)} C-5.5,${q1(hy + 16)} 5.5,${q1(hy + 16)} 6.8,${q1(hy + 12)} C7.5,${q1(hy + 8)} 11,${q1(hy)} 9.5,${q1(hy - 13)} C5,${q1(hy - 16.5)} -5,${q1(hy - 16.5)} -9.5,${q1(hy - 13)} Z`);
            M.blaze.setAttribute("d", `M-3,${q1(hy - 14)} L3,${q1(hy - 14)} L1.8,${q1(hy + 8)} L-1.8,${q1(hy + 8)} Z`);
            M.muz.setAttribute("cx", 0); M.muz.setAttribute("cy", q1(hy + 12)); M.muz.setAttribute("rx", 7); M.muz.setAttribute("ry", 4.4);
            M.dots.setAttribute("d", [ell(-5.8, hy - 3, 1.7, 1.7), ell(5.8, hy - 3, 1.7, 1.7), ell(-2.6, hy + 12.6, 1.1, 1.1), ell(2.6, hy + 12.6, 1.1, 1.1)].join(" "));
          } else { // ---- running AWAY: the rump (two haunches), hind legs kicking back at the camera (hoof soles), forelegs beyond
            const dh41 = [0.12, 0].map((off) => { if (!g41) return 0; const L = legPh(u, off); return L.st ? -3.4 * Math.sin(Math.PI * L.v) : 1.6 * Math.sin(Math.PI * L.v); }), bL = b + dh41[0], bR = b + dh41[1]; // motion 41: the haunch over a planted leg rises, the swinging one drops
            const hind = [0.12, 0].map((off, i) => { const sx = i ? 1 : -1, L = legPh(u, off), top = [sx * 12, -35 + b + dh41[i]], lf = L.st ? 0 : Math.sin(Math.PI * L.v);
              const hk = [sx * (9.6 - lf), -17 + b * 0.4 - 4 * lf], hf = [sx * (12.4 + 1.6 * lf), (L.st ? 1.5 * L.v : 0) - (g41 ? 17 : 14) * lf]; return { top, kn: hk, hf, lf }; }); // cow-hocked: hocks in, hooves out
            const fore = [0.57, 0.45].map((off, i) => { const sx = i ? 1 : -1, L = legPh(u, off), top = [sx * 5, -31 + b], hy = L.st ? -5 : -5 - 8 * Math.sin(Math.PI * L.v); return { top, kn: [sx * 5.6, (top[1] + hy) / 2], hf: [sx * 5, hy] }; });
            lg(M.legF, hind.map((l) => `M${P2(l.top)} L${P2(l.kn)} L${P2(l.hf)}`).join(" "));
            lg(M.legB, fore.map((l) => `M${P2(l.top)} L${P2(l.kn)} L${P2(l.hf)}`).join(" "));
            xx.hoofF.setAttribute("d", hind.map((l) => ell(l.hf[0], l.hf[1] + 0.6, 3.8, 2.2)).join(" "));
            xx.hoofB.setAttribute("d", fore.map((l) => ell(l.hf[0], l.hf[1] + 0.4, 2.7, 1.5)).join(" "));
            xx.sole.setAttribute("d", hind.filter((l) => l.lf > 0.3).map((l) => ell(l.hf[0], l.hf[1] - 0.6, 2.8, 1.4)).join(" "));
            xx.back.setAttribute("d", ell(0, -66 + b, 15, 7.5));
            M.body.setAttribute("d", `M-19,${q1(-56 + bL)} C-21,${q1(-64 + bL)} -15,${q1(-68 + bL)} -8,${q1(-67 + bL)} C-3,${q1(-66 + b)} 3,${q1(-66 + b)} 8,${q1(-67 + bR)} C15,${q1(-68 + bR)} 21,${q1(-64 + bR)} 19,${q1(-56 + bR)} C18.5,${q1(-44 + bR)} 16,${q1(-31 + bR)} 7,${q1(-29.5 + bR)} C3,${q1(-29 + bR)} 1,${q1(-32 + b)} 0,${q1(-35 + b)} C-1,${q1(-32 + b)} -3,${q1(-29 + bL)} -7,${q1(-29.5 + bL)} C-16,${q1(-31 + bL)} -18.5,${q1(-44 + bL)} -19,${q1(-56 + bL)} Z`);
            M.patch.setAttribute("d", ell(-9, -57 + bL, 7, 6));
            const tw = Math.sin(th), te = [(g41 ? 12 : 9) * Math.sin(th + 0.6), -42 + b - (g41 ? 10 : 6) * Math.abs(tw)]; M.tail.setAttribute("d", `M0,${q1(-65 + b)} Q${q1(tw * 4)},${q1(-55 + b)} ${q1(te[0])},${q1(te[1])}`);
            M.tuft.setAttribute("cx", q1(te[0])); M.tuft.setAttribute("cy", q1(te[1] + 3)); M.tuft.setAttribute("rx", 2.6); M.tuft.setAttribute("ry", 4);
            const hy = -73 + b + (g41 ? 3.2 : 1.6) * Math.sin(th + 1.2) + 3 * jolt;
            M.ears.setAttribute("d", [-1, 1].map((sx) => `M${sx * 10},${q1(hy)} Q${sx * 16},${q1(hy - 3)} ${sx * 20},${q1(hy + 1)} Q${sx * 15},${q1(hy + 2.5)} ${sx * 10},${q1(hy + 2)} Z`).join(" "));
            const hd = [-1, 1].map((sx) => `M${sx * 6},${q1(hy - 1)} Q${sx * 10},${q1(hy - 5)} ${sx * 11},${q1(hy - 9)}`).join(" "); M.hornI.setAttribute("d", hd); M.horn.setAttribute("d", hd);
            M.head.setAttribute("d", ell(0, hy + 0.5, 7, 3.2)); M.blaze.setAttribute("d", ""); M.muz.setAttribute("rx", 0); M.muz.setAttribute("ry", 0); M.dots.setAttribute("d", "");
          }
        }
        // dust kicked up at every hoof strike, left behind on the ground where it rose (it does not travel with the beast)
        M.dust.forEach((D) => D.setAttribute("opacity", 0));
        const P = 0.55;
        xx.dust.forEach((D, k) => {
          const age = (((t / P + k / 4 + M.ph) % 1) + 1) % 1 * P, qs = dk ? X.stpMember(o, T, M, t - age) : null;
          if (!qs || t - age < a0) { D.setAttribute("opacity", 0); return; }
          const kp = qs.s * UMA, w = age / P, ql = Math.hypot(qs.dx, qs.dy) || 1, side = ((k % 3) - 1) * 0.45;
          D.setAttribute("cx", q1(qs.x - (qs.dx / ql) * kp * 0.5 + side * kp)); D.setAttribute("cy", q1(qs.y - kp * (0.08 + 0.35 * w)));
          D.setAttribute("rx", q1(kp * (0.16 + 0.34 * w))); D.setAttribute("ry", q1(kp * (0.1 + 0.2 * w))); D.setAttribute("opacity", q3(0.36 * dk * (1 - w) * Math.min(1, w * 6)));
        });
      }
    };

    // ================================================================ (2) trample contact (crowd kill `trample`, motion 18)
    // react (`react: { run, brace, turn }` weights, 0.38 / 0.34 / 0.28; notice 2.5–5.5 m before the beast) → struck by ONE beast →
    // `falls: { thrown, under, spun?, over?, into? }` (a thrown / under-only list splits on its own: thrown → up and back / spun / over the
    // shoulder, under → under the hooves / knocked into the next dead one) → the body tumbles along the herd's path → rests (heap).
    const FLAIL = (v) => ({ lean: -18 + 10 * v, ht: -14, legs: [{ a: 34 + 20 * v, k: 50 }, { a: -16, k: 30 + 20 * v }], arms: [{ a: 158 - 30 * v, e: 24 }, { a: 118 + 20 * v, e: 36 }] });
    const BRACE = (v) => ({ lean: -14 - 6 * v, ht: -12, legs: [{ a: 24, k: 14 }, { a: -22, k: 10 }], arms: [{ a: 150 + 10 * v, e: -40 }, { a: 125, e: -30 }] });
    const TURN = (v) => ({ lean: -6, ht: -22, legs: [{ a: 8, k: 6 }, { a: -10, k: 4 }], arms: [{ a: 96 + 20 * v, e: -14 }, { a: 84, e: -20 }] });
    function trample18(S, C, members, W, X) {
      const src = W.trample, ob = S.objs.find((q) => q.o.type === "stampede" && q.o.id === src), hc = !ob && S.crowds.find((cw) => cw.C.id === src && cw.C.kind === "animal");
      if (!ob && !hc) return null;
      const o = ob && ob.o, T = ob ? X.stpPrep(o, S) : null, herd = ob ? (ob.E && ob.E.M) || [] : hc.m;
      const frac = W.frac ?? 1, Wt = W.falls || { thrown: 0.55, under: 0.45 }, hitR = ob ? o.hit ?? 1.1 : 0.9, Wr = W.react && typeof W.react === "object" ? W.react : W.react === true ? { run: 0.38, brace: 0.34, turn: 0.28 } : null; // the automatic reactions are motion 18 B's (crowd `react`); `kill.react` adds these last-metre ones
      const t1 = (S.shotDur || 8) + 0.5, sOf = (x, y) => scaleAt(S.plate, y, x, C.ground) * (C.scale || 1);
      const kp0 = ob ? 0 : sOf((C.area[0] + C.area[2]) / 2, (C.area[1] + C.area[3]) / 2) * UMA;
      const G = (x, y) => (ob ? T.GM.toG(x, y) : [x / kp0, y / (0.35 * kp0)]);
      const Sx = (g) => { if (ob) { const p = T.GM.toS(g[0], g[1]); return [p[0], p[1]]; } return [g[0] * kp0, g[1] * 0.35 * kp0]; };
      const beasts = (t) => (ob ? herd.map((M, j) => { if (t <= (o.at ?? 0)) return null; const q = X.stpMember(o, T, M, t); return q ? { j, x: q.x, y: q.y, g: q.g, dir: q.dir } : null; }).filter(Boolean)
        : herd.map((hm, j) => { const cs = crowdState(hc.C, hm, t); if (!cs.mv || !(cs.mv.u > 0 && cs.mv.u < 1)) return null; const d0 = [cs.mv.tx - cs.mv.sx, (cs.mv.ty - cs.mv.sy) / 0.35], L = Math.hypot(d0[0], d0[1]) || 1; return { j, x: cs.x, y: cs.y, g: G(cs.x, cs.y), dir: [d0[0] / L, d0[1] / L] }; }).filter(Boolean));
      const sd = (i, k) => fr(`${C.seed ?? ""}|t18|${src}|${i}|${k}`);
      const pick = (Wx, r, keys) => { const tot = keys.reduce((a, k) => a + (Wx[k] || 0), 0) || 1; let acc = 0; for (const k of keys) { acc += (Wx[k] || 0) / tot; if (r < acc) return k; } return keys[keys.length - 1]; };
      const faceAt = (m, t) => { const cs = crowdState(C, m, t); return cs.mv && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.dir || m.face; };
      const ev = members.map(() => null), R = members.map((m) => ({ done: ((m.ph * 613.7) % 1) >= frac, rx: null }));
      const gNow = (i, t) => { const Q = R[i]; if (Q.rx) return Q.rx === "run" ? [Q.g0[0] + Q.fd[0] * Q.vr * Math.max(0, t - Q.tn - 0.1), Q.g0[1] + Q.fd[1] * Q.vr * Math.max(0, t - Q.tn - 0.1)] : Q.g0; const p = crowdState(C, members[i], t); return G(p.x, p.y); };
      const fall = (i, t, h, gC, kind0, push) => { // the event of member i struck at t (by beast h, or knocked by a body: push)
        const m = members[i], Q = R[i], dir = h ? h.dir : push.dir, perp = [-dir[1], dir[0]], s0 = Sx(gC), s1 = Sx([gC[0] + dir[0], gC[1] + dir[1]]);
        const fT = Math.sign(s1[0] - s0[0]) || (sd(i, 1) < 0.5 ? 1 : -1), fv = Q.rx ? Q.face : faceAt(m, t), sg = fv === fT ? 1 : -1;
        const latS = h ? (Math.sign((gC[0] - h.g[0]) * perp[0] + (gC[1] - h.g[1]) * perp[1]) || (sd(i, 2) < 0.5 ? 1 : -1)) : (sd(i, 2) < 0.5 ? 1 : -1);
        const r4 = sd(i, 4), r5 = sd(i, 5), r6 = sd(i, 6);
        let rs = kind0;
        if (!rs) { const keys = ["thrown", "under", "spun", "over", "into"].filter((k) => Wt[k]); rs = pick(Wt, sd(i, 3), keys.length ? keys : ["thrown"]);
          if (rs === "thrown" && Wt.spun == null && Wt.over == null) rs = r4 < 0.5 ? "thrown" : r4 < 0.75 ? "spun" : "over";
          else if (rs === "under" && Wt.into == null && r5 < 0.3) rs = "into"; }
        const e = { kind: "trample", m18: true, rs, t, tn: Q.rx ? Q.tn : t, react: Q.rx, face: fv, g0: Q.g0, fd: Q.fd, vr: Q.vr, gC, dir, perp, sg, fT, j: h ? h.j : -1, v: r6 };
        if (rs === "into") { // knocked into the next dead one ahead: it flies at it, the other goes down under it
          let tg = -1, bd = 1e9;
          members.forEach((m2, k) => { if (k === i || R[k].done) return; const g2 = gNow(k, t), dx = g2[0] - gC[0], dz = g2[1] - gC[1], al = dx * dir[0] + dz * dir[1], la = Math.abs(-dx * dir[1] + dz * dir[0]); if (al > 0.3 && al < 2.4 && la < 1.3 && al + la < bd) { bd = al + la; tg = k; } });
          if (tg < 0) rs = e.rs = "under";
          else { const g2 = gNow(tg, t), Ax = g2[0] - gC[0], Az = g2[1] - gC[1]; e.A = Ax * dir[0] + Az * dir[1] + 0.25; e.lat = -Ax * dir[1] + Az * dir[0]; e.H = 0.35; e.Tf = 0.3; e.Tr = 0.25; e.Tt = 0.3; e.rotF = sg * 70; e.rotT = sg * 90; e.into = tg;
            R[tg].done = true; ev[tg] = fall(tg, t + 0.26, null, g2, "knocked", { dir }); }
        }
        if (rs === "thrown") { e.A = 1.4 + 1.4 * r4; e.lat = (r5 - 0.5) * 0.8 + latS * 0.3; e.H = 0.5 + 0.5 * r6; e.Tf = 0.42 + 0.18 * r4; e.Tr = 0.4 + 0.8 * r5; e.Tt = 0.45 + 0.3 * r5; e.rotF = sg * (110 + 30 * r6); e.rotT = sg * (e.Tr > 1.1 ? 450 : 90); }
        else if (rs === "spun") { e.A = 0.6 + 0.6 * r4; e.lat = latS * (0.6 + 0.5 * r5); e.H = 0.35 + 0.3 * r6; e.Tf = 0.45; e.Tr = 0.35 + 0.4 * r5; e.Tt = 0.35; const se = r6 < 0.5 ? 1 : -1; e.rotF = se * 70; e.rotT = se * 90; e.spin = 3; }
        else if (rs === "over") { e.A = -0.2 + 0.6 * r4; e.lat = latS * (0.5 + 0.6 * r5); e.H = 0.95 + 0.45 * r6; e.Tf = 0.72 + 0.15 * r4; e.Tr = 0.25; e.Tt = 0.3; e.rotF = -sg * 260; e.rotT = -sg * 270; }
        else if (rs === "under") { e.A = 0.2; e.lat = (r5 - 0.5) * 0.4; e.H = 0; e.Tf = 0.18; e.D = 0.7 + 0.9 * r5; e.Td = 0.8; e.rotF = sg * 90; e.rotT = sg * 90; e.Tr = e.D; e.Tt = e.Td; }
        else if (rs === "knocked") { e.A = 0.5 + 0.4 * r4; e.lat = (r5 - 0.5) * 0.3; e.H = 0.08; e.Tf = 0.3; e.Tr = 0.15; e.Tt = 0.25; e.rotF = sg * 80; e.rotT = sg * 90; }
        e.style18 = { thrown: "thrown", spun: "spin", over: "fold", under: sg > 0 ? "fwd" : "back", into: "crumple", knocked: "knees" }[rs] || "back"; // the fall style it really takes (crowd kill list, gates)
        const gp = (al, la) => [gC[0] + dir[0] * al + perp[0] * la, gC[1] + dir[1] * al + perp[1] * la];
        e.gp = gp; e.gR = gp(e.A + e.Tr, e.lat); e.gL = gp(e.A, e.lat);
        if (h && ob && herd[h.j]) { const M = herd[h.j]; hidA(M, "_h18", (M._h18 || []).concat([t])); }
        return e;
      };
      for (let t = Math.max(0, W.at ?? 0); t <= t1; t += 0.04) {
        const Hd = beasts(t); if (!Hd.length) continue;
        members.forEach((m, i) => {
          const Q = R[i]; if (Q.done) return;
          const g = gNow(i, t);
          if (!Q.rx && Wr) { // notice the nearest beast coming at it
            let best = null; const nd = 2.5 + 3 * sd(i, 7);
            for (const h of Hd) { const dx = g[0] - h.g[0], dz = g[1] - h.g[1], al = dx * h.dir[0] + dz * h.dir[1], la = -dx * h.dir[1] + dz * h.dir[0]; if (al > 0 && al < nd && Math.abs(la) < 2.4 && (!best || al < best.al)) best = { h, al, la }; }
            if (best) {
              const rx = pick(Wr, sd(i, 8), ["run", "brace", "turn"]), dir = best.h.dir, perp = [-dir[1], dir[0]], side = Math.sign(best.la) || (sd(i, 9) < 0.5 ? 1 : -1);
              Q.rx = rx; Q.tn = t; Q.g0 = g;
              if (rx === "run") { const f = [dir[0] * 0.8 + perp[0] * side * 0.6, dir[1] * 0.8 + perp[1] * side * 0.6], L = Math.hypot(f[0], f[1]) || 1; Q.fd = [f[0] / L, f[1] / L]; Q.vr = 3.2 + 1.2 * sd(i, 10); const a = Sx(g), b = Sx([g[0] + Q.fd[0], g[1] + Q.fd[1]]); Q.face = Math.sign(b[0] - a[0]) || 1; }
              else { const a = Sx(g); Q.face = Math.sign(best.h.x - a[0]) || 1; }
            }
          }
          // contact with a beast's body (≈ 2.6 m nose to tail, 1.7 m with the victim's own width), and the closest pass so far
          let h = null;
          for (const q of Hd) { const dx = g[0] - q.g[0], dz = g[1] - q.g[1], dm = Math.max(Math.abs(dx * q.dir[0] + dz * q.dir[1]) / (1.3 * hitR / 1.1), Math.abs(-dx * q.dir[1] + dz * q.dir[0]) / (0.85 * hitR / 1.1));
            if (dm < 1 && !h) h = q; if (!Q.best || dm < Q.best.dm) Q.best = { dm, t, q, g }; }
          if (!h) return;
          Q.done = true; ev[i] = fall(i, t, h, gNow(i, t), null, null);
        });
        if (R.every((Q) => Q.done)) break;
      }
      // swept up: inside the herd's band, missed by every body only narrowly → struck at its closest pass (`reach`, 1.5 body sizes)
      R.forEach((Q, i) => { if (!Q.done && Q.best && Q.best.dm < (W.reach ?? 1.5)) { Q.done = true; ev[i] = fall(i, Q.best.t, Q.best.q, Q.best.g, null, null); } });
      // the ones that reacted and got clear: they keep running / stay braced (never struck)
      R.forEach((Q, i) => { if (!Q.done && Q.rx) ev[i] = { kind: "trample", m18: true, rs: "clear", t: 1e9, tn: Q.tn, react: Q.rx, face: Q.face, g0: Q.g0, fd: Q.fd, vr: Q.vr, gC: Q.g0, gL: Q.g0, gR: Q.g0, dir: [1, 0], v: sd(i, 6) }; });
      // under the hooves: the beasts that run over the body after it went down (jolts)
      ev.forEach((e) => { if (!e || e.rs !== "under") return; e.jolts = []; let last = -1;
        for (let t = e.t + 0.12; t <= Math.min(t1, e.t + 2.5); t += 0.04) { const v = clamp((t - e.t - e.Tf) / e.Td, 0, 1), g = e.gp(e.A + e.D * EASE.out(v), e.lat); if (t - last > 0.18 && beasts(t).some((q) => Math.hypot(g[0] - q.g[0], g[1] - q.g[1]) < hitR * 0.9)) { e.jolts.push(t - e.t); last = t; if (e.jolts.length >= 5) break; } } });
      // screen points for the draw
      ev.forEach((e) => { if (!e) return; e.Sx = Sx; const pc = Sx(e.gC), pl = Sx(e.gL); e.pc = pc; e.kc = sOf(pc[0], pc[1]) * UMA; e.pl = pl; e.kl = sOf(pl[0], pl[1]) * UMA; e.sOf = sOf;
        const a = Sx(e.gC), b = Sx([e.gC[0] + e.dir[0], e.gC[1] + e.dir[1]]); e.sd = [b[0] - a[0], b[1] - a[1]]; e.depthRun = Math.abs(e.sd[1]) > 1.1 * Math.abs(e.sd[0]); });
      return ev;
    }
    // where an event's body is at tau (s after the hit): ground point, lift (m), rotation (deg), drawing face
    function trPos(e, tau) {
      if (tau < e.Tf) { const u = clamp(tau / e.Tf, 0, 1), ue = e.rs === "under" ? smooth(u) : 1 - Math.pow(1 - u, 1.3);
        let face = e.face; if (e.spin && u < 0.7) face = Math.floor(tau / 0.08) % 2 ? -e.face : e.face;
        return { g: e.gp(e.A * ue, e.lat * ue), lift: e.H * 4 * u * (1 - u), rot: e.rotF * (e.rs === "under" ? smooth(u) : u), face, phase: 1 }; }
      const v = clamp((tau - e.Tf) / e.Tt, 0, 1), ve = EASE.out(v);
      let lift = v < 0.5 ? 0.12 * e.H * Math.sin(Math.PI * v * 2) : 0, rot = lerp(e.rotF, e.rotT, ve), al = e.A + e.Tr * ve;
      if (e.jolts) for (const j of e.jolts) { const a = tau - j; if (a >= 0 && a < 0.2) { const k = Math.sin(Math.PI * a / 0.2); lift = Math.max(lift, 0.07 * k); rot += 7 * k * (j * 37 % 2 < 1 ? 1 : -1); } }
      return { g: e.gp(al, e.lat), lift, rot, face: e.face, phase: v < 1 ? 2 : 3 };
    }

    // ================================================================ (3) heaps: where and how every dead body of an m18 shot rests
    // Rest shapes (the motion-11 / 15 set) + an ORIENTATION per body (across the frame either way round, diagonal = foreshortened and slanted
    // into the depth, along the depth = the depth-lying poses), bodies that settle on earlier ones DRAPE over them (lifted where they
    // overlap, drawn on top), bodies on a `heap.over` obstacle fold over it, `lie` fields gather into piles. Crowd `heap` (m18):
    // false (off) | { at: [[x, y], …] (pile centres; default 1–4 seeded in the area), pull? (0.5: how far bodies gather to them), over?:
    // [[x0, y0, x1, y1, h (m)], …] (a rail / bale / trough edge: its foot line + height), tilt? (deg: a slope), orient?: { across, diag,
    // depth } (weights), shapes?: [rest pose names] }.
    const BACK_SH = ["rest_back", "rest_back_arms", "rest_back_knee", "rest_curl"], FRONT_SH = ["rest_front_reach", "rest_front_leg", "rest_front_reach", "rest_knees_fold"];
    const depthPose = (v, w, toward) => (toward
      ? { view: "front", rot: 180, pivot: [0, -46], squashY: 0.34 + 0.08 * v, squashAt: [0, -7], legs: [{ a: 2 + 16 * w, k: 34 * v }, { a: 2 + 6 * v, k: 4 }], arms: [{ a: 14 + 150 * w, e: 10 }, { a: 18 + 120 * v, e: 20 }] }
      : { view: "front", squashY: 0.27 + 0.05 * v, squashAt: [0, 0], legs: [{ a: 22 + 10 * w, k: 18 * v }, { a: 18 - 6 * v, k: 3 }], arms: [{ a: 86 + 60 * w, e: 8 }, { a: 80 - 30 * v, e: 14 }] });
    function drapeJ(Hu, v) { // folded over an obstacle Hu units high: hips on top, torso + arms hanging down in front, legs behind
      const lean = Math.min(140, Math.acos(clamp((10 - Hu) / 39.5, -1, 1)) / D2R - 4);
      const legs = Hu >= 44 ? [{ a: -32 - 10 * v, k: 18 }, { a: -22, k: 34 }] : [{ ik: [-14 - 8 * v, -1], bend: "fwd" }, { ik: [-24, -1], bend: "fwd" }];
      let J = joints({ lean, bob: 46 - Hu, ht: 26 + 20 * v, legs, arms: [{ a: 4 + 10 * v, e: 6 }, { a: -6, e: 12 }] });
      if (J.hand.some((p) => p[1] > -1)) J = joints({ lean, bob: 46 - Hu, ht: 26 + 20 * v, legs, arms: [{ ik: [J.sh[0] + 6, -1], elbow: "fwd" }, { ik: [J.sh[0] + 13, -1], elbow: "fwd" }] });
      return J;
    }
    const orientW = (C, depthRun) => (C.heap && C.heap.orient) || (depthRun === true ? { across: 0.15, diag: 0.3, depth: 0.55 } : depthRun === false ? { across: 0.45, diag: 0.4, depth: 0.15 } : { across: 0.5, diag: 0.3, depth: 0.2 });
    // the rest joints of one body: shape (by the way it fell: back / front), orientation, slope tilt
    // heapfix 2026-11-20: a body "along the depth" was a front view squashed to 0.27–0.42 — from a high camera it read as a short standing
    // figure (arms up / legs up) in a grey oval. Now it is a rest shape lying on a STEEP DIAGONAL: φ = 25–40° off the depth axis, x × sin φ,
    // its length running down / up the screen by cos φ × kz (kz = the plate's ground foreshortening at the body: (y − horizon) / f), the
    // head toward the camera or away; its shadow = a long low ellipse on that floor line (lieShadow18).
    const kz18 = (S, C, x, y) => { const s0 = scaleAt(S.plate, y, x, C.ground), s1 = scaleAt(S.plate, y + 24, x, C.ground), d = (s1 - s0) / 24; return d > 1e-5 ? clamp(s0 / d / 1700, 0.22, 0.6) : 0.35; };
    function restJ(C, key, sgn, depthRun, towardCam, kz) {
      const v = fr(key + "|v"), w = fr(key + "|w"), Wo = orientW(C, depthRun), tot = (Wo.across || 0) + (Wo.diag || 0) + (Wo.depth || 0) || 1, r = fr(key + "|o") * tot;
      const kind = r < (Wo.across || 0) ? "across" : r < (Wo.across || 0) + (Wo.diag || 0) ? "diag" : "depth";
      let J;
      let dsh = 0;
      if (kind === "depth" && kz == null) J = joints(depthPose(v, w, towardCam ?? fr(key + "|tw") < 0.5));
      else {
        const L = (C.heap && C.heap.shapes) || (sgn > 0 ? FRONT_SH : sgn < 0 ? BACK_SH : BACK_SH.concat(FRONT_SH)), nm = L[Math.floor(fr(key + "|s") * L.length) % L.length];
        J = joints((POSE[nm] || POSE.lie_side)(v));
        if (kind === "diag") { const kx = 0.55 + 0.25 * w, sh = (fr(key + "|sh") < 0.5 ? -1 : 1) * (0.15 + 0.2 * v); J = mapJ(J, (p) => [p[0] * kx, p[1] + p[0] * sh]); }
        else if (kind === "depth") { const ph = (25 + 15 * fr(key + "|dp")) * D2R, tw = towardCam ?? fr(key + "|tw") < 0.5, hx = J.head.c[0] - J.hip[0];
          dsh = (tw ? 1 : -1) * (Math.sign(hx) || 1) * Math.cos(ph) * kz; const kx = Math.sin(ph); J = mapJ(J, (p) => [p[0] * kx, p[1] + p[0] * dsh]); }
      }
      const tl = C.heap && C.heap.tilt; if (tl) { const a = tl * D2R, c = J.hip; J = mapJ(J, (p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; }); J.head = { ...J.head, ang: (J.head.ang || 0) + tl }; }
      return { J, kind, dsh };
    }
    function buildHeap(S) {
      const H18 = { list: [], byM: new Map() }; hidA(S, "_h18", H18);
      S.crowds.forEach((cw, ci) => {
        const C = cw.C, members = cw.m; if (!C._m18 || C.kind === "animal" || C.heap === false) return;
        const kills = C.kill ? crowdKills(C, members) : null, ph = crowdPhases(C), z = C.kind === "zombie";
        const lieAll = ph.every((p) => (p.behavior || "idle") === "lie") && (C.rest || C.heap);
        let cen = null; const clumped = C._k18 != null && C.clump !== false && members.length >= 8; // motion 18 B already laid it out in clumps
        if (lieAll) { const [x0, y0, x1, y1] = C.area || [200, 700, 1700, 900], Hp = typeof C.heap === "object" ? C.heap : {}, n = members.length;
          cen = Hp.at || Array.from({ length: Hp.n ?? clamp(Math.round(n / 7), n >= 10 ? 2 : 1, 5) }, (_, k) => [lerp(x0, x1, 0.15 + 0.7 * fr(`${C.seed ?? ci}|hc${k}x`)), lerp(y0, y1, 0.2 + 0.6 * fr(`${C.seed ?? ci}|hc${k}y`))]); }
        members.forEach((m, mi) => {
          const key = `${C.seed ?? ci}|${mi}|${S.shot.id}`, K = kills && kills[mi];
          let B = null;
          if (K && K._b38 && K._b38.m18 && K._b38.rs !== "clear") { const e = K._b38, pR = e.Sx(e.gR), s = e.sOf(pR[0], pR[1]), fin = ((e.rotT % 360) + 360) % 360, sgn = fin < 180 ? 1 : -1;
            const tw = e.depthRun ? (e.sd[1] > 0) === (sgn > 0) : undefined, R = restJ(C, key, sgn, e.depthRun, tw, kz18(S, C, pR[0], pR[1]));
            B = { kind: "trample", X: pR[0], Y: pR[1], s, face: fr(key + "|tf") < 0.5 ? e.face : -e.face, J: R.J, okind: R.kind, dsh: R.dsh, tS: e.t + e.Tf + e.Tt, e }; } // it tumbled: either way round
          else if (K && tz0ok(K)) {
            const cs0 = crowdState(C, m, K.t), sw0 = z && cs0.P.behavior === "swarm" ? swarmAt(C, members, mi, m, cs0.P, K.t, S.plate) : null;
            const x0 = sw0 ? sw0.x : cs0.x, y0 = sw0 ? sw0.y : cs0.y, f0 = sw0 ? sw0.face : cs0.mv && cs0.mv.u < 1 ? (cs0.mv.tx > cs0.mv.sx ? 1 : -1) : cs0.phased && cs0.P.face !== undefined ? phaseFace(cs0.P, x0, m.face) : cs0.dir || m.face;
            const ms = scaleAt(S.plate, y0, x0, C.ground) * (C.scale || 1), J0k = joints(z ? POSE.z_stand() : POSE.stand()), Jend = downJ(K.style || "fold", 99, J0k, K.dur);
            if (stairsOn(C.stairs) && stairRestFall(Jend, Jend, 99, K.dur, x0, y0, f0, ms * ((m.F.spec && m.F.spec.height) || 1), S.plate, C.ground)) return; // on stair treads: the stair rest
            const R2 = H.F2 && H.F2.REST && H.F2.REST[K.style], sgn = R2 ? (R2[0] && R2[1] ? (fr(key + "|sg") < 0.5 ? -1 : 1) : R2[0] ? -1 : 1) : 0;
            const sl = (8 + 22 * fr(key + "|sl")) * ms * (sgn > 0 ? 1 : -1) * f0, R = restJ(C, key, sgn, undefined, undefined, kz18(S, C, x0, y0));
            B = { kind: "kill", X: x0 + sl, Y: y0 + (fr(key + "|dy") - 0.5) * 8 * ms, s: ms, face: f0, J: R.J, okind: R.kind, dsh: R.dsh, tS: K.t + K.dur, K, x0, y0 };
          } else if (lieAll && !K) {
            let best = cen[0], bd = 1e9; for (const c of cen) { const d = Math.hypot(c[0] - m.x, (c[1] - m.y) * 1.6); if (d < bd) { bd = d; best = c; } }
            const Hp = typeof C.heap === "object" ? C.heap : {}, w = clamp((Hp.pull ?? (clumped ? 0.12 : 0.3)) * (0.2 + 1.3 * fr(key + "|pl")), 0, 0.85);
            const X = m.x + (best[0] - m.x) * w, Y = m.y + (best[1] - m.y) * w, s = scaleAt(S.plate, Y, X, C.ground) * (C.scale || 1), R = restJ(C, key, 0, undefined, undefined, kz18(S, C, X, Y));
            B = { kind: "lie", X, Y, s, face: fr(key + "|f") < 0.5 ? -1 : 1, J: R.J, okind: R.kind, dsh: R.dsh, tS: -10 + bd / 1000 + fr(key + "|o2") * 0.3 };
          }
          if (!B) return;
          B.C = C; B.m = m; B.mi = mi; B.z0 = z; B.hs = (m.F.spec && m.F.spec.height) || 1;
          H18.list.push(B); H18.byM.set(m, B);
        });
      });
      // obstacles (any m18 crowd's heap.over), then the drape: bodies in settle order, each lifted over what it lies on
      const OV = []; S.crowds.forEach((cw) => { const h = cw.C._m18 && cw.C.heap; if (h && h.over) for (const q of h.over) OV.push(q); });
      const wpts = (B, J) => pts(J).map((p) => [B.X + B.face * B.s * B.hs * p[0], B.Y + B.s * B.hs * p[1]]);
      H18.list.sort((a, b) => a.tS - b.tS);
      const done = [];
      for (const B of H18.list) {
        let J = B.J; B.bumps = []; B.z = B.Y;
        const P0 = wpts(B, J), bx0 = Math.min(...P0.map((p) => p[0])), bx1 = Math.max(...P0.map((p) => p[0]));
        for (const ob of OV) { const [x0, y0, x1, y1, hm] = ob, xl = clamp(B.X, Math.min(x0, x1), Math.max(x0, x1)), yl = x1 !== x0 ? lerp(y0, y1, (xl - x0) / (x1 - x0)) : y0;
          if (bx1 > Math.min(x0, x1) && bx0 < Math.max(x0, x1) && Math.abs(B.Y - yl) < 22 * B.s) { const Hu = clamp((hm ?? 0.9) * UMA, 14, 70); B.X = clamp(B.X, Math.min(x0, x1) + 8 * B.s, Math.max(x0, x1) - 8 * B.s); B.Y = (x1 !== x0 ? lerp(y0, y1, (B.X - x0) / (x1 - x0)) : y0) + 3 + 6 * B.s; J = drapeJ(Hu, fr(`${B.mi}|dr`)); B.okind = "drape"; B.z = B.Y + 0.5; break; } } // just in front of the obstacle's foot line
        if (B.okind !== "drape") {
          const P = wpts(B, J), x0 = Math.min(...P.map((p) => p[0])), x1 = Math.max(...P.map((p) => p[0]));
          for (const A of done) {
            if (A.okind === "drape" || Math.abs(B.Y - A.Y) > 18 * Math.max(A.s, B.s)) continue;
            const ox0 = Math.max(x0, A.x0), ox1 = Math.min(x1, A.x1), ow = ox1 - ox0;
            if (ow <= 0.22 * Math.min(x1 - x0, A.x1 - A.x0)) continue;
            const cx = (ox0 + ox1) / 2, th = (11 + (A.okind === "depth" ? 6 : 0)) * A.s * A.hs, hu = th * (1 + 0.6 * Math.min(1, A.liftAt(cx) / th)); // a pile at most ≈ 2–3 bodies high
            B.bumps.push([cx, ow / 2, hu]); B.z = Math.max(B.z, A.z + 0.4);
          }
          if (B.bumps.length) { const bumps = B.bumps, X = B.X, f = B.face, k = B.s * B.hs; J = mapJ(J, (p) => { const wx = X + f * k * p[0]; let l = 0; for (const [c, hw, h] of bumps) { const d = Math.abs(wx - c) / Math.max(4, hw); l = Math.max(l, h * (d < 0.75 ? 1 : d < 1.5 ? 1 - smooth((d - 0.75) / 0.75) : 0)); } return [p[0], p[1] - l / k]; }); }
        }
        B.Jr = J;
        const P = wpts(B, J); B.x0 = Math.min(...P.map((p) => p[0])); B.x1 = Math.max(...P.map((p) => p[0]));
        B.liftAt = (wx) => { let l = 0; for (const [c, hw, h] of B.bumps) { const d = Math.abs(wx - c) / Math.max(4, hw); l = Math.max(l, h * (d < 0.75 ? 1 : d < 1.5 ? 1 - smooth((d - 0.75) / 0.75) : 0)); } return l; };
        done.push(B);
      }
    }
    const GEN_K = new Set(["t", "style", "fx", "dur", "_r2F"]);
    // ---- plain / fire kill waves at m18 (crowdKills hook): no fall style over 40 % (the rest move to its family), and a dense wave is
    // spread to at most 12 kills a second (from its first kill) so each drop reads
    const VARY = { back: ["spin", "thrown", "crumple", "fold", "knees"], fold: ["crumple", "knees", "fwd", "spin", "back"], fwd: ["knees", "crumple", "fold", "spin", "back"], crumple: ["fold", "knees", "back", "spin", "fwd"], knees: ["fwd", "crumple", "fold", "back", "spin"], spin: ["back", "thrown", "fold", "crumple", "knees"], thrown: ["back", "spin", "fold", "knees", "crumple"] };
    A18.vary = (C, members, out) => {
      if (C.heap === false || C.kind === "animal") return;
      const L = out.map((K, i) => [K, i]).filter(([K]) => K && GEN_K && Object.keys(K).every((k) => GEN_K.has(k))); if (L.length < 3) return;
      const cnt = {}; for (const [K] of L) cnt[K.style] = (cnt[K.style] || 0) + 1;
      const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      if (top && top[1] / L.length > 0.4 && VARY[top[0]]) for (const [K, i] of L) { if (K.style !== top[0]) continue; const r = fr(`${C.seed ?? ""}|v18|${i}`); if (r < 0.36) continue; const alt = VARY[K.style]; K.style = alt[Math.floor(((r - 0.36) / 0.64) * alt.length) % alt.length]; }
      const ts = L.map(([K]) => K.t).sort((a, b) => a - b), t0 = ts[0], span = ts[ts.length - 1] - t0, need = (L.length - 1) / 12;
      if (span >= need) return;
      if (span < 0.05) L.sort((a, b) => a[1] - b[1]).forEach(([K], r) => { K.t = t0 + r / 12; });
      else { const k = need / span; for (const [K] of L) K.t = t0 + (K.t - t0) * k; }
    };
    // ---- held upright poses at m18 (actorJoints hook): a living actor holding a named upright pose (aim, guard, stand, ready …) breathes
    // and shifts its weight: the torso sways ≈ ±3.5° (the head moves ≈ 2–3 % of the height) over 3–7 s, the head nods with the breath.
    // Not zombies (zombie life), nor seated / kneeling / lying / rest / hanging / bang poses, grips, struggles, falls; `idle: false` = off.
    const HELD_SKIP = /sit|kneel|lie|rest_|slump|crawl|prone|supine|^z_|crouch|knees|fold|dead|squat|bang|drape|hang|climb|swim|ride|drive|wall/;
    A18.held = (pose, A, st, t) => {
      if (A.idle === false || !A.spec || A.spec.kind === "zombie" || A.spec.kind === "animal" || typeof st.pose !== "string" || HELD_SKIP.test(st.pose)) return pose;
      if (st.grip || st.hands || st.strug || st.att || st.down || st.on || st.rise || pose.rot || pose.squashY || pose.lie || pose.sit) return pose;
      const r = smooth(clamp((t - (st.poseT ?? 0) - 0.35) / 0.6, 0, 1)); if (!(r > 0)) return pose;
      const h = (hash(String(A.spec.id || A.key || "x")) % 1000) / 1000, TAU = 2 * Math.PI;
      const breath = Math.sin((TAU * t) / (3.4 + 0.8 * h) + 6 * h), shift = Math.sin((TAU * t) / (5.6 + 1.5 * h) + 3 * h);
      return { ...pose, sway: (pose.sway || 0) + r * (2.6 * shift + 0.9 * breath), ht: (pose.ht || 0) + r * 2.2 * breath };
    };
    function tz0ok(K) { return !K._b38 && Object.keys(K).every((k) => GEN_K.has(k)); } // a plain crowd-kill wave event (not fire / train / sink / burn …)

    // ---- the per-hit dust + debris burst (its own sorted layer at the hit point)
    function burstOf(S, e) {
      if (e._B) return e._B;
      const L = layerA(S), g = L.g;
      return hidA(e, "_B", { ...L, puffs: [0, 1, 2, 3, 4, 5].map(() => el("ellipse", { fill: "#cdbf9e" }, g)), land: [0, 1, 2].map(() => el("ellipse", { fill: "#cdbf9e" }, g)), clods: el("path", { fill: "#3b3128" }, g), straw: el("path", { fill: "none", stroke: "#c9a95a", "stroke-width": 1.4, "stroke-linecap": "round" }, g) });
    }
    function drawBurst(S, e, tau, cur) {
      const B = burstOf(S, e);
      if (tau < 0 || tau > 1.5) { B.g.setAttribute("opacity", 0); B.o.z = -1e4; return; }
      B.g.setAttribute("opacity", 1); B.o.z = e.pc[1] + 1;
      const k = e.kc, c = [e.pc[0], e.pc[1] - 0.55 * k], sdl = Math.hypot(e.sd[0], e.sd[1]) || 1, ux = e.sd[0] / sdl, uy = e.sd[1] / sdl, a0 = fr(`${e.t}|b`) * 6.28;
      const ue = EASE.out(clamp(tau / 0.55, 0, 1)), fade = clamp(1 - tau / 0.8, 0, 1);
      B.puffs.forEach((P, i) => { const a = a0 + (i / 6) * 2 * Math.PI, r = k * (0.12 + 0.8 * ue) * (0.7 + 0.5 * ((i * 0.37) % 1));
        P.setAttribute("cx", q1(c[0] + Math.cos(a) * r + ux * 0.4 * k * ue)); P.setAttribute("cy", q1(c[1] + Math.sin(a) * r * 0.55 - 0.3 * k * tau + uy * 0.2 * k * ue));
        const rx = k * (0.16 + 0.34 * ue); P.setAttribute("rx", q1(rx)); P.setAttribute("ry", q1(rx * 0.72)); P.setAttribute("opacity", q3(0.6 * fade)); });
      // clods and straw thrown up and out, falling back to the ground
      let dC = "", dS = "";
      if (tau < 0.85) for (let i = 0; i < 10; i++) {
        const r1 = fr(`${e.t}|d${i}`), r2 = fr(`${e.t}|e${i}`), vx = ((r1 - 0.5) * 3 + ux * 2.2) * k, vy = -(2 + 2.6 * r2) * k, x = c[0] + vx * tau, y = Math.min(e.pc[1] + 0.05 * k, c[1] + vy * tau + 4.9 * k * tau * tau);
        if (i % 3 === 2) { const a = tau * (8 + 6 * r1) + r2 * 6, l = 0.09 * k; dS += `M${q1(x - Math.cos(a) * l)},${q1(y - Math.sin(a) * l)} L${q1(x + Math.cos(a) * l)},${q1(y + Math.sin(a) * l)} `; }
        else dC += ell(x, y, 0.035 * k + 0.6, 0.03 * k + 0.5) + " ";
      }
      B.clods.setAttribute("d", dC); B.straw.setAttribute("d", dS); B.clods.setAttribute("opacity", q3(clamp(1.2 - tau / 0.7, 0, 1))); B.straw.setAttribute("opacity", q3(clamp(1.2 - tau / 0.7, 0, 1)));
      // the landing (and each beast over a body under the hooves) puffs low and wide along the ground
      const lt = e.rs === "under" ? -1 : tau - e.Tf, lp = cur || e.pl, kl = e.kl;
      B.land.forEach((P, i) => { const a = lt >= 0 && lt < 0.7 ? lt : -1; if (a < 0) { P.setAttribute("opacity", 0); return; }
        const w = EASE.out(a / 0.7), sx = (i - 1) * 0.55; P.setAttribute("cx", q1(lp[0] + sx * kl * (0.4 + 0.8 * w))); P.setAttribute("cy", q1(lp[1] - 0.12 * kl - 0.15 * kl * w)); P.setAttribute("rx", q1(kl * (0.25 + 0.45 * w))); P.setAttribute("ry", q1(kl * (0.1 + 0.16 * w))); P.setAttribute("opacity", q3(0.5 * (1 - a / 0.7))); });
    }

    // ---- the member hook: trampled (react → hit → flight → tumble → rest), killed (fall → slide → rest) and lying (heap) members
    // heapfix 2026-11-20: a depth-lying heap body's shadow = a long low ellipse on its floor line (head → feet), opacity 0.13 (sl = the
    // floor slope in the drawn joints' frame; the rig drops the rotation on the figure's next ordinary draw: F._shRot)
    function lieShadow18(F, J, sl, off) {
      const hx = J.head.c[0], fx = (J.foot[0][0] + J.foot[1][0]) / 2, y0 = hx * sl, y1 = fx * sl, cx = (hx + fx) / 2, cy = (y0 + y1) / 2 + 1.5, a = Math.atan2(y1 - y0, fx - hx) / D2R;
      F.shadow.setAttribute("cx", q1(cx)); F.shadow.setAttribute("cy", q1(cy)); F.shadow.setAttribute("rx", q1(Math.hypot(fx - hx, y1 - y0) / 2 + 8)); F.shadow.setAttribute("ry", 4);
      F.shadow.setAttribute("transform", `rotate(${q1(a)},${q1(cx)},${q1(cy)})`); F.shadow.setAttribute("opacity", off ? 0 : 0.13); F._shSq = true; F._shRot = true;
    }
    function member18(S, C, members, m, mi, tz, plate, z) {
      const H18 = S._h18, B = H18 && H18.byM.get(m), kills = C.kill ? crowdKills(C, members) : null, K = kills && kills[mi];
      const expr = z ? "zombie" : "worried", hs = (m.F.spec && m.F.spec.height) || 1;
      if (K && K._b38 && K._b38.m18) {
        const e = K._b38; if (tz < e.tn) return false;
        if (m.F._d38) m.F._d38.setAttribute("opacity", 0);
        const tau = tz - e.t;
        if (tau < 0) { // reacting: running for it, bracing, turning to the beast
          const a = tz - e.tn, v = fr(`${mi}|rv`); let g = e.g0, pose, face = e.face;
          if (e.react === "run") { const d = e.vr * Math.max(0, a - 0.1); g = [e.g0[0] + e.fd[0] * d, e.g0[1] + e.fd[1] * d]; }
          const p = e.Sx(g), s = e.sOf(p[0], p[1]);
          if (e.react === "run") pose = a < 0.1 ? (z ? POSE.z_stand() : POSE.stand()) : CYCLE[(GAIT.run || GAIT.walk).cyc](Math.hypot(p[0] - e.Sx(e.g0)[0], p[1] - e.Sx(e.g0)[1]) / strideAt("run", s) + m.ph);
          else { const P2 = e.react === "brace" ? BRACE(v) : TURN(v), J0 = joints(z ? POSE.z_stand() : POSE.stand()); pose = null; const Jr = blendJ(J0, joints(tremble ? tremble(P2, tz, 1) : P2), smooth(clamp(a / 0.14, 0, 1)));
            m.cy = p[1]; draw(m.F, { x: p[0], y: p[1], s, face, joints: Jr, expr, t: tz, noShadow: false }); bodyPuff(m.F, null, -1, false); if (e._B) drawBurst(S, e, -1); return true; }
          m.cy = p[1]; draw(m.F, { x: p[0], y: p[1], s, face, pose, expr, t: tz, noShadow: false }); bodyPuff(m.F, null, -1, false); if (e._B) drawBurst(S, e, -1); return true;
        }
        const Q = trPos(e, tau), p = e.Sx(Q.g), s = e.sOf(p[0], p[1]), fl = FLAIL(e.v);
        let J = joints({ ...fl, rot: Q.rot, pivot: [0, -50] });
        J = mapJ(J, (q) => [q[0], q[1] - lowY(J) - (Q.lift * UMA) / hs]);
        if (e.rs === "under" || e.rs === "knocked") { const Jd = downJ(e.sg > 0 ? "fwd" : "back", tau, joints(z ? POSE.z_stand() : POSE.stand()), Math.max(0.3, e.Tf * 2.4)); J = Q.lift > 0 ? mapJ(Jd, (q) => [q[0], q[1] - (Q.lift * UMA) / hs]) : Jd; }
        let x = p[0], y = p[1], face = Q.face, cy = y, atRest = 0;
        if (B && Q.phase >= 2) { // into the rest: shape, orientation, the drape over the bodies under it
          const tT = e.rs === "under" ? e.Tf + 0.35 : e.Tf + e.Tt * 0.45, tE = e.rs === "under" ? e.Tf + 0.75 : e.Tf + e.Tt, u = smooth(clamp((tau - tT) / Math.max(0.05, tE - tT), 0, 1));
          if (u > 0) { const ub = smooth(clamp((tau - tT) / Math.max(0.05, tE - tT) * 1.4, 0, 1)); J = blendJ(J, B.face === face ? B.Jr : mapJ(B.Jr, (q) => [-q[0], q[1]]), u); if (ub >= 1 || u >= 1) { J = B.face === face ? B.Jr : mapJ(B.Jr, (q) => [-q[0], q[1]]); atRest = B.face === face ? 1 : -1; } }
          x = lerp(x, B.X, u); y = lerp(y, B.Y, u); cy = u >= 1 ? B.z : y;
        }
        if (e.rs === "under" && e.jolts && e.jolts.length && tau < e.jolts[e.jolts.length - 1] + 0.3) cy = y - 30 * s; // under the herd while it passes over
        m.cy = cy;
        draw(m.F, { x, y, s, face, joints: J, expr, exprOver: tau > 0.12 ? SHUT : null, t: tz, noShadow: Q.lift > 0.05 });
        if (atRest && B.dsh) lieShadow18(m.F, J, atRest * B.dsh, Q.lift > 0.05);
        bodyPuff(m.F, J, tau, true);
        drawBurst(S, e, tau, e.rs === "under" ? null : null);
        return true;
      }
      if (!B) return false;
      if (B.kind === "kill" && K && tz >= K.t) {
        const tau = tz - K.t, J0k = joints(z ? POSE.z_stand() : POSE.stand()), cSty = C.rest ? H2_E033F.crowdStyle(C, m, K) : K.style;
        let J = downJ(cSty, tau, J0k, K.dur); const u = smooth(clamp((tau - K.dur * 0.5) / (K.dur * 0.55), 0, 1)), us = EASE.out(clamp((tau - 0.06) / (K.dur * 0.95), 0, 1));
        if (u > 0) J = u >= 1 ? B.Jr : blendJ(J, B.Jr, u);
        const x = lerp(B.x0, B.X, us), y = lerp(B.y0, B.Y, us);
        m.cy = u >= 1 ? B.z : y;
        draw(m.F, { x, y, s: B.s, face: B.face, joints: J, expr, exprOver: downExpr(tau, K.dur), t: tz, noShadow: false });
        if (u >= 1 && B.dsh) lieShadow18(m.F, J, B.dsh, false);
        bodyPuff(m.F, J, tau, K.fx);
        return true;
      }
      if (B.kind === "lie" && !K) {
        m.cy = B.z;
        draw(m.F, { x: B.X, y: B.Y, s: B.s, face: B.face, joints: B.Jr, expr, exprOver: SHUT, t: tz, noShadow: false });
        if (B.dsh) lieShadow18(m.F, B.Jr, B.dsh, false);
        if (m.F._puff) bodyPuff(m.F, null, -1, false);
        return true;
      }
      return false;
    }
    // an ACTOR killed in an m18 shot (a `down` that is not `alive`): where its body lies over heap bodies, it lies ON them (lifted where
    // they overlap, over the second half of the fall) — the actors' own rest shapes are unchanged (motion 11)
    A18.actorRest = (A, st, Jd, tau, D) => {
      const S = CUR, L = S && S._h18 && S._h18.list; if (!L || !L.length || !Jd || !Jd.head) return null;
      const k = (st.sNow || 1) * (A.spec.height || 1), f = st.face || 1, X = st.x, Y = st.y; if (!Number.isFinite(X) || !Number.isFinite(Y)) return null;
      const P = pts(Jd).map((p) => X + f * k * p[0]), x0 = Math.min(...P), x1 = Math.max(...P), bumps = [];
      for (const B of L) { if (!B.Jr || B.okind === "drape" || Math.abs(Y - B.Y) > 18 * Math.max(k, B.s)) continue; const ox0 = Math.max(x0, B.x0), ox1 = Math.min(x1, B.x1), ow = ox1 - ox0;
        if (ow <= 0.22 * Math.min(x1 - x0, B.x1 - B.x0)) continue; const cx = (ox0 + ox1) / 2, th = (11 + (B.okind === "depth" ? 6 : 0)) * B.s * B.hs; bumps.push([cx, ow / 2, th * (1 + 0.6 * Math.min(1, B.liftAt(cx) / th))]); }
      if (!bumps.length) return null;
      const w = D.dur === 0 ? 1 : smooth(clamp((tau - 0.5 * (D.dur || 0.9)) / (0.5 * (D.dur || 0.9)), 0, 1)); if (!(w > 0)) return null;
      return mapJ(Jd, (p) => { const wx = X + f * k * p[0]; let l = 0; for (const [c, hw, h] of bumps) { const d = Math.abs(wx - c) / Math.max(4, hw); l = Math.max(l, h * (d < 0.75 ? 1 : d < 1.5 ? 1 - smooth((d - 0.75) / 0.75) : 0)); } return [p[0], p[1] - (w * l) / k]; });
    };
    function post18(S) {
      if (!S.m18) return;
      for (const A of S.list) hidA(A, "_m18", true);
      const X = OBJ.__stp38;
      for (const cw of S.crowds) {
        const C = cw.C; if (!C._m18 || C.kind === "animal" || !C.kill || !C._b38) continue;
        let ch = false;
        for (const W of Array.isArray(C.kill) ? C.kill : [C.kill]) { if (!W || !W.trample || !X) continue; const ev = trample18(S, C, cw.m, W, X); if (ev) { C._b38.set(W, ev); ch = true; } }
        if (ch) C._kills = null;
      }
      buildHeap(S);
      for (const cw of S.crowds) {
        const C = cw.C; if (!C._m18 || C.kind === "animal") continue;
        const members = cw.m, has = members.some((m) => S._h18.byM.has(m)) || (C.kill && crowdKills(C, members).some((K) => K && K._b38 && K._b38.m18));
        if (!has) continue;
        const prev = C._e25;
        C._e25 = (C2, m, mi, tz, plate, z) => (member18(S, C2, members, m, mi, tz, plate, z) === true ? true : prev ? prev(C2, m, mi, tz, plate, z) : null);
      }
    }
    HOOKS.onMount("m18_a", { post: (S) => { const pc = CUR; CUR = S; try { post18(S); } finally { CUR = pc; } } }); // CUR = S: crowdKills here caches C._kills — a fire wave (__fireKills reads CUR) found no fuel sheet and cached 0 kills (2026-11-20 fix)
    Object.defineProperty(OBJ, "__m18A", { enumerable: false, value: A18 });
  }
  // ---- motion 18 pass A END
  // ---- motion 18 pass B (action detail: crowd reactions + sink, 2026-11-19) — guides: everyday-acting.md "Motion 18 B: crowd reactions,
  // sink/swallow, crowd clumping" (reactions, clumps) and set-pieces.md "Motion 18 B: crowd reactions, sink/swallow, crowd clumping" (the
  // sink, grain flow). GATED on motion 18: everything here runs only for a crowd with `C._m18` / an object with `o._stage.m18` (mountShot
  // sets both from cast motion ≥ 18 or `stage.motion` ≥ 18). Below motion 18 the hooks are inert: `C._st18b` / `C._rx18` are set only on
  // motion-18 crowds, and the grain_funnel wrapper calls the original make / draw unchanged.
  // Hooks outside this block (one line each): crowdState (`C._st18b`: a reacting member's displacement, so kills, trample contact and sink
  // slides see where it really is) and drawCrowd (`C._rx18`: the reaction / gait-variety pose, just before the member is drawn).
  // Mount (H2_E025.mount chain): pre18b runs BEFORE every kit (clumps, varied speeds, reaction schedules — so the E038 trample / sink events
  // are computed on the displaced members), post18b after (the motion-18 sink-kill draw wraps C._e25, the effects layer).
  {
    const UM8 = 100 / 1.75, FY8 = 0.45; // figure units per metre; screen-y foreshortening of ground depth
    const hid8 = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const fr8 = (m, k) => { const v = Math.sin((m.ph + 1.7) * (k + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; // a member's own random numbers
    const q1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), q3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const kp8 = (plate, x, y, C) => Math.max(4, scaleAt(plate, y, x, C && C.ground) * ((C && C.scale) || 1) * UM8); // px per metre at a foot point
    const gdir = (dx, dy) => { const gy = dy / FY8, L = Math.hypot(dx, gy) || 1; return [dx / L, gy / L]; }; // screen vector → unit ground direction
    let busy18 = false;
    const base18 = (C, m, t) => { const b = busy18; busy18 = true; try { return crowdState(C, m, t); } finally { busy18 = b; } };
    const pick8 = (mix, u) => { const ks = Object.keys(mix).filter((k) => mix[k] > 0); const tot = ks.reduce((a, k) => a + mix[k], 0) || 1; let acc = 0; for (const k of ks) { acc += mix[k] / tot; if (u < acc) return k; } return ks[ks.length - 1] || "turn"; };
    const KINDS = ["turn", "freeze", "flee", "stumble", "crawl", "climb", "push", "pile", "reach", "slide"];
    const MIX = { // automatic (subtle) defaults per cause
      trample: { turn: 2, freeze: 2.5, flee: 3, stumble: 2, climb: 0.6, push: 0.6 },
      sink: { turn: 2, freeze: 2, flee: 2, crawl: 1, climb: 1.2, reach: 0.8 },
      sinkLive: { slide: 3, flee: 2, crawl: 1.2, climb: 1, freeze: 1, reach: 0.6 }, // members the funnel does not take in this shot
      fire: { turn: 1, freeze: 1.5, flee: 4, stumble: 2, push: 1 },
      drain: { stumble: 2, slide: 3, flee: 2, freeze: 1, climb: 1 },
      point: { turn: 2, freeze: 1, flee: 3, stumble: 1, push: 0.5 },
    };
    const DIST = { trample: 1.8, sink: 0.9, sinkLive: 1.0, fire: 2.6, drain: 1.2, point: 2.2 };

    // ================================================================ (1) crowd clumping (density without uniformity)
    // A motion-18 crowd of ≥ 8 members (not animals) is laid out in uneven CLUMPS with gaps and a few stragglers instead of the evenly
    // spread best-candidate grid; speeds vary ±25 %, the front of a moving crowd pushes ahead (faster, leaning in), the rear lags. Crowd
    // `clump: false` keeps the old layout; `clump: { size? (members per clump, 6), tight? (0.2: clump width ÷ spacing), loose? (0.14:
    // stragglers), speed? (0.25: speed spread) }` tunes it.
    function clump18(S, cw, k) {
      const C = cw.C, M = cw.m, n = M.length; if (C.clump === false || C.kind === "animal" || n < 8) return;
      const O = C.clump && typeof C.clump === "object" ? C.clump : {}, [x0, y0, x1, y1] = C.area || [200, 700, 1700, 900], W = Math.max(1, x1 - x0), Hh = Math.max(1, y1 - y0);
      const r = rng(hash(`m18clump:${C.seed ?? k}:${S.plate}`)), nc = clamp(Math.round(n / ((O.size ?? 6) * (1 + n / 70))), 2, 80), cen = []; // bigger crowds: bigger clumps, wider gaps
      for (let i = 0; i < nc; i++) { let best = null, bd = -1; for (let tr = 0; tr < 10; tr++) { const p = [lerp(x0, x1, r()), lerp(y0, y1, r())], d = Math.min(...cen.map((q) => Math.hypot((q.x - p[0]) / 1.4, q.y - p[1])), 1e9); if (d > bd) { bd = d; best = p; } } cen.push({ x: best[0], y: best[1], w: 0.3 + 1.8 * r() * r() }); }
      const tw = cen.reduce((a, c) => a + c.w, 0), sx = (W / nc) * (O.tight ?? 0.2) * 1.6, sy = Hh * 0.22, loose = O.loose ?? 0.14;
      const gs = () => { const u = Math.max(1e-6, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };
      const ex = W * 0.03, ey = Hh * 0.04, P = M.map(() => { if (r() < loose) return [lerp(x0, x1, r()), lerp(y0, y1, r())]; let u = r() * tw, c = cen[0]; for (const q of cen) { u -= q.w; if (u <= 0) { c = q; break; } } return [clamp(c.x + gs() * sx * (0.6 + 0.6 * c.w), x0 - ex, x1 + ex), clamp(c.y + gs() * sy, y0 - ey, y1 + ey)]; });
      for (let it = 0; it < 4; it++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { // no two figures on the same spot
        const a = P[i], b = P[j], s = scaleAt(S.plate, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, C.ground) * (C.scale || 1), dmin = 17 * s, dy = Math.abs(a[1] - b[1]);
        if (dy > 7 * s) continue; const dx = b[0] - a[0]; if (Math.abs(dx) >= dmin) continue; const push = (dmin - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1) || (j % 2 ? 1 : -1) * dmin / 2;
        a[0] = clamp(a[0] - push, x0 - ex, x1 + ex); b[0] = clamp(b[0] + push, x0 - ex, x1 + ex);
      }
      const go = C.go && C.go.to ? C.go.to : ((C.phases || []).find((p) => (p.behavior === "move" || p.behavior === "pour") && p.go && p.go.to) || {}).go?.to;
      const ds = go ? P.map((p) => Math.hypot(p[0] - go[0], (p[1] - go[1]) / FY8)) : null, dmn = ds ? Math.min(...ds) : 0, dmx = ds ? Math.max(...ds) : 1;
      M.forEach((m, i) => {
        m.x = P[i][0]; m.y = P[i][1];
        if (Array.isArray(C.face)) { const dx = C.face[0] - m.x, dy = C.face[1] - m.y; m.face = dx >= 0 ? 1 : -1; if (C.view === "auto" || !C.view) m.view = Math.abs(dx) < Math.abs(dy) * 0.9 && dy < 0 ? "back" : "side"; }
        const f = ds ? (ds[i] - dmn) / ((dmx - dmn) || 1) : 0.5; hid8(m, "_f18", f);
        m.speedJ *= (1 - (O.speed ?? 0.25)) + 2 * (O.speed ?? 0.25) * fr8(m, 1);
        if (ds) { m.speedJ *= 0.86 + 0.3 * f; m.delay += 0.35 * f * fr8(m, 2); } // the front pushes ahead, the rear lags
      });
    }

    // ================================================================ (2) living-crowd reactions
    // crowd `react: { at?, from?: [x, y] | "<object id>" (stampede, grain_funnel, fuel_sheet, path_fire) | "<actor key>", cause?: "trample" |
    //   "sink" | "fire" | "drain" | "point", mix?: { turn, freeze, flee, stumble, crawl, climb, push, pile, reach, slide } (weights), spread?
    //   (s, 0.5: stagger), away?: "up" | "down" | "left" | "right" | [x, y] (flee that way), dist? (m), speed? (m/s), pile?: [x, y] (where `pile`
    //   members bunch: a rim, a gate), target?: "<actor key>" | [x, y] (who `reach` members reach at), share? (0..1), carry?: bool (keep the
    //   crowd's own movement under the reaction; default only for cause "drain") } | false (no automatic reactions).
    // Automatic at motion 18 (no `react`): a crowd with a kill wave whose cause is known — `trample`, `sink`, `fire` (+ `burn`) — reacts
    // as it comes: each member when the herd / fire front gets near (or the funnel under it opens), staggered, with the subtle default mix.
    function threat18(S, C, R) {
      const f = R.from, t1 = (S.shotDur || 8) + 0.5;
      if (Array.isArray(f) && f.length === 2 && typeof f[0] === "number") return { kind: "static", pt: () => f };
      const ids = Array.isArray(f) ? f : f != null ? [f] : [];
      const obs = ids.map((id) => S.objs.find((q) => q.o.id === id)).filter(Boolean).map((q) => q.o);
      if (obs.length && obs.every((o) => o.type === "grain_funnel")) return { kind: "funnels", F: obs, pt: (t, p) => { let b = null, bd = 1e12; for (const o of obs) { const d = Math.hypot(o.x - p.x, (o.y - p.y) / FY8); if (d < bd) { bd = d; b = o; } } return b ? [b.x, b.y] : null; } };
      const o = obs[0];
      if (o && o.type === "stampede" && OBJ.stampede.point) return { kind: "move", t0: o.at ?? 0, pt: (t) => (t < (o.at ?? 0) - 3 ? null : OBJ.stampede.point(null, o, "front", t)), dirAt: (t) => { const a = OBJ.stampede.point(null, o, "front", t), b = OBJ.stampede.point(null, o, "front", t + 0.15); return [b[0] - a[0], b[1] - a[1]]; } };
      if (o && (o.type === "fuel_sheet" || o.type === "path_fire")) {
        const ig = o.type === "fuel_sheet" ? o.ignite || {} : { at: o.at ?? 0, from: o.from || ((o.paths || [o.line || []])[0] || [])[0], speed: o.speed ?? 260 };
        const from = ig.from || o.from || [960, 540], at = ig.at ?? o.at ?? 0, sp = ig.speed ?? 260;
        return { kind: "fire", pt: (t, p) => { const R0 = sp * (t - at); if (R0 <= 0) return null; const dx = p.x - from[0], dy = p.y - from[1], L = Math.hypot(dx, dy) || 1, Rr = Math.min(R0, L); return [from[0] + (dx / L) * Rr, from[1] + (dy / L) * Rr]; }, from };
      }
      const hc = ids.length && S.crowds.find((cw) => cw.C.id === ids[0] && cw.C.kind === "animal");
      if (hc) return { kind: "move", pt: (t, p) => { let b = null, bd = 1e12; for (const hm of hc.m) { const q = crowdState(hc.C, hm, t); if (!q.mv || !(q.mv.u > 0 && q.mv.u < 1)) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; b = [q.x, q.y, q.mv.tx - q.mv.sx, q.mv.ty - q.mv.sy]; } } return b; }, dirAt: null };
      const A = ids.length && typeof ids[0] === "string" && S.actors[ids[0]];
      if (A) return { kind: "actor", pt: (t) => posBefore(A, t) };
      return { kind: "none", pt: () => null };
    }
    function plan18(S, cw, k) {
      const C = cw.C, M = cw.m; if (C.kind === "animal" || C.react === false) return false;
      const ws = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : [], W0 = ws.find((W) => W && (W.trample || W.sink || W.fire));
      if (!(C.react && typeof C.react === "object") && !W0) return false;
      const R = { ...(C.react && typeof C.react === "object" ? C.react : {}) };
      if (R.from == null && W0) R.from = W0.trample || W0.sink || W0.fire;
      const cause = R.cause || (W0 ? (W0.trample ? "trample" : W0.sink ? "sink" : "fire") : "point"), T = threat18(S, C, R), z = C.kind === "zombie", t1 = (S.shotDur || 8) + 0.5;
      const sinkW = ws.find((W) => W && W.sink), carry = R.carry ?? cause === "drain";
      let any = false;
      M.forEach((m, i) => {
        if (fr8(m, 5) >= (R.share ?? 1)) return;
        const p0 = base18(C, m, 0);
        if (p0.P && p0.P.behavior === "swarm") return;
        let victim = true;
        if (cause === "sink" && sinkW) { const fu = T.kind === "funnels" ? T.pt(0, p0) : null; victim = ((m.ph * 613.7) % 1) < (sinkW.frac ?? 1) && !(sinkW.reach != null && fu && Math.hypot(p0.x - fu[0], (p0.y - fu[1]) * 1.5) > sinkW.reach); }
        const mix = R.mix || MIX[cause === "sink" && !victim ? "sinkLive" : cause] || MIX.point;
        const kind = pick8(mix, fr8(m, 3)); if (!KINDS.includes(kind)) return;
        // onset: the threat near (herd / fire front), the funnel opening, or `at` + the stagger
        let t0 = null, tp = null;
        if (R.at != null) { const q = T.pt(R.at, p0); t0 = R.at + fr8(m, 4) * (R.spread ?? 0.5) + (q && T.kind === "static" ? Math.hypot(q[0] - p0.x, (q[1] - p0.y) / FY8) / kp8(S.plate, p0.x, p0.y, C) * 0.03 : 0); }
        else if (T.kind === "funnels") { const fo = T.F.reduce((b, o) => (Math.hypot(o.x - p0.x, (o.y - p0.y) / FY8) < Math.hypot(b.x - p0.x, (b.y - p0.y) / FY8) ? o : b), T.F[0]); const d = Math.hypot(fo.x - p0.x, (fo.y - p0.y) / FY8) / kp8(S.plate, p0.x, p0.y, C); t0 = (fo.at ?? 0) + 0.12 + d * 0.06 + fr8(m, 4) * (R.spread ?? 0.45); }
        else if (T.kind === "move" || T.kind === "fire" || T.kind === "actor") {
          const Am = (T.kind === "fire" ? 3.5 : 7) + (T.kind === "fire" ? 5 : 8) * fr8(m, 6); let dmin = 1e9, tmin = null;
          for (let t = Math.max(0, T.t0 != null ? T.t0 - 1 : 0); t <= t1; t += 0.05) {
            const p = base18(C, m, t), q = T.pt(t, p); if (!q) continue;
            const d = Math.hypot(q[0] - p.x, (q[1] - p.y) / FY8) / kp8(S.plate, p.x, p.y, C);
            if (d < dmin) { dmin = d; tmin = t; }
            if (d <= Am) { t0 = Math.max(0, t - 0.1) + fr8(m, 4) * (R.spread ?? 0.35); break; }
          }
          if (t0 == null && tmin != null && dmin < Am * 3) t0 = Math.max(0, tmin - 0.8) + fr8(m, 4) * 0.3; // it passes by: they still turn to it
        } else t0 = fr8(m, 4) * (R.spread ?? 0.5);
        if (t0 == null) return;
        const pb = base18(C, m, t0), kp = kp8(S.plate, pb.x, pb.y, C), s = scaleAt(S.plate, pb.y, pb.x, C.ground) * (C.scale || 1);
        tp = T.pt(t0, pb) || (T.from || null);
        const tg = R.target ? (Array.isArray(R.target) ? R.target : S.actors[R.target] ? posBefore(S.actors[R.target], t0) : null) : null;
        // flee direction (unit ground vector)
        let dir;
        const aw = R.away;
        if (aw === "up") dir = [0, -1]; else if (aw === "down") dir = [0, 1]; else if (aw === "left") dir = [-1, 0]; else if (aw === "right") dir = [1, 0];
        else if (Array.isArray(aw)) dir = gdir(aw[0] - pb.x, aw[1] - pb.y);
        else if (T.kind === "move" && tp) { const hv = tp.length >= 4 ? [tp[2], tp[3]] : T.dirAt ? T.dirAt(t0) : [pb.x - tp[0], pb.y - tp[1]], hd = gdir(hv[0], hv[1]), side = gdir(pb.x - tp[0], pb.y - tp[1]), sg = Math.sign(hd[0] * side[1] - hd[1] * side[0]) || 1, lat = [-hd[1] * sg, hd[0] * sg]; const lv = [hd[0] * 0.95 + lat[0] * 0.2, hd[1] * 0.95 + lat[1] * 0.2], L = Math.hypot(lv[0], lv[1]) || 1; dir = [lv[0] / L, lv[1] / L]; }
        else if (tp) dir = gdir(pb.x - tp[0], pb.y - tp[1]);
        else dir = [m.face || 1, 0];
        const rot = (fr8(m, 7) - 0.5) * 0.8, c = Math.cos(rot), sn = Math.sin(rot); dir = [dir[0] * c - dir[1] * sn, dir[0] * sn + dir[1] * c];
        const sdir = tp ? gdir(tp[0] - pb.x, tp[1] - pb.y) : [0, 1]; // slide: toward the threat (down into the funnel) / downhill
        const dist = (R.dist ?? (DIST[cause === "sink" && !victim ? "sinkLive" : cause] ?? 2.2) * (z ? 1 : 2.5)) * (0.7 + 0.6 * fr8(m, 8)), v = (R.speed ?? (z ? 2.3 : 3.2)) * (0.8 + 0.4 * fr8(m, 9));
        let pile = null;
        if (kind === "pile") { const Pp = R.pile || tp || [pb.x, pb.y]; const fin = [Pp[0] + (pb.x - Pp[0]) * 0.28, Pp[1] + (pb.y - Pp[1]) * 0.28]; const D = Math.hypot(fin[0] - pb.x, (fin[1] - pb.y) / FY8) / kp; pile = { dir: gdir(fin[0] - pb.x, fin[1] - pb.y), D, lvl: fr8(m, 10) < 0.3 ? 1 : fr8(m, 10) < 0.42 ? 2 : 0 }; }
        const ar = C.area || [0, 0, 1920, 1080], my8 = 0.6 * kp * FY8;
        hid8(m, "_r18", { kind, t0, p0: { x: pb.x, y: pb.y }, band: [Math.min(ar[1], pb.y) - my8, Math.max(ar[3], pb.y) + my8], kp, s, dir, sdir, dist, v, hold: 0.3 + 0.55 * fr8(m, 11), trip: 0.3 + 0.45 * fr8(m, 12), tp, tg, pile, carry, flail: fr8(m, 13) < 0.55, claw: fr8(m, 14) < 0.55, slideD: (0.5 + 1.0 * fr8(m, 15)) * (cause === "drain" ? 1.3 : 1) });
        any = true;
      });
      return any;
    }
    // ---- the reaction's movement: metres along `dir` (+ along `sdir` for a slide) and a lift (figure heights up: on top of a pile)
    const fleeD = (R, x) => { const u = x - 0.15; if (u <= 0) return 0; const D = u < 0.3 ? (R.v * u * u) / 0.6 : R.v * (u - 0.15), d8 = R.dist * 0.8; return D < d8 ? D : d8 + R.dist * 0.2 * (1 - Math.exp(-(D - d8) / (R.dist * 0.2))); };
    function move18(R, tau) {
      const k = R.kind; let D = 0, S2 = 0, lift = 0;
      if (k === "turn") D = 0.3 * smooth(seg(tau, 0.1, 0.7));
      else if (k === "freeze") D = tau < R.hold ? 0 : fleeD(R, tau - R.hold);
      else if (k === "flee") D = fleeD(R, tau);
      else if (k === "stumble") D = tau < R.trip ? fleeD(R, tau) : fleeD(R, R.trip) + 0.4 * EASE.out(clamp((tau - R.trip) / 0.45, 0, 1)) + Math.min(1.2, 0.28 * Math.max(0, tau - R.trip - 0.75));
      else if (k === "crawl") D = Math.min(R.dist, 0.3 * Math.max(0, tau - 0.45));
      else if (k === "climb") { const u = Math.max(0, tau - 0.2), Dm = Math.min(R.dist, 1.0 * u); D = Dm; lift = Dm < R.dist ? 0.13 * Math.abs(Math.sin((Math.PI * u) / 0.75)) : 0; }
      else if (k === "push") D = Math.min(R.dist * 0.7, 0.55 * Math.max(0, tau - 0.15));
      else if (k === "pile") { const P = R.pile, u = Math.max(0, tau - 0.15), Dp = Math.min(P.D, 2.0 * u); D = Dp; const ta = P.D / 2.0 + 0.15; lift = P.lvl * 0.15 * smooth(seg(tau, ta, ta + 0.6)); }
      else if (k === "reach") D = -0.3 * smooth(seg(tau, 0.15, 0.8));
      else if (k === "slide") { S2 = R.slideD * EASE.inOut(clamp(tau / 1.3, 0, 1)) - 0.15 * smooth(seg(tau, 1.8, 3.2)); }
      return { D, S2, lift };
    }
    function st18(C, m, tz) { // crowdState hook (C._st18b)
      if (busy18) return null; const R = m._r18; if (!R || tz < R.t0) return null;
      const b = base18(C, m, tz), tau = tz - R.t0, mv = move18(R, tau), d = R.kind === "pile" ? R.pile.dir : R.kind === "reach" && R.tg ? gdir(R.tg[0] - R.p0.x, R.tg[1] - R.p0.y) : R.dir;
      const bx = R.carry ? b.x : R.p0.x, by = R.carry ? b.y : R.p0.y, Dk = mv.D * R.kp, Sk = mv.S2 * R.kp;
      const x = bx + d[0] * Dk + R.sdir[0] * Sk, y = clamp(by + (d[1] * Dk + R.sdir[1] * Sk) * FY8, Math.min(R.band[0], by), Math.max(R.band[1], by)) - mv.lift * 100 * R.s;
      return { ...b, x, y, mv: null, dir: Math.abs(d[0]) > 0.05 ? Math.sign(d[0]) : b.dir, _r18: mv };
    }
    // ---- the reaction's pose (drawCrowd hook C._rx18)
    const STARTLE = (z) => ({ lean: -10, ht: -22, bob: 2, legs: [{ a: 12, k: 8 }, { a: -14, k: 6 }], arms: z ? [{ a: 148, e: -22 }, { a: 126, e: 14 }] : [{ a: 128, e: 96 }, { a: 118, e: 104 }] });
    const TRIP = { lean: 58, ht: -24, bob: 10, legs: [{ a: -34, k: 24 }, { a: 46, k: 70 }], arms: [{ a: 96, e: -10 }, { a: 74, e: 4 }] };
    const sideOf = (d) => Math.abs(d[1]) > 1.15 * Math.abs(d[0]) ? (d[1] > 0 ? "front" : "back") : null;
    function runPose(R, m, tau, ms, z, D) {
      const ph = (D * R.kp) / strideAt("run", ms) + m.ph, dv = sideOf(R.dir);
      if (dv) return dWalk((tau * (DEPTH_CAD.run ?? 1.45)) + m.ph, dv, { run: 1, zombie: !!z });
      const p = CYCLE.run(ph), w = Math.sin(tau * 11 + m.ph * 3);
      return { ...p, lean: (p.lean || 0) + 8, ht: -10, arms: R.flail ? [{ a: 150 + 22 * w, e: -18 }, { a: 118 - 26 * w, e: 18 }] : p.arms };
    }
    function crawlPose(R, m, D, ms, tau) {
      const dv = sideOf(R.dir), ph = (D * R.kp) / strideAt("z_crawl", ms) + m.ph + tau * 0.35;
      return dv === "front" && CYCLE.z_crawl_toward ? CYCLE.z_crawl_toward(ph) : dv === "back" && CYCLE.z_crawl_away ? CYCLE.z_crawl_away(ph) : CYCLE.z_crawl(ph);
    }
    function reactPose(C, m, tz, cs, x, y, face, pose, plate, z) {
      const R = m._r18, tau = tz - R.t0, ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1), mv = cs._r18 || move18(R, tau), D = mv.D;
      const moving = (() => { const a = move18(R, tau + 0.06); return Math.abs(a.D - D) + Math.abs(a.S2 - mv.S2) > 0.025; })();
      const w = Math.sin(tz * 7 + m.ph * 5), fdir = Math.abs(R.dir[0]) > 0.05 ? Math.sign(R.dir[0]) : face, toT = R.tp ? (R.tp[0] >= x ? 1 : -1) : face;
      const out = (p, f, J) => ({ x, y, face: f, pose: p, J });
      const k = R.kind;
      // the startle: a jolt toward the danger (not for those already sliding / dropping to crawl)
      if (tau < 0.2 && k !== "slide" && k !== "crawl") { const u = smooth(clamp(tau / 0.12, 0, 1)), B = STARTLE(z); return out(B, k === "turn" || k === "reach" ? toT : face, blendJ(joints(pose), joints(B), u)); }
      if (k === "turn" || (k === "freeze" && tau < R.hold)) {
        if (k === "freeze") return out(tremble({ lean: -6, ht: -14, legs: [{ a: 8, k: 4 }, { a: -8, k: 4 }], arms: z ? [{ a: 120 + 3 * w, e: 36 }, { a: 104 - 3 * w, e: 50 }] : [{ a: 132, e: 104 }, { a: 122, e: 112 }] }, tz, 1), toT);
        const el2 = R.tp ? clamp(Math.atan2((y - 70 * ms) - R.tp[1], Math.abs(R.tp[0] - x) + 1) / D2R, -30, 40) : 0;
        return out({ lean: -4 + 2 * w, ht: clamp(-el2 * 0.6, -26, 20) - 6, legs: [{ a: 14, k: 6 }, { a: -16, k: 8 }], arms: z ? [{ a: 96 + el2 + 6 * w, e: -10 }, { a: 88 + el2 - 6 * w, e: -14 }] : [{ a: 120, e: 100 }, { a: 112, e: 108 }] }, toT);
      }
      if (k === "freeze" || k === "flee") return out(moving ? runPose(R, m, tau, ms, z, D) : tremble(z ? { ...POSE.z_stand(), lean: -4, ht: -12 } : { ...POSE.hands_to_face(), lean: -6 }, tz, 1), moving ? fdir : toT);
      if (k === "stumble") {
        if (tau < R.trip) return out(runPose(R, m, tau, ms, z, D), fdir);
        const u = tau - R.trip, run = runPose(R, m, R.trip, ms, z, fleeD(R, R.trip));
        if (u < 0.16) return out(TRIP, fdir, blendJ(joints(run), joints(TRIP), smooth(u / 0.16)));
        const cp = crawlPose(R, m, D, ms, tau);
        if (u < 0.5) return out(cp, fdir, blendJ(joints(TRIP), joints(cp), smooth((u - 0.16) / 0.34)));
        return out(cp, fdir);
      }
      if (k === "crawl") { const cp = crawlPose(R, m, D, ms, tau); return tau < 0.45 ? out(cp, fdir, blendJ(joints(pose), joints(cp), smooth(tau / 0.45))) : out(cp, fdir); }
      if (k === "climb") return out(moving ? { ...CYCLE.z_climb_side(tau * 1.7 + m.ph), ht: -16 } : { ...(z ? POSE.z_reach_up ? POSE.z_reach_up() : POSE.z_stand() : POSE.stand()), lean: 6 + 3 * w }, fdir);
      if (k === "push") { const wk = CYCLE.walk(D * R.kp / strideAt("walk", ms) + m.ph), sh = Math.max(0, Math.sin(tz * 5.5 + m.ph * 2)); return out({ ...wk, lean: 20 + 8 * sh, ht: -4, arms: [{ a: 88 + 14 * sh, e: -26 + 26 * sh }, { a: 82 + 14 * sh, e: -30 + 26 * sh }] }, fdir); }
      if (k === "pile") {
        const pf = R.pile.dir[0] !== 0 ? Math.sign(R.pile.dir[0]) : face;
        if (moving) return out(runPose({ ...R, dir: R.pile.dir }, m, tau, ms, z, D), pf);
        return out(R.pile.lvl ? { ...CYCLE.z_climb_side(tz * 1.3 + m.ph), ht: -22 } : CYCLE.z_strain(tz * 1.4 + m.ph), pf);
      }
      if (k === "reach") { const T = R.tg || R.tp, f2 = T ? (T[0] >= x ? 1 : -1) : face, el2 = T ? clamp(Math.atan2((y - 70 * ms) - (T[1] - (R.tg ? 80 * ms : 0)), Math.abs(T[0] - x) + 1) / D2R, -30, 50) : 0; return out({ lean: 16 + 3 * w, ht: -el2 * 0.5 - 4, legs: [{ a: 22, k: 8 }, { a: -24, k: 10 }], arms: [{ a: 92 + el2 + 8 * w, e: -6 }, { a: 84 + el2 - 8 * w, e: -14 }] }, f2); }
      if (k === "slide") {
        const sf = Math.abs(R.sdir[0]) > 0.05 ? Math.sign(R.sdir[0]) : face;
        if (R.claw) return out(tau < 1.3 ? { lean: 28, ht: -14, bob: 6, legs: [{ a: -18 + 40 * Math.sin(tz * 14 + m.ph), k: 30 + 18 * Math.sin(tz * 14) }, { a: 18 - 40 * Math.sin(tz * 14 + m.ph), k: 30 - 18 * Math.sin(tz * 14) }], arms: [{ a: 118 + 34 * Math.sin(tz * 7), e: -10 - 28 * Math.cos(tz * 7) }, { a: 118 - 34 * Math.sin(tz * 7), e: -10 + 28 * Math.cos(tz * 7) }] } : CYCLE.z_strain(tz * 1.6 + m.ph), -sf);
        return out(tau < 1.3 ? { ...POSE.z_slip(), arms: [{ a: 162 + 12 * w, e: 10 }, { a: 132 - 12 * w, e: 22 }] } : { ...POSE.sit_floor(), lean: 20 + 6 * w, arms: [{ a: 120 + 20 * w, e: -10 }, { a: 100 - 20 * w, e: 0 }] }, sf);
      }
      return null;
    }
    // gait / idle variety of a motion-18 zombie crowd member that is not reacting: lurchers, limpers, slope climbers, one arm hanging,
    // heads lolled; the front of a moving crowd leans in and claws forward, the rear looks up
    function vary18(C, m, tz, cs, x, y, face, pose, plate, z) {
      if (!z || !pose) return null;
      if (pose.view) { if (pose.view !== "back" || !Array.isArray(pose.arms) || pose.arms.length !== 2) return null; const hb = fr8(m, 22), wb = Math.sin(tz * 2.1 + m.ph * 3); const pb = { ...pose, lean: (pose.lean || 0) + (hb - 0.5) * 8, sway: (pose.sway || 0) + 2 * wb, arms: pose.arms.map((a) => ({ ...a })) }; if (hb < 0.35) pb.arms = [{ a: 150 + 10 * wb, e: -10 }, { a: 140 - 10 * wb, e: -14 }]; else if (hb > 0.85) pb.arms[1] = { a: 8, e: 6 }; return { x, y, face, pose: pb }; }
      const P = cs.P || {}, beh = P.behavior || "idle", h = fr8(m, 21), w = Math.sin(tz * 1.9 + m.ph * 3), A = (pose.arms || []).map((a) => ({ ...a }));
      const mvg = cs.mv && cs.mv.u > 0 && cs.mv.u < 1;
      if (mvg) {
        const up = cs.mv.ty < cs.mv.sy - 30 && Math.abs(cs.mv.ty - cs.mv.sy) > 0.6 * Math.abs(cs.mv.tx - cs.mv.sx), f = m._f18 ?? 0.5;
        let p = pose;
        if (up && h < 0.24) { const ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1); p = { ...CYCLE.z_climb_side(Math.hypot(x - cs.mv.sx, y - cs.mv.sy) / strideAt("shamble", ms) * 1.4 + m.ph), ht: -16 }; return { x, y, face, pose: p }; }
        if (h < 0.4 && CYCLE.limp) { const ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1); p = { ...CYCLE.limp(Math.hypot(x - cs.mv.sx, y - cs.mv.sy) / strideAt("limp", ms) + m.ph) }; if (A.length === 2) p.arms = A; }
        p = { ...p, lean: (p.lean || 0) + (h > 0.8 ? 10 : 0) + (f < 0.3 ? 9 : f > 0.75 ? -3 : 0), ht: (p.ht || 0) + (f > 0.75 ? -10 : h > 0.8 ? 8 : 0) };
        if (A.length === 2) p.arms = f < 0.3 ? [{ a: 100 + 10 * w, e: -14 }, { a: 92 - 10 * w, e: -20 }] : h > 0.9 ? [{ ...A[0] }, { a: 16 + 6 * w, e: 12 }] : A;
        return { x, y, face, pose: p };
      }
      if (beh !== "idle" || A.length !== 2) return null;
      const p = { ...pose, arms: A };
      if (h < 0.22) p.arms[1] = { a: 14 + 5 * w, e: 10 }; else if (h < 0.36) p.ht = (p.ht || 0) + 14 + 4 * w; else if (h < 0.5) { p.lean = (p.lean || 0) + 8; p.arms[0] = { a: 110 + 8 * w, e: -20 }; } else if (h < 0.6) p.ht = (p.ht || 0) - 12;
      return { x, y, face, pose: p };
    }
    function rx18(C, m, mi, tz, cs, x, y, face, pose, plate, z) {
      const R = m._r18;
      if (R && tz >= R.t0 && cs._r18) return reactPose(C, m, tz, cs, x, y, face, pose, plate, z);
      const P = cs.P || {}; if (P.behavior === "swarm" || P.behavior === "rise" || P.behavior === "lie" || P.behavior === "bang") return null;
      return vary18(C, m, tz, cs, x, y, face, pose, plate, z);
    }

    // ================================================================ (3) the sink / swallow (crowd kill `sink` at motion 18)
    // The E038 kill events stay (who, when, the slide's start); at motion 18 each member is DRAGGED down the slope to the funnel's rim
    // (clawing up the slope with its legs scrabbling, or falling back into it, arms flung), then spirals in to its own spot round the cone
    // (not all into the hole) and goes under in STAGES — knees, waist, chest, chin, head, the last raised hand — with a struggle (a surge
    // back up) on each one, clawing down at the surface, grabbing the next one when one is near; a grain collar heaped round the body at the
    // cut; a spray and rings where it vanishes. The funnel cone draws a growing dimple and grain streaks flowing into it (OBJ wrapper below).
    const crowdSinkD = (sk, t) => { if (!sk) return 0; const o = typeof sk === "number" ? { depth: sk } : sk; return o.to != null ? lerp(o.depth ?? 0, o.to, smooth(seg(t, o.at || 0, (o.at || 0) + (o.dur ?? 1)))) : o.depth ?? 0.5; };
    const STAGES = [[0, 0], [0.14, 0.45], [0.3, 0.6], [0.47, 0.74], [0.63, 0.9], [0.77, 1.06], [1, 1.36]];
    function sinkDepth18(v, d0) {
      const S0 = STAGES.map(([a, d], i) => [a, i === 0 ? d0 : Math.max(d0, d)]); if (v >= 1) return 1.4;
      let i = 0; while (i < S0.length - 2 && v > S0[i + 1][0]) i++;
      const [a0, d1] = S0[i], [a1, d2] = S0[i + 1], q = clamp((v - a0) / ((a1 - a0) || 1), 0, 1);
      return lerp(d1, d2, smooth(clamp(q / 0.5, 0, 1))) - 0.035 * Math.sin(Math.PI * clamp((q - 0.5) / 0.5, 0, 1)); // a quick drop, then a struggle that bobs back up
    }
    function sinkSetup18(S, C, m, mi, e, members) {
      const fc = [(e.p1[0] - 0.16 * e.p0[0]) / 0.84, (e.p1[1] - 0.16 * e.p0[1]) / 0.84];
      let fo = null, bd = 1e12; for (const ob of S.objs) if (ob.o.type === "grain_funnel") { const d = Math.hypot(ob.o.x - fc[0], ob.o.y - fc[1]); if (d < bd) { bd = d; fo = ob.o; } }
      const r = fo ? fo.r ?? 70 : 70, tilt = fo ? fo.tilt ?? 0.42 : 0.42, c = fo ? [fo.x, fo.y] : fc, vx = e.p0[0] - c[0], vy = (e.p0[1] - c[1]) / tilt, L0 = Math.hypot(vx, vy);
      const ks = crowdKills(C, members); let nb = -1, nd = 1e12;
      members.forEach((q, j) => { if (j === mi) return; const K = ks[j]; if (K && K.t < e.t + 0.25) return; const p = crowdState(C, q, e.t), d = Math.hypot(p.x - e.p0[0], (p.y - e.p0[1]) * 1.6); if (d < nd) { nd = d; nb = j; } });
      return { c, r, tilt, ang0: Math.atan2(vy, vx || 1e-6), L0, rim: r * 0.92, rf: r * (0.3 + 0.32 * fr8(m, 31)), swirl: (fr8(m, 32) < 0.5 ? 1 : -1) * (0.22 + 0.35 * fr8(m, 33)), claw: fr8(m, 34) < 0.6, nb: nd < 75 * e.s ? nb : -1, d0: crowdSinkD(C.sink, e.t), sdur: e.dur * 1.15, col: e.col || "#d9b75e" };
    }
    function fxEls18(S, m) {
      if (m._fx18) return m._fx18; const G = S._fx18; if (!G) return null;
      const g = el("g", { opacity: 0 }, G), col = "#d9b75e";
      return hid8(m, "_fx18", { g, r1: el("ellipse", { fill: "none", stroke: shadeHex(col, 0.58), "stroke-width": 2 }, g), r2: el("ellipse", { fill: "none", stroke: shadeHex(col, 0.7), "stroke-width": 1.6 }, g), sp: el("path", { fill: "none", stroke: shadeHex(col, 0.62), "stroke-linecap": "round", "stroke-width": 2 }, g) });
    }
    function sinkOff18(m) {
      if (m._sk18on) { if (m.F._sinkOn && m.F._sinkId) m.F.g.setAttribute("clip-path", `url(#${m.F._sinkId})`); else if (m.F.g.removeAttribute) m.F.g.removeAttribute("clip-path"); m._sk18on = false; }
      if (m._col18) m._col18.setAttribute("rx", 0);
      if (m._fx18) m._fx18.g.setAttribute("opacity", 0);
    }
    function drawSunk18(S, C, m, mi, e, tau, z, members) {
      const Q = m._sq18 && m._sq18.e === e ? m._sq18 : hid8(m, "_sq18", { e, ...sinkSetup18(S, C, m, mi, e, members) });
      const s = e.s, Hu = 100 * ((m.F.spec && m.F.spec.height) || 1), slide = e.slide;
      // where: dragged to the rim (accelerating), then spiralling in to its own spot round the cone
      const ud = clamp(tau / slide, 0, 1), v = clamp((tau - slide * 0.85) / Q.sdur, 0, 1), rs = Math.min(Q.L0, Q.rim);
      const rho = tau < slide ? lerp(Q.L0, rs, EASE.in(ud)) : lerp(rs, Q.rf, smooth(v)), ang = Q.ang0 + (tau < slide ? 0 : Q.swirl * smooth(v));
      const x = Q.c[0] + Math.cos(ang) * rho, ys = Q.c[1] + Math.sin(ang) * rho * Q.tilt;
      // how deep (fraction of the standing height): feet / shins while dragged, then the stages
      const dDrag = lerp(Q.d0, Math.max(Q.d0, 0.3), EASE.in(ud)), dep = tau < slide * 0.85 ? dDrag : sinkDepth18(v, Math.max(Q.d0, 0.3)), D = dep * Hu;
      const w = Math.sin(tau * 9 + m.ph), w2 = Math.sin(tau * 13 + m.ph * 2), tw = Math.sin(tau * 7 + m.ph);
      const toC = Q.c[0] >= x ? 1 : -1;
      let face = Q.claw ? -toC : toC, pose;
      if (tau < slide * 0.85) { // dragged: clawing up the slope (legs scrabbling) or falling back into it, arms flung
        pose = Q.claw ? { lean: 30, ht: -16, bob: 4 + 4 * w, legs: [{ a: -20 + 42 * Math.sin(tau * 15 + m.ph), k: 32 + 20 * Math.sin(tau * 15) }, { a: 20 - 42 * Math.sin(tau * 15 + m.ph), k: 32 - 20 * Math.sin(tau * 15) }], arms: [{ a: 122 + 36 * tw, e: -10 - 30 * Math.cos(tau * 7) }, { a: 122 - 36 * tw, e: -10 + 30 * Math.cos(tau * 7) }] }
          : { ...POSE.z_slip(), arms: [{ a: 160 + 14 * w, e: 10 + 8 * w2 }, { a: 134 - 14 * w, e: 22 }] };
      } else {
        const cl = (tau * 1.5 + fr8(m, 35)) % 1, clawA = cl < 0.38 ? Math.sin((Math.PI * cl) / 0.38) : 0, side = Math.floor(tau * 1.5 + fr8(m, 35)) % 2;
        const arms = v < 0.63 ? [{ a: 160 + 16 * w, e: -10 + 14 * w2 }, { a: 168 - 14 * w, e: -16 - 10 * w2 }] : v < 0.77 ? [{ a: 172 + 9 * w, e: -6 + 16 * w2 }, { a: 166 - 9 * w, e: -14 + 12 * w }] : [{ a: 176 + 4 * w, e: -2 + 22 * Math.sin(tau * 17) }, { a: 30, e: 20 }];
        if (v < 0.63 && clawA > 0) arms[side] = { ik: [16 + 6 * w, -D + 6 - 30 * (1 - clawA)], elbow: "down" }; // clawing down at the surface
        if (Q.nb >= 0 && v > 0.06 && v < 0.6) { // grabbing the next one
          const nm = members[Q.nb], np = crowdState(C, nm, e.t + tau), dxl = (np.x - x) / s;
          if (Math.abs(dxl) < 80) { face = dxl >= 0 ? 1 : -1; arms[0] = { ik: [Math.abs(dxl) - 6, (np.y - ys) / s - 60 + D * 0.15], elbow: "down" }; }
        }
        pose = { lean: -6 + 6 * Math.sin(tau * 5 + m.ph), ht: v < 0.5 ? -16 + 6 * Math.sin(tau * 3) : -32, bob: 0, legs: [{ a: 12 + 10 * w, k: 20 }, { a: -10 - 10 * w, k: 24 }], arms };
      }
      m.cy = ys;
      draw(m.F, { x, y: ys + D * s, s, face, pose, expr: z ? "zombie" : "worried", t: tau, noShadow: true });
      // the cut at the surface (figure units: the body is lowered by D) + the grain collar heaped round it (the crowd's own `sink` clip is
      // set up first, so drawFrame's applySink never swaps it back in over this one)
      if (C.sink && !m.F._sinkOn && S.sinkDefs) applySink(m.F, C.sink, e.t + tau, S.sinkDefs, `${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}c${C._k18 ?? 0}m${mi}`);
      if (!m._c18) { const cid = `m18s${String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "")}_${C._k18 ?? 0}_${mi}`; hid8(m, "_c18r", el("rect", { x: -400, y: -600, width: 800, height: 600 }, el("clipPath", { id: cid }, el("defs", {}, m.F.g)))); hid8(m, "_c18", cid); }
      m._c18r.setAttribute("height", q1(Math.max(0, 600 - D)));
      m.F.g.setAttribute("clip-path", `url(#${m._c18})`); m._sk18on = true;
      if (!m._col18) hid8(m, "_col18", el("ellipse", { fill: Q.col, stroke: shadeHex(Q.col, 0.5), "stroke-width": 1.3 }, m.F.g));
      if (m.F.g.lastChild !== m._col18) m.F.g.appendChild(m._col18);
      const gone = dep >= 1.38, cw = (dep > 1.02 ? 11 : 22) + 4 * Math.sin(tau * 6 + m.ph); // only the hand left: a small ring round the wrist
      m._col18.setAttribute("cx", 0); m._col18.setAttribute("cy", q1(-D + 3)); m._col18.setAttribute("rx", gone ? 0 : q1(cw)); m._col18.setAttribute("ry", gone ? 0 : q1(8 + 2 * Math.abs(w)));
      // spray + rings: a kick of grain when it loses its footing, a spray and two rings where the head goes under and where the hand does
      const F = fxEls18(S, m); if (!F) return;
      const tHead = slide * 0.85 + 0.77 * Q.sdur, tHand = slide * 0.85 + Q.sdur, ev = [[0.05, 0.5, 0.55], [tHead, 1, 1], [tHand, 0.65, 0.8]];
      let on = false, dSp = "", rr1 = 0, rr2 = 0, ro1 = 0, ro2 = 0;
      for (const [t0, k, ring] of ev) {
        const u = tau - t0; if (u < 0 || u > 1.1) continue; on = true;
        if (u < 0.55) for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j - 3) * 0.32 + (fr8(m, 40 + j) - 0.5) * 0.3, sp = (55 + 50 * fr8(m, 50 + j)) * k * s, P = (uu) => [x + Math.cos(a) * sp * uu, Math.min(ys + 3 * s, ys + Math.sin(a) * sp * uu * 1.6 + 260 * s * uu * uu)], p1 = P(u), p0 = P(Math.max(0, u - 0.07)); if (u > 0.01) dSp += `M${q1(p0[0])},${q1(p0[1])} L${q1(p1[0])},${q1(p1[1])} `; }
        if (ring) { const r1u = clamp(u / 0.9, 0, 1), r2u = clamp((u - 0.22) / 0.85, 0, 1); rr1 = Math.max(rr1, (10 + 46 * EASE.out(r1u)) * s * ring); ro1 = Math.max(ro1, 0.75 * (1 - r1u)); rr2 = Math.max(rr2, (6 + 34 * EASE.out(r2u)) * s * ring); ro2 = Math.max(ro2, r2u > 0 ? 0.55 * (1 - r2u) : 0); }
      }
      F.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      F.sp.setAttribute("d", dSp || "M0,0"); F.sp.setAttribute("stroke-width", q1(Math.max(1.2, 2.6 * s)));
      F.r1.setAttribute("cx", q1(x)); F.r1.setAttribute("cy", q1(ys)); F.r1.setAttribute("rx", q1(rr1)); F.r1.setAttribute("ry", q1(rr1 * Q.tilt)); F.r1.setAttribute("opacity", q3(ro1));
      F.r2.setAttribute("cx", q1(x)); F.r2.setAttribute("cy", q1(ys)); F.r2.setAttribute("rx", q1(rr2)); F.r2.setAttribute("ry", q1(rr2 * Q.tilt)); F.r2.setAttribute("opacity", q3(ro2));
    }

    // ---- grain_funnel at motion 18: a dimple growing round the cone + grain streaks and slump rings flowing into it (wraps the E038 object)
    const gfMake = OBJ.grain_funnel && OBJ.grain_funnel.make, gfDraw = OBJ.grain_funnel && OBJ.grain_funnel.draw;
    if (gfMake && gfDraw) {
      OBJ.grain_funnel.make = function (g, o, id) {
        const E = gfMake.call(this, g, o, id);
        if (!(o._stage && o._stage.m18) || !E || !E.G) return E;
        const col = o.color || "#d9b75e", uid = String(id || "gf").replace(/[^a-zA-Z0-9_-]/g, "") + "f18", d = el("defs", {}, null), gr = el("radialGradient", { id: uid }, d);
        [[0, shadeHex(col, 0.45), 0.6], [0.55, shadeHex(col, 0.66), 0.38], [1, shadeHex(col, 0.85), 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
        E.G.insertBefore(d, E.G.firstChild);
        const dim = el("ellipse", { fill: `url(#${uid})` }, null); E.G.insertBefore(dim, E.cone);
        const n = o.streaks ?? 30, ins = (node) => { E.G.insertBefore(node, E.hole); return node; };
        E.f18 = { dim, rings: [0, 1, 2].map(() => ins(el("ellipse", { fill: "none", stroke: shadeHex(col, 0.6), "stroke-width": 1.6 }, null))),
          st: Array.from({ length: n }, (_, j) => ins(el("path", { fill: "none", stroke: j % 3 === 2 ? shadeHex(col, 1.22) : shadeHex(col, 0.52), "stroke-linecap": "round" }, null))) };
        return E;
      };
      OBJ.grain_funnel.draw = function (E, o, t, on, S) {
        gfDraw.call(this, E, o, t, on, S);
        if (!E || !E.f18) return;
        const a = o.at ?? 0, k = smooth(seg(t, a, a + (o.grow ?? 1))) * (o.shut != null ? 1 - smooth(seg(t, o.shut, o.shut + 1.2)) : 1);
        if (!(k > 0.01) || t < a) return;
        const r0 = o.r ?? 70, tilt = o.tilt ?? 0.42, tt = t - a, gr = smooth(clamp(tt / ((o.grow ?? 1) + 2.8), 0, 1)), Rd = r0 * (1.25 + 1.35 * gr) * k, Ro = Rd * 1.12, cx = o.x, cy = o.y, F = E.f18;
        F.dim.setAttribute("cx", q1(cx)); F.dim.setAttribute("cy", q1(cy + r0 * tilt * 0.08)); F.dim.setAttribute("rx", q1(Rd)); F.dim.setAttribute("ry", q1(Rd * tilt));
        F.rings.forEach((R, i) => { const q = (tt * 0.42 + i / 3) % 1, rad = Ro * (1 - q) + r0 * 0.3 * q; R.setAttribute("cx", q1(cx)); R.setAttribute("cy", q1(cy)); R.setAttribute("rx", q1(rad)); R.setAttribute("ry", q1(rad * tilt)); R.setAttribute("opacity", q3(k * 0.4 * Math.sin(Math.PI * q))); });
        const n = F.st.length, sw = Math.max(1.4, r0 * 0.026), spin = o.spin ?? 1;
        F.st.forEach((P, j) => {
          const fj = ((j * 0.6180339) % 1), q = (tt * (0.42 + 0.22 * fj) + fj) % 1, th0 = j * 2.39996 + tt * 0.12 * spin;
          const radA = Ro * Math.pow(1 - q, 1.25) + r0 * 0.12, len = 0.2 * Ro * (1 - 0.55 * q) + 4; let d = "";
          for (let s = 0; s <= 4; s++) { const rr = radA + (len * s) / 4, th = th0 + spin * 1.5 * Math.pow(1 - rr / (Ro + r0), 1.6); d += (s ? " L" : "M") + q1(cx + Math.cos(th) * rr) + "," + q1(cy + Math.sin(th) * rr * tilt); }
          P.setAttribute("d", d); P.setAttribute("stroke-width", q1(sw * (j % 3 === 2 ? 0.75 : 1)));
          P.setAttribute("opacity", q3(k * (j % 3 === 2 ? 0.55 : 0.85) * Math.min(1, q * 5) * Math.min(1, (1 - q) * 3.5)));
        });
      };
    }

    // ---- OBJ grain_flow (new name; opt-in): `{ type: "grain_flow", poly: [[x, y], …] (the grain surface) | area: [x0, y0, x1, y1], to: [[x, y],
    //   …] (where it drains: funnels, the gates under the pile; each streak runs to its nearest) | dir: [dx, dy], at? (0), until?, fade? (0.6 s),
    //   n? (60), speed? (px/s, 110), len? (px, 34), w? (px, 2.2), color? }` — the surface of a pile running: streaks of grain sliding
    //   downhill to the drains, light and dark. Behind the figures.
    const inPoly8 = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi) c = !c; } return c; };
    OBJ.grain_flow = {
      make(g, o, id) {
        const col = o.color || "#d9b75e", n = o.n ?? 60, r = rng(hash("gflow:" + (o.seed ?? id))), G = el("g", { opacity: 0 }, g);
        const P = o.poly || (o.area ? [[o.area[0], o.area[1]], [o.area[2], o.area[1]], [o.area[2], o.area[3]], [o.area[0], o.area[3]]] : [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]);
        const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], spawn = [];
        for (let tr = 0; spawn.length < n * 3 && tr < n * 60; tr++) { const x = lerp(bb[0], bb[2], r()), y = lerp(bb[1], bb[3], r()); if (inPoly8(P, x, y)) spawn.push([x, y]); }
        return { G, P, spawn, ph: Array.from({ length: n }, () => [r(), 1.0 + 0.9 * r()]), st: Array.from({ length: n }, (_, j) => el("path", { fill: "none", stroke: j % 3 === 2 ? shadeHex(col, 1.22) : shadeHex(col, 0.5), "stroke-linecap": "round" }, G)) };
      },
      draw(E, o, t) {
        const a = o.at ?? 0, fd = o.fade ?? 0.6, env = smooth(seg(t, a, a + fd)) * (o.until != null ? 1 - smooth(seg(t, o.until - fd, o.until)) : 1);
        if (!(env > 0.01) || !E.spawn.length) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        const sp = o.speed ?? 110, len = o.len ?? 34, wd = o.w ?? 2.2, to = o.to || null;
        E.st.forEach((Pth, j) => {
          const [f0, Lf] = E.ph[j], cyc = (t - a) / Lf + f0, q = cyc - Math.floor(cyc), k = Math.floor(cyc), S0 = E.spawn[(j * 3 + k * 7) % E.spawn.length];
          let dx, dy; if (to && to.length) { let b = to[0], bd = 1e12; for (const p of to) { const d = Math.hypot(p[0] - S0[0], p[1] - S0[1]); if (d < bd) { bd = d; b = p; } } dx = b[0] - S0[0]; dy = b[1] - S0[1]; } else [dx, dy] = o.dir || [0, 1];
          const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, trav = Math.min(L * 0.9, sp * Lf * q), hx = S0[0] + ux * trav, hy = S0[1] + uy * trav, l2 = len * (0.6 + 0.4 * f0);
          if (o.poly && !inPoly8(E.P, hx, hy)) { Pth.setAttribute("opacity", 0); return; }
          const bend = Math.sin(j * 1.7) * 0.25 * l2;
          Pth.setAttribute("d", `M${q1(hx - ux * l2)},${q1(hy - uy * l2)} Q${q1(hx - ux * l2 * 0.5 - uy * bend)},${q1(hy - uy * l2 * 0.5 + ux * bend)} ${q1(hx)},${q1(hy)}`);
          Pth.setAttribute("stroke-width", q1(wd * (j % 3 === 2 ? 0.7 : 1)));
          Pth.setAttribute("opacity", q3(env * 0.8 * Math.min(1, q * 4) * Math.min(1, (1 - q) * 3)));
        });
      },
    };

    // ================================================================ mount
    function pre18b(S) {
      if (!S.m18) return;
      S.crowds.forEach((cw, k) => {
        const C = cw.C; if (!C._m18 || C.kind === "animal") return;
        hid8(C, "_k18", k);
        clump18(S, cw, k);
        C._ph = null; C._kills = null; C._sw = null;
        if (plan18(S, cw, k)) hid8(C, "_st18b", st18);
        hid8(C, "_rx18", rx18);
      });
    }
    function post18b(S) {
      if (!S.m18) return;
      let fx = null;
      for (const cw of S.crowds) {
        const C = cw.C; if (!C._m18 || !C._b38) continue;
        const hasSink = [...C._b38.values()].some((ev) => ev && ev.some((e) => e && e.kind === "sink")); if (!hasSink) continue;
        if (!fx) fx = S._fx18 || hid8(S, "_fx18", el("g", {}, S.back));
        const prev = C._e25, members = cw.m;
        C._e25 = (C2, m, mi, tz, plate, z) => {
          const K = crowdKills(C2, members)[mi];
          if (K && K._b38 && K._b38.kind === "sink" && tz >= K.t) { drawSunk18(S, C2, m, mi, K._b38, tz - K.t, z, members); return true; }
          sinkOff18(m);
          return prev ? prev(C2, m, mi, tz, plate, z) : null;
        };
      }
    }
    HOOKS.onMount("m18_b", { pre: pre18b, post: post18b });
  }
  // ---- motion 18 pass B END (stage)