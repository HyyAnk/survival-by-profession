  // ================================================================ ARCHERY PASS 2026-11-23 (owner: "engine về bắn cung, bắn nỏ … làm cả 3 gói")
  // Rig side. Guide: pipeline/h2/guide/archery.md "Archery pass 2026-11-23". Every item is ADDITIVE: nothing here is drawn or created
  // unless a shot uses it (the bow view wrapper makes its own elements on the first back / front draw only).
  //  1. arrow style `bolt` (the crossbow bolt: short dark shaft, white vanes, steel point) — flies / sticks as OBJ arrow
  //  2. crossbow poses: `xbow_span` (nose down, a foot in the stirrup, the support hand on the crank at the butt) + cycle `xbow_crank`,
  //     `xbow_load` (the bolt laid on the rail); the prop's `span: 0..1` / `latched: true` draw the string on its way back
  //  3. bow poses for retrieving arrows: `bow_reach_low` (bent to a body), `bow_pull_up` (the arrow yanked out, in the draw hand),
  //     `bow_pick` (crouched, the hand to the ground)
  //  4. bows seen from BEHIND (shooting away into the picture) and from the FRONT (at the camera): poses `bow_nock|set|draw|loose_away`
  //     (view back) and `…_toward` (view front); J.bow.view3 → the bow drawn edge-on (a vertical stave), the string to the draw hand,
  //     the arrow along the depth (a short shaft, vanes end-on); ARCH.bowGeo answers for those views (the stage's arrow starts there)
  {
    const A24 = H2_E024;
    const nrm3 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    // ---- 1) the bolt
    A24.ARROW.bolt = { L: 22, shaft: "#2b2b2b", w: 1.0, fletch: "#f2f2ee", fl: 3.6, fh: 1.45, head: "bodkin", headC: "#c9ccd1" };
    // ---- 2) crossbow: spanning with the crank, loading the bolt (gun frame: hand 1 on the pistol grip, `aim` = the bow's angle,
    // `grip2` = the support hand's point in gun units)
    const SPAN = (c) => ({ lean: 26, bob: 14, ht: 18, legs: [{ ik: [17, -5] }, { ik: [-13, 0] }], arms: [{ a: 40, e: 30 }, { ik: [16, -30], elbow: "down" }], aim: 88, grip2: c || [-16, -2], elbow2: "down" });
    Object.assign(POSE, {
      xbow_span: () => SPAN(),
      xbow_load: () => ({ lean: 10, ht: 14, legs: [{ a: 10, k: 4 }, { a: -10, k: 2 }], arms: [{ a: 40, e: 30 }, { ik: [12, -50], elbow: "down" }], aim: 16, grip2: [9, -7.5] }),
    });
    // spanned BY HAND (step span { by: "hand" }): the crossbow on the ground nose down (a stage object), a foot in the stirrup, both hands
    // down at the string (limb height) → pulled up to the latch
    Object.assign(POSE, {
      xbow_hand_low: () => ({ lean: 50, bob: 26, ht: 22, legs: [{ ik: [16, -2] }, { ik: [-14, 0] }], arms: [{ ik: [21, -9.5], elbow: "down" }, { ik: [19, -8.5], elbow: "down" }] }),
      xbow_hand_up: () => ({ lean: 40, bob: 22, ht: 16, legs: [{ ik: [16, -2] }, { ik: [-14, 0] }], arms: [{ ik: [21, -21.5], elbow: "down" }, { ik: [19.5, -20.5], elbow: "down" }] }),
    });
    CYCLE.xbow_crank = (ph) => { const th = ph * 2 * Math.PI; return SPAN([-16 + 2.6 * Math.cos(th), -2 + 2.6 * Math.sin(th)]); };
    // ---- 3) retrieving arrows (the bow held aside in hand 0)
    const LOWL = [{ ik: [14, 0] }, { ik: [-10, 0] }];
    Object.assign(POSE, {
      bow_reach_low: () => ({ lean: 48, bob: 22, ht: 16, legs: LOWL, arms: [{ ik: [6, -40], elbow: "down" }, { ik: [26, -16], elbow: "down" }], bow: { aim: 62, draw: 0, arrow: false } }),
      bow_pull_up: () => ({ lean: 30, bob: 14, ht: 8, legs: LOWL, arms: [{ ik: [6, -44], elbow: "down" }, { ik: [24, -50], elbow: "down" }], bow: { aim: 50, draw: 0, arrow: false, hand: -70 } }),
      bow_pick: () => ({ lean: 52, bob: 30, ht: 18, legs: LOWL, arms: [{ ik: [6, -34], elbow: "down" }, { ik: [27, -5], elbow: "down" }], bow: { aim: 66, draw: 0, arrow: false } }),
    });
    // ---- 4) the bow from behind / in front (view back = shooting AWAY into the picture, view front = AT the camera)
    const LEG3 = () => [{ a: 9, k: 2 }, { a: 9, k: 2 }];
    const v3 = (view, w, arms, bow, ht) => () => ({ view, ht: ht || 0, legs: LEG3(), arms, bow: { view3: w, ...bow } });
    // away: the bow arm reaches forward-left past the head (the bow beside it); toward: the bow hand in front of the face, so the arrow
    // pointing at the lens is short (the point head-on at the grip)
    for (const [w, view, bx] of [["away", "back", -16], ["toward", "front", -5]]) {
      POSE[`bow_nock_${w}`] = v3(view, w, [{ ik: [-13, -62], elbow: "down" }, { ik: [8, -96], elbow: "down" }], { draw: 0, arrow: false, hand: true });
      POSE[`bow_set_${w}`] = v3(view, w, [{ ik: [bx + 2, -72], elbow: "down" }, { ik: [bx + 9, -71], elbow: "down" }], { draw: 0, arrow: true }, 2);
      POSE[`bow_draw_${w}`] = v3(view, w, [{ ik: [bx, -80], elbow: "down" }, { ik: [5, -81], elbow: "down" }], { draw: 1, arrow: true }, 4);
      POSE[`bow_loose_${w}`] = v3(view, w, [{ ik: [bx, -80], elbow: "down" }, { ik: [11, -77], elbow: "down" }], { draw: 0, arrow: false }, 4);
    }
    // ARCH.bowGeo for those views (the stage's arrow object starts at the grip, heading from the draw hand through it)
    const bowGeo0 = A24.bowGeo;
    A24.bowGeo = (J, prop) => {
      const B = J && J.bow;
      if (!(B && B.view3)) return bowGeo0(J, prop);
      const K = A24.BOWS[prop.type] || A24.BOWS.compound_bow, G = J.hand[0], Hd = J.hand[1], d = nrm3([G[0] - Hd[0], G[1] - Hd[1]]);
      return { K, G, d, a: [0, -1], N: Hd, rest: G, pull: B.draw || 0, T1: [G[0], G[1] - K.half], T2: [G[0], G[1] + K.half], arrow: !!B.arrow, hand: null, Hd, view3: B.view3 };
    };
    const P3 = (p) => `${n2(p[0])},${n2(p[1])}`;
    function mk3(g, type, o) {
      const K = A24.BOWS[type], long = K.kind === "long", G = el("g", {}, g), F = el("g", {}, g);
      const sty = (o && o.arrow) || K.arrow, AR = A24.ARROW[sty] || A24.ARROW.hero;
      return { K, G, F, AR, on: false, hidden: null,
        staveI: el("path", { fill: "none", stroke: INK, "stroke-width": long ? 4.2 : 3.4, "stroke-linecap": "round" }, G),
        staveC: el("path", { fill: "none", stroke: (o && o.color) || K.color, "stroke-width": long ? 2.6 : 2, "stroke-linecap": "round" }, G),
        grip: el("path", { fill: "none", stroke: INK, "stroke-width": 4.4, "stroke-linecap": "round" }, G),
        cams: K.kind === "compound" ? [0, 1].map(() => el("circle", { r: 2.2, fill: "#383b40", stroke: INK, "stroke-width": 0.6 }, G)) : [],
        str: el("path", { fill: "none", stroke: K.string, "stroke-width": 0.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, F),
        shaftI: el("path", { fill: "none", stroke: INK, "stroke-width": AR.w + 0.7, "stroke-linecap": "round" }, F),
        shaft: el("path", { fill: "none", stroke: AR.shaft, "stroke-width": AR.w, "stroke-linecap": "round" }, F),
        vane: el("path", { fill: "none", stroke: AR.fletch || AR.shaft, "stroke-width": 1.2, "stroke-linecap": "round" }, F),
        head: el("path", { fill: AR.headC, stroke: INK, "stroke-width": 0.4, "stroke-linejoin": "round" }, F) };
    }
    function draw3(V, g, J, st, o) {
      const pr = (st && st.prop) || o || {}, B = J.bow, G0 = J.hand[0], Hd = J.hand[1], away = B.view3 === "away";
      if (!V.on) {
        V.hidden = [...g.children].filter((c) => c !== V.G && c !== V.F);
        for (const c of V.hidden) c.setAttribute("opacity", 0);
        if (g.__front) g.__front.setAttribute("opacity", 0);
        V.G.setAttribute("opacity", 1); V.F.setAttribute("opacity", 1); V.on = true;
      }
      g.setAttribute("transform", "");
      const FG = g.parentNode && g.parentNode.parentNode; if (FG && V.F.parentNode !== FG) FG.appendChild(V.F);
      const draw = clamp01(B.draw || 0), broken = !!(pr.broken_string || pr.broken), half = V.K.half * 0.92, side = Hd[0] >= G0[0] ? 1 : -1;
      // seen almost end-on (a few degrees off the arrow line): the limbs curve back toward the archer as it draws, thick at the riser,
      // thin at the tips; the riser a block at the grip
      const bend = (2.2 + 6.5 * draw) * side, T1 = [G0[0] + bend, G0[1] - half * (1 - 0.06 * draw)], T2 = [G0[0] + bend * 0.85, G0[1] + half * (1 - 0.06 * draw)];
      const C1 = [G0[0] - bend * 0.35, G0[1] - half * 0.55], C2 = [G0[0] - bend * 0.3, G0[1] + half * 0.55], W = V.K.kind === "long" ? 1.5 : 1.25;
      const limb = (A, C, B, w) => { const n = [1, 0]; return `M${P3([A[0] - w, A[1]])} Q${P3([C[0] - w * 0.6, C[1]])} ${P3([B[0] - 0.2, B[1]])} L${P3([B[0] + 0.2, B[1]])} Q${P3([C[0] + w * 0.6, C[1]])} ${P3([A[0] + w, A[1]])} Z`; };
      const sd = `${limb([G0[0], G0[1] - 3], C1, T1, W)} ${limb([G0[0], G0[1] + 3], C2, T2, W)}`;
      V.staveI.setAttribute("d", sd); V.staveC.setAttribute("d", sd);
      V.staveI.setAttribute("fill", INK); V.staveC.setAttribute("fill", V.staveC.getAttribute("stroke")); V.staveI.setAttribute("stroke-width", 1.2); V.staveC.setAttribute("stroke-width", 0.01);
      V.grip.setAttribute("d", `M${P3([G0[0], G0[1] - 4])} L${P3([G0[0], G0[1] + 4])}`);
      V.cams.forEach((c, i) => { const p = i ? T2 : T1; c.setAttribute("cx", n2(p[0])); c.setAttribute("cy", n2(p[1])); });
      const M = [G0[0] + bend * 1.25, G0[1]];
      V.str.setAttribute("d", broken ? "" : draw > 0.02 ? `M${P3(T1)} L${P3(Hd)} L${P3(T2)}` : `M${P3(T1)} L${P3(M)} L${P3(T2)}`);
      let N = null, tip = null;
      const onStr = B.arrow && !broken && !pr.empty;
      if (onStr) {
        N = draw > 0.02 ? Hd : M;
        const dv = [G0[0] - N[0], G0[1] - N[1]];
        if (away) { // the point runs on into the picture: a little past the grip, small
          tip = [G0[0] + dv[0] * 0.14, G0[1] + dv[1] * 0.14];
          const u = nrm3([tip[0] - N[0], tip[1] - N[1]]), nx = [-u[1], u[0]];
          V.head.setAttribute("d", `M${P3([tip[0] + u[0] * 2.2, tip[1] + u[1] * 2.2])} L${P3([tip[0] + nx[0] * 0.9, tip[1] + nx[1] * 0.9])} L${P3([tip[0] - nx[0] * 0.9, tip[1] - nx[1] * 0.9])} Z`);
        } else { // at the camera: the point head-on at the grip (a diamond), the shaft back to the hand
          tip = G0;
          V.head.setAttribute("d", `M${P3([G0[0], G0[1] - 2.2])} L${P3([G0[0] + 1.7, G0[1]])} L${P3([G0[0], G0[1] + 2.2])} L${P3([G0[0] - 1.7, G0[1]])} Z`);
        }
        const sh = `M${P3(N)} L${P3(tip)}`; V.shaftI.setAttribute("d", sh); V.shaft.setAttribute("d", sh);
        const r = away ? 2.2 : 1.6; // the vanes seen end-on at the nock: a small cross
        V.vane.setAttribute("d", `M${P3([N[0] - r, N[1] - r])} L${P3([N[0] + r, N[1] + r])} M${P3([N[0] - r, N[1] + r])} L${P3([N[0] + r, N[1] - r])}`);
      } else if (B.hand && !broken) { // an arrow drawn from the quiver, upright in the draw hand
        const a = Hd, b = [Hd[0] + 2, Hd[1] - V.AR.L * 0.55];
        V.shaftI.setAttribute("d", `M${P3(a)} L${P3(b)}`); V.shaft.setAttribute("d", `M${P3(a)} L${P3(b)}`);
        V.vane.setAttribute("d", `M${P3([a[0] - 1.4, a[1] + 1])} L${P3([a[0], a[1] - 3])} L${P3([a[0] + 1.4, a[1] + 1])}`); V.head.setAttribute("d", "");
      } else { for (const e of [V.shaftI, V.shaft, V.vane, V.head]) e.setAttribute("d", ""); }
      g.__geo = { G: G0, d: N ? nrm3([G0[0] - N[0], G0[1] - N[1]]) : [0, -1], N: N || M, reel: null, tip: tip || G0, pull: draw };
      return true;
    }
    for (const type of ["compound_bow", "longbow", "fishing_bow"]) {
      const orig = PROPS[type];
      if (!orig) continue;
      PROPS[type] = (g, o) => {
        orig(g, o);
        const place0 = g.__place; let V = null;
        g.__place = (J, st) => {
          const B = J && J.bow;
          if (B && B.view3) { V = V || mk3(g, type, o || {}); return draw3(V, g, J, st, o); }
          if (V && V.on) { for (const c of V.hidden || []) c.setAttribute("opacity", 1); if (g.__front) g.__front.setAttribute("opacity", 1); V.G.setAttribute("opacity", 0); V.F.setAttribute("opacity", 0); V.on = false; }
          return place0(J, st);
        };
      };
    }
  }
