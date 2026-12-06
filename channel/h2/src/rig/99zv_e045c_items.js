  // ================================================================ H2-E045 ENGINE PASS C · rig (2026-12-06, motion 55 for the fight fixes; new names otherwise. The fixes are ON at
  // shot / cast motion ≥ 55 only, through H2.MATRIX.E45C.on that the stage sets per mount — every older shot draws exactly as before)
  // Guides: fight-matrix.md "Hand-0 bar + low axe chops (H2-E045 pass C)", cast-items.md "H2-E045 pass C — belt slots, lap hold".
  //   1. LEFT-HAND BAR (hand 0 / `prop2` with a bar-family weapon: steel_bar, pry_bar, fire_axe, hammer, baton, hatchet, ice_axe, crash_axe,
  //      machete, bat …): every bar blow mirrored onto arm 0 (`<blow>_l`: the arms swapped) — pickBlow / candidates / strikePoint answer for
  //      hand 0 with the hand-0 tip, families `bar_l` / `bat_l`. Before, a hand-0 bar strike took the hand-1 blow and missed by ≈ 21 u.
  //   2. LOW AXE CHOPS: a short chopping tool (ice_axe, hatchet, crash_axe, machete) at a head on the floor takes the floor blow whose END
  //      (measured at the tool's own length, not the pose's 34) is nearest the head: bar_ground_chop or the deeper axe_floor45a / b / c
  //      (and their `_l`). Before, the ice axe stopped ≈ 8 u (MK2 sh_s9_018) and the hatchet ≈ 16 u short.
  //   3. POSES lap_hold45 (on a chair / bench / pew: a long gun or pole laid level across the thighs, both hands on it) and lap_hold_floor45
  //      (on the floor, back to a wall, knees up: the long thing across the knees). They set `aim: 0` + `grip2`, so a gun / staff / spear /
  //      pole in hand 1 lies level and hand 0 rests on it.
  //   4. BELT SLOTS: ice_axe hangs on `belt` / `belt2` head up (TOOL_UP21 / TOOL_LEN21 in 90_motion_21_30.js); a stow with no slot named
  //      sends ice_axe (and the hatchet at motion ≥ 55) to its home `belt` → `belt2` (HOME21, read by 92_motion_19_23.js).
  {
    const M = H2_MATRIX;
    if (M && M.BLOWS && !M.E45C) {
      const FLAG = { on: false };
      M.E45C = FLAG;
      const BAR_L = ["swing_high", "bar_chop", "swing_low", "bar_low", "bar_ground_chop", "bar_swing", "bar_backhand", "bar_jab", "bar_thrust",
        "swing_wind", "bar_chop_wind", "bar_low_wind", "bar_ground_wind", "bar_swing_wind", "bar_backhand_wind", "bar_jab_wind"];
      const WIDE = () => [{ ik: [26, 0] }, { ik: [-24, 0] }];
      // the low chops: the arm driven further down (tips at len 30: ≈ [62, −4] · [50, 5] · [52, 16]; at len 18: [54, −12] · [45, −6] · [47, 5])
      const FLOOR = {
        axe_floor45a: () => ({ lean: 44, bob: 22, ht: 22, legs: WIDE(), arms: [{ a: 40, e: 40 }, { a: 55, e: -10 }], ground: true }),
        axe_floor45b: () => ({ lean: 44, bob: 22, ht: 22, legs: WIDE(), arms: [{ a: 40, e: 40 }, { a: 55, e: -30 }], ground: true }),
        axe_floor45c: () => ({ lean: 52, bob: 30, ht: 30, legs: WIDE(), arms: [{ a: 40, e: 40 }, { a: 55, e: -30 }], ground: true }),
      };
      for (const k in FLOOR) { if (POSE[k]) throw new Error("H2 rig: E045C pose name taken: " + k); POSE[k] = FLOOR[k]; }
      const mirror = (k) => { const n = k + "_l"; if (!POSE[k]) return; if (POSE[n]) throw new Error("H2 rig: E045C pose name taken: " + n); POSE[n] = () => { const P = POSE[k](); return P.arms && P.arms.length >= 2 ? { ...P, arms: [P.arms[1], P.arms[0], ...P.arms.slice(2)] } : P; }; };
      for (const k of BAR_L.concat(Object.keys(FLOOR))) mirror(k);
      const L = (row) => row.map(([p, w, f]) => [POSE[p + "_l"] ? p + "_l" : p, w && POSE[w + "_l"] ? w + "_l" : w, f]);
      const BL = { bar: L(M.BLOWS.bar), bat: L(M.BLOWS.bat) };
      const FLOOR_ROWS = [["axe_floor45a", "bar_ground_wind", 1], ["axe_floor45b", "bar_ground_wind", 1], ["axe_floor45c", "bar_ground_wind", 1]];
      const VL = (fam) => (M.VARIANTS[fam] || []).filter(([p]) => POSE[p + "_l"]).map(([p, w, k]) => [p + "_l", w && POSE[w + "_l"] ? w + "_l" : w, k]);
      const VAR_L = { bar_l: VL("bar"), bat_l: VL("bat") };
      const AXE = new Set(["ice_axe", "hatchet", "crash_axe", "machete"]);
      const L_SET = new Set(); for (const f in BL) for (const [p] of BL[f]) L_SET.add(p); for (const f in VAR_L) for (const [p] of VAR_L[f]) L_SET.add(p); for (const k in FLOOR) L_SET.add(k + "_l");
      // the striking end of `len` along the forearm of `hand` (as reach-check / the step-in measure a bar)
      const tipOf = (pose, hand, len) => { const J = joints((POSE[pose] || POSE[String(pose).split("~")[0]])()), h = J.hand[hand], e = J.elbow[hand], a = Math.atan2(h[1] - e[1], h[0] - e[0]); return [h[0] + Math.cos(a) * len, h[1] + Math.sin(a) * len]; };
      const famOfW = (type) => { const W = M.WEAPON[type]; return W && (W.fam === "bar" || W.fam === "bat") ? W : null; };
      const pick0 = M.pickBlow;
      M.pickBlow = (type, headY, o = {}) => {
        const W = FLAG.on && famOfW(type), h0 = !!W && o.hand === 0, axe = !!W && !!o.lying && AXE.has(type);
        if (!h0 && !axe) return pick0(type, headY, o);
        const len = W.len || 30;
        let pool = (h0 ? BL[W.fam] : M.BLOWS[W.fam]).filter((b) => !!b[2] === !!o.lying);
        if (axe) pool = pool.concat(h0 ? L(FLOOR_ROWS) : FLOOR_ROWS);
        let best = null;
        for (const [pose, wind] of pool) { if (!POSE[pose]) continue; const sp = tipOf(pose, h0 ? 0 : 1, len), d = Math.abs(sp[1] - headY); if (!best || d < best.d) best = { pose, wind, sp, d }; }
        if (!best) return pick0(type, headY, o);
        return { pose: best.pose, wind: best.wind, sp: best.sp, tool: W.len || null, fam: h0 ? W.fam + "_l" : W.fam, ground: !!o.lying, off: best.d };
      };
      const cand0 = M.candidates;
      M.candidates = (fam, headY, tol = 13, len, ...rest) => {
        if (!VAR_L[fam]) return cand0(fam, headY, tol, len, ...rest);
        const n = len ?? (fam === "bat_l" ? 44 : 33), out = [];
        for (const [pz, w, k] of VAR_L[fam]) { const sp = tipOf(pz, 0, n), d = Math.abs(sp[1] - headY); if (d <= tol) out.push({ pose: pz, wind: w, kind: k, sp, d }); }
        return out;
      };
      const sp0 = M.strikePoint;
      M.strikePoint = (pose, fam, len) => (L_SET.has(String(pose).split("~")[0]) && (fam === "bar" || fam === "bat" || fam === "bar_l" || fam === "bat_l") ? tipOf(pose, 0, len ?? 33) : sp0(pose, fam, len));
      M.FLEN.bar_l = 33; M.FLEN.bat_l = 44; // hand-written `_l` blows have no FAMILY_OF entry: they stay as written
    }

    // ---- 3. the lap hold (seated, a long gun / pole laid level across the thighs or the raised knees)
    for (const k of ["lap_hold45", "lap_hold_floor45"]) if (POSE[k]) throw new Error("H2 rig: E045C pose name taken: " + k);
    const SITC = () => [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }];
    POSE.lap_hold45 = () => { const p = { lean: 4, bob: 20, ht: 8, legs: SITC() }, J = joints(p), kn = J.knee[1]; return { ...p, arms: [{ a: 30, e: 36 }, { ik: [kn[0] - 12, kn[1] - 4], elbow: "back" }], aim: 0, grip2: [16, 0], elbow2: "down" }; };
    POSE.lap_hold_floor45 = () => { const p = { lean: -8, bob: 40, ht: 6, legs: [{ ik: [22, -1], bend: "up" }, { ik: [17, -1], bend: "up" }] }, J = joints(p), kn = J.knee[1]; return { ...p, arms: [{ a: 30, e: 36 }, { ik: [kn[0] - 6, kn[1] - 4], elbow: "down" }], aim: 0, grip2: [12, 0], elbow2: "down" }; };

    // ---- 5. PROP broom { color? (handle "#b8935a"), head? (bristles "#c9a14a"), band? ("#7a2f22") } — a yard broom: a 66-unit handle (22 behind
    //      the fist, 44 ahead) + a bound bristle head fanning out to 60 past the fist. Held like the staff (a staff technique along the forearm,
    //      else carried upright beside the body, bristles DOWN by the feet); WEAPON broom = staff family, len 58 (a training spear).
    if (PROPS.broom) throw new Error("H2 rig: E045C prop name taken: broom");
    PROPS.broom = (g, o) => {
      o = o || {}; const col = o.color || "#b8935a", hd = o.head || "#c9a14a", B = 22, T = 44, Sg = el("g", {}, g);
      pole(Sg, `M0,${-B} L0,${T}`, col, 3.2, 2);
      el("path", { d: `M-3,${T - 1} L3,${T - 1} L3.4,${T + 3} L-3.4,${T + 3} Z`, fill: o.band || "#7a2f22", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, Sg);
      el("path", { d: `M-3.4,${T + 3} L3.4,${T + 3} L7.6,${T + 16} L-7.6,${T + 16} Z`, fill: hd, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, Sg);
      el("path", { d: `M-1.4,${T + 4} L-3.2,${T + 15.4} M0.4,${T + 4} L0.6,${T + 15.6} M2,${T + 4} L4,${T + 15.4}`, stroke: shadeOf(hd, 0.72), "stroke-width": 0.6, fill: "none", "stroke-linecap": "round" }, Sg);
      g.__place = (J, st) => {
        const pr = (st && st.prop && typeof st.prop === "object" && st.prop.type === "broom" ? st.prop : o) || {}, i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = pr.scale || 1;
        if (J.aim != null && i === 1) { const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (pr.rot || 0); g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(sc)})`); Sg.setAttribute("transform", ""); }
        else { const tl = pr.tilt ?? 10, foot = -h[1] / Math.cos(tl * D2R) / sc; g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(tl + (pr.rot || 0))}) scale(${n2(sc)})`); Sg.setAttribute("transform", `translate(0,${n2(Math.min(0, foot - T - 16))})`); } // carried: the bristles on the floor
        return true;
      };
    };
    if (M && M.WEAPON && !Object.getOwnPropertyDescriptor(M.WEAPON, "broom")) M.WEAPON.broom = { fam: "staff", len: 58 };

    // ---- 4. belt homes (the table is read by the stage's stow)
    const MZ = window.H2 && window.H2.M21;
    if (MZ && MZ.HOME) { if (!MZ.HOME.ice_axe) MZ.HOME.ice_axe = ["belt", "belt2"]; if (!MZ.HOME.hatchet) MZ.HOME.hatchet = ["belt", "belt2"]; }
  }
