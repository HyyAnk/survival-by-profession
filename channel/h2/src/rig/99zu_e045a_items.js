  // ================================================================ H2-E045 ENGINE PASS A · rig items (2026-12-05, no motion level: new names / keys)
  // guide/cast-items.md "H2-E045 pass A — priest kit". Shots / cast without these names / keys draw exactly as before.
  //   PROP crucifix { color? ("#4a2f1e" dark wood), metal? ("#d9b24a" the small brass figure) } — a hand cross held screen-up (lift it with
  //     pose `crucifix_up45`).
  //   PROP ritual_book { color? ("#2f4f8f" small blue book), open?: true (two cream pages fanned up) } — screen-up in the hand (pose `read_book45`).
  //   PROP oil_stock { open?: true (cap off), color? ("#c9ced3" polished tin) } — a tiny screw-top oil vial, screen-up.
  //   PROP processional_cross { bent?: deg | [[t, deg]…] (the shaft kinks at 0.55 of its length toward the leading side), color? ("#6b4a2f" wood),
  //     brass? ("#d4a531") } — a tall brass cross on a long wooden shaft: 32 behind the fist, the head at 68 past it (WEAPON = staff, 68): every
  //     staff_* technique swings it along the forearm; carried in any other pose it stands beside the body, cross UP, foot on the floor.
  //   PROP ice_axe { color? ("#c8a46a" ash), head? ("#8f989f") } — a mountaineer's ice axe in the forearm frame: ash shaft, the curved PICK on −x
  //     (leads every chop), the adze on +x, a steel spike at the butt. WEAPON = bar, 30 (one-handed like the fire axe).
  //   BODY surplice { color? ("#f4f2ec"), len? (0.45: hem from the hip toward the knee) } — a white over-garment with wide bell sleeves, over the
  //     cassock / jeans (list it after the main garment).
  //   BODY armband { arm? (1: the near arm | 0), color? ("#b8322c") } — a plain solid band round the upper arm (no text, no badge).
  //   BODY stoop { deg? (12) } — a stooped old man: the upper body bent forward from the hip whenever he stands / walks upright (side view).
  //   BODY cassock `rolled: true` — the sleeves rolled up to mid-forearm with a turned cuff; without `rolled` the old cassock.
  //   prop key `wrapped: true | "#hex"` on any melee weapon of the fight matrix (except the hammer, which has its own) — a cloth sock pulled over
  //     the head / blade (Day 49 "wrap every blade in socks"): drawn only when the key is set.
  //   POSES anoint_kneel45, anoint_stand45, bless45, crucifix_up45, read_book45, bite45, drag_back45, heave45; CYCLE bell_pull45.
  {
    const nE = (v) => (Math.round(v * 100) / 100).toString();
    for (const k of ["crucifix", "ritual_book", "oil_stock", "processional_cross", "ice_axe"]) if (PROPS[k]) throw new Error("H2 rig: E045A prop name taken: " + k);
    for (const k of ["surplice", "armband", "stoop"]) if (BODY[k]) throw new Error("H2 rig: E045A body name taken: " + k);
    const ink = (g, d, fill, w) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    const ln = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const kvE = (v, t, d) => { if (typeof v === "number") return v; if (!Array.isArray(v) || !v.length) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t < v[i][0]) { const a = v[i - 1], b = v[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } return v[v.length - 1][1]; };

    // ---- crucifix (screen-up, origin = the fist)
    PROPS.crucifix = (g, o) => {
      o = o || {}; const c = o.color || "#4a2f1e", m = o.metal || "#d9b24a";
      ink(g, "M-0.9,3.2 L0.9,3.2 L0.9,-6.6 L4.1,-6.6 L4.1,-8.4 L0.9,-8.4 L0.9,-12.2 L-0.9,-12.2 L-0.9,-8.4 L-4.1,-8.4 L-4.1,-6.6 L-0.9,-6.6 Z", c, 0.7);
      ln(g, "M0,-10.6 L0,-3.4 M-2.6,-7.5 L2.6,-7.5", m, 0.75);
      el("circle", { cx: 0, cy: -10.6, r: 0.55, fill: m }, g);
    };
    PROP_UPRIGHT.add("crucifix");
    // ---- the ritual book (screen-up: held in front of the chest, open or shut)
    PROPS.ritual_book = (g, o) => {
      o = o || {}; const c = o.color || "#2f4f8f";
      if (o.open) {
        ink(g, "M0,-1.2 L-7.4,-2.6 L-7.8,-9.4 L0,-8.2 Z", "#f2ead6", 0.65); ink(g, "M0,-1.2 L7.4,-2.6 L7.8,-9.4 L0,-8.2 Z", "#f6efdc", 0.65);
        ink(g, "M-7.4,-2.6 L-7.8,-1.8 L0,-0.4 L7.8,-1.8 L7.4,-2.6 L0,-1.2 Z", c, 0.6); // the cover under the pages
        ln(g, "M-6,-4.2 L-1.4,-3.4 M-6.1,-5.6 L-1.4,-4.8 M-6.2,-7 L-1.4,-6.2 M1.4,-3.4 L6,-4.2 M1.4,-4.8 L6.1,-5.6 M1.4,-6.2 L6.2,-7", "#9a927f", 0.35);
        return;
      }
      ink(g, "M-3.6,0.6 L3.6,0.6 L3.6,-9.8 L-3.6,-9.8 Z", c, 0.7);
      ln(g, "M-2.6,-0.2 L-2.6,-9", "#dfe4ef", 0.4, { opacity: 0.7 }); // the spine edge
    };
    PROP_UPRIGHT.add("ritual_book");
    // ---- the oil stock (a tiny tin vial, screen-up)
    PROPS.oil_stock = (g, o) => {
      o = o || {}; const c = o.color || "#c9ced3";
      ink(g, "M-1.2,0.4 L1.2,0.4 L1.2,-3.6 L-1.2,-3.6 Z", c, 0.5);
      ln(g, "M-0.5,-0.2 L-0.5,-3.1", "#f6f8fa", 0.3);
      if (o.open) el("ellipse", { cx: 0, cy: -3.6, rx: 1.05, ry: 0.32, fill: "#e8c86a", stroke: INK, "stroke-width": 0.3 }, g); // the oil
      else ink(g, "M-1.35,-3.6 L1.35,-3.6 L1.35,-4.8 L-1.35,-4.8 Z", "#8d9399", 0.45);
    };
    PROP_UPRIGHT.add("oil_stock");
    // ---- the procession candle (screen-up): a white candle in a paper shield, a flame and a warm halo (crowd `hold: "candle"` draws this one)
    if (PROPS.procession_candle) throw new Error("H2 rig: E045A prop name taken: procession_candle");
    PROPS.procession_candle = (g, o) => {
      o = o || {};
      el("circle", { cx: 0, cy: -9.4, r: 6.4, fill: o.color || "#ffb347", opacity: 0.22 }, g);
      el("rect", { x: -0.75, y: -6.2, width: 1.5, height: 7.4, fill: "#f6f3ea", stroke: INK, "stroke-width": 0.4 }, g);
      ink(g, "M-2.4,-2.2 L-3.2,-8.6 L3.2,-8.6 L2.4,-2.2 Z", "#f3e7c8", 0.45);
      el("path", { d: "M0,-6.4 C-1.3,-7.9 -0.7,-9.8 0,-10.8 C0.7,-9.8 1.3,-7.9 0,-6.4 Z", fill: o.color || "#ffcf5a", stroke: "#e08a1e", "stroke-width": 0.35 }, g);
      el("path", { d: "M0,-6.8 C-0.5,-7.6 -0.3,-8.6 0,-9.1 C0.3,-8.6 0.5,-7.6 0,-6.8 Z", fill: "#fff6d8" }, g);
    };
    PROP_UPRIGHT.add("procession_candle");

    // ---- the processional cross (staff family): forearm frame, −32 … 68, the cross head beyond 68
    const PX_T = 68, PX_B = 32, PX_K = -PX_B + 0.55 * (PX_T + PX_B); // the kink point (0.55 of the shaft)
    PROPS.processional_cross = (g, o) => {
      o = o || {};
      const wood = o.color || "#6b4a2f", br = o.brass || "#d4a531";
      const S = el("g", {}, g);
      ln(S, `M0,${-PX_B} L0,${nE(PX_K)}`, INK, 3.5); ln(S, `M0,${-PX_B} L0,${nE(PX_K)}`, wood, 2.1);
      ln(S, `M0.5,${-PX_B + 3} L0.5,${nE(PX_K - 1)}`, "#9a7450", 0.45, { opacity: 0.8 });
      ink(S, `M-1.7,${-PX_B - 0.4} L1.7,${-PX_B - 0.4} L1.5,${-PX_B + 2.4} L-1.5,${-PX_B + 2.4} Z`, br, 0.55); // the brass ferrule
      const U = el("g", {}, S); // everything past the kink (turns with `bent`)
      ln(U, `M0,${nE(PX_K)} L0,${PX_T - 2}`, INK, 3.5); ln(U, `M0,${nE(PX_K)} L0,${PX_T - 2}`, wood, 2.1);
      ink(U, `M-2,${PX_T - 3} L2,${PX_T - 3} L1.6,${PX_T + 1} L-1.6,${PX_T + 1} Z`, br, 0.6); // the knop
      const hd = `M-1.2,${PX_T + 1} L1.2,${PX_T + 1} L1.2,${PX_T + 8.6} L7.6,${PX_T + 8.6} L7.6,${PX_T + 11} L1.2,${PX_T + 11} L1.2,${PX_T + 17} L-1.2,${PX_T + 17} L-1.2,${PX_T + 11} L-7.6,${PX_T + 11} L-7.6,${PX_T + 8.6} L-1.2,${PX_T + 8.6} Z`;
      ink(U, hd, br, 0.8);
      for (const [x, y] of [[0, PX_T + 17.4], [-7.9, PX_T + 9.8], [7.9, PX_T + 9.8]]) el("circle", { cx: x, cy: y, r: 1.1, fill: br, stroke: INK, "stroke-width": 0.45 }, U);
      ln(U, `M0.45,${PX_T + 2.4} L0.45,${PX_T + 15.6} M-6.4,${PX_T + 9.3} L6.2,${PX_T + 9.3}`, "#f5e3a6", 0.4, { opacity: 0.9 });
      const bendAt = (t) => kvE(o.bent, t || 0, 0);
      const setBend = (t) => { const b = bendAt(t); U.setAttribute("transform", b ? `rotate(${nE(b)},0,${nE(PX_K)})` : ""); };
      setBend(0);
      if (Array.isArray(o.bent)) g.__tick = (t) => setBend(t);
      g.__place = (J, st) => { // like the staff: along the forearm in a staff technique, else carried upright (cross UP, foot on the floor)
        const pr = (st && st.prop && typeof st.prop === "object" && st.prop.type === "processional_cross" ? st.prop : o) || {}, i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = pr.scale || 1;
        if (J.aim != null && i === 1) {
          const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (pr.rot || 0);
          g.setAttribute("transform", `translate(${P(h)}) rotate(${nE(ang)}) scale(${nE(sc)})`); S.setAttribute("transform", "");
        } else {
          const tl = pr.tilt ?? 10, foot = -h[1] / Math.cos(tl * D2R) / sc;
          g.setAttribute("transform", `translate(${P(h)}) rotate(${nE(tl + (pr.rot || 0))}) scale(${nE(sc)})`);
          S.setAttribute("transform", `rotate(180) translate(0,${nE(Math.max(-PX_T + 12, Math.min(PX_B, PX_B - foot)))})`);
        }
        return true;
      };
    };
    // ---- the ice axe (bar family): forearm frame, −5 … 30, the pick on −x
    PROPS.ice_axe = (g, o) => {
      o = o || {}; const wood = o.color || "#c8a46a", st = o.head || "#8f989f";
      ln(g, "M0,-5 L0,28", INK, 3.1); ln(g, "M0,-5 L0,28", wood, 1.8); ln(g, "M0.45,-3 L0.45,26", "#ead2a0", 0.4, { opacity: 0.8 });
      ink(g, "M-0.9,-5 L0.9,-5 L0.3,-9.2 L-0.3,-9.2 Z", st, 0.5); // the spike
      ink(g, "M-1.6,26.4 L1.6,26.4 L1.6,31.6 L-1.6,31.6 Z", st, 0.6); // the head's eye
      ink(g, "M-1.6,27.2 C-5,27.6 -9.4,28.8 -13.6,31.6 L-12.6,32.4 C-8.8,30.6 -4.8,30.2 -1.6,30.4 Z", st, 0.7); // the pick, curved, toothed on its lower edge
      ln(g, "M-4.6,30.5 L-4.9,31.2 M-7.2,30.9 L-7.5,31.6 M-9.6,31.6 L-9.9,32.2", INK, 0.35);
      ink(g, "M1.6,27.4 L7.4,26.6 L7.8,31 L1.6,30.6 Z", st, 0.7); // the adze
      ln(g, "M2.6,28 L6.8,27.5", "#e4e8ea", 0.45);
    };
    const M = H2_MATRIX;
    if (M && M.WEAPON) {
      const addW = (k, v) => { if (!Object.getOwnPropertyDescriptor(M.WEAPON, k)) M.WEAPON[k] = v; };
      addW("processional_cross", { fam: "staff", len: PX_T });
      addW("ice_axe", { fam: "bar", len: 30 });
    }

    // ---- `wrapped` on any melee weapon (a cloth sock over the head / blade at the WEAPON tip)
    if (M && M.WEAPON) {
      const SKIP = new Set(["hammer", "hammer_wrapped"]);
      for (const k of Object.keys(PROPS)) {
        const W = M.WEAPON[k]; if (!W || !W.len || SKIP.has(k) || ["longgun", "ext", "wand", "gun"].includes(W.fam)) continue;
        const f0 = PROPS[k];
        const fw = function (g, o) {
          const r = f0.apply(this, arguments);
          if (o && o.wrapped && !o.lying) {
            const L = W.len, c = typeof o.wrapped === "string" ? o.wrapped : "#8a8f99", wd = W.fam === "staff" ? 3.4 : 6.2;
            const d = `M${nE(-wd)},${nE(L - 10)} C${nE(-wd - 1.2)},${nE(L - 2)} ${nE(-wd + 0.4)},${nE(L + 4.2)} 0,${nE(L + 4.6)} C${nE(wd - 0.4)},${nE(L + 4.2)} ${nE(wd + 1.2)},${nE(L - 2)} ${nE(wd)},${nE(L - 10)} Z`;
            const cl = el("g", { class: "h2-wrapped45" }, g);
            ink(cl, d, c, 0.8);
            ln(cl, `M${nE(-wd + 0.4)},${nE(L - 8.4)} L${nE(wd - 0.4)},${nE(L - 8.4)}`, INK, 0.5, { opacity: 0.6 }); // the sock's ribbed top
            ln(cl, `M${nE(-wd * 0.4)},${nE(L - 5)} C${nE(-wd * 0.3)},${nE(L)} ${nE(wd * 0.1)},${nE(L + 2)} ${nE(wd * 0.5)},${nE(L + 2.4)}`, "#ffffff", 0.5, { opacity: 0.35 });
          }
          return r;
        };
        Object.assign(fw, f0);
        PROPS[k] = fw;
      }
    }

    // ---- BODY surplice: the white over-garment with bell sleeves
    BODY.surplice = {
      make: (F, a, g) => {
        const c = a.color || "#f4f2ec";
        const sl = () => el("path", { fill: c, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
        const back = sl(), robe = el("path", { fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), front = sl();
        return { sleeves: [back, front], robe };
      },
      draw: (o, J, a) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const w1 = side ? 4.6 : 6.6, top = add(J.sh, mul(u, 1.4)), hip = add(J.hip, mul(u, 1));
        const kn = lerpP(J.knee[0], J.knee[1], 0.5), hem = lerpP(J.hip, kn, a.len ?? 0.45), hw = side ? 8 : 10;
        o.robe.setAttribute("d", `M${P(add(top, mul(perp, -w1)))} Q${P(add(top, mul(u, 1.2)))} ${P(add(top, mul(perp, w1)))} L${P(add(hip, mul(perp, w1 + 1.6)))} L${P(add(hem, mul(perp, hw)))} Q${P(add(hem, mul(u, -1.4)))} ${P(add(hem, mul(perp, -hw)))} L${P(add(hip, mul(perp, -w1 - 1.6)))} Z`);
        [0, 1].forEach((i) => {
          const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75)), e = J.elbow[i], end = lerpP(e, J.hand[i], 0.55);
          const d1 = sub(e, s0), L1 = Math.hypot(d1[0], d1[1]) || 1, n1 = [-d1[1] / L1, d1[0] / L1];
          const d2 = sub(end, e), L2 = Math.hypot(d2[0], d2[1]) || 1, n2v = [-d2[1] / L2, d2[0] / L2];
          const pts = [add(s0, mul(n1, 2.6)), add(e, mul(n1, 3.4)), add(end, mul(n2v, 6.2)), add(end, mul(n2v, -6.2)), add(e, mul(n1, -3.4)), add(s0, mul(n1, -2.6))];
          o.sleeves[i].setAttribute("d", `M${P(pts[0])} L${P(pts[1])} L${P(pts[2])} Q${P(add(end, mul(d2, 0.12 / L2 * 10)))} ${P(pts[3])} L${P(pts[4])} L${P(pts[5])} Z`);
        });
      },
    };
    // ---- BODY armband
    BODY.armband = {
      make: (F, a, g) => ({ b: el("path", { fill: "none", stroke: INK, "stroke-width": 4.4, "stroke-linecap": "butt" }, g), c: el("path", { fill: "none", stroke: a.color || "#b8322c", "stroke-width": 3.2, "stroke-linecap": "butt" }, g) }),
      draw: (o, J, a) => {
        const i = a.arm === 0 ? 0 : 1, s = J.sh, e = J.elbow[i], d = sub(e, s), L = Math.hypot(d[0], d[1]) || 1, ax = [d[0] / L, d[1] / L], nr = [-ax[1], ax[0]];
        const c = add(s, mul(d, 0.42)), w = 2.9, p0 = add(c, mul(nr, -w)), p1 = add(c, mul(nr, w));
        const dd = `M${P(p0)} L${P(p1)}`; o.b.setAttribute("d", dd); o.c.setAttribute("d", dd);
      },
    };
    // ---- BODY stoop: the upper body bent forward from the hip (a copy of the joints, side view, upright poses only)
    BODY.stoop = {
      make: () => ({}),
      draw: () => {},
      lockArm: (K, a) => {
        if (K.view && K.view !== "side") return;
        const up = K.up || [0, -1]; if (up[1] > -0.86) return; // only near-upright torsos (standing / walking): never a lying / bent pose
        const deg = a.deg ?? 12, r = deg * D2R, ca = Math.cos(r), sa = Math.sin(r), c = K.hip;
        const R = (p) => [c[0] + (p[0] - c[0]) * ca - (p[1] - c[1]) * sa, c[1] + (p[0] - c[0]) * sa + (p[1] - c[1]) * ca];
        const sh0 = K.sh, sh1 = R(sh0);
        K.neck = R(K.neck); K.sh = sh1; K.up = [up[0] * ca - up[1] * sa, up[0] * sa + up[1] * ca];
        if (K.head) K.head = { ...K.head, c: R(K.head.c), ang: (K.head.ang || 0) + deg * 0.5 };
        for (let i = 0; i < 2; i++) {
          const raised = K.hand[i][1] < sh0[1] - 2; // a hand reaching up (a rope, a shelf) stays where it reached: the elbow re-solved
          if (!raised) { K.elbow[i] = R(K.elbow[i]); K.hand[i] = R(K.hand[i]); continue; }
          const l1 = Math.hypot(K.elbow[i][0] - sh0[0], K.elbow[i][1] - sh0[1]) || 15, l2 = Math.hypot(K.hand[i][0] - K.elbow[i][0], K.hand[i][1] - K.elbow[i][1]) || 14, T = K.hand[i];
          const dx = T[0] - sh1[0], dy = T[1] - sh1[1], dist = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy) || 0.01)), base = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
          const e1 = [sh1[0] + l1 * Math.cos(base + al), sh1[1] + l1 * Math.sin(base + al)], e2 = [sh1[0] + l1 * Math.cos(base - al), sh1[1] + l1 * Math.sin(base - al)];
          K.elbow[i] = e1[1] > e2[1] ? e1 : e2; K.hand[i] = [sh1[0] + (dx / (Math.hypot(dx, dy) || 1)) * Math.min(dist, Math.hypot(dx, dy)), sh1[1] + (dy / (Math.hypot(dx, dy) || 1)) * Math.min(dist, Math.hypot(dx, dy))];
        }
      },
    };
    // ---- cassock `rolled: true`: the sleeves end at mid-forearm with a turned cuff
    if (BODY.cassock) {
      const cs0 = BODY.cassock;
      BODY.cassock = Object.assign({}, cs0, {
        make: (F, a, g) => {
          const o = cs0.make(F, a, g);
          if (a && a.rolled) { o._rolled = true; o.cuffs = [0, 1].map(() => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 7.2, "stroke-linecap": "round" }, g), col: el("path", { fill: "none", stroke: a.color || "#1c1c1f", "stroke-width": 5, "stroke-linecap": "round" }, g) })); }
          return o;
        },
        draw: (o, J, ...rest) => {
          cs0.draw(o, J, ...rest);
          if (!o || !o._rolled) return;
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", w1 = side ? 4.4 : 6.4;
          [0, 1].forEach((i) => {
            const s0a = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75)), end = lerpP(J.elbow[i], J.hand[i], 0.38);
            const d = `M${P(s0a)} L${P(J.elbow[i])} L${P(end)}`;
            o.sleeves[i].ink.setAttribute("d", d); o.sleeves[i].col.setAttribute("d", d);
            const fa = sub(J.hand[i], J.elbow[i]), L = Math.hypot(fa[0], fa[1]) || 1, c0 = add(end, mul(fa, -0.6 / L)), c1 = add(end, mul(fa, 1.4 / L));
            const dc = `M${P(c0)} L${P(c1)}`; o.cuffs[i].ink.setAttribute("d", dc); o.cuffs[i].col.setAttribute("d", dc);
          });
        },
      });
    }

    // ---- poses (side view facing right; ik in figure units, feet at 0)
    const POSES45 = {
      anoint_kneel45: () => ({ ...POSE.kneel(), lean: 18, arms: [{ ik: [10, -44], elbow: "down" }, { ik: [26, -28], elbow: "down" }] }),
      anoint_stand45: () => ({ lean: 6, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [10, -46], elbow: "down" }, { ik: [24, -66], elbow: "down" }] }),
      bless45: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { ik: [17, -80], elbow: "down" }] }),
      crucifix_up45: () => ({ lean: 4, legs: [{ a: 10, k: 4 }, { a: -8, k: 2 }], arms: [{ a: 10, e: 10 }, { ik: [30, -84], elbow: "down" }] }),
      read_book45: () => ({ lean: 4, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [13, -50], elbow: "down" }, { ik: [15, -52], elbow: "down" }] }),
      bite45: () => ({ lean: 30, bob: 4, ht: 10, legs: [{ a: 18, k: 14 }, { a: -14, k: 8 }], arms: [{ ik: [26, -58], elbow: "down" }, { ik: [24, -52], elbow: "down" }] }),
      drag_back45: () => ({ lean: 34, bob: 14, ht: 8, legs: [{ a: 30, k: 34 }, { a: -10, k: 24 }], arms: [{ ik: [26, -16], elbow: "down" }, { ik: [24, -14], elbow: "down" }] }),
      heave45: () => ({ lean: 34, bob: 16, legs: [{ a: 34, k: 40 }, { a: -14, k: 30 }], arms: [{ ik: [22, -26], elbow: "down" }, { ik: [24, -28], elbow: "down" }] }),
    };
    for (const k of Object.keys(POSES45)) { if (POSE[k]) throw new Error("H2 rig: E045A pose name taken: " + k); POSE[k] = POSES45[k]; }
    // the bell rope hauled: ph 0 = hands high on the sally (up on the toes), 0.5 = pulled down to the hip, back up by 1 (the rope rides up)
    if (CYCLE.bell_pull45) throw new Error("H2 rig: E045A cycle name taken: bell_pull45");
    CYCLE.bell_pull45 = (ph) => {
      const u = ((ph % 1) + 1) % 1, dn = 0.5 - 0.5 * Math.cos(u * 2 * Math.PI); // 0 up … 1 down
      const hy = -112 + 52 * dn, hx = 9 + 3 * dn;
      return { lean: -3 + 9 * dn, bob: -2 + 7 * dn, legs: [{ a: 6 + 6 * dn, k: 2 + 12 * dn }, { a: -6 - 2 * dn, k: 2 + 8 * dn }], arms: [{ ik: [hx - 1, hy + 4], elbow: "down" }, { ik: [hx, hy], elbow: "down" }] };
    };
  }
