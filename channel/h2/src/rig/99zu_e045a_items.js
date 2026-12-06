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
  //   BODY surplice { color? ("#f4f2ec"), len? (0.42: hem from the hip toward the knee) } — a server's white surplice: short wide A-line, wide
  //     bell sleeves, over the cassock / jeans (list it after the main garment).
  //   BODY armband { arm? (1: the near arm | 0), color? ("#b8322c") } — a plain solid band round the upper arm (no text, no badge).
  //   BODY stoop { deg? (12): the real torso angle } — a stooped old man: the upper body bent forward from the hip whenever he stands / walks
  //     upright (side view); resting arms hang.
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
      // E045 A2 (cast book: it read as a lab coat / white trench coat — long, narrow, one sleeve over the body like a front opening,
      // the hand dots on the panel like buttons): now a server's surplice — a short wide A-line (yoke → flared hem at mid-thigh, no
      // opening line), wide bell sleeves that flare to the mouth and stop above the hand (the hand shows below the cuff). Front / back
      // view: both sleeves over the body, mirrored, nudged out to the yoke corners; side view: the far sleeve behind, the near one over.
      make: (F, a, g) => {
        const c = a.color || "#f4f2ec";
        const sl = () => el("path", { fill: c, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
        const back = sl(), robe = el("path", { fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), f0 = sl(), front = sl();
        return { sleeves: [back, front], f0, robe, F };
      },
      draw: (o, J, a, st) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const w1 = side ? 4.4 : 5.6, top = add(J.sh, mul(u, 1.6));
        const kn = lerpP(J.knee[0], J.knee[1], 0.5), hem = lerpP(J.hip, kn, a.len ?? 0.42), hw = side ? 11.5 : 13;
        // H2-E045 pass F (p03 sh_s3_044_2 / 045, Jory lie_back): lying (|up.y| < 0.6) at motion ≥ 55 the A-line laid in profile read as a big
        // wedge / megaphone. Lying, the robe lies FLAT along the body: on the sky side it hugs the chest (0.85 → 1.15 × the yoke), only the
        // ground side drapes a little onto the floor (0.6 × the flare), and the bell sleeves' mouths are narrower (4.6 instead of 7.4).
        const lyF = !!(o.F && o.F.m55) && Math.abs(u[1]) < 0.6;
        if (lyF) {
          const sky = perp[1] < 0 ? perp : mul(perp, -1);
          o.robe.setAttribute("d", `M${P(add(top, mul(sky, w1 * 0.85)))} Q${P(add(top, mul(u, 1.4)))} ${P(add(top, mul(sky, -w1)))} L${P(add(hem, mul(sky, -hw * 0.6)))} Q${P(add(hem, mul(u, -1.2)))} ${P(add(hem, mul(sky, w1 * 1.15)))} Z`);
        } else
        o.robe.setAttribute("d", `M${P(add(top, mul(perp, -w1)))} Q${P(add(top, mul(u, 1.4)))} ${P(add(top, mul(perp, w1)))} L${P(add(hem, mul(perp, hw)))} Q${P(add(hem, mul(u, -1.2)))} ${P(add(hem, mul(perp, -hw)))} Z`);
        const bell = (i) => {
          const sg = i === 0 ? -1 : 1, h = J.hand[i], rel = sub(h, J.sh), along = -(rel[0] * u[0] + rel[1] * u[1]), lat = rel[0] * perp[0] + rel[1] * perp[1];
          let s0, e, end; const wm = lyF ? 4.6 : 7.4;
          const fa = sub(h, J.elbow[i]), LF = Math.hypot(fa[0], fa[1]) || 1;
          if (!side && along > 14 && Math.abs(lat) < 12) { // front / back, the arm hanging: the bell hangs at the robe's side, the hand pokes out of its mouth
            const n = mul(perp, sg), t0 = add(J.sh, mul(u, -1)), s1 = add(t0, mul(n, w1 + 0.2)), m0 = add(h, mul(u, 0.9));
            const TI = add(s1, mul(n, -2.4)), TO = add(s1, mul(n, 1.4)), MI = add(m0, mul(n, -3.2)), MO = add(add(m0, mul(n, 8.6)), mul(u, -1.2));
            return `M${P(TI)} L${P(MI)} Q${P(add(add(m0, mul(n, 2)), mul(u, -1.4)))} ${P(MO)} Q${P(add(lerpP(TO, MO, 0.55), mul(n, 1.4)))} ${P(TO)} Z`;
          } else {
            s0 = side ? add(J.sh, mul(u, -0.6)) : add(add(J.sh, mul(u, -1)), mul(perp, sg * w1 * 0.85)); e = J.elbow[i];
            end = add(J.elbow[i], mul(fa, Math.max(0.2, (LF - 1.8) / LF))); // the mouth ≈ 1.8 above the hand (the hand peeks out)
          }
          const d1 = sub(e, s0), L1 = Math.hypot(d1[0], d1[1]) || 1, n1 = [-d1[1] / L1, d1[0] / L1];
          const d2 = sub(end, e), L2 = Math.hypot(d2[0], d2[1]) || 1, n2v = [-d2[1] / L2, d2[0] / L2];
          const pts = [add(s0, mul(n1, 2.2)), add(e, mul(n1, 3.8)), add(end, mul(n2v, wm)), add(end, mul(n2v, -wm)), add(e, mul(n1, -3.8)), add(s0, mul(n1, -2.2))];
          return `M${P(pts[0])} L${P(pts[1])} L${P(pts[2])} Q${P(add(end, mul(d2, 1.4 / L2)))} ${P(pts[3])} L${P(pts[4])} L${P(pts[5])} Z`;
        };
        if (side) { o.sleeves[0].setAttribute("d", bell(0)); o.f0.setAttribute("d", ""); o.sleeves[1].setAttribute("d", bell(1)); }
        else { o.sleeves[0].setAttribute("d", ""); o.f0.setAttribute("d", bell(0)); o.sleeves[1].setAttribute("d", bell(1)); }
        // H2-E045 pass E (look2 frame 20, Jory lie_back): a LYING figure's resting hands sat as two ink dots on the white panel and read as
        // coat buttons (look rule). A hand inside the robe's outline while the body lies (|up.y| < 0.6) stays tucked in its bell sleeve
        // (the dot hidden by opacity; display stays with the motion-21 hand code); an arm drawn over the body (`freeArm`) keeps its hand.
        const Fh = o.F && o.F.hands; if (Fh) {
          const lying = Math.abs(u[1]) < 0.6, tl = Math.hypot(hem[0] - top[0], hem[1] - top[1]) || 1;
          for (let i = 0; i < 2; i++) {
            const free = st && (st.freeArm === i || st.freeArm === "both"), rel = sub(J.hand[i], top), al = -(rel[0] * u[0] + rel[1] * u[1]), lt = rel[0] * perp[0] + rel[1] * perp[1];
            const inR = al > 0.5 && al < tl - 0.5 && Math.abs(lt) < w1 + (hw - w1) * (al / tl) - 0.8;
            const hide = lying && !free && inR;
            if (hide) { Fh[i].setAttribute("opacity", 0); o["_hh" + i] = 1; } else if (o["_hh" + i]) { Fh[i].removeAttribute("opacity"); o["_hh" + i] = 0; }
          }
        }
      },
    };
    // ---- BODY armband
    BODY.armband = {
      make: (F, a, g) => ({ b: el("path", { fill: "none", stroke: INK, "stroke-width": 4.4, "stroke-linecap": "butt" }, g), c: el("path", { fill: "none", stroke: a.color || "#b8322c", "stroke-width": 3.2, "stroke-linecap": "butt" }, g) }),
      // E045 A2 (cast book): the stick arm starts at the ONE shoulder point (the chest centre in front / back view) and the garment's torso
      // panel is drawn over the hanging arms — the band at 0.42 of sh→elbow landed mid-chest and read as a badge. Now: the arm's visible
      // shoulder (front / back: the torso corner on that arm's side, like the polo / shirt sleeves), the band 5 units down the upper arm;
      // an arm lying inside the torso panel = hidden behind it: side view → no band, front / back view → the band rides the torso's outer
      // edge (where the hanging arm's outline is). An arm drawn over the body (`freeArm`) always shows it where it is.
      draw: (o, J, a, st) => {
        const i = a.arm === 0 ? 0 : 1, side = J.view === "side", u = J.up, perp = [-u[1], u[0]], sg = i === 0 ? -1 : 1, tw = side ? 4.4 : 6.4;
        const s = side ? J.sh : add(J.sh, mul(perp, sg * tw * 0.75)), e = J.elbow[i], d = sub(e, s), L = Math.hypot(d[0], d[1]) || 1, ax = [d[0] / L, d[1] / L], nr = [-ax[1], ax[0]];
        let c = add(s, mul(ax, Math.min(5, L * 0.45)));
        const free = st && (st.freeArm === i || st.freeArm === "both");
        if (!free) {
          const rel = sub(c, J.sh), along = -(rel[0] * u[0] + rel[1] * u[1]), lat = rel[0] * perp[0] + rel[1] * perp[1], tl = Math.hypot(J.sh[0] - J.hip[0], J.sh[1] - J.hip[1]);
          if (along > -2 && along < tl + 2 && Math.abs(lat) < tw * 0.92) {
            if (side) { o.b.setAttribute("d", ""); o.c.setAttribute("d", ""); return; }
            c = add(c, mul(perp, sg * tw - lat)); // front / back: onto the torso's outer edge on that arm's side
          }
        }
        const w = 2.9, p0 = add(c, mul(nr, -w)), p1 = add(c, mul(nr, w));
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
        // E045 A2: `deg` = the real torso angle from vertical (the pose's own lean counts toward it: a walk leaning 4° bends 14 more);
        // the head pitches only a quarter of the bend (he cranes to look ahead); J.up turns only 40 % so the garment hem stays under the
        // hips (a full turn swung the coat's hem back behind the legs and the whole figure read 25–30°); a resting arm keeps its world
        // direction and moves with the shoulder (hangs down, gravity) instead of turning glued along the bent torso.
        const deg = a.deg ?? 12, cur = Math.atan2(up[0], -up[1]) / D2R, rot = Math.max(0, Math.min(deg + 10, deg - cur));
        if (rot < 0.05) return;
        const r = rot * D2R, ca = Math.cos(r), sa = Math.sin(r), c = K.hip;
        const R = (p) => [c[0] + (p[0] - c[0]) * ca - (p[1] - c[1]) * sa, c[1] + (p[0] - c[0]) * sa + (p[1] - c[1]) * ca];
        const sh0 = K.sh, sh1 = R(sh0), mv = sub(sh1, sh0), ru = rot * 0.4 * D2R, cu = Math.cos(ru), su = Math.sin(ru);
        K.neck = R(K.neck); K.sh = sh1; K.up = [up[0] * cu - up[1] * su, up[0] * su + up[1] * cu];
        if (K.head) K.head = { ...K.head, c: R(K.head.c), ang: (K.head.ang || 0) + rot * 0.25 };
        for (let i = 0; i < 2; i++) {
          const raised = K.hand[i][1] < sh0[1] - 2; // a hand reaching up (a rope, a shelf) stays where it reached: the elbow re-solved
          if (!raised) { K.elbow[i] = add(K.elbow[i], mv); K.hand[i] = add(K.hand[i], mv); continue; }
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
