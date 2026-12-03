  // ================================================================ H2-E043 ENGINE PASS A · 2. the dead over barricades + Man Overboard (stage, no motion level, 2026-12-04)
  // guide/boats.md "H2-E043 pass A — ship + crowd". OPT-IN keys only.
  //   crowd `pour_off` + `door: [[x, y], …]` (side view, E042 lip_x physics): a member past its lip is drawn ONLY inside the door polygon — the dead
  //     running out of a doorway in a hull wall seen from inside (camera L): past the sill they show only in the opening, dropping out of sight.
  //   crowd `pour_off: { face: "front", lip: [[x0, y0], [x1, y1]] (the sill seen face-on), water_y, door?: [[x, y], …] (the dark opening: a member
  //     still inside is drawn only in it), at? (0), every? (0.22 s between members), walk? (0.7 s from deep inside to the sill), back? (0.22: how far
  //     inside a member starts, × figure height, smaller), g? (980), splash?: true, frac? (1) }` — the door FACES the camera in the hull (camera P):
  //     the dead come up out of the dark opening, step to the sill, pitch out toward the camera and fall straight down the hull, cut at the water
  //     line (splash crown + rings), never come up.
  //   actor step `clamber: { obj?: "<rope_coils | hinge (shear) id>", over?: [[x, y], …] (a top line) | top?: [x, y], to?: [x, y] (where it lands,
  //     default: mirrored across the top), how?: "headfirst" (default) | "scramble" | "belly", dur? (1.1), land?: "stand" (default) | "z_crawl" |
  //     "z_fall", rise?: true }` — a dead one (or anyone) over a low barricade / through a high gap: hands onto the top, belly over, tipping down the
  //     near side headfirst (or scrambling / sliding over feet first), landing to stand / crawl / sprawl. Drawn in front of the barricade from the
  //     top on. A strike during it hits it where it is (the go it is written as).
  {
    const hidB = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const frB = (s) => (hash(String(s)) % 100003) / 100003;
    const sidB = (S) => String((S && S.shot && S.shot.id) || "x").replace(/[^a-zA-Z0-9_-]/g, "");
    const mapJB = (J, f) => { const o = { ...J }; for (const k of ["hip", "neck", "sh"]) if (J[k]) o[k] = f(J[k]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) if (J[k]) o[k] = J[k].map(f); if (J.head) o.head = { ...J.head, c: f(J.head.c) }; return o; };
    const rotJB = (J, deg, c) => { const a = deg * D2R, ca = Math.cos(a), sa = Math.sin(a); const o = mapJB(J, (p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]; }); o.head = { ...o.head, ang: (J.head.ang || 0) + deg }; return o; };
    const movJB = (J, d) => mapJB(J, (p) => [p[0] + d[0], p[1] + d[1]]);
    const flailB = (v, u) => joints({ lean: -26 - 24 * Math.sin(u * 9 + v * 6), ht: -18, air: true, legs: [{ a: -30 - 34 * Math.sin(u * 12 + v * 4), k: 34 }, { a: 28 + 30 * Math.cos(u * 11 + v * 5), k: 42 }], arms: [{ a: 146 + 22 * Math.sin(u * 14 + v * 3), e: 18 }, { a: 94 + 38 * Math.cos(u * 13 + v * 7), e: 26 }] });
    // a member's clip (stage polygon → its own figure frame, read from where it was drawn this frame: F._xy)
    function clipM(S, F, key, poly) {
      if (!poly) { if (F._c43on) { F.g.removeAttribute("clip-path"); F._c43on = false; } return; }
      const xy = F._xy; if (!xy) return;
      if (!F._c43) { const cp = el("clipPath", { id: key }, S.sinkDefs || el("defs", {}, S.svg)); F._c43 = el("path", {}, cp); F._c43id = key; }
      const [x, y, f, s] = xy;
      F._c43.setAttribute("d", "M" + poly.map(([px, py]) => `${((px - x) / (f * s)).toFixed(2)},${((py - y) / s).toFixed(2)}`).join(" L") + " Z");
      if (!F._c43on) { F.g.setAttribute("clip-path", `url(#${F._c43id})`); F._c43on = true; }
    }
    const evB = [];

    // ================================================================ pour_off `door` (side) + `face: "front"`
    function postPour(S) {
      const splashes = [], ev = [];
      const dur = Math.max(0.5, S.shotDur || 8);
      for (let ci = 0; ci < (S.crowds || []).length; ci++) {
        const cw = S.crowds[ci], C = cw.C, PO = C && C.pour_off; if (!PO) continue;
        const z = C.kind === "zombie", sid = sidB(S);
        // (a) side view through a doorway: E042's members, clipped to the door once past their lip
        if (PO.lip_x != null && Array.isArray(PO.door) && PO.door.length > 2 && C._po42F) {
          const falls = C._po42F, prev = C._e25;
          hidB(C, "_e25", (C2, m, mi, tz, plate, zz) => {
            const r = prev ? prev(C2, m, mi, tz, plate, zz) : null, fl = falls[mi];
            clipM(S, m.F, `${sid}c${ci}m${mi}pd`, fl && tz >= fl.tzEdge ? PO.door : null);
            return r;
          });
          continue;
        }
        // (b) the door faces the camera
        if (PO.face !== "front" || !Array.isArray(PO.lip) || PO.lip.length < 2) continue;
        const [L0, L1] = PO.lip, wy = PO.water_y ?? Math.max(L0[1], L1[1]) + 300, g = PO.g ?? 980, frac = clamp(PO.frac ?? 1, 0, 1), every = PO.every ?? 0.22, walk = PO.walk ?? 0.7, at0 = PO.at ?? 0;
        const order = cw.m.map((m, mi) => ({ mi, r: frB(`pf43${C.seed ?? ci}_${mi}`) })).sort((a, b) => a.r - b.r);
        const plan = new Array(cw.m.length).fill(null), kills = (C._kills && C._kills.slice()) || new Array(cw.m.length).fill(null);
        order.forEach(({ mi }, rank) => {
          const key = `pf43${C.seed ?? ci}_${mi}`; if (frB(key + "fr") > frac) return;
          const u = 0.1 + 0.8 * frB(key + "u"), sill = [lerp(L0[0], L1[0], u), lerp(L0[1], L1[1], u)];
          const s1 = scaleAt(S.plate, sill[1], sill[0], C.ground) * (C.scale || 1), F = 100 * s1, back = (PO.back ?? 0.22) * F;
          const tS = at0 + rank * every * (0.75 + 0.5 * frB(key + "e")), tW = tS - walk, vy0 = -(20 + 40 * frB(key + "vy")) * s1, vz = (60 + 50 * frB(key + "vz")) * s1;
          const dy = Math.max(30, wy - sill[1]), tF = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g * dy)) / g;
          plan[mi] = { sill, s1, F, back, tS, tW, tF, vy0, vz, v: frB(key + "v"), spin: (frB(key + "sp") < 0.5 ? 1 : -1) * (160 + 220 * frB(key + "sr")), face: frB(key + "f") < 0.5 ? 1 : -1 };
          kills[mi] = { t: crowdClock(C, tS + tF), style: "back", fx: true, dur: tF, _pour43: true };
          if (PO.splash !== false && tS + tF < dur + 1) splashes.push({ t: tS + tF, x: sill[0], y: wy, big: false, sz: clamp(s1 * 1.2, 0.55, 1.4) });
          ev.push({ T: tS + tF, g: "splash-small", why: "dead fall from the hull door into the sea", x: sill[0] });
        });
        hidB(C, "_kills", kills);
        const prev = C._e25;
        hidB(C, "_e25", (C2, m, mi, tz, plate, zz) => {
          const P = plan[mi]; if (!P) return prev ? prev(C2, m, mi, tz, plate, zz) : null;
          const t = tz, expr = zz ? "zombie" : "worried";
          if (t < P.tW - 0.05) { draw(m.F, { x: P.sill[0], y: P.sill[1] - P.back, s: P.s1 * 0.8, face: P.face, joints: joints(POSE.z_front ? POSE.z_front() : POSE.z_stand()), expr, t, alpha: 0, noShadow: true }); m.cy = -9999; clipM(S, m.F, `${sid}c${ci}m${mi}pf`, null); return true; }
          if (t < P.tS) { // up out of the dark opening to the sill (drawn only inside the opening)
            const u = smooth(clamp((t - P.tW) / Math.max(0.05, P.tS - P.tW), 0, 1)), y = P.sill[1] - P.back * (1 - u), s = P.s1 * lerp(0.82, 1, u), bob = Math.abs(Math.sin(t * 9 + P.v * 6)) * 2.5 * s;
            const J = joints({ ...(POSE.z_front ? POSE.z_front() : POSE.z_stand()), bob: -bob / s });
            m.cy = P.sill[1] - 1; draw(m.F, { x: P.sill[0], y, s, face: P.face, joints: J, expr, t, noShadow: true, alpha: 1 });
            clipM(S, m.F, `${sid}c${ci}m${mi}pf`, Array.isArray(PO.door) && PO.door.length > 2 ? PO.door : null);
            return true;
          }
          const tau = t - P.tS;
          if (tau > P.tF + 0.05) { m.cy = -9999; draw(m.F, { x: P.sill[0], y: wy + 400, s: P.s1, face: P.face, joints: joints(POSE.lie_back()), expr, t, alpha: 0, noShadow: true }); clipM(S, m.F, `${sid}c${ci}m${mi}pf`, null); return true; }
          // pitched out toward the camera, falling straight down the hull, cut at the water line
          const u = clamp(tau / P.tF, 0, 1), y = P.sill[1] + P.vy0 * tau + 0.5 * g * tau * tau, s = P.s1 * (1 + 0.12 * u), x = P.sill[0] + P.face * 6 * s * u;
          const tip = smooth(clamp(tau / 0.25, 0, 1)), J0 = rotJB(flailB(P.v, u), P.spin * u * 0.6 + 50 * tip * P.face * 0, [0, -48]);
          m.cy = Math.max(P.sill[1] + 2, Math.min(y, wy) + 1);
          draw(m.F, { x, y, s, face: P.face, joints: J0, expr, t, noShadow: true, alpha: 1 });
          clipM(S, m.F, `${sid}c${ci}m${mi}pf`, [[-4000, -4000], [6000, -4000], [6000, wy], [-4000, wy]]);
          return true;
        });
      }
      if (splashes.length && OBJ.__plunge42_fx) { splashes.sort((a, b) => a.t - b.t); const fxO = { type: "__plunge42_fx" }; hidB(fxO, "_splashes", splashes); fxO._stage = S; const gq = el("g", {}, S.front); S.objs.push({ o: fxO, g: gq, E: OBJ.__plunge42_fx.make(gq, fxO), sortable: false }); }
      hidB(S, "_po43ev", ev);
    }
    HOOKS.onMount("e043a_pour", { post: (S) => { try { postPour(S); } catch (e) { /* keep the shot safe */ } } });
    evB.push((S) => { let last = -9; return (S._po43ev || []).slice().sort((a, b) => a.T - b.T).filter((e) => { if (e.T - last < 0.26) return false; last = e.T; return true; }); });

    // ================================================================ clamber
    const CLB = {
      headfirst: [[0, "z_reach_up", 0], [0.3, { lean: 18, legs: [{ a: 34, k: 46 }, { a: -22, k: 14 }], arms: [{ a: 150, e: -8 }, { a: 138, e: 4 }] }, 52], [0.55, { legs: [{ a: -10, k: 6 }, { a: 8, k: 14 }], arms: [{ a: 168, e: 0 }, { a: 156, e: -10 }] }, 96], [0.8, { legs: [{ a: -22, k: 42 }, { a: 12, k: 64 }], arms: [{ a: 176, e: 6 }, { a: 166, e: -6 }] }, 138]],
      scramble: [[0, "z_reach_up", 0], [0.3, { lean: 24, legs: [{ a: 74, k: 96 }, { a: -10, k: 20 }], arms: [{ a: 120, e: -6 }, { a: 104, e: 10 }] }, 22], [0.55, { lean: 30, legs: [{ a: 88, k: 110 }, { a: 60, k: 96 }], arms: [{ a: 70, e: 10 }, { a: 60, e: 20 }] }, 34], [0.8, { lean: 12, legs: [{ a: 30, k: 60 }, { a: 70, k: 90 }], arms: [{ a: 60, e: 20 }, { a: 50, e: 30 }] }, 12]],
      belly: [[0, "z_reach_up", 0], [0.3, { lean: 18, legs: [{ a: 30, k: 40 }, { a: -20, k: 12 }], arms: [{ a: 140, e: -6 }, { a: 130, e: 6 }] }, 48], [0.55, { legs: [{ a: -6, k: 8 }, { a: 6, k: 12 }], arms: [{ a: 120, e: 20 }, { a: 110, e: 30 }] }, 88], [0.8, { legs: [{ a: 40, k: 60 }, { a: 20, k: 40 }], arms: [{ a: 80, e: 20 }, { a: 70, e: 30 }] }, 40]],
    };
    const HIPK = { headfirst: [0.48, null, 0.07, 0.05], scramble: [0.48, null, 0.32, 0.3], belly: [0.48, null, 0.08, 0.2] };
    const landPose = (L) => (L === "z_crawl" ? "crawl" : L === "z_fall" ? "lie_front" : "crouch");
    function clamberGeo(S, A, q) {
      const C = q.clamber === true ? {} : q.clamber, t0 = q.t ?? 0, st = posBefore(A, t0 - 1e-4), fh0 = 100 * scaleAt(S.plate, st[1], st[0]) * (A.spec.height || 1);
      let top = null, floorY = null;
      if (C.obj) {
        const ob = S.objs.find((x) => x.o && x.o.id === C.obj), o = ob && ob.o;
        if (o && o.type === "rope_coils" && E043A) { const L = E043A.coilsTop(o, t0); let best = L[0]; for (const p of L) if (Math.abs(p[0] - st[0]) + Math.abs(p[1] - st[1]) * 0.5 < Math.abs(best[0] - st[0]) + Math.abs(best[1] - st[1]) * 0.5) best = p; if (best) { top = best.slice(); const c = E043A.coilsOf(o).find((k) => Math.abs(k.x - best[0]) < 1 + k.R); floorY = c ? c.y : best[1] + 20; } }
        else if (o && o.type === "hinge" && o.shear && E043A) {
          let cur = null, hl = true;
          if (o.door) { const D = (plateMeta(S.plate).doors || {})[o.door]; if (D) { cur = D.quad; hl = (D.hinge || "left") !== "right"; } }
          else { const side = o.side || 1, w = o.w || 120, h = o.h || 220, x0 = o.x, x1 = o.x + side * w; cur = side > 0 ? [[x0, o.y - h], [x1, o.y - h], [x1, o.y], [x0, o.y]] : [[x1, o.y - h], [x0, o.y - h], [x0, o.y], [x1, o.y]]; hl = side > 0; }
          const R = cur && E043A.shearCorners(o, cur, t0 + 5, hl); if (R) { top = [(R.pts[0][0] + R.pts[1][0]) / 2, (R.pts[0][1] + R.pts[1][1]) / 2]; floorY = (cur[2][1] + cur[3][1]) / 2; }
        } else if (o && typeof OBJ[o.type].gripPt === "function") { try { top = OBJ[o.type].gripPt(o, t0, S, st); floorY = o.y ?? top[1] + 30; } catch (e) { top = null; } }
      }
      if (!top && Array.isArray(C.over) && C.over.length) { const L = C.over.slice().sort((a, b) => Math.abs(a[0] - st[0]) - Math.abs(b[0] - st[0])); top = L.length > 1 ? [(L[0][0] + L[1][0]) / 2, (L[0][1] + L[1][1]) / 2] : L[0].slice(); }
      if (!top && Array.isArray(C.top)) top = C.top.slice();
      if (!top) return null;
      if (floorY == null) floorY = C.floor ?? top[1] + 0.3 * fh0;
      const to = Array.isArray(C.to) ? C.to : [2 * top[0] - st[0], Math.max(floorY + 4, 2 * floorY - st[1])];
      return { t0, dur: C.dur ?? 1.1, start: st, top, floorY, to, fh0, how: CLB[C.how] ? C.how : "headfirst", land: C.land || "stand", rise: C.rise !== false, face: Math.sign(to[0] - st[0]) || A.face || 1 };
    }
    HOOKS.onMount("e043a_clamber", {
      pre(S) {
        for (const A of S.list || []) {
          if (!A || !Array.isArray(A.do) || !A.do.some((q) => q && q.clamber)) continue;
          const add = [], list = [];
          A.do = A.do.map((q) => {
            if (!q || !q.clamber) return q;
            const G = clamberGeo(S, A, q), { clamber, ...rest } = q; if (!G) return rest;
            list.push(G);
            if (Math.hypot(G.top[0] - G.start[0], G.top[1] - G.start[1]) > 0.9 * G.fh0) (S._clb43warn || hidB(S, "_clb43warn", [])).push(`${A.key} clamber at ${G.t0}: starts ${Math.round(Math.hypot(G.top[0] - G.start[0], G.top[1] - G.start[1]))} px from the top — walk it up to the barricade first (a go before the clamber)`);
            rest.go = { to: G.to.slice(), dur: G.dur, pose: "z_reach_up", ease: "none", face: G.face };
            const t1 = G.t0 + G.dur;
            add.push({ t: +(t1 + 0.001).toFixed(3), pose: landPose(G.land), blend: 0.05 });
            if (G.land === "stand" && G.rise) add.push({ t: +(t1 + 0.3).toFixed(3), pose: A.spec.kind === "zombie" ? "z_stand" : "stand", blend: 0.4 });
            if (G.land === "z_fall" && G.rise) { add.push({ t: +(t1 + 0.7).toFixed(3), pose: "crawl", blend: 0.35 }); add.push({ t: +(t1 + 1.2).toFixed(3), pose: A.spec.kind === "zombie" ? "z_stand" : "stand", blend: 0.45 }); }
            return rest;
          });
          if (add.length) A.do = [...A.do, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
          hidB(A, "_clb43", list);
        }
      },
    });
    HOOKS.onJoints("e043a_clamber", (A, st, t, depth, J) => {
      if (!A || !A._clb43 || !J || !Number.isFinite(st.x)) return J;
      const G = A._clb43.find((g) => t >= g.t0 - 1e-6 && t <= g.t0 + g.dur + 1e-6); if (!G) return J;
      const u = clamp((t - G.t0) / G.dur, 0, 1), K = CLB[G.how], HK = HIPK[G.how], F = G.fh0, hs = (st.sNow || 1) * (A.spec.height || 1), f = st.face || 1;
      const Jland = joints(poseOf(landPose(G.land)));
      const keys = K.map(([ku, p, r]) => ({ u: ku, J: joints(typeof p === "string" ? poseOf(p) : p), r })).concat([{ u: 1, J: Jland, r: 0 }]);
      // the hip's path (stage px): standing → onto the top → over it → down the near side → the landing pose's own hip
      const lx = G.to[0], ly = G.to[1], cx = G.top[0], ty = G.top[1];
      const hipPx = [[G.start[0], G.start[1] - HK[0] * F], [lerp(G.start[0], cx, 0.55), Math.min(G.start[1] - HK[0] * F, ty - 0.18 * F)], [cx, ty - HK[2] * F], [lerp(cx, lx, 0.38), Math.min(ty - HK[3] * F, ly - 0.12 * F)], [lx, ly + Jland.hip[1] * hs]];
      let k = 0; while (k < keys.length - 2 && u > keys[k + 1].u) k++;
      const a = keys[k], b = keys[k + 1], w = smooth(clamp((u - a.u) / Math.max(1e-3, b.u - a.u), 0, 1));
      let Jb = blendJ1(a.J, b.J, w);
      Jb = rotJB(Jb, lerp(a.r, b.r, w), Jb.hip);
      const hp = [lerp(hipPx[k][0], hipPx[k + 1][0], w), lerp(hipPx[k][1], hipPx[k + 1][1], w)], loc = [((hp[0] - st.x) / hs) * f, (hp[1] - st.y) / hs];
      Jb = movJB(Jb, [loc[0] - Jb.hip[0], loc[1] - Jb.hip[1]]);
      Jb.air = true; Jb.view = J.view && J.view !== "side" ? "side" : J.view;
      if (u > 0.36) st.z = Math.max(st.z ?? st.y, G.floorY + 0.5);
      return Jb;
    });
    evB.push((S) => { const out = []; for (const A of S.list || []) for (const G of A._clb43 || []) { out.push({ T: G.t0 + 0.15, g: "bale-drag-scrape", why: "dead clambers over", x: G.top[0] }); out.push({ T: G.t0 + G.dur, g: G.land === "z_fall" ? "body-drop-floor" : "step-metal-run", why: "clamberer lands", x: G.to[0] }); } return out; });

    if (E043A) E043A.evA.push((S) => { const out = []; for (const fn of evB) { try { out.push(...(fn(S) || [])); } catch (e) { /* skip */ } } return out; });
  }
