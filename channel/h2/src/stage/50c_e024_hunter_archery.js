  // ================================================================ H2-E024 (hunter, Wyke Castle, 2026-11-01): ARCHERY on the stage
  // Guide: H2_SHOT_GUIDE "Engine pass (H2-E024 archery)". Pieces here:
  //   OBJ arrow       { from: "<actor>" | [x, y], to: [x, y] | { actor, pt }, t, flight?, arc? (0 flat … 1 a clout arc dropping
  //                   almost straight down), style?: hero|ansel|fish, stick?: "body"(auto for an actor)|"wood"|"ground"|"water"|"none",
  //                   hit?: {…} | false, kill?: true, line?: true (fish: the line from the reel), loose?: false, depth?, s? }
  //                   — silent: no flash, no smoke; the arrow flies nose-first along its arc with a faint streak and STAYS where it
  //                   lands (in a body it rides the body as it falls and lies; a head hit kills, a body hit does not stop the dead)
  //   step shoot      { t (the release), shoot: { to, arc?, flight?, aim?, hold? (0.5), nock?: false, stance?: "kneel", style?,
  //                   stick?, hit?, recover? } } — nock from the quiver → set → draw → hold → loose, and the arrow object
  //   step bow_snap   { t, bow_snap: true } — the string breaks at full draw (crack flash, the halves flick loose)
  //   actor arrows    [{ part: "head"|"chest"|"shoulder"|"neck"|…, angle (deg: 0 = out forward, −90 = up), world?: true, style?,
  //                   len? }] — arrows already stuck in a body (shot earlier)
  //   actor quiver    n (+ steps { t, quiver: n }) — arrows shown in the quiver; a shoot step that nocks takes one
  //   crowd arrows    { n | frac, style?, part?: "head"|"chest"|"mix", angle? (−70), world? (true), seed? } — the dead lying with
  //                   white arrows in them; crowd kill waves take arrow: { from: [x, y], style?, flight? (0.3), arc? (0.12) }
  //   step perch      { t, perch: { actor, hand? (0) } | null } — a bird standing on a falconer's glove (until a later go)
  //   OBJ tree_seat   a tree seat strapped to a trunk + the harness tether to its actor; `slip` = Jago's seat strap slips
  //   gait stalk      a deep crouch walk behind a field wall
  {
    const ARCH = H.ARCH;
    GAIT.stalk = { stride: 110, cyc: "stalk" }; SPEED.stalk = 45;
    const nrm2 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const propObj = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    const isBow = (p) => !!(p && ARCH.BOWS[p.type]);
    const HEADISH = new Set(["head", "face", "neck"]);
    const segAng = (J, part) => (HEADISH.has(part) ? J.head.ang : Math.atan2(J.up[1], J.up[0]) / D2R);
    const segBase = (part) => (HEADISH.has(part) ? 0 : -90);
    // an actor at shot time T, pure (its own hit-stop clock): state, joints, px per unit, a figure-unit → stage-px mapper
    function actorAt(A, T) {
      const ta = aClock(A, T), st = actorState(A, ta, CUR ? CUR.plate : null), J = actorJoints(A, st, ta, 1), hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1; // rideS: a rider (horse, bike, vehicle seat) is drawn at the scale of what it rides — the arrow leaves its real bow (2026-11-23 debt pass; = 70d actorAt)
      return { st, J, hs, f, P: (q) => [st.x + f * q[0] * hs, st.y + q[1] * hs] };
    }
    function propAt(A, T) { let p = A.prop || null; for (const s of A.do || []) { if (s.t > T) break; if (s.prop !== undefined) p = s.prop; } return propObj(p); }
    // ---- the flight path: launch P0 (the bow's grip at the release), landing P1 (a point / a body part at arrival), a parabola
    // with height H (arc) — x moves evenly, the arrow turns nose-first along the curve
    function arrowPath(o, S) {
      if (o._path) return o._path;
      const T0 = o.t ?? o.at ?? 0, F = o.flight ?? 0.3, T1 = T0 + F;
      let P0, k0 = null, sty = o.style, v3 = null;
      const A = typeof o.from === "string" ? S.actors[o.from] : null;
      if (A) {
        const Z = actorAt(A, T0), pr = propObj(Z.st.prop) || propAt(A, T0);
        let q = Z.J.hand[0];
        if (isBow(pr)) { const G = ARCH.bowGeo(Z.J, pr); q = add2(G.G, mul2(G.d, 4)); sty = sty || pr.arrow || ARCH.BOWS[pr.type].arrow; v3 = G.view3 || null; }
        else if (o.style === "bolt" && pr && H.GUN[pr.type]) { const m = H.gunMuzzle(Z.J, pr); if (m) q = m.p; } // archery 2026-11-23: a bolt leaves the crossbow's muzzle
        P0 = Z.P(q); k0 = Z.hs;
      } else P0 = Array.isArray(o.from) ? o.from : [o.x ?? 0, o.y ?? 0];
      const B = o.to && !Array.isArray(o.to) && o.to.actor ? S.actors[o.to.actor] : null;
      let P1, tJ = null, tf = 1, part = null, k1 = null;
      if (B && B.spec.kind === "animal") { part = o.to.pt || "chest"; const st = actorState(B, T1 - 0.004, S.plate), sp = H.animalKit(B.spec.species).sp, hs = (st.sNow || 1) * (B.spec.height || 1), f = st.face || 1; P1 = [st.x + f * sp.bl * (part === "head" ? 0.62 : 0.3) * hs, st.y - (sp.legU + sp.legL + sp.bh * (part === "head" ? 1.4 : 0.4)) * hs]; k1 = hs * 2.6; }
      else if (B) { part = o.to.pt || "head"; const Z = actorAt(B, T1 - 0.004); P1 = Z.P(bodyPt(Z.J, part)); tJ = Z.J; tf = Z.f; k1 = Z.hs; }
      else P1 = Array.isArray(o.to) ? o.to : v3 === "toward" ? [P0[0] + 26, P0[1] + 34] : [P0[0] + 900, P0[1]]; // archery 2026-11-23: at the lens by default
      const dx = P1[0] - P0[0], dy = P1[1] - P0[1], Hh = (o.arc || 0) * Math.max(Math.abs(dx) * 0.95, 160);
      const k = o.s || k0 || k1 || scaleAt(S.plate, P1[1]);
      // archery 2026-11-23: an arrow along the DEPTH (from a bow seen from behind / in front, or `depth3` / `s1` on the object): its size runs
      // from the bow's to the target's (shot away into the picture) or grows toward the lens (`s1`, default 3.2 x at the camera), its
      // length foreshortened (`fore`, 0.4)
      const d3 = o.s1 != null || o.depth3 || v3;
      const kEnd = !d3 ? null : o.s1 ?? (v3 === "toward" ? k * 3.2 : k1 || scaleAt(S.plate, P1[1]));
      const fore = o.fore ?? (d3 ? 0.4 : 1);
      Object.defineProperty(o, "_path", { value: { T0, T1, F, P0, P1, dx, dy, H: Hh, k, kEnd, fore, v3: v3 || o.depth3 || null, sty: sty || "hero", B, part, tJ, tf, A }, writable: true, configurable: true, enumerable: false }); // never serialised (validate stringifies the stage)
      return o._path;
    }
    const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], mul2 = (a, s) => [a[0] * s, a[1] * s];
    const pathAt = (Q, u) => [Q.P0[0] + Q.dx * u, Q.P0[1] + Q.dy * u - 4 * Q.H * u * (1 - u)];
    const tanAt = (Q, u) => nrm2([Q.dx, Q.dy - 4 * Q.H * (1 - 2 * u)]);
    // one arrow drawing in its own group: local frame tip at 0, shaft along −x (units), placed by translate / rotate / scale
    function arrowGroup(g, sty) { const G = el("g", { opacity: 0 }, g); const E = ARCH.arrowEls(G, sty); ARCH.setArrow(E, [-(ARCH.ARROW[sty] || ARCH.ARROW.hero).L, 0], [1, 0], 1, true); return { G, E, sty }; }
    function placeArrow(AG, p, v, k, show, fore) { if (!show) { AG.G.setAttribute("opacity", 0); return; } AG.G.setAttribute("opacity", 1); AG.G.setAttribute("transform", `translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) rotate(${(Math.atan2(v[1], v[0]) / D2R).toFixed(2)}) scale(${fore != null && fore !== 1 ? `${(k * fore).toFixed(3)},${k.toFixed(3)}` : k.toFixed(3)})`); }
    // the reel of a fishing bow an actor holds, in stage px (the line's start)
    function reelPx(A) {
      const q = A && A.F && A.F.prop && A.F.prop.g && A.F.prop.g.__geo && A.F.prop.g.__geo.reel;
      if (!q || !A.cur || A.cur.hidden) return null;
      const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1);
      return [A.cur.x + (A.cur.face || 1) * q[0] * hs, A.cur.y + q[1] * hs];
    }
    // archery 2026-11-23: a FIRE arrow (`fire: true` on the object / the shoot): a flame on the point from `lit` s before the release (on the
    // nocked arrow at full draw), streaming back in flight, burning on where it sticks (wood / ground: `burnFor` s, 6) - in a body the body
    // burns (actor burn, motion 17 mantle when the cast is at 17)
    // an arrow coming straight at the camera: the point head-on (a steel diamond), the shaft a dot behind it, the vanes a cross round it
    function noseOn38(E, p, k, show, sty) {
      const N = E.nose || (E.nose = { g: el("g", { opacity: 0 }, E.g) });
      if (!N.vane) { N.vane = el("path", { fill: "none", stroke: (ARCH.ARROW[sty] || ARCH.ARROW.hero).fletch || "#f2f2ee", "stroke-width": 1.3, "stroke-linecap": "round" }, N.g); N.shaft = el("circle", { r: 1.1, fill: (ARCH.ARROW[sty] || ARCH.ARROW.hero).shaft, stroke: INK, "stroke-width": 0.4 }, N.g); N.head = el("path", { d: "M0,-2.4 L1.8,0 L0,2.4 L-1.8,0 Z", fill: (ARCH.ARROW[sty] || ARCH.ARROW.hero).headC, stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, N.g); N.vane.setAttribute("d", "M-3.2,-3.2 L3.2,3.2 M-3.2,3.2 L3.2,-3.2"); }
      if (!show) { N.g.setAttribute("opacity", 0); return; }
      N.g.setAttribute("opacity", 1); N.g.setAttribute("transform", `translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) scale(${k.toFixed(3)})`);
    }
    function fireArrow38(E, o, Q, t, tipP, stick, S) {
      const F = E.fire || (E.fire = { glow: el("circle", { fill: "#ffb347", opacity: 0 }, E.g), out: el("path", { fill: "#ff7a1e", stroke: "#b8420e", "stroke-width": 0.4, opacity: 0 }, E.g), core: el("path", { fill: "#ffe27a", opacity: 0 }, E.g) });
      const hide = () => { F.glow.setAttribute("opacity", 0); F.out.setAttribute("opacity", 0); F.core.setAttribute("opacity", 0); };
      let p = null, dir = [0, -1], kk = Q.k;
      const tau = t - Q.T0;
      if (tau < 0) { // lit on the bow before the release: on the nocked point (bow) / the muzzle (crossbow)
        if (tau < -(o.lit ?? 1.2) || !Q.A || !Q.A.cur || Q.A.cur.hidden) return hide();
        const A = Q.A, hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), f = A.cur.face || 1, pg = A.F && A.F.prop && A.F.prop.g;
        let q = pg && pg.__geo && pg.__geo.tip; if (!q && A.J && A.F.prop) { const m = H.gunMuzzle(A.J, A.F.prop); q = m && m.p; }
        if (!q) return hide();
        p = [A.cur.x + f * q[0] * hs, A.cur.y + q[1] * hs]; kk = hs;
      } else if (tau < Q.F || stick === "none") { if (!tipP) return hide(); p = tipP; const v = tanAt(Q, Math.min(tau / Q.F, 1.6)); dir = [-v[0], -v[1] - 0.6]; }
      else if (stick === "body" || stick === "water" || t > Q.T1 + (o.burnFor ?? 6)) return hide();
      else { p = Q.P1; kk = Q.kEnd != null ? Q.kEnd : Q.k; }
      flame38(F, p, dir, kk, t);
    }
    function flame38(F, p, dir, kk, t) {
      const fl = 1 + 0.18 * Math.sin(t * 31 + 1.3) + 0.1 * Math.sin(t * 53), L = 6.5 * kk * fl, W = 2.2 * kk, l0 = Math.hypot(dir[0], dir[1]) || 1, d = [dir[0] / l0, dir[1] / l0], n = [-d[1], d[0]];
      const at = (a, b) => `${(p[0] + d[0] * a + n[0] * b).toFixed(1)},${(p[1] + d[1] * a + n[1] * b).toFixed(1)}`;
      F.out.setAttribute("d", `M${at(-W * 0.4, 0)} C${at(0, W)} ${at(L * 0.5, W * 0.9)} ${at(L, 0)} C${at(L * 0.5, -W * 0.9)} ${at(0, -W)} ${at(-W * 0.4, 0)} Z`); F.out.setAttribute("opacity", 0.95);
      F.core.setAttribute("d", `M${at(-W * 0.2, 0)} C${at(0, W * 0.5)} ${at(L * 0.3, W * 0.45)} ${at(L * 0.6, 0)} C${at(L * 0.3, -W * 0.45)} ${at(0, -W * 0.5)} ${at(-W * 0.2, 0)} Z`); F.core.setAttribute("opacity", 1);
      F.glow.setAttribute("cx", p[0].toFixed(1)); F.glow.setAttribute("cy", p[1].toFixed(1)); F.glow.setAttribute("r", (7 * kk * fl).toFixed(1)); F.glow.setAttribute("opacity", 0.22);
    }
    OBJ.xbow_ground = {
      make: (g, o) => { const G = el("g", { opacity: 0 }, g); const P0 = el("g", {}, G); H.PROPS.crossbow(P0, { ...(o.prop || {}), type: "crossbow", empty: true, nostring: true }); const str = el("path", { fill: "none", stroke: "#d9d4c4", "stroke-width": 1, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); return { G, P0, str }; },
      draw: (E, o, t, on, S) => {
        const A = S.actors[o.actor], show = on && t >= o.t0 && t < o.t1 && A && A.cur && A.J && !A.cur.hidden;
        E.G.setAttribute("opacity", show ? 1 : 0); E.str.setAttribute("opacity", show ? 1 : 0); if (!show) return;
        const f = A.cur.face || 1, hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), ox = A.cur.x + f * 16 * hs, oy = A.cur.y - 26 * hs;
        o._z = A.cur.y + 1;
        E.G.setAttribute("transform", `translate(${ox.toFixed(1)},${oy.toFixed(1)}) scale(${(f * hs).toFixed(3)},${hs.toFixed(3)}) rotate(90)`);
        const fr = (q) => [ox + f * -q[1] * hs, oy + q[0] * hs]; // the crossbow frame (rotated 90°: x down) → stage px
        const T1 = fr([17.6, -16.4]), T2 = fr([17.6, 8.6]);
        let M;
        if (t >= o.latch) M = fr([5.6, -4.2]);
        else { const h0 = A.J.hand[0], h1 = A.J.hand[1]; M = [A.cur.x + f * (h0[0] + h1[0]) / 2 * hs, A.cur.y + (h0[1] + h1[1]) / 2 * hs]; }
        E.str.setAttribute("d", `M${T1[0].toFixed(1)},${T1[1].toFixed(1)} L${M[0].toFixed(1)},${M[1].toFixed(1)} L${T2[0].toFixed(1)},${T2[1].toFixed(1)}`); E.str.setAttribute("stroke-width", (0.55 * hs).toFixed(2));
      },
    };
    OBJ.arrow = {
      make: (g, o) => {
        const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
        const sty = o.style || "hero";
        return { g, streak: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, g), line: el("path", { fill: "none", stroke: "#f4f2ea", opacity: 0 }, g), lineInk: null,
          AG: {}, sty, splash: Array.from({ length: 7 }, () => el("path", { fill: "none", stroke: "#f4fbff", "stroke-linecap": "round", opacity: 0 }, g)), ring: el("ellipse", { fill: "none", stroke: "#f4fbff", opacity: 0 }, g) };
      },
      draw: (E, o, t, on, S) => {
        const Q = arrowPath(o, S), sty = Q.sty, A = ARCH.ARROW[sty] || ARCH.ARROW.hero, k = Q.k;
        for (const kk in E.AG) if (kk !== sty) placeArrow(E.AG[kk], [0, 0], [1, 0], 1, false);
        const AG = E.AG[sty] || (E.AG[sty] = arrowGroup(E.g, sty));
        const tau = t - Q.T0, off = () => { placeArrow(AG, [0, 0], [1, 0], 1, false); E.streak.setAttribute("opacity", 0); E.line.setAttribute("opacity", 0); E.splash.forEach((p) => p.setAttribute("opacity", 0)); E.ring.setAttribute("opacity", 0); };
        if (E.nose) noseOn38(E, [0, 0], 1, false);
        if (!on || tau < 0) return off();
        let tipP = null;
        const stick = o.stick || (Q.B ? "body" : "wood");
        if (tau < Q.F || stick === "none") {
          const u = tau / Q.F, p = pathAt(Q, u), v = tanAt(Q, Math.min(u, 1.6));
          if (stick === "none" && u > 3) return off();
          const kd = Q.kEnd != null ? Q.k + (Q.kEnd - Q.k) * Math.min(u, 1.6) : k; // archery 2026-11-23: along the depth
          if (Q.v3 === "toward") { placeArrow(AG, p, v, kd, false); noseOn38(E, p, kd, true, Q.sty); } // coming AT the lens: seen nose-on
          else placeArrow(AG, p, v, kd, true, Q.fore);
          tipP = p;
          const u0 = Math.max(0, u - 0.22), q0 = pathAt(Q, u0), tail = [p[0] - v[0] * A.L * k, p[1] - v[1] * A.L * k];
          E.streak.setAttribute("d", `M${q0[0].toFixed(1)},${q0[1].toFixed(1)} Q${pathAt(Q, (u0 + u) / 2).map((x) => x.toFixed(1)).join(",")} ${tail[0].toFixed(1)},${tail[1].toFixed(1)}`);
          E.streak.setAttribute("stroke-width", (0.7 * k).toFixed(2)); E.streak.setAttribute("opacity", u < 1 ? 0.32 : 0);
          E.splash.forEach((pp) => pp.setAttribute("opacity", 0)); E.ring.setAttribute("opacity", 0);
        } else {
          E.streak.setAttribute("opacity", 0);
          const s2 = t - Q.T1, v = tanAt(Q, 1);
          if (stick === "body") { placeArrow(AG, [0, 0], [1, 0], 1, false); tipP = Q.P1; } // drawn on the body (stuck arrows)
          else if (stick === "water") {
            placeArrow(AG, [0, 0], [1, 0], 1, false); tipP = Q.P1;
            const u = s2 / 0.55, P1 = Q.P1;
            if (u < 1) { E.splash.forEach((pp, i) => { const ang = -Math.PI / 2 + (i - 3) * 0.24, h = (14 + (i % 3) * 6) * k / 2.4 * Math.sin(Math.min(1, u * 1.5) * Math.PI); pp.setAttribute("d", `M${(P1[0] + Math.cos(ang) * 2).toFixed(1)},${P1[1].toFixed(1)} L${(P1[0] + Math.cos(ang) * h * 0.8).toFixed(1)},${(P1[1] + Math.sin(ang) * h).toFixed(1)}`); pp.setAttribute("stroke-width", (0.9 * k).toFixed(2)); pp.setAttribute("opacity", (1 - u).toFixed(3)); }); E.ring.setAttribute("cx", P1[0].toFixed(1)); E.ring.setAttribute("cy", P1[1].toFixed(1)); E.ring.setAttribute("rx", ((3 + 16 * u) * k / 2.4).toFixed(1)); E.ring.setAttribute("ry", ((1 + 5 * u) * k / 2.4).toFixed(1)); E.ring.setAttribute("stroke-width", (0.6 * k).toFixed(2)); E.ring.setAttribute("opacity", (0.8 * (1 - u)).toFixed(3)); }
            else { E.splash.forEach((pp) => pp.setAttribute("opacity", 0)); E.ring.setAttribute("opacity", 0); }
          } else { // stuck in wood / the ground / a tree: buried a little, a short quiver
            const wob = s2 < 0.5 ? 6 * Math.exp(-9 * s2) * Math.sin(s2 * 58) : 0, a = (Math.atan2(v[1], v[0]) / D2R + wob) * D2R, vv = [Math.cos(a), Math.sin(a)], dep = (o.depth ?? (stick === "ground" ? 7 : 4)) * k;
            const p = [Q.P1[0] + v[0] * dep - (vv[0] - v[0]) * 0, Q.P1[1] + v[1] * dep];
            placeArrow(AG, p, vv, Q.kEnd != null ? Q.kEnd : k, true, Q.fore); tipP = Q.P1;
          }
        }
        if (o.fire) fireArrow38(E, o, Q, t, tipP, stick, S); // archery 2026-11-23: a lit arrow
        // the bowfishing line: from the reel of the bow that shot it to the arrow (sagging a little, humming once it is stuck)
        const lineOn = o.line ?? (sty === "fish" && !!Q.A);
        const R = lineOn && Q.A ? reelPx(Q.A) : null;
        if (R && tipP) {
          const s2 = t - Q.T1, hum = s2 > 0 && s2 < 1.2 ? Math.sin(s2 * 70) * 3 * Math.exp(-3 * s2) : 0, L2 = Math.hypot(tipP[0] - R[0], tipP[1] - R[1]);
          const mid = [(R[0] + tipP[0]) / 2, (R[1] + tipP[1]) / 2 + (o.sag ?? (tau < Q.F ? 0.02 : 0.05)) * L2 + hum];
          E.line.setAttribute("d", `M${R[0].toFixed(1)},${R[1].toFixed(1)} Q${mid[0].toFixed(1)},${mid[1].toFixed(1)} ${tipP[0].toFixed(1)},${tipP[1].toFixed(1)}`);
          E.line.setAttribute("stroke-width", Math.max(1.1, 0.45 * k).toFixed(2)); E.line.setAttribute("opacity", 0.95);
        } else E.line.setAttribute("opacity", 0);
      },
    };
    // ---- arrows stuck in a body: an extra body item on the figure, drawn every frame from its joints (moves as it falls / lies)
    function mkStuck(g, sty) { const A = ARCH.ARROW[sty] || ARCH.ARROW.hero; return { sty, ink: A.outline ? el("path", { fill: "none", stroke: INK, "stroke-width": A.w + 0.75, "stroke-linecap": "round" }, g) : null, sh: el("path", { fill: "none", stroke: A.shaft, "stroke-width": A.w, "stroke-linecap": "round" }, g), fl: el("path", { fill: A.fletch || "none", stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round" }, g), nk: el("path", { fill: "none", stroke: sty === "ansel" ? "#efe8d4" : INK, "stroke-width": 0.6, "stroke-linecap": "round" }, g) }; }
    function setStuck(E, J, part, ang, len) {
      if (ang == null) { [E.ink, E.sh, E.fl, E.nk].forEach((e) => e && e.setAttribute("d", "")); return; }
      const A = ARCH.ARROW[E.sty] || ARCH.ARROW.hero, d = [Math.cos(ang * D2R), Math.sin(ang * D2R)], base0 = HEADISH.has(part) ? J.head.c : bodyPt(J, part);
      const base = add2(base0, mul2(d, HEADISH.has(part) ? 9.4 : 1.3)), N = add2(base, mul2(d, len || A.L * 0.7)), D = ARCH.arrowD(N, [-d[0], -d[1]], E.sty, 1);
      const sd = `M${base[0].toFixed(2)},${base[1].toFixed(2)} L${N[0].toFixed(2)},${N[1].toFixed(2)}`;
      if (E.ink) E.ink.setAttribute("d", sd); E.sh.setAttribute("d", sd); E.fl.setAttribute("d", D.fl); E.nk.setAttribute("d", D.nock);
    }
    const STUCK = {
      make: (F, a, g) => ({ g, els: [] }),
      draw: (oo, J, a, st) => {
        const t = st && st.t != null ? st.t : 0;
        a.list.forEach((e, i) => {
          const E = oo.els[i] || (oo.els[i] = mkStuck(oo.g, e.style || "hero"));
          if (t < (e.from ?? -1e9) || (e.until != null && t >= e.until)) return setStuck(E, J, e.part, null); // archery 2026-11-23: `until` = pulled out
          let ang;
          if (e.obj) {
            const Q = arrowPath(e.obj, e.obj._stage);
            if (e.rel == null) { const v = tanAt(Q, 1), out = [-v[0] * (Q.tf || 1), -v[1]]; e.rel = Math.atan2(out[1], out[0]) / D2R - segAng(Q.tJ, e.part); }
            ang = segAng(J, e.part) + e.rel;
          } else if (e.out) { if (e.rel == null) e.rel = Math.atan2(e.out[1], e.out[0]) / D2R - e.seg0; ang = segAng(J, e.part) + e.rel; }
          else ang = e.world ? e.angle : e.angle + segAng(J, e.part) - segBase(e.part);
          const tau = t - (e.from ?? -1e9);
          if ((e.obj || e.out) && tau < 0.5) ang += 7 * Math.exp(-9 * tau) * Math.sin(tau * 55);
          setStuck(E, J, e.part, ang, e.len);
        });
      },
    };
    function stuckOn(F) {
      let x = F.acc.find((q) => q.def === STUCK);
      if (!x) { const gg = el("g", {}, F.g); const a = { type: "stuck_arrows", list: [] }; x = { a, def: STUCK, o: STUCK.make(F, a, gg), g: gg }; F.acc.push(x); }
      return x.a.list;
    }
    // ---- crowd kill waves with arrows: the arrows flying in (one pooled object per crowd)
    OBJ.arrow_volley = {
      make: (g) => ({ g, pool: [] }),
      draw: (E, o, t, on, S) => {
        const c = S.crowds[o.crowd]; if (!c) return;
        let used = 0;
        if (on) for (const R of o._runs || []) {
          const tau = t - (R.T1 - R.F); if (tau < 0 || tau >= R.F) continue;
          const AG = E.pool[used] && E.pool[used].sty === R.sty ? E.pool[used] : (E.pool[used] = arrowGroup(E.g, R.sty));
          const u = tau / R.F, p = pathAt(R, u), v = tanAt(R, u), kk = R.kEnd != null ? R.k + (R.kEnd - R.k) * u : R.k; placeArrow(AG, p, v, kk, true, R.fore);
          if (R.fire) { const F2 = (E.fl ||= [])[used] || (E.fl[used] = { glow: el("circle", { fill: "#ffb347", opacity: 0 }, E.g), out: el("path", { fill: "#ff7a1e", stroke: "#b8420e", "stroke-width": 0.4, opacity: 0 }, E.g), core: el("path", { fill: "#ffe27a", opacity: 0 }, E.g) }); flame38(F2, p, [-v[0], -v[1] - 0.6], kk, t + used * 0.37); }
          used++;
        }
        for (let i = used; i < E.pool.length; i++) placeArrow(E.pool[i], [0, 0], [1, 0], 1, false);
        if (E.fl) for (let i = 0; i < E.fl.length; i++) if (!E.fl[i]) continue; else if (i >= used || !(o._runs || []).some((R) => R.fire)) { E.fl[i].glow.setAttribute("opacity", 0); E.fl[i].out.setAttribute("opacity", 0); E.fl[i].core.setAttribute("opacity", 0); }
      },
    };
    // ---- a tree seat strapped to a pine 8 m up, and the harness tether. { x (trunk centre), y (seat top), s?, side? (1: the seat
    // sticks out to the right), trunk? (px, 22 × s), slip?: t (the seat strap slips: it tips down and hangs, rattling), tether?:
    // { actor, top? (px above the seat, 34 × s), slack? (px) }, color? }
    OBJ.tree_seat = {
      make: (g, o) => ({ strap: el("path", { fill: "none", stroke: "#262826", "stroke-linecap": "round" }, g), seat: el("path", { fill: o.color || "#2e3230", stroke: INK, "stroke-linejoin": "round" }, g), strut: el("path", { fill: "none", stroke: "#55595e", "stroke-linecap": "round" }, g), teth: el("path", { fill: "none", stroke: "#d9a23a", "stroke-linecap": "round" }, g), clip: el("circle", { fill: "#9aa1a6", stroke: INK }, g) }),
      draw: (E, o, t, on, S) => {
        const show = on ? 1 : 0;
        for (const k in E) E[k].setAttribute("opacity", show);
        if (!on) return;
        const s = o.s || scaleAt(S.plate, o.y), side = o.side || 1, tw = o.trunk || 22 * s, x0 = o.x + side * tw / 2, y = o.y;
        let ang = 0, drop = 0;
        if (o.slip != null && t >= o.slip) { const u = t - o.slip; ang = 72 * (u < 0.25 ? smooth(u / 0.25) : 1) + (u > 0.25 && u < 1.4 ? 9 * Math.exp(-4 * (u - 0.25)) * Math.sin((u - 0.25) * 26) : 0); drop = 6 * s * Math.min(1, u / 0.25); }
        const r = ang * D2R * side, R = (dx, dy) => [x0 + dx * Math.cos(r) - dy * Math.sin(r), y + drop + dx * Math.sin(r) + dy * Math.cos(r)];
        const w = 19 * s, th = 2.4 * s, f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
        E.seat.setAttribute("d", `M${f(R(0, 0))} L${f(R(side * w, 0))} L${f(R(side * w, th))} L${f(R(0, th))} Z`); E.seat.setAttribute("stroke-width", (0.5 * s).toFixed(2));
        E.strut.setAttribute("d", `M${f(R(side * w * 0.85, th))} L${f(R(0, 12 * s))}`); E.strut.setAttribute("stroke-width", (1.1 * s).toFixed(2));
        const top = (o.tether && o.tether.top) || 34 * s, sy = y - top;
        E.strap.setAttribute("d", `M${(o.x - tw / 2).toFixed(1)},${(y + 1.4 * s).toFixed(1)} Q${o.x.toFixed(1)},${(y + 3.8 * s).toFixed(1)} ${(o.x + tw / 2).toFixed(1)},${(y + 1.4 * s).toFixed(1)} M${(o.x - tw / 2).toFixed(1)},${(sy).toFixed(1)} Q${o.x.toFixed(1)},${(sy + 2.4 * s).toFixed(1)} ${(o.x + tw / 2).toFixed(1)},${sy.toFixed(1)}`); E.strap.setAttribute("stroke-width", (1.3 * s).toFixed(2));
        const A = o.tether && S.actors[o.tether.actor];
        if (A && A.J && A.cur && !A.cur.hidden) {
          const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), q = bodyPt(A.J, "back"), p = [A.cur.x + A.cur.face * q[0] * hs, A.cur.y + q[1] * hs], a0 = [o.x + side * tw * 0.3, sy + 1.2 * s];
          const L2 = Math.hypot(p[0] - a0[0], p[1] - a0[1]), sl = o.tether.slack ?? Math.max(0, 40 * s - L2 * 0.5);
          E.teth.setAttribute("d", `M${f(a0)} Q${f([(a0[0] + p[0]) / 2, (a0[1] + p[1]) / 2 + sl])} ${f(p)}`); E.teth.setAttribute("stroke-width", (0.9 * s).toFixed(2));
          E.clip.setAttribute("cx", p[0].toFixed(1)); E.clip.setAttribute("cy", p[1].toFixed(1)); E.clip.setAttribute("r", (0.9 * s).toFixed(2)); E.clip.setAttribute("stroke-width", (0.3 * s).toFixed(2));
        } else { E.teth.setAttribute("d", ""); E.clip.setAttribute("opacity", 0); }
      },
    };
    // ---- the mount pass (mountShot, before the strikes): shoot steps, arrows → hits on their targets, stuck arrows, the string
    // snap, quiver counts, crowd arrows, bird perches
    const DRAW2LOOSE = { bow_draw: "bow_loose", bow_hold: "bow_loose", bow_draw_down: "bow_loose_down", bow_draw_up: "bow_loose_up", bow_draw_kneel: "bow_loose_kneel", longbow_draw: "longbow_loose" };
    function lastPoseStep(A, T) { let p = null; for (const s of A.do || []) { if (s.t > T) break; if (s.pose) p = s; } return p; }
    function addObj24(S, o) { const g = el("g", {}, S.front); o._stage = S; const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}a${S.objs.length}`), sortable: false }; S.objs.push(ob); return ob; }
    function flightOf(o, S) { const save = o.flight; o.flight = 0.3; o._path = null; const Q = arrowPath(o, S), dist = Math.hypot(Q.dx, Q.dy); o._path = null; o.flight = save; return clamp(dist / (o.style === "bolt" ? 2600 : 1700) + (o.arc || 0) * 0.9, o.style === "bolt" ? 0.06 : 0.1, 2.6); } // archery 2026-11-23: a bolt flies faster
    // ================= archery pass 2026-11-23 (guide/archery.md "Archery pass 2026-11-23")
    const movingAt38 = (A, T) => (A.do || []).some((q) => q.go && typeof q.t === "number" && q.t <= T && T < q.t + (q.go.dur ?? 1.5));
    // the CROSSBOW shot: `shoot` with a crossbow (gun family, kind bolt) in hand = a silent gunfire for the aim (the engine turns the
    // shooter and aims `aim` / `aim_ground` at a body on the floor; hit: false) + a `bolt` arrow from the muzzle that flies, sticks and
    // hits like an arrow; the string goes forward (prop `empty`), a small kick, back to `ready`. Span it again with step `span`.
    function xbowShoot38(S, A, K, T, pr, extra) {
      const hold = K.hold ?? (K.quick ? 0.15 : 0.35), to = K.to, tgt = to && !Array.isArray(to) && to.actor ? to.actor : Array.isArray(to) ? to : null;
      if (tgt != null && K.aimed !== false) (S._xg38 ||= []).push({ type: "gunfire", actor: A.key, shots: [T], target: tgt, pt: (to && to.pt) || "head", hit: false, boltFly: false, smoke: false, brass: false, lead: hold + 0.12, _xbow38: true });
      const o = { type: "arrow", from: A.key, t: T, to, arc: K.arc ?? 0, flight: K.flight, style: "bolt", stick: K.stick, hit: K.hit, kill: K.kill, depth: K.depth, down: K.down, loose: false, front: K.front, _xbow: true };
      for (const k of ["fire", "lit", "burnFor", "s1", "fore", "depth3"]) if (K[k] != null) o[k] = K[k];
      S._arrows24.push(o);
      const base = { ...pr }; delete base.span; delete base.latched;
      extra.push({ t: T, prop: { ...base, empty: true }, jolt: { lean: -2, ht: -1.5, dur: 0.14 } });
      if (K.recover !== false) extra.push({ t: T + (K.after ?? 0.7), pose: K.recover || "ready", blend: 0.4 });
    }
    // step `span: true | { dur? (2.4), rate? (crank turns / s, 1.8), quiver?: false, recover? }` — the crossbow spanned again: nose down,
    // a foot in the stirrup, the crank turned at the butt (the string comes back in steps), latched, a bolt laid on the rail (one out of
    // the quiver), up to `ready`. Step `pull_arrow: { target, part?, quiver?: false, recover? }` — bent over a body, the arrow yanked out
    // (it leaves the body) and put back in the quiver (+1). Step `pick_arrow: { arrow?: "<arrow object id>", quiver?: false, recover? }` —
    // crouched, an arrow / bolt stuck in the ground or wood near the archer picked up (the nearest, or that object).
    function retrieve38(S, A, extra) {
      for (const s of A.do || []) {
        if (s.span && s.span !== true && s.span.by === "hand") { // spanned BY HAND: set down nose first, a foot in the stirrup, the string pulled up to the latch with both hands
          const D = s.span, T = s.t, dur = Math.max(2.0, D.dur ?? 2.6), pr = propAt(A, T) || { type: "crossbow" };
          const base = { ...pr }; delete base.empty; delete base.span; delete base.latched; delete base.nostring;
          const tDown = T + 0.7, tUp0 = T + 0.95, tLatch = T + dur - 1.0, tLift = tLatch + 0.15; // a slow bend down (not a fall)
          extra.push({ t: T, pose: "xbow_hand_low", blend: 0.85 }, { t: tDown, prop: null }, { t: tUp0, pose: "xbow_hand_up", blend: Math.max(0.3, tLatch - tUp0) });
          extra.push({ t: tLift, prop: { ...base, latched: true } }, { t: tLift, pose: "xbow_load", blend: 0.35 });
          if (D.quiver !== false) extra.push({ t: tLift + 0.1, _nockDec: true });
          extra.push({ t: T + dur - 0.4, prop: { ...base } });
          if (D.recover !== false) extra.push({ t: T + dur, pose: D.recover || "ready", blend: 0.35 });
          (S._xg38g ||= []).push({ type: "xbow_ground", actor: A.key, t0: tDown, t1: tLift, latch: tLatch, prop: { ...base }, _xb38: true });
          continue;
        }
        if (s.span) {
          const D = s.span === true ? {} : s.span, T = s.t, dur = Math.max(1.4, D.dur ?? 2.4), pr = propAt(A, T) || { type: "crossbow" };
          const base = { ...pr }; delete base.empty; delete base.span; delete base.latched;
          const c0 = T + 0.35, c1 = T + dur - 0.95;
          extra.push({ t: T, pose: "xbow_span", blend: 0.35 }, { t: T, prop: { ...base, empty: true } }, { t: c0, cycle: { name: "xbow_crank", rate: D.rate ?? 1.8 } });
          extra.push({ t: c0 + (c1 - c0) * 0.34, prop: { ...base, span: 0.34 } }, { t: c0 + (c1 - c0) * 0.67, prop: { ...base, span: 0.67 } });
          extra.push({ t: c1, prop: { ...base, latched: true } }, { t: c1, cycle: null, pose: "xbow_load", blend: 0.35 });
          if (D.quiver !== false) extra.push({ t: c1 + 0.05, _nockDec: true });
          extra.push({ t: T + dur - 0.4, prop: { ...base } });
          if (D.recover !== false) extra.push({ t: T + dur, pose: D.recover || "ready", blend: 0.35 });
        }
        for (const key of ["pull_arrow", "pick_arrow"]) {
          if (!s[key]) continue;
          const P = s[key] === true ? {} : s[key], T = s.t, pick = key === "pick_arrow";
          // the archer walks up first when it stands away from the body (`at: [x, y]` = where to stand; `approach: false` = it is there)
          if (!pick && P.approach !== false && P.target && S.actors[P.target]) {
            const B = S.actors[P.target], [bx, by] = posBefore(B, T), [ax0] = posBefore(A, T - 1.2), hs = (A.s || scaleAt(S.plate, by)) * (A.spec.height || 1);
            const f = Math.sign(bx - ax0) || faceBefore(A, T - 1.2) || 1, to = Array.isArray(P.at) ? P.at : [bx - f * 34 * hs, by], d = Math.abs(to[0] - ax0);
            if (d > 14 * hs) { const dur = clamp(d / (62 * hs), 0.5, 3), g = { t: Math.max(0, T - 0.5 - dur), go: { to, dur, gait: "walk", face: f } }; extra.push(g); if (!Array.isArray(P.at)) (S._late38 ||= []).push({ A, B, T, g, f, part: P.part }); }
          }
          // pick: the archer walks up to the arrow first (the nearest arrow / bolt stuck in the ground or wood before t, or `arrow`)
          let arrowObj = null;
          if (pick) {
            const [ax0, ay0] = posBefore(A, T - 1.6), cands = [...(S._arrows24 || []), ...S.objs.map((ob) => ob.o)].filter((o) => o && o.type === "arrow" && Array.isArray(o.to) && (o.t ?? o.at ?? 0) < T - 0.2 && o.stick !== "none" && o.stick !== "water" && o.stick !== "body" && (!P.arrow || o.id === P.arrow));
            let bd = Infinity; for (const o of cands) { const dd = Math.hypot(o.to[0] - ax0, o.to[1] - ay0); if (dd < bd) { bd = dd; arrowObj = o; } }
            if (arrowObj && P.approach !== false) {
              const hs = (A.s || scaleAt(S.plate, arrowObj.to[1])) * (A.spec.height || 1), f = Math.sign(arrowObj.to[0] - ax0) || faceBefore(A, T - 1.6) || 1;
              const to = Array.isArray(P.at) ? P.at : [arrowObj.to[0] - f * 27 * hs, arrowObj.stick === "ground" ? arrowObj.to[1] : ay0], d = Math.abs(to[0] - ax0);
              if (d > 14 * hs) { const dur = clamp(d / (62 * hs), 0.5, 3); extra.push({ t: Math.max(0, T - 1.05 - dur), go: { to, dur, gait: "walk", face: f } }); }
            }
          }
          extra.push({ t: T - (pick ? 1.0 : 0.4), pose: pick ? "bow_pick" : "bow_reach_low", blend: pick ? 0.9 : 0.3 }, { t: T, pose: "bow_pull_up", blend: 0.14 }, { t: T + 0.5, pose: "bow_nock", blend: 0.25 }); // a slow crouch (not a fall)
          if (P.quiver !== false) extra.push({ t: T + 0.8, _nockInc: true });
          if (P.recover !== false) extra.push({ t: T + 1.1, pose: P.recover || "bow_rest", blend: 0.35 });
          (S._ret38 ||= []).push({ A, T, pick, target: P.target, part: P.part, arrow: P.arrow, arrowObj });
        }
      }
    }
    function resolveRetrieve38(S) {
      for (const R of S._ret38 || []) {
        if (!R.pick) {
          const B = R.target && S.actors[R.target]; if (!B || !B.F) continue;
          const L = stuckOn(B.F).filter((e) => (e.from ?? -1e9) < R.T && e.until == null && (!R.part || e.part === R.part));
          if (L.length) L[L.length - 1].until = R.T;
          continue;
        }
        let best = R.arrowObj ? S.objs.find((ob) => ob.o === R.arrowObj) || null : null;
        if (best) { best.o.until = R.T; continue; }
        if (R.arrow) best = S.objs.find((ob) => ob.o.type === "arrow" && ob.o.id === R.arrow) || null;
        else {
          const Z = actorAt(R.A, R.T), me = [Z.st.x + Z.f * 24 * Z.hs, Z.st.y];
          let bd = 140 * Z.hs;
          for (const ob of S.objs) {
            const o = ob.o; if (o.type !== "arrow" || o.until != null) continue;
            const st = o.stick || (o.to && !Array.isArray(o.to) && o.to.actor ? "body" : "wood"); if (st === "body" || st === "none" || st === "water") continue;
            const Q = arrowPath(o, S); o._path = null; if (Q.T1 > R.T) continue;
            const d = Math.hypot(Q.P1[0] - me[0], Q.P1[1] - me[1]); if (d < bd) { bd = d; best = ob; }
          }
        }
        if (best) best.o.until = R.T;
      }
      S._ret38 = null;
    }
    function addArchery(S) {
      const prevCur = CUR; CUR = S;
      try {
        // 1) shoot steps → the bow beats + an arrow object
        for (const A of S.list) {
          const extra = [];
          S._arrows24 = S._arrows24 || [];
          for (const s of A.do || []) {
            if (!s.shoot) continue;
            const pr0 = propAt(A, s.t);
            if (pr0 && H.GUN[pr0.type] && H.GUN[pr0.type].kind === "bolt") { xbowShoot38(S, A, s.shoot, s.t, pr0, extra); continue; } // archery 2026-11-23: the crossbow
            // archery 2026-11-23: `quick` (instinctive: no hold, a fast nock), `move` (on the move: the bow arms ride the walk / run — auto at
            // motion 38 when a go is running), `view: "away" | "toward"` (the bow from behind / in front), `fire` (a lit arrow)
            const K = s.shoot, T = s.t, quick = !!K.quick, qk = quick ? 0.62 : 1, hold = K.hold ?? (quick ? 0.12 : 0.5), nock = K.nock !== false, pr = pr0, longb = pr && pr.type === "longbow", kneel = K.stance === "kneel";
            const view3 = K.view === "away" || K.view === "toward" ? K.view : null;
            const move = K.move === true || (K.move !== false && !!S.m38 && !view3 && !kneel && movingAt38(A, T));
            const o = { type: "arrow", from: A.key, t: T, to: K.to, arc: K.arc ?? 0, flight: K.flight, style: K.style, stick: K.stick, hit: K.hit, kill: K.kill, line: K.line, depth: K.depth, down: K.down, loose: false, front: K.front };
            for (const k of ["fire", "lit", "burnFor", "s1", "fore", "depth3"]) if (K[k] != null) o[k] = K[k];
            if (view3 === "toward" && !K.stick && !(K.to && K.to.actor)) o.stick = "none"; // at the lens: it flies on out of the picture
            let aim = K.aim;
            if (view3) aim = 0;
            if (aim == null) {
              const Z = actorAt(A, T), sp = [Z.st.x + Z.f * 6 * Z.hs, Z.st.y - 80 * Z.hs], F = o.flight ?? 0.35;
              let P1 = Array.isArray(K.to) ? K.to : null;
              if (!P1 && K.to && S.actors[K.to.actor]) { const Zb = actorAt(S.actors[K.to.actor], T + F); P1 = Zb.P(bodyPt(Zb.J, K.to.pt || "head")); }
              if (P1) { const dx = (P1[0] - sp[0]) * Z.f, dy = P1[1] - sp[1], Hh = (o.arc || 0) * Math.max(Math.abs(dx) * 0.95, 160); aim = clamp(Math.atan2(dy - 4 * Hh, Math.abs(dx)) / D2R, -75, 75); } else aim = 0;
            }
            const drawP = view3 ? `bow_draw_${view3}` : kneel ? "bow_draw_kneel" : longb ? "longbow_draw" : "bow_draw", looseP = view3 ? `bow_loose_${view3}` : DRAW2LOOSE[drawP], setP = view3 ? `bow_set_${view3}` : kneel ? "bow_set_kneel" : "bow_set", nockP = view3 ? `bow_nock_${view3}` : "bow_nock";
            const before = poseBefore(A, T - hold - (nock ? 1 : 0.5) * qk);
            // on the move the bow poses go on the ARM layers (the legs keep walking / running); else plain pose steps
            const put = (t, pose, arg, blend, more) => extra.push(move ? { t, arm0: { pose, aim: arg, blend }, arm1: { pose, aim: arg, blend }, ...(more || {}) } : { t, pose, ...(arg != null ? { arg } : {}), blend, ...(more || {}) });
            if (nock) put(T - hold - 0.95 * qk, nockP, undefined, 0.3 * qk, { _nockDec: true });
            put(T - hold - (nock ? 0.5 : 0.45) * qk, setP, aim, 0.25 * qk);
            put(T - hold - 0.22 * qk, drawP, aim, 0.22 * qk);
            put(T, looseP, aim, 0.05);
            if (K.recover !== false) {
              if (move) extra.push({ t: T + (K.after ?? 0.5), arm0: null, arm1: null, armBlend: 0.35 });
              else extra.push({ t: T + (K.after ?? 0.6), pose: K.recover || (view3 ? (view3 === "away" ? "stand_back" : "stand_front") : typeof before === "string" && before.startsWith("bow_") ? "bow_rest" : before), blend: 0.45 });
            }
            o._aim = aim; S._arrows24.push(o);
          }
          retrieve38(S, A, extra); // archery 2026-11-23: span (crossbow), pull_arrow, pick_arrow
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
        for (const o of S._xg38 || []) addObj24(S, o); // archery 2026-11-23: the crossbow's aim (a silent gunfire, no hit: the bolt hits)
        S._xg38 = null;
        for (const o of S._xg38g || []) { const ob = addObj24(S, o); ob.sortable = true; } // the crossbow on the ground while spanned by hand
        S._xg38g = null;
        for (const o of S._arrows24 || []) addObj24(S, o);
        S._arrows24 = null;
        // 2) every arrow object: its flight, the shooter's release, the target's hit and the arrow stuck in the body
        for (const ob of S.objs) {
          const o = ob.o; if (o.type !== "arrow") continue;
          if (o.flight == null) o.flight = flightOf(o, S);
          o._path = null;
          const A = typeof o.from === "string" ? S.actors[o.from] : null, T0 = o.t ?? o.at ?? 0;
          if (A && o.loose !== false) { const ps = lastPoseStep(A, T0), lp = ps && typeof ps.pose === "string" && DRAW2LOOSE[ps.pose]; if (lp && !(A.do || []).some((s) => s.pose && Math.abs(s.t - T0) < 0.06)) { A.do.push({ t: T0, pose: lp, arg: ps.arg, blend: 0.05 }); A.do.sort((a, b) => a.t - b.t); } }
          const B = o.to && !Array.isArray(o.to) && o.to.actor ? S.actors[o.to.actor] : null;
          if (B) {
            const part = o.to.pt || "head", head = HEADISH.has(part) || o.kill, T1 = T0 + o.flight;
            if (o.hit !== false && B.spec.kind !== "animal") {
              const dir = Math.sign(((Array.isArray(o.from) ? -1e9 : 0) || 0) + 0) || 0; // set below from the path
              (B.do ||= []).push({ t: T1, hit: { kind: "bullet", pt: part, weight: head ? "kill" : "light", down: head ? (o.down ?? "back") : false, ...(head ? {} : { stop: false }), fx: false, _arrow: o, ...(S.m38 || o._xbow ? lyingHit(B, T1, head) : {}), ...(o.hit || {}) } }); // archery 2026-11-23 (motion 38 / bolts): a body on the floor / crawling dies where it lies
              B.do.sort((a, b) => a.t - b.t);
            }
            if (B.spec.kind !== "animal" && o.stick !== "none") stuckOn(B.F).push({ obj: o, part, from: T1, style: o.style || null, len: o.len });
            if (o.fire && B.spec.kind !== "animal" && o.hit !== false && !B.burn) B.burn = { at: T1 + 0.05, ...(typeof o.fire === "object" ? o.fire : {}) }; // archery 2026-11-23: a fire arrow sets the body alight
          }
        }
        // a hit's direction = the arrow's (so the body falls away from the shot)
        for (const A of S.list) for (const s of A.do || []) if (s.hit && s.hit._arrow) { const Q = arrowPath(s.hit._arrow, S); if (s.hit.dir == null) s.hit.dir = Math.sign(tanAt(Q, 1)[0]) || 1; const st = stuckOn(A.F).find((e) => e.obj === s.hit._arrow); if (st && !st.style) st.style = Q.sty; delete s.hit._arrow; }
        resolveRetrieve38(S); // archery 2026-11-23: pulled arrows leave the body, picked ones leave the ground
        for (const ob of S.objs) if (ob.o.type === "arrow") ob.o._path = null; // recomputed at draw time with the strike holds in place
        // 3) the string snap, quiver counts, arrows already in bodies, bird perches
        for (const A of S.list) {
          const extra = [];
          for (const s of A.do || []) if (s.bow_snap) { const pr = propAt(A, s.t); if (pr) extra.push({ t: s.t, prop: { ...pr, broken_string: true, snapAt: s.t } }); extra.push({ t: s.t, jolt: { lean: -7, ht: -5, dur: 0.35 } }); }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
          if (typeof A.quiver === "number" || (A.do || []).some((s) => s.quiver != null)) {
            let n = typeof A.quiver === "number" ? A.quiver : null; const keys = [];
            if (n != null) keys.push([-1e9, n]);
            for (const s of A.do || []) { if (s.quiver != null) { n = s.quiver; keys.push([s.t, n]); } else if (s._nockDec && n != null) { n = Math.max(0, n - 1); keys.push([s.t + 0.15, n]); } else if (s._nockInc && n != null) { n = n + 1; keys.push([s.t, n]); } } // archery 2026-11-23: _nockInc = an arrow put back
            A.F._quiverKeys = keys;
          }
          if (Array.isArray(A.arrows) && A.spec.kind !== "animal") for (const a of A.arrows) stuckOn(A.F).push({ part: a.part || "chest", angle: a.angle ?? -20, world: !!a.world, style: a.style || "hero", len: a.len });
          const ps = (A.do || []).filter((s) => s.perch !== undefined);
          if (ps.length) {
            A._perch = ps.map((s) => [s.t, s.perch]);
            // a go after a perch takes off from the glove (a hidden 1-frame hop to the hand there)
            const hops = [];
            for (const s of A.do) if (s.go) { const P = A._perch.filter(([tt]) => tt <= s.t).pop(); if (P && P[1]) { const H = S.actors[P[1].actor]; if (H) { const Z = actorAt(H, s.t), q = Z.P(Z.J.hand[P[1].hand ?? 0]); hops.push({ t: s.t - 0.002, go: { to: [q[0], q[1] - 1.2 * Z.hs], dur: 0.001 } }); A._perch.push([s.t - 0.001, null]); } } }
            A._perch.sort((a, b) => a[0] - b[0]);
            if (hops.length) A.do = [...A.do, ...hops].sort((a, b) => a.t - b.t);
          }
        }
        // 4) crowds: arrows already in the dead; kill waves with arrows (stuck from the kill + the volley flying in)
        S.crowds.forEach((c, ci) => {
          const C = c.C;
          if (C.arrows) {
            const R = rng(hash("arr" + (C.arrows.seed ?? ci) + (S.seed ?? S.shot.id))), n = C.arrows.n ?? Math.round(c.m.length * (C.arrows.frac ?? 1));
            const idx = c.m.map((m, i) => [i, R()]).sort((a, b) => a[1] - b[1]).slice(0, n).map((x) => x[0]);
            for (const i of idx) { const part = C.arrows.part === "mix" ? (R() < 0.6 ? "head" : "chest") : C.arrows.part || "head", cnt = C.arrows.each || 1; for (let j = 0; j < cnt; j++) stuckOn(c.m[i].F).push({ part, angle: (C.arrows.angle ?? -70) + (R() - 0.5) * (C.arrows.spread ?? 30), world: C.arrows.world !== false, style: C.arrows.style || "ansel", len: C.arrows.len }); }
          }
          const waves = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : [];
          for (const W of waves) if (W.arrow && W.arrow.fire && W.burn == null) W.burn = typeof W.arrow.fire === "object" ? W.arrow.fire : true; // archery 2026-11-23: a fire volley sets them alight
          if (waves.some((W) => W.arrow)) {
            const K = crowdKills(C, c.m), runs = [];
            c.m.forEach((m, i) => {
              const k = K[i]; if (!k) return;
              const W = waves.find((w) => w.arrow && k.t >= (w.at || 0) - 0.001 && k.t <= (w.at || 0) + (w.dur ?? 3) + (w.jitter ?? 0.12) + 0.001); if (!W) return;
              const cs0 = crowdState(C, m, k.t), ms = scaleAt(S.plate, cs0.y, cs0.x, C.ground) * (C.scale || 1), f0 = cs0.mv && cs0.mv.u < 1 ? (cs0.mv.tx > cs0.mv.sx ? 1 : -1) : cs0.phased && cs0.P.face !== undefined ? phaseFace(cs0.P, cs0.x, m.face) : cs0.dir || m.face;
              const J0 = joints(C.kind === "zombie" ? POSE.z_stand() : POSE.stand()), part = W.arrow.part || "head", q = bodyPt(J0, part), P1 = [cs0.x + f0 * q[0] * ms, cs0.y + q[1] * ms];
              const from = W.arrow.from || [P1[0] - 600, P1[1] - 200], F = W.arrow.flight ?? 0.3, R0 = { P0: from, dx: P1[0] - from[0], dy: P1[1] - from[1], H: (W.arrow.arc ?? 0.12) * Math.max(Math.abs(P1[0] - from[0]) * 0.95, 160), T1: k.t, F, k: W.arrow.s || ms, sty: W.arrow.style || "hero" };
              if (W.arrow.fire) R0.fire = true; if (W.arrow.s0 != null || W.arrow.depth3) { R0.k = W.arrow.s0 ?? R0.k * 2.4; R0.kEnd = ms; R0.fore = W.arrow.fore ?? 0.4; } // archery 2026-11-23: lit / along the depth (from near the lens)
              runs.push(R0);
              const v = tanAt(R0, 1), out = [-v[0] * f0, -v[1]];
              stuckOn(m.F).push({ out, seg0: segAng(J0, part), part, from: k.t, style: R0.sty });
            });
            const ob = addObj24(S, { type: "arrow_volley", crowd: ci }); ob.o._runs = runs;
          }
        });
      } finally { CUR = prevCur; }
    }
    // a bird on the glove: its feet on the holder's hand, its size from the holder (or its own s)
    function perchNow(A, cur, t) {
      let P = null; for (const [tt, v] of A._perch) { if (tt > t) break; P = v; }
      if (!P) return;
      const H = CUR && CUR.actors[P.actor]; if (!H) return;
      const Z = actorAt(H, t), q = Z.P(Z.J.hand[P.hand ?? 0]);
      cur.x = q[0]; cur.y = q[1] - 1.2 * Z.hs; cur.face = P.face ?? Z.f; cur.rideS = A.s || Z.hs; cur.moving = null;
    }
    // archery 2026-11-23: after addStrikes (the kill falls are steps now) — a pull's approach walk ends where the draw hand reaches the
    // arrow's real point on the lying body (bow_reach_low: the hand 26 units ahead, 16 up)
    function lateArchery(S) {
      for (const R of S._late38 || []) {
        const prev = CUR; CUR = S;
        try {
          const Zb = actorAt(R.B, R.T), e = stuckOn(R.B.F).filter((x) => x.until === R.T).pop(), part = (e && e.part) || R.part || "head";
          const q = Zb.P(part === "head" || part === "face" ? Zb.J.head.c : bodyPt(Zb.J, part)), hs = (R.A.s || scaleAt(S.plate, Zb.st.y)) * (R.A.spec.height || 1);
          // stand OFF the body, past the stuck end (never on it): the side of the point away from the hips, facing back at it
          const [ax0] = posBefore(R.A, R.g.t), hip = Zb.P(Zb.J.hip), out = Math.sign(q[0] - hip[0]);
          const f = Math.abs(q[0] - hip[0]) > 6 * hs ? -out : Math.sign(q[0] - ax0) || R.f;
          R.g.go.to = [q[0] - f * 26 * hs, Zb.st.y]; R.g.go.face = f;
          R.g.go.dur = clamp(Math.abs(R.g.go.to[0] - ax0) / (62 * hs), 0.5, 3); R.g.t = Math.max(0, R.T - 0.5 - R.g.go.dur);
          R.A.do.sort((a, b) => a.t - b.t);
        } finally { CUR = prev; }
      }
      S._late38 = null;
    }
    H2_E024S = { addArchery, perchNow, arrowPath, lateArchery };
  }
