  // ===== H2-E032 engine pass A (2026-11-09, Commando × Zombie) — additive only. Guides: guide/cast-items.md "Cast items (H2-E032
  // commando — engine pass A)", guide/close-quarters.md + guide/fight-matrix.md (revolver, pistol_knife). Headwear hooks (init /
  // per-frame), night-vision goggles on combat_helmet, balaclava, eyepatch, chest_rig, combat_shirt, key_card, wristwatch, props
  // (revolver, hard_drive, grenade, key_card, carbine suppressor / scope), poses + cycles, and the step state the stage feeds in.
  const H2_E032A = {};
  {
    const E32 = H2_E032A;
    const band = (p, q, w) => { const v = sub(q, p), l = Math.hypot(v[0], v[1]) || 1, n = [(-v[1] / l) * w / 2, (v[0] / l) * w / 2]; return `M${P(add(p, n))} L${P(add(q, n))} L${P(sub(q, n))} L${P(sub(p, n))} Z`; };
    const ellR = (c, a, b, ang) => { const u = [Math.cos(ang), Math.sin(ang)], p0 = sub(c, mul(u, a)), p1 = add(c, mul(u, a)), dg = n2(ang / D2R); a = Math.max(0.02, a); b = Math.max(0.02, b); return `M${P(p0)} A${n2(a)},${n2(b)} ${dg} 1,0 ${P(p1)} A${n2(a)},${n2(b)} ${dg} 1,0 ${P(p0)} Z`; };
    const rrect = (x0, y0, x1, y1, r) => `M${n2(x0 + r)},${n2(y0)} L${n2(x1 - r)},${n2(y0)} Q${n2(x1)},${n2(y0)} ${n2(x1)},${n2(y0 + r)} L${n2(x1)},${n2(y1 - r)} Q${n2(x1)},${n2(y1)} ${n2(x1 - r)},${n2(y1)} L${n2(x0 + r)},${n2(y1)} Q${n2(x0)},${n2(y1)} ${n2(x0)},${n2(y1 - r)} L${n2(x0)},${n2(y0 + r)} Q${n2(x0)},${n2(y0)} ${n2(x0 + r)},${n2(y0)} Z`;
    const hook = (F, fn) => (F.hooks ||= []).push(fn);
    const k32 = (F) => (F.k32 ||= { base: { nvg: 0, mags: 0, grenades: 0, watch: false } });

    // ---- STEP STATE. stage.js calls H2.E032A.stepState(A, t) right before it draws an actor whose figure carries F.k32 (night
    // goggles, a chest rig, a wristwatch). Actor steps (any `do` step, alone or with other keys):
    //   nvg: "down" | "up" | { to: "down"|"up", dur? (0.25) } — the goggles flip on their mount (eased, a small overshoot at the detent)
    //   mags: n        — magazines left on the chest rig from now on (one fewer: that block slides up out of the rig and fades, 0.2 s)
    //   grenades: n    — grenades left on the chest rig (same)
    //   watch: true | false — the wristwatch screen wakes (a flash, then a steady glow) / goes dark
    // Actor fields `nvg`, `mags`, `grenades`, `watch` set the state at the start of the shot (else the cast entry's value).
    const flipCurve = (p) => (p < 0.7 ? 1.07 * smooth(p / 0.7) : 1 + 0.07 * (1 - smooth((p - 0.7) / 0.3)));
    E32.stepState = (A, t) => {
      const F = A && A.F; if (!F || !F.k32) return;
      const K = F.k32, B = K.base;
      let nFrom = A.nvg != null ? (A.nvg === "down" ? 1 : 0) : B.nvg, nTo = nFrom, nT0 = -99, nDur = 0.25;
      const nAt = (tt) => (nT0 < -90 ? nTo : lerp(nFrom, nTo, flipCurve(clamp01((tt - nT0) / nDur))));
      let mags = A.mags ?? B.mags, magT = -99, magOut = -1, gr = A.grenades ?? B.grenades, grT = -99, grOut = -1, watch = A.watch ?? B.watch, watchT = -99;
      for (const s of A.do || []) {
        if (s.t > t) break;
        if (s.nvg != null) { const v = clamp01(nAt(s.t)), to = typeof s.nvg === "object" ? s.nvg.to : s.nvg; nFrom = v; nTo = to === "down" ? 1 : 0; nT0 = s.t; nDur = (typeof s.nvg === "object" && s.nvg.dur) || 0.25; }
        if (s.mags != null) { if (s.mags < mags) { magT = s.t; magOut = s.mags; } mags = s.mags; }
        if (s.grenades != null) { if (s.grenades < gr) { grT = s.t; grOut = s.grenades; } gr = s.grenades; }
        if (s.watch != null) { if (!!s.watch !== !!watch) watchT = s.t; watch = !!s.watch; }
      }
      K.nvg = nAt(t); K.mags = mags; K.magT = magT; K.magOut = magOut; K.grenades = gr; K.grT = grT; K.grOut = grOut; K.watch = watch; K.watchT = watchT; K.t = t;
    };
    const kv = (F, key) => { const K = F.k32; return K && K[key] != null ? K[key] : K ? K.base[key] : undefined; };

    // ---- NIGHT-VISION GOGGLES on combat_helmet: { type: "combat_helmet", color?, nvg: "up" | "down", nvgColor? (#1c1d20) }
    // A black twin-tube goggle on a flip mount at the helmet front (a shroud plate on the brow), a counterweight pack at the back of
    // the helmet. "down" = the tubes in front of the eyes (rubber eyecups on the face, green lenses with a glint), "up" = flipped up
    // 150° on the mount (which slides it in to 0.6 of its drop), resting against the helmet brow (eyes free). Drawn in 3D (forward / up / right in head units) and
    // projected per view, so the flip (step `nvg`, ~0.25 s) turns through every angle in side and front view. Back view: the pack.
    const NV = { pivot: [10.6, 7.4], arm: [0.4, -5.8], root: [-3.4, -7.0], len: 7.2, r: 2.3, sep: 3.2, upAng: 150, upK: 0.6, cupBack: -0.8 };
    const cyl = (pj, A3, B3, r, vdir) => { // projected cylinder A3→B3: { hull, far, near, nearIsTip, cos, A2, B2, n }
      const a2 = pj(A3), b2 = pj(B3), d = sub(b2, a2), l = Math.hypot(d[0], d[1]);
      const ax = [B3[0] - A3[0], B3[1] - A3[1], B3[2] - A3[2]], al = Math.hypot(...ax) || 1, cv = (ax[0] * vdir[0] + ax[1] * vdir[1] + ax[2] * vdir[2]) / al;
      const ang = l > 0.05 ? Math.atan2(d[1], d[0]) + Math.PI / 2 : 0, n = [Math.cos(ang), Math.sin(ang)], mr = r * Math.abs(cv);
      const hull = `M${P(add(a2, mul(n, r)))} L${P(add(b2, mul(n, r)))} L${P(sub(b2, mul(n, r)))} L${P(sub(a2, mul(n, r)))} Z`;
      const tipNear = cv >= 0;
      return { hull, sides: `M${P(add(a2, mul(n, r)))} L${P(add(b2, mul(n, r)))} M${P(sub(a2, mul(n, r)))} L${P(sub(b2, mul(n, r)))}`, far: ellR(tipNear ? a2 : b2, r, mr, ang), near: ellR(tipNear ? b2 : a2, r, mr, ang), nearIsTip: tipNear, cos: cv, A2: a2, B2: b2, n, ang, mr };
    };
    const nvgInit = (F, w) => {
      const K = k32(F); K.base.nvg = w.nvg === "down" ? 1 : 0;
      const c = w.nvgColor || "#1c1d20", hi = "#41454b", G = el("g", {}, F.head);
      const mk = (fill, sw, extra) => el("path", { fill, stroke: INK, "stroke-width": sw ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, G);
      const o = {
        pack: mk(c, 0.9), packLn: mk("none", 0.5, { stroke: hi }),
        shroud: mk(c, 0.8), cups: mk(c, 0.8),
        arm: el("path", { fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, G), armC: el("path", { fill: "none", stroke: c, "stroke-width": 1.2, "stroke-linecap": "round" }, G),
        parts: [0, 1, 2].map(() => ({ far: mk(c, 0.8), hull: mk(c, 0, { stroke: "none" }), sides: mk("none", 0.8), near: mk(c, 0.8), lens: mk("#123222", 0, { stroke: "none" }), glint: el("path", { fill: "none", stroke: "#8dffb2", "stroke-width": 0.6, "stroke-linecap": "round" }, G), hl: el("path", { fill: "none", stroke: hi, "stroke-width": 0.5, "stroke-linecap": "round" }, G) })),
      };
      hook(F, (view, J, st) => {
        F.head.appendChild(G); // over every other head layer (goggles cover glasses / a patch)
        G.setAttribute("transform", F.lieHat || "");
        const u = kv(F, "nvg") ?? 0, th = NV.upAng * (1 - u) * D2R, cs = Math.cos(th), sn = Math.sin(th);
        const kk = lerp(NV.upK, 1, clamp01(u)); // the mount slides the goggle in toward the helmet as it rises (flipped up it rests on the brow)
        const rot = (fw, up) => { fw *= kk; up *= kk; return [NV.pivot[0] + fw * cs - up * sn, NV.pivot[1] + fw * sn + up * cs]; }; // relative to the pivot, flipped by th
        const pj = view === "front" ? (q) => [q[2], -q[1]] : (q) => [q[0], -q[1]];
        const vdir = view === "front" ? [1, 0, 0] : [0, 0, 1];
        const clear = (e) => e.setAttribute("d", "");
        // the counterweight pack (behind the helmet) + the shroud (helmet brow)
        if (view === "side") { o.pack.setAttribute("d", rrect(-14, -6.6, -10.6, -1.4, 0.9)); o.packLn.setAttribute("d", "M-13.2,-4 L-11.4,-4"); o.shroud.setAttribute("d", rrect(8.6, -9.2, 11.6, -5.8, 0.8)); }
        else if (view === "back") { o.pack.setAttribute("d", rrect(-3.4, -6.8, 3.4, -1.6, 1)); o.packLn.setAttribute("d", "M-2.2,-4.2 L2.2,-4.2"); clear(o.shroud); }
        else { clear(o.pack); clear(o.packLn); o.shroud.setAttribute("d", rrect(-1.9, -9, 1.9, -5.6, 0.8)); }
        if (view === "back") { [o.arm, o.armC, o.cups].forEach(clear); o.parts.forEach((p) => Object.values(p).forEach(clear)); return; }
        // the arm (pivot → bridge) and three cylinders: the bridge housing (across, along "right") and the two tubes
        const piv3 = [NV.pivot[0], NV.pivot[1], 0], br = rot(NV.arm[0], NV.arm[1]);
        const armD = `M${P(pj(piv3))} L${P(pj([br[0], br[1], 0]))}`; o.arm.setAttribute("d", armD); o.armC.setAttribute("d", armD);
        const r0 = rot(NV.root[0], NV.root[1]), r1 = [r0[0] + NV.len * cs, r0[1] + NV.len * sn];
        const tubes = (view === "front" ? [-NV.sep, NV.sep] : [NV.sep]).map((rt) => ({ A: [r0[0], r0[1], rt], B: [r1[0], r1[1], rt], r: NV.r, tube: true }));
        const bc = rot(NV.root[0] + 1.6, NV.root[1] + 1.2);
        const parts = [{ A: [bc[0], bc[1], -2.2], B: [bc[0], bc[1], 2.2], r: 1.5, tube: false }, ...tubes];
        // eyecups (side view): a rubber band from the tube roots back over both eyes, only near the face (fades as it lifts)
        if (view === "side" && u > 0.55) {
          const k = clamp01((u - 0.55) / 0.35), q = (fw, up) => { const p = rot(fw, up); return [p[0], -p[1]]; };
          const b0 = q(NV.root[0] + 0.6, NV.root[1] + 2.6), b1 = q(NV.root[0] + 0.6, NV.root[1] - 2.4), back = [NV.cupBack + (1 - k) * 6, -0.4];
          o.cups.setAttribute("d", `M${P(b0)} L${P([back[0], back[1] - 2.6])} Q${P([back[0] - 1.6, back[1]])} ${P([back[0], back[1] + 2.4])} L${P(b1)} Z`);
        } else clear(o.cups);
        o.parts.forEach((pp, i) => {
          const q = parts[i]; if (!q) { Object.values(pp).forEach(clear); return; }
          const C = cyl(pj, q.A, q.B, q.r, vdir);
          pp.far.setAttribute("d", C.far); pp.hull.setAttribute("d", C.hull); pp.sides.setAttribute("d", C.sides); pp.near.setAttribute("d", C.near);
          const lensOut = q.tube && C.nearIsTip; // the objective lens faces the viewer
          pp.near.setAttribute("fill", lensOut ? "#16281d" : c);
          if (lensOut && C.mr > 0.5) {
            const lc = C.B2; pp.lens.setAttribute("d", ellR(lc, q.r * 0.68, C.mr * 0.68, C.ang));
            const gr = q.r * 0.48, a0 = -2.4, a1 = -1.2; // a short bright arc in the lens (upper left)
            pp.glint.setAttribute("d", `M${P(add(lc, [gr * Math.cos(a0), (C.mr / q.r) * gr * Math.sin(a0)]))} Q${P(add(lc, [gr * 1.1 * Math.cos((a0 + a1) / 2), (C.mr / q.r) * gr * 1.1 * Math.sin((a0 + a1) / 2)]))} ${P(add(lc, [gr * Math.cos(a1), (C.mr / q.r) * gr * Math.sin(a1)]))}`);
          } else if (q.tube && !C.nearIsTip && C.mr > 0.5) { // the eyepiece faces the viewer: a dark rubber ring
            pp.lens.setAttribute("d", ellR(C.A2, q.r * 0.62, C.mr * 0.62, C.ang)); pp.lens.setAttribute("fill", "#0b0b0c"); clear(pp.glint);
          } else if (q.tube && lensOut) { // edge-on (side view, down): the lens is a green line at the tip
            pp.lens.setAttribute("d", ""); pp.glint.setAttribute("d", `M${P(add(C.B2, mul(C.n, q.r * 0.75)))} L${P(sub(C.B2, mul(C.n, q.r * 0.75)))}`); pp.glint.setAttribute("stroke-width", 0.9);
          } else { clear(pp.lens); clear(pp.glint); }
          if (lensOut) { pp.lens.setAttribute("fill", "#123222"); pp.glint.setAttribute("stroke-width", lensOut && C.mr > 0.5 ? 0.6 : 0.9); }
          pp.hl.setAttribute("d", q.tube && Math.abs(C.cos) < 0.9 ? `M${P(lerpP(add(C.A2, mul(C.n, q.r * 0.5)), add(C.B2, mul(C.n, q.r * 0.5)), 0.2))} L${P(lerpP(add(C.A2, mul(C.n, q.r * 0.5)), add(C.B2, mul(C.n, q.r * 0.5)), 0.75))}` : "");
        });
        // depth order: the part nearer the viewer is drawn later (front view: tubes by their mean forward depth)
        if (view === "front") {
          const dep = parts.map((q) => (q.A[0] + q.B[0]) / 2), order = [0, 1, 2].filter((i) => parts[i]).sort((a, b) => dep[a] - dep[b]);
          order.forEach((i) => { const pp = o.parts[i]; [pp.far, pp.hull, pp.sides, pp.near, pp.lens, pp.glint, pp.hl].forEach((e) => G.appendChild(e)); });
        }
      });
    };
    HEADWEAR.combat_helmet.init = (F, w) => { if (w.nvg) nvgInit(F, w); };
    E32.NVG = NV;

    // ---- HEADWEAR balaclava: { type: "balaclava", color? (#1c1d20), mouth?: true (a mouth hole) } — a black knit hood over the whole
    // head and down the neck, one eye-slot band across the eyes: the dot eyes and the skin colour (white, or the dead's grey-green)
    // show through the slot. List it FIRST under a helmet / cap. One solid colour, a soft back seam only.
    {
      const R = 10.7, cx = (y) => Math.sqrt(R * R - y * y), sT = -3.5, sB = 2.1;
      const side = `M${n2(cx(sB))},${sB} A${R},${R} 0 0,1 6.62,8.41 L4.2,13.4 L-3.4,13.4 L-5.4,${n2(cx(5.4) * 0 + Math.sqrt(R * R - 5.4 * 5.4))} A${R},${R} 0 1,1 ${n2(cx(sT))},${sT} L-1.6,${sT} C-3.6,${sT} -3.6,${sB} -1.6,${sB} Z`;
      const ring = `M-5.6,${n2(Math.sqrt(R * R - 5.6 * 5.6))} A${R},${R} 0 1,1 5.6,${n2(Math.sqrt(R * R - 5.6 * 5.6))} L4.3,13.4 L-4.3,13.4 Z`;
      const slotF = `M-5.6,${sT} L5.6,${sT} C8.2,${sT} 8.2,${sB} 5.6,${sB} L-5.6,${sB} C-8.2,${sB} -8.2,${sT} -5.6,${sT} Z`;
      HEADWEAR.balaclava = {
        fill: "#1c1d20", strokeW: 1.2,
        side, front: ring + " " + slotF, back: ring,
        lines: { side: "M-9.4,-5.4 C-6,-9.6 -1,-10.8 3.4,-10.2", front: "M-6.6,-7.4 C-3.2,-9.4 3.2,-9.4 6.6,-7.4", back: "M0,-10.4 C0.4,-4 0.4,4 0,12.6" },
        lineColor: "#4a4e56", lineW: 0.6, lineOpacity: 0.9,
        opts: { mouth: { side: side + " " + ell(4.6, 5.6, 2.1, 1.5), front: ring + " " + slotF + " " + ell(0, 5.6, 2.4, 1.6) } },
      };
    }

    // ---- FACEWEAR eyepatch: { type: "eyepatch", side?: "left" | "right" (the character's own eye, default "left"), color? (#141416) }
    // A black oval patch over one eye + a thin strap round the head (front: diagonally over the brow to the far temple; side: across
    // the temple to the back of the head; back: across the back of the head). Mirrors correctly when the figure faces left.
    FACEWEAR.eyepatch = {
      fill: "#141416", strokeW: 0.7, side: "", front: "", back: "",
      init: (p, w, F) => hook(F, (view, J, st, f) => {
        const left = (w.side || "left") !== "right";
        if (view === "back") { p.setAttribute("d", band([-10.2, -4.8], [10.2, -2.4], 0.9)); return; }
        if (view === "front") {
          const ex = (left ? 3.2 : -3.2) * f, sg = Math.sign(ex);
          p.setAttribute("d", ellR([ex, -0.5], 2.75, 2.35, -0.12 * sg) + " " + band([ex - sg * 1.2, -2.3], [-sg * 9.9, -6.4], 0.8) + " " + band([ex + sg * 2.5, -1], [sg * 10.2, -2.2], 0.8));
          return;
        }
        const near = (left && f === 1) || (!left && f === -1);
        if (near) p.setAttribute("d", ellR([1.2, -0.5], 2.5, 2.45, 0.1) + " " + band([0, -1.6], [-10.2, -4.4], 0.85) + " " + band([2.4, -2.4], [9.6, -4.8], 0.8));
        else p.setAttribute("d", ellR([6.4, -0.5], 1.9, 2.4, 0.08) + " " + band([7.6, -2.4], [-10.2, -5.2], 0.85));
      }),
    };

    // ---- BODY combat_shirt: { type: "combat_shirt", color? (charcoal #3a3d42; sand #c2a878, olive #5b6136) } — the main garment: a
    // fitted long-sleeved shirt in one solid colour (slimmer than `jacket`, tucked in at the belt, sleeves to the wrist, a small stand
    // collar). No pockets, zips, badges. Under a chest_rig the rig redraws the near sleeve over itself.
    BODY.combat_shirt = {
      make: (F, a, g) => {
        const fill = a.color || "#3a3d42";
        const sl = () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 5.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: fill, "stroke-width": 3.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
        const back = sl(), torso = el("path", { fill, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), front = sl();
        const collar = el("path", { fill, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
        const crease = el("path", { fill: "none", stroke: shadeOf(fill, 0.72), "stroke-width": 0.6, "stroke-linecap": "round" }, g);
        return { sleeves: [back, front], torso, collar, crease };
      },
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const w1 = side ? 4 : 6.5, w2 = side ? 3.6 : 5.5;
        const top = add(J.sh, mul(u, 1.5)), bot = add(J.hip, mul(u, 0.6));
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
        o.torso.setAttribute("d", `M${P(tl)} Q${P(add(top, mul(u, 1.3)))} ${P(tr)} L${P(br)} Q${P(add(bot, mul(u, -0.5)))} ${P(bl)} Z`);
        [0, 1].forEach((i) => {
          const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.78));
          const d = `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.9))}`;
          o.sleeves[i].ink.setAttribute("d", d); o.sleeves[i].col.setAttribute("d", d);
        });
        const n = J.neck;
        if (back) o.collar.setAttribute("d", `M${P(add(add(n, mul(perp, -3)), mul(u, -1.4)))} L${P(add(add(n, mul(perp, 3)), mul(u, -1.4)))} L${P(add(add(n, mul(perp, 2.8)), mul(u, 0.6)))} L${P(add(add(n, mul(perp, -2.8)), mul(u, 0.6)))} Z`);
        else if (side) o.collar.setAttribute("d", `M${P(add(add(n, mul(perp, -1.4)), mul(u, -1.8)))} L${P(add(add(n, mul(perp, 2.6)), mul(u, -2.2)))} L${P(add(add(n, mul(perp, 2.3)), mul(u, 0.2)))} L${P(add(add(n, mul(perp, -1.6)), mul(u, 0.6)))} Z`);
        else o.collar.setAttribute("d", `M${P(add(add(n, mul(perp, -3.2)), mul(u, -1.6)))} L${P(add(add(n, mul(perp, -0.5)), mul(u, -3.4)))} L${P(add(add(n, mul(perp, 0.5)), mul(u, -3.4)))} L${P(add(add(n, mul(perp, 3.2)), mul(u, -1.6)))} L${P(add(add(n, mul(perp, 2.8)), mul(u, 0.6)))} L${P(add(add(n, mul(perp, -2.8)), mul(u, 0.6)))} Z`);
        o.crease.setAttribute("d", side ? `M${P(add(add(bot, mul(perp, -2.4)), mul(u, 3.2)))} L${P(add(add(bot, mul(perp, 2.2)), mul(u, 3.6)))}` : "");
      },
    };

    // ---- BODY chest_rig: { type: "chest_rig", color? (tan #b59a6a), mags?: 0–4 (a row of plain magazine blocks across the front),
    // magColor? (#2a2c2f), grenades?: 0–2 (small green grenades low on the right of the rig), nadeColor? (#55703a) } — a solid tan
    // vest panel over the chest and belly with shoulder straps (back view: the H-harness), ONE colour, no pouches / pockets / text.
    // The count is story state: steps `mags: n` / `grenades: n` (stage step state) take one off — it slides up out of the rig.
    // The near arm (side view; both arms front / back) is redrawn over the rig, in its sleeve colour when the figure wears a
    // combat_shirt / jacket.
    const SLEEVED = { combat_shirt: [5.6, 3.6, 0.9], jacket: [6.2, 4, 0.78], padded_jacket: [6.2, 4, 0.78], fencing_jacket: [6.2, 4, 0.78] };
    BODY.chest_rig = {
      make: (F, a, g) => {
        const K = k32(F); K.base.mags = a.mags ?? 0; K.base.grenades = a.grenades ?? 0;
        const c = a.color || "#b59a6a", dk = shadeOf(c, 0.74), mc = a.magColor || "#2a2c2f", gc = a.nadeColor || "#55703a";
        const sv = (F.spec.body || []).find((b) => SLEEVED[b.type]), lw = F.spec.line || 2.6;
        const arm = () => sv ? { ink: el("path", { fill: "none", stroke: INK, "stroke-width": SLEEVED[sv.type][0], "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: sv.color || (sv.type === "combat_shirt" ? "#3a3d42" : "#c49a5c"), "stroke-width": SLEEVED[sv.type][1], "stroke-linecap": "round", "stroke-linejoin": "round" }, g), k: SLEEVED[sv.type][2] }
          : { ink: el("path", { fill: "none", stroke: INK, "stroke-width": lw, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: null, k: 1 };
        const o = {
          strapB: el("path", { fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g),
          panel: el("path", { fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g),
          seam: el("path", { fill: "none", stroke: dk, "stroke-width": 0.7, "stroke-linecap": "round" }, g),
          mags: [0, 1, 2, 3, 4].map(() => el("path", { fill: mc, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g)),
          nades: [0, 1, 2].map(() => ({ b: el("path", { fill: gc, stroke: INK, "stroke-width": 0.65 }, g), l: el("path", { fill: "none", stroke: "#8c9399", "stroke-width": 0.55, "stroke-linecap": "round" }, g) })),
          strapF: el("path", { fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g),
          arms: [arm(), arm()],
        };
        return o;
      },
      draw: (o, J, a, st, F) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const at = (b, x, y) => add(add(b, mul(perp, x)), mul(u, y));
        const top = at(J.sh, 0, side ? -0.4 : -1.4), bot = at(J.hip, 0, side ? 8 : 6.6);
        const K = F && F.k32, mags = Math.max(0, Math.min(4, Math.round(K ? kv(F, "mags") : a.mags || 0))), nades = Math.max(0, Math.min(2, Math.round(K ? kv(F, "grenades") : a.grenades || 0)));
        const outM = K && K.magOut >= 0 && K.t != null ? clamp01((K.t - K.magT) / 0.22) : 1, outG = K && K.grOut >= 0 && K.t != null ? clamp01((K.t - K.grT) / 0.22) : 1;
        const poly = (pts) => "M" + pts.map(P).join(" L") + " Z";
        o.mags.forEach((e) => { e.setAttribute("d", ""); e.removeAttribute("opacity"); });
        o.nades.forEach((x) => { x.b.setAttribute("d", ""); x.l.setAttribute("d", ""); x.b.removeAttribute("opacity"); x.l.removeAttribute("opacity"); });
        const fade = (e, k) => { if (k > 0) e.setAttribute("opacity", n2(1 - k)); };
        if (side) {
          // a thick front panel standing out from the chest (tan shows in front of the near arm), wrapped round to a thin back strap;
          // a shoulder strap over the top
          o.panel.setAttribute("d", poly([at(top, -4.4, -0.4), at(top, 3.6, 0.6), at(top, 7.4, -1), at(bot, 6.8, 0), at(bot, 5.4, -1.8), at(bot, -4.1, -1.4), at(bot, -4.1, 1.4), at(top, -4.4, -6.4)]));
          o.strapB.setAttribute("d", "");
          o.strapF.setAttribute("d", poly([at(J.sh, -3.6, 0.9), at(J.sh, 1.8, 1.6), at(top, 4.4, 0.4), at(top, 2, -0.2), at(J.sh, -0.4, -0.6), at(J.sh, -4.1, -2.6)]));
          o.seam.setAttribute("d", `M${P(at(bot, -3.8, 0.6))} L${P(at(bot, 5.2, 0.8))} M${P(at(top, -3.6, -5.8))} L${P(at(bot, -3.6, 1.4))}`);
          // magazines across the belly front, seen end-on: one block standing proud of the panel (a second behind it at ≥ 3)
          const blk = (i, k, behind) => { const x0 = 6.4 - (behind ? 1.4 : 0), y1 = -5.6 - (behind ? 0.6 : 0), dy = k * 6; o.mags[i].setAttribute("d", poly([at(top, x0, y1 + dy), at(top, x0 + 2.8, y1 + 0.2 + dy), at(top, x0 + 2.8, y1 - 6.6 + dy), at(top, x0, y1 - 6.8 + dy)])); fade(o.mags[i], k); };
          if (mags >= 3) blk(1, 0, true);
          if (mags >= 1) blk(0, 0, false);
          if (outM < 1) blk(2, outM, mags >= 1);
          const nb = (i, k) => { const cc = at(bot, 7.2 - i * 1.4, 3 + i * 0.8 + k * 5); o.nades[i].b.setAttribute("d", ell(cc[0], cc[1], 1.6, 1.85)); o.nades[i].l.setAttribute("d", `M${P(add(cc, [0.3, -1.9]))} L${P(add(cc, [1.4, 0.6]))}`); fade(o.nades[i].b, k); fade(o.nades[i].l, k); };
          if (nades >= 2) nb(1, 0);
          if (nades >= 1) nb(0, 0);
          if (outG < 1) nb(2, outG);
        } else {
          const w = back ? 5 : 4.9, tY = back ? -0.6 : 0; // between the sleeves (front / back the arms hang over the torso edges)
          o.panel.setAttribute("d", `M${P(at(top, -w, tY))} Q${P(at(top, 0, tY + 1))} ${P(at(top, w, tY))} L${P(at(bot, w - 0.8, 0))} Q${P(at(bot, 0, -0.9))} ${P(at(bot, -w + 0.8, 0))} Z`);
          o.strapB.setAttribute("d", "");
          o.strapF.setAttribute("d", [-1, 1].map((sg) => poly([at(J.sh, sg * 2.6, 1.8), at(J.sh, sg * 5.6, 1.4), at(top, sg * (w + 0.2), tY - 0.4), at(top, sg * (w - 2.6), tY - 0.2)])).join(" "));
          if (back) o.seam.setAttribute("d", [-1, 1].map((sg) => `M${P(at(top, sg * 2.6, tY - 0.6))} L${P(at(bot, sg * 2.6, 0.6))}`).join(" ") + ` M${P(at(bot, -w + 1, 3))} L${P(at(bot, w - 1, 3))}`);
          else {
            o.seam.setAttribute("d", `M${P(at(top, -w + 1, -7))} L${P(at(top, w - 1, -7))}`);
            // magazines: n plain blocks in a row across the belly, standing a little proud of the panel
            const bw = 1.8, gap = 0.5, nn = outM < 1 ? mags + 1 : mags, tot = nn * bw + (nn - 1) * gap;
            const blk = (i, k) => { const x0 = -tot / 2 + i * (bw + gap), yb = -14.4 + k * 6; o.mags[i].setAttribute("d", poly([at(top, x0, yb), at(top, x0 + bw, yb), at(top, x0 + bw, yb + 6.6), at(top, x0, yb + 6.6)])); fade(o.mags[i], k); };
            for (let i = 0; i < mags; i++) blk(i, 0);
            if (outM < 1) blk(mags, outM);
            const nb = (i, k) => { const cc = at(top, (i ? -1 : 1) * (w - 1.9), -3.4 + k * 5); /* high on the chest, one each side */ o.nades[i].b.setAttribute("d", ell(cc[0], cc[1], 1.6, 1.8)); o.nades[i].l.setAttribute("d", `M${P(add(cc, [0.8, -1.9]))} L${P(add(cc, [1.6, 0.8]))}`); fade(o.nades[i].b, k); fade(o.nades[i].l, k); };
            for (let i = 0; i < nades; i++) nb(i, 0);
            if (outG < 1) nb(nades, outG);
          }
        }
        // arms over the rig: side view the near arm; front view only an arm that comes across the chest (a hanging arm stays beside
        // the rig, which then shows its full width); back view none
        const yTop = Math.min(top[1], bot[1]) - 2, yBot = Math.max(top[1], bot[1]) + 2;
        o.arms.forEach((A, i) => {
          const across = J.view === "front" && Math.abs(J.hand[i][0] - J.hip[0]) < 4.6 && J.hand[i][1] > yTop && J.hand[i][1] < yBot;
          const on = side ? i === 1 : across, d = on ? `M${P(side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * 5)))} L${P(J.elbow[i])} L${P(A.k < 1 ? lerpP(J.elbow[i], J.hand[i], A.k) : J.hand[i])}` : "";
          A.ink.setAttribute("d", d); if (A.col) A.col.setAttribute("d", d);
        });
      },
    };

    // ---- BODY key_card: { type: "key_card", color? (bright orange #f07d1a), cord? (black #18191b) } — a bright orange key card on a
    // black lanyard hanging on the chest (over a chest rig when listed after it), swinging with the walk (motion 3); hidden while a
    // key_card prop is in either hand. Back view: the cord round the back of the neck.
    BODY.key_card = {
      over: true,
      make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.cord || "#18191b", "stroke-width": 0.9, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), card: el("path", { fill: a.color || "#f07d1a", stroke: INK, "stroke-width": 0.75, "stroke-linejoin": "round" }, g), clip: el("path", { fill: "#2a2c2f", stroke: INK, "stroke-width": 0.45 }, g) }),
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "key_card") || (F.prop2 && F.prop2.type === "key_card"));
        const n = J.neck, u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        if (J.view === "back" || held) { o.cord.setAttribute("d", held && J.view !== "back" ? "" : `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.card.setAttribute("d", ""); o.clip.setAttribute("d", ""); return; }
        const tip = add(add(J.sh, mul(u, -9.6)), mul(perp, side ? 6 : 0.4));
        let ang = 0;
        if (st && st.sec) ang = Math.max(-26, Math.min(26, side ? 0.9 * ((st.sec.s || 0) + 1.2 * (st.sec.b || 0)) : 0.6 * (st.sec.w || 0)));
        const r = ang * D2R, R = (q) => add(tip, [q[0] * Math.cos(r) - q[1] * Math.sin(r), q[0] * Math.sin(r) + q[1] * Math.cos(r)]);
        const pts = side ? [[-0.9, 1], [0.9, 1], [0.9, 6.6], [-0.9, 6.6]] : [[-2.2, 1], [2.2, 1], [2.2, 7], [-2.2, 7]];
        o.cord.setAttribute("d", `M${P(add(n, mul(perp, side ? -1.6 : -3.6)))} L${P(tip)} L${P(add(n, mul(perp, side ? 2.8 : 3.6)))}`);
        o.card.setAttribute("d", "M" + pts.map((q) => P(R(q))).join(" L") + " Z");
        o.clip.setAttribute("d", "M" + [[-0.7, -0.2], [0.7, -0.2], [0.7, 1.6], [-0.7, 1.6]].map((q) => P(R(q))).join(" L") + " Z");
      },
    };

    // ---- BODY wristwatch: { type: "wristwatch", hand?: 0 (the lead hand), color? (#1d1f22), screen? (lit colour #59e0d0), on?: true }
    // A black smartwatch on the wrist: a strap round the forearm and a small square face, lit when `on` (or step `watch: true`: a
    // bright flash, then a steady glow with a soft halo; step `watch: false` = dark).
    BODY.wristwatch = {
      over: true,
      make: (F, a, g) => { k32(F).base.watch = !!a.on; return { halo: el("circle", { r: 3.2, fill: a.screen || "#59e0d0", opacity: 0 }, g), strap: el("path", { fill: "none", stroke: a.color || "#1d1f22", "stroke-width": 1.6, "stroke-linecap": "butt" }, g), face: el("path", { fill: a.color || "#1d1f22", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g), scr: el("path", { fill: "#22303a", stroke: "none" }, g) }; },
      draw: (o, J, a, st, F) => {
        const i = a.hand ?? 0, e = J.elbow[i], h = J.hand[i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l), n = [-d[1], d[0]];
        const c = add(e, mul(v, 0.8)), on = F && F.k32 ? !!kv(F, "watch") : !!a.on;
        o.strap.setAttribute("d", `M${P(add(c, mul(n, -1.5)))} L${P(add(c, mul(n, 1.5)))}`);
        const q = (x, y) => add(add(c, mul(d, x)), mul(n, y)), sq = (s) => `M${P(q(-s, -s))} L${P(q(s, -s))} L${P(q(s, s))} L${P(q(-s, s))} Z`;
        o.face.setAttribute("d", sq(1.35)); o.scr.setAttribute("d", sq(0.85));
        const K = F && F.k32, since = K && K.t != null && K.watchT > -90 ? K.t - K.watchT : 9, flash = on && since < 0.35 ? 1 - since / 0.35 : 0;
        o.scr.setAttribute("fill", on ? (flash > 0.4 ? "#e8fffb" : a.screen || "#59e0d0") : "#22303a");
        o.halo.setAttribute("cx", n2(c[0])); o.halo.setAttribute("cy", n2(c[1])); o.halo.setAttribute("r", n2(2.6 + 3 * flash)); o.halo.setAttribute("opacity", on ? n2(0.28 + 0.4 * flash) : 0);
      },
    };

    // ---- PROPS ---------------------------------------------------------------------------------------------------------------
    // revolver (Voss): a silver long-barrelled revolver. IN HAND use it as a pistol: prop { type: "pistol", kind: "revolver" } — the
    // one-hand pistol family everywhere (pistol poses, gunfire kind `pistol`, holster, the fight matrix) with the revolver's own
    // muzzle (GUN["pistol:revolver"]). `PROPS.revolver` draws the same gun for a free stage prop: { prop: "revolver", lying?: true
    // (flat on its side on the ground, origin = the middle of its lower edge) }. { color? (#c9ced3 steel), grip? (#3b2a1e) }
    const revolverShape = (g, o) => {
      const c = (o && o.color) || "#c9ced3", gr = (o && o.grip) || "#3b2a1e", dk = shadeOf(c, 0.62);
      gp(g, "M-1.6,-2.2 L2.4,-2.2 L1.4,3.6 C1.2,4.6 -2.6,4.4 -3,3.4 Z", gr); // grip (curved butt)
      gp(g, "M-2.2,-1.6 L-0.6,1.8", "none", 0.45, { stroke: shadeOf(gr, 1.6) });
      gp(g, "M-2.6,-5.6 L0.6,-6 L3,-5.8 L3,-2 L-1.8,-2 Z", c); // frame + hammer seat
      gp(g, "M-2.4,-5.8 L-3.8,-7.6 L-2.8,-8 L-1.2,-6", dk, 0.6); // hammer spur
      gp(g, "M2.8,-6.4 L7.6,-6.4 C8.4,-6.4 8.4,-1.8 7.6,-1.8 L2.8,-1.8 C2,-1.8 2,-6.4 2.8,-6.4 Z", c); // cylinder
      gp(g, "M3.6,-4.9 L7,-4.9 M3.6,-3.3 L7,-3.3", "none", 0.5, { stroke: dk }); // cylinder flutes
      gp(g, "M7.6,-5.4 L15.2,-5.2 L15.2,-3.2 L7.6,-3 Z", c); // long barrel
      gp(g, "M7.6,-3 L12.6,-3.1 L12.4,-2.2 L7.6,-2 Z", dk, 0.5); // ejector rod housing
      gp(g, "M14.2,-5.2 L14.6,-6.3 L15.1,-6.3 L15.1,-5.2", "none", 0.6); // front sight
      gp(g, "M1.4,-2 C1.4,0.6 3.6,0.6 4.2,-1.6", "none", 0.7); // trigger guard
      el("path", { d: "M3.4,-5.9 L14.6,-5.7", stroke: "#f4f6f8", "stroke-width": 0.55, "stroke-linecap": "round", opacity: 0.85 }, g); // polished shine
    };
    PROPS.revolver = (g, o) => {
      if (o && o.lying) { el("ellipse", { cx: 5, cy: -0.3, rx: 10, ry: 1.2, fill: "#000", opacity: 0.18 }, g); revolverShape(el("g", { transform: "translate(-1,-4.6)" }, g), o); return; }
      revolverShape(g, o); g.__place = gunPlace(g);
    };
    GUN["pistol:revolver"] = { muzzle: [15.2, -4.2], eject: [5, -6.6], kind: "pistol" };
    { const p0 = PROPS.pistol; PROPS.pistol = (g, o) => (o && o.kind === "revolver" ? PROPS.revolver(g, o) : p0(g, o)); }
    // suppressor / scope on the carbine (and a suppressed pistol): { type: "carbine", suppressor?: true (a long black can on the muzzle,
    // +11 units: the muzzle point moves with it — give gunfire kind "silenced"), scope?: true (a small scope instead of the red dot) }
    GUN.carbine.sup = 11; GUN.pistol.sup = 7.4;
    {
      const c0 = PROPS.carbine;
      PROPS.carbine = (g, o) => {
        c0(g, o);
        if (o && o.scope) { // a small low-power scope on the rail (covers the red dot)
          const d = "#17191b";
          gp(g, "M0.6,-8.9 L8.2,-8.9 L8.2,-5.6 L0.6,-5.6 Z", (o && o.color) || "#2b2e31", 0.5, { stroke: "none" }); // hide the red dot
          gp(g, "M-0.8,-9.4 L0.8,-10.6 L8.4,-10.6 L10.2,-9.6 L10.2,-8.2 L-0.8,-8.2 Z", d, 0.7);
          gp(g, "M2.2,-8.2 L2.2,-5.6 M7.2,-8.2 L7.2,-5.6", "none", 1, { stroke: d });
          el("path", { d: "M9.6,-10.2 L10,-8.6", stroke: "#8fb6d6", "stroke-width": 0.7 }, g);
        }
        if (o && o.suppressor) {
          gp(g, "M29.2,-5 L41,-5 C41.6,-5 41.6,-1.6 41,-1.6 L29.2,-1.6 Z", "#141516", 0.8);
          gp(g, "M30.2,-4.2 L40.2,-4.2", "none", 0.45, { stroke: "#4a4f55" });
        }
      };
    }
    {
      const p1 = PROPS.pistol;
      PROPS.pistol = (g, o) => { p1(g, o); if (o && o.suppressor && o.kind !== "revolver") { gp(g, "M9.6,-5.4 L17.2,-5.4 C17.7,-5.4 17.7,-2.4 17.2,-2.4 L9.6,-2.4 Z", "#141516", 0.7); } };
    }

    // hard_drive (the drive): a matte-black slab the size of a deck of cards, held upright on the hand (`hold_chest` clutches it to the
    // chest). { color? (#1a1b1d), led?: true (a tiny white status light), lying?: true (flat on a surface, origin = its lower middle) }
    PROPS.hard_drive = (g, o) => {
      const c = (o && o.color) || "#1a1b1d";
      if (o && o.lying) { el("ellipse", { cx: 0, cy: -0.2, rx: 4.6, ry: 0.8, fill: "#000", opacity: 0.18 }, g); el("path", { d: rrect(-3.6, -1.6, 3.6, 0, 0.4), fill: c, stroke: INK, "stroke-width": 0.7 }, g); el("path", { d: "M-3,-1.2 L3,-1.2", stroke: "#3c3f44", "stroke-width": 0.4 }, g); return; }
      el("path", { d: rrect(-2.3, -6.9, 2.3, -0.3, 0.55), fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.2,-0.3 L1.2,-0.3 L1.2,0.5 L-1.2,0.5 Z", fill: "#55595f", stroke: INK, "stroke-width": 0.4 }, g); // the connector end
      el("path", { d: "M-1.7,-6.2 L1.7,-6.2", stroke: "#3c3f44", "stroke-width": 0.45, "stroke-linecap": "round" }, g); // a matte edge sheen
      if (o && o.led) el("circle", { cx: 1.3, cy: -1.3, r: 0.35, fill: "#f2f7ff" }, g);
    };
    PROP_UPRIGHT.add("hard_drive");

    // grenade: a small green round grenade with a grey fuse head, the spoon lever down its side and the pin ring.
    // { color? (#55703a), pin?: false (ring pulled: no ring), lever?: false (the spoon flew off), centered?: true (origin = the ball
    // centre: a free `prop` object rolling / flying — spin turns it about its middle; r ≈ 2.8 units, so its centre sits 2.8 × scale above
    // the floor) }. In hand: upright in the fist (PROP_UPRIGHT). Thrown / rolled = a stage `prop` object { prop: "grenade", centered: true,
    // pin: false, lever: false, go: { to, at, dur, arc, spin } } starting at the throwing hand (H2.E032A.GRENADE_HAND gives it per pose).
    PROPS.grenade = (g, o) => {
      const c = (o && o.color) || "#55703a", G = el("g", { transform: (o && o.centered ? "translate(0,2.2) " : "") + "scale(1.3)" }, g); // drawn 1.3× life size so it reads in a fist
      el("path", { d: ell(0, -1.7, 2.15, 2.35), fill: c, stroke: INK, "stroke-width": 0.75 }, G);
      el("path", { d: "M-1.2,-3.2 C-0.6,-3.7 0.4,-3.7 0.9,-3.3", fill: "none", stroke: shadeOf(c, 1.5), "stroke-width": 0.5, "stroke-linecap": "round" }, G); // sheen
      el("path", { d: "M-1,-4 L1,-4 L1.1,-5.4 L-1.1,-5.4 Z", fill: "#8c9399", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, G); // fuse head
      if (!(o && o.lever === false)) el("path", { d: "M1,-5.2 L2.3,-5 C2.9,-3.6 2.8,-1.4 2.3,0", fill: "none", stroke: "#8c9399", "stroke-width": 0.75, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); // spoon
      if (!(o && o.pin === false)) el("circle", { cx: -2, cy: -5.2, r: 1.05, fill: "none", stroke: "#b7bcc2", "stroke-width": 0.5 }, G); // pin ring
    };
    PROP_UPRIGHT.add("grenade");

    // key_card (prop): the bright orange key card held up by its edge, its black lanyard loop hanging under the hand. { color?
    // (#f07d1a), cord? (#18191b), lanyard?: false }
    PROPS.key_card = (g, o) => {
      if (!(o && o.lanyard === false)) el("path", { d: "M-0.6,-6.4 C-3.4,-2 -2.6,6 0.4,8.8 C2.6,6.4 2.4,-1 0.6,-6.4", fill: "none", stroke: (o && o.cord) || "#18191b", "stroke-width": 0.8, "stroke-linecap": "round" }, g);
      el("path", { d: rrect(-2.3, -7.2, 2.3, -0.6, 0.45), fill: (o && o.color) || "#f07d1a", stroke: INK, "stroke-width": 0.75 }, g);
      el("path", { d: "M-0.8,-6.6 L0.8,-6.6", stroke: INK, "stroke-width": 0.7, "stroke-linecap": "round" }, g); // the slot for the clip
    };
    PROP_UPRIGHT.add("key_card");

    // ---- POSES (side view facing right unless named _front; hand 0 = the lead hand, hand 1 = the rear / prop hand) -------------
    const Q = H2_E029CQB && H2_E029CQB.cqbPose;
    const STN = [{ ik: [10, 0] }, { ik: [-10, 0] }], EASY = [{ a: 6, k: 2 }, { a: -5, k: 1 }]; // STN: give the pose bob ≥ 2 (the feet reach the floor)
    // the rope line of the fast-rope poses, figure units (x in front of the face; the rope runs straight down through it)
    E32.ROPE_X = 4.2;
    E32.WOUND_DX = 39; // wound_press: the presser's feet this many units in front of the sitter's (wound_held) feet
    Object.assign(POSE, {
      // FAST ROPE (sliding down a hanging rope from a hovering helicopter, no harness): both hands above the head ON the rope (x =
      // ROPE_X), body hanging a little back, knees bent and the feet clamping the rope below (one boot under it, the other over).
      // `air`: no ground shadow. Move with go: { to, gait: "slide", dur, ease: "in" } (or key y); land on `land`.
      fast_rope: () => ({ lean: -7, ht: -6, air: true, legs: [{ ik: [E32.ROPE_X + 1.4, -9.5], bend: "fwd" }, { ik: [E32.ROPE_X - 0.6, -5.6], bend: "fwd" }], arms: [{ ik: [E32.ROPE_X, -101.5], elbow: "fwd" }, { ik: [E32.ROPE_X, -92.5], elbow: "back" }] }),
      fast_rope_front: () => ({ view: "front", ht: -4, air: true, legs: [{ ik: [-1.6, -6.4] }, { ik: [1.2, -9.4] }], arms: [{ ik: [-0.9, -101] }, { ik: [0.9, -92.6] }] }),
      fast_rope_back: () => ({ view: "back", ht: -4, air: true, legs: [{ ik: [-1.6, -6.4] }, { ik: [1.2, -9.4] }], arms: [{ ik: [-0.9, -101] }, { ik: [0.9, -92.6] }] }),
      // the braking squeeze at the bottom of the rope: knees pulled up, the lower hand tight at the chest
      fast_rope_brake: () => ({ lean: -12, ht: -2, air: true, legs: [{ ik: [E32.ROPE_X + 3.6, -17], bend: "fwd" }, { ik: [E32.ROPE_X + 1, -12.4], bend: "fwd" }], arms: [{ ik: [E32.ROPE_X, -99], elbow: "fwd" }, { ik: [E32.ROPE_X, -83], elbow: "back" }] }),
      // BREACHING CHARGE: the palm slapped flat on a door at chest height (hand 1; the door ≈ 25 units ahead of the feet) and the wind-up
      // with the charge at the chest. Prop { type: "charge", rot: 90 } stands the block flat against the door.
      charge_slap_wind: () => ({ lean: 2, bob: 2, ht: 4, legs: STN, arms: [{ a: 30, e: 50 }, { ik: [9, -64], elbow: "down" }] }),
      charge_slap: () => ({ lean: 12, bob: 4, ht: 6, legs: [{ ik: [14, 0] }, { ik: [-11, 0] }], arms: [{ a: 22, e: 46 }, { ik: [24.5, -66], elbow: "down" }] }),
      // GRENADES: the pin pulled at the chest (grenade in hand 1, hand 0 drawing the ring away), an overhand throw (wind → release),
      // an underhand floor roll from a crouch (wind → release along the floor).
      grenade_pin: () => ({ lean: 4, bob: 2, ht: 10, legs: STN, arms: [{ ik: [17, -70], elbow: "down" }, { ik: [10.5, -64], elbow: "down" }] }),
      grenade_throw_wind: () => ({ lean: -12, ht: -4, legs: [{ a: 22, k: 6 }, { a: -16, k: 8 }], arms: [{ a: 84, e: 6 }, { a: -142, e: 56 }] }),
      grenade_throw: () => ({ lean: 22, ht: 4, legs: [{ a: 24, k: 12 }, { a: -26, k: 2 }], arms: [{ a: -26, e: 12 }, { a: 112, e: -8 }] }),
      grenade_roll_wind: () => ({ lean: 32, bob: 18, ht: 2, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ a: 50, e: 20 }, { a: -46, e: 6 }] }),
      grenade_roll: () => ({ lean: 64, bob: 24, ht: -14, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ a: -20, e: 24 }, { ik: [30, -8], elbow: "down" }] }),
      // NIGHT GOGGLES: a hand up at the goggle mount on the helmet brow (nvg_flip = hand 1, nvg_flip_l = hand 0, e.g. as an `arm0`
      // layer while hand 1 keeps the carbine). Pair with the step `nvg: "down"|"up"` ~0.1 s after the hand arrives.
      nvg_flip: () => ({ lean: 2, ht: -3, legs: EASY, arms: [{ a: 10, e: 12 }, { ik: [13.2, -91.6], elbow: "down" }] }),
      nvg_flip_l: () => ({ lean: 2, ht: -3, legs: EASY, arms: [{ ik: [13.6, -91], elbow: "down" }, { a: 8, e: 14 }] }),
      // WOUND: kneeling, both hands pressed flat on another's shoulder (arms near straight, leaning in: put the presser's feet 39 × s px in
      // front of the sitter's feet (x) and face it back; H2.E032A.WOUND_DX = 39); the one held: sitting back against a wheel /
      // wall, head back against it, one hand limp on the floor, the other loose on the thigh (give expr "tired" / "eyes_closed").
      wound_press: () => ({ lean: 26, bob: 21, ht: 16, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-16, 0], bend: "down" }], arms: [{ ik: [33.4, -35.2], elbow: "down" }, { ik: [34.8, -37.6], elbow: "down" }] }),
      wound_held: () => ({ lean: -12, bob: 40, ht: -20, legs: [{ ik: [24, -1], bend: "up" }, { ik: [18, -2], bend: "up" }], arms: [{ ik: [-9, -2], elbow: "back" }, { ik: [12, -17], elbow: "down" }] }),
      // the knee-high robot dog carried across the back of the shoulders (stage `robot_dog { carried: "<actor>" }` lies across them):
      // a slight forward lean under the load, both fists at the chest gathering its legs; walk with the `carry_robot_dog` cycle
      carry_robot_dog: () => ({ lean: 12, ht: 6, legs: [{ a: 6, k: 6 }, { a: -5, k: 4 }], arms: [{ ik: [8.4, -73], elbow: "down" }, { ik: [10.4, -68.6], elbow: "down" }] }),
      carry_robot_dog_front: () => ({ view: "front", ht: 4, legs: [{ a: 8, k: 4 }, { a: 8, k: 4 }], arms: [{ ik: [-4.6, -68] }, { ik: [4.6, -68] }] }),
      // flying a drone from a wristwatch: the lead wrist (hand 0, body `wristwatch`) raised in front of the face, the other hand tapping it
      drone_watch: () => ({ lean: 3, ht: 12, legs: EASY, arms: [{ ik: [15.4, -79], elbow: "down" }, { ik: [14.2, -82.4], elbow: "down" }] }),
      // looking through a rifle's scope held up (not firing): the marksman / carbine at the eye, muzzle a touch up, cheek on the stock
      scope_spot: () => ({ lean: 3, ht: 5, legs: [{ a: 12, k: 6 }, { a: -14, k: 3 }], arms: [{ a: 60, e: -10 }, { ik: [9.6, -79.6], elbow: "down" }], aim: -5 }),
    });
    // pistol + knife, crossed wrists (CQB): the pistol in hand 1 straight out at eye height (arg = aim, deg), the knife hand 0 braced
    // under the pistol wrist with its blade forward-down (prop: pistol, prop2: combat_knife). `_low`: both lowered to the belly, ready.
    if (Q) {
      const kp = (p, aim, bend) => { const b = Q(p, [null, { aim, bend }]), J = joints(b), w = lerpP(J.elbow[1], J.hand[1], 0.72), a = aim * D2R; return Q(p, [{ T: [w[0] - 0.4 * Math.sin(a) + 0.6, w[1] + 2.6 * Math.cos(a)], elbow: "down", blade: 18 + aim }, { aim, bend }]); };
      POSE.pistol_knife = (arg) => kp({ lean: 8, bob: 4, ht: 4, legs: [{ ik: [14, 0] }, { ik: [-13, 0] }] }, arg ?? 2, 10);
      POSE.pistol_knife_low = (arg) => kp({ lean: 6, bob: 3, ht: 8, legs: EASY }, arg ?? 36, 18);
    }
    // ---- CYCLES
    // fast_rope: { rate? (≈ 1.6), brake?: 0–1 } — the slide in place: hands flutter up the rope, the feet re-clamp, a little sway (move
    // the actor down with a go / y keys while it plays)
    CYCLE.fast_rope = (ph, o) => {
      const th = ph * 2 * Math.PI, b = (o && o.brake) || 0, s = Math.sin(th), c = Math.cos(th), p = POSE.fast_rope();
      return { ...p, lean: p.lean + 2.4 * s - 5 * b, sway: 1.2 * c, legs: [{ ik: [E32.ROPE_X + 1.4 + 1.2 * b, -9.5 - 1.2 * Math.max(0, s) - 6 * b], bend: "fwd" }, { ik: [E32.ROPE_X - 0.6, -5.6 - 1.2 * Math.max(0, -s) - 5 * b], bend: "fwd" }], arms: [{ ik: [E32.ROPE_X, -101.5 + 1.1 * s], elbow: "fwd" }, { ik: [E32.ROPE_X, -92.5 - 1.1 * s + 6 * b], elbow: "back" }] };
    };
    // carry_robot_dog: a loaded walk (shorter steps, a heavier bob) with the arms held at the chest under the dog
    CYCLE.carry_robot_dog = (ph) => { const w = CYCLE.walk(ph, { swing: 16, knee: 22 }), p = POSE.carry_robot_dog(); return { ...w, lean: 11, bob: w.bob * 1.4, arms: p.arms }; };
    // ---- the throwing hand per grenade pose (figure units, facing right): a thrown / rolled `prop` grenade starts here (× s, mirrored by face)
    E32.GRENADE_HAND = {};
    for (const k of ["grenade_pin", "grenade_throw_wind", "grenade_throw", "grenade_roll_wind", "grenade_roll"]) { const J = joints(POSE[k]()); E32.GRENADE_HAND[k] = J.hand[1].map((v) => +v.toFixed(1)); }
    // ---- HAIR tousled_pixie (women's set v2 — H2-E032 Mara, platinum #e8e4d8): a very short pixie, close at the nape and over the
    // ears, with a longer textured top swept UP and to one side — a little height at the crown, four soft pointed tufts leaning the
    // same way, and a short side-swept bang that ends in a soft point at one temple (never over the eyes). One seamless outline per
    // view (the close cap + the raised top + the bang); the tufts are `curls` pieces rooted inside the top mass, so they swing with
    // the head and the walk (motion 3: `e32swing` makes the stage compute the swing for this style). Different silhouette from
    // pixie (flat cap + fringe), fringe_pixie (long diagonal fringe to the cheek), swept_crop / soft_crop (no raised top).
    {
      // a soft pointed tuft: root (x, y), direction (deg, screen: −90 = straight up), length, base width, bend (+ curls clockwise)
      const tuft = (x, y, deg, len, w, bend) => {
        const a = deg * D2R, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], r = [x, y], tip = add(r, mul(d, len)), m = add(r, mul(d, len * 0.5)), b = (bend || 0) * len * 0.22;
        const b1 = add(r, mul(n, w / 2)), b2 = sub(r, mul(n, w / 2)), c1 = add(add(m, mul(n, w * 0.42 + b)), mul(d, 0.2)), c2 = add(add(m, mul(n, -w * 0.42 + b)), mul(d, 0.2));
        return { d: `M${P(b1)} Q${P(c1)} ${P(tip)} Q${P(c2)} ${P(b2)} Z`, p: r };
      };
      HAIR.tousled_pixie = {
        side: "M-9.4,3.4 C-11.2,-1.8 -10.8,-8.2 -6.8,-11.6 C-4.6,-13.4 -1.4,-14.6 2.8,-15.6 C1.8,-14.6 2.2,-14 3.2,-13.6 C4.8,-13.8 6.6,-13.8 8.2,-13.4 C7.4,-12.8 7.4,-12.2 7.8,-11.6 C9.4,-11.2 10.8,-10.4 12,-9.4 C11.2,-9 10.8,-8.4 10.8,-7.6 C11.4,-7 11.6,-6.2 11.4,-5.4 L10,-6.1 L10.2,-4.6 C9.4,-5.4 8.6,-5.8 7.8,-6 C6.2,-7.4 4.2,-7.8 2.4,-7.4 C0.2,-6.9 -1.6,-5.4 -2.6,-3.2 C-3.4,-1.4 -3.6,0.6 -4.4,2.4 C-5.4,4 -7,4.8 -9.4,3.4 Z",
        front: "M-10,1.2 C-11.2,-5 -9.6,-10.6 -5.4,-12.8 C-3.4,-14 -1,-14.6 1.6,-15.8 C1,-14.8 1.2,-14.2 1.8,-13.8 C3.6,-14.2 5.6,-14 7.4,-13.4 C6.8,-12.8 6.8,-12.2 7.2,-11.6 C8.8,-11.2 10.4,-10.6 11.6,-9.6 C10.8,-9.2 10.6,-8.4 10.8,-7.6 C11.4,-5.4 11.2,-2.8 10.6,-0.6 L9.4,-1.4 C9.3,-2.6 9,-3.6 8.5,-4.3 L7.6,-2.7 C7.2,-3.6 6.4,-4.4 5.4,-4.8 C3,-5.6 0.4,-6.2 -2.4,-6.6 C-5,-6.8 -7.4,-6 -8.6,-4.4 C-9.2,-3 -9.4,-1.2 -9.2,0.6 Z",
        back: "M10.2,2 C11.4,-6 9.6,-10.6 5.4,-12.8 C3.4,-14 1,-14.6 -1.6,-15.8 C-1,-14.8 -1.2,-14.2 -1.8,-13.8 C-3.6,-14.2 -5.6,-14 -7.4,-13.4 C-6.8,-12.8 -6.8,-12.2 -7.2,-11.6 C-8.8,-11.2 -10.4,-10.6 -11.4,-9.4 C-10.8,-8.6 -10.8,-7.6 -11,-6.4 C-11.4,-3 -11,0 -10.2,2 C-9.8,4.4 -8,6 -6,6.4 L-4.6,7.6 L-3,6.6 L-1.4,7.8 L0,6.8 L1.4,7.8 L3,6.6 L4.6,7.6 L6,6.4 C8,6 9.8,4.4 10.2,2 Z",
        lines: {
          side: "M-5.6,-10.6 C-3.4,-11.8 -0.6,-12.2 2.4,-11.6 M3.6,-11.8 C6,-10.8 8,-9.2 9.4,-7.4 M-8.2,-4 C-8.2,-1.6 -7.8,0.6 -7,2.4 M5.6,-9.6 C7.2,-8.6 8.6,-7.4 9.6,-6.2",
          front: "M-6.4,-10.6 C-3.6,-12 0,-12.4 3.4,-11.4 M-4.4,-8.2 C-1.4,-8.6 2.4,-8 5.6,-6.4 M0.6,-10.2 C3.4,-9.8 6,-8.6 7.8,-6.8 M-8.6,-6.8 C-7,-8.4 -5,-9.4 -2.6,-9.8",
          back: "M-2.4,-13.2 C-4.6,-11.4 -6.2,-9.4 -7.4,-6.8 M2.6,-12.8 C0.4,-11.6 -1.4,-9.8 -2.6,-7.6 M-4.6,3.2 C-3.4,4.6 -2.2,5.4 -0.8,5.8",
        },
        curls: {
          side: [tuft(-3.8, -12.4, -42, 4.4, 2.6, 1), tuft(1.2, -13.2, -32, 4.2, 2.6, 1), tuft(5.8, -12.2, -22, 4, 2.4, 1)],
          front: [tuft(-5.6, -11.6, -50, 4.4, 2.6, 1), tuft(-1, -13.2, -38, 4.4, 2.6, 1), tuft(3.8, -12.6, -27, 4.1, 2.4, 1), tuft(8, -10.4, -15, 3.4, 2.2, 1)],
          back: [tuft(5.6, -11.6, -130, 4.4, 2.6, -1), tuft(1, -13.2, -142, 4.4, 2.6, -1), tuft(-3.8, -12.6, -153, 4.1, 2.4, -1), tuft(-8, -10.4, -165, 3.4, 2.2, -1)],
        },
        curlAmp: 0.7,
        e32swing: true,
      };
    }
  }
  // ===== H2-E032 engine pass A END