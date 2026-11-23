  // ---- H2-E030 engine pass A (2026-11-07) — strap_load (agent A's block; guide/cast-items.md "H2-E030")
  // { type: "strap_load", a: <actor key: the UPPER carrier — the strap from both his hands>, b: <actor key: the LOWER carrier — his
  //   forearms through the other loop>, load?: "water_drum" (default: a blue drum on its side) | "box" | { type: <prop>, c?: [x, y]
  //   (the prop's own centre, rig units), half? (its half-height under the strap), w? (half-width), rot? (deg), color? }, sag? (16
  //   rig units below the lower end), swing? (1 = the sway amount; 0 = still), jerk?: [t…] (the load jolts on the strap and swings
  //   hard; with `rail: "left" | "right"` it bangs against a rail on that side: an impact burst), color? (the strap, #1d1f22), s?, z? }
  // Drawn every frame between the two actors' hands (H2.strapLine), sorted just in front of the nearer carrier. Poses
  // strap_carry_top / strap_carry_bottom, cycles strap_top_walk / strap_bottom_walk (rig.js H2-E030 block).
  {
    const E30L = { water_drum: { type: "water_drum", c: [-1, 15.6], half: 8.6, w: 12, rot: 90 }, box: { type: null, half: 9, w: 11, rot: 0 } };
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
    const handMid = (A) => (A.handPx ? [(A.handPx[0][0] + A.handPx[1][0]) / 2, (A.handPx[0][1] + A.handPx[1][1]) / 2] : null);
    const forearmMid = (A) => {
      if (!A.J || !A.cur || !A.headPx) return handMid(A);
      const hs = (A.headPx[1] - A.cur.y) / (A.J.head.c[1] || -85), q = [0, 1].map((i) => lerp(A.J.elbow[i][0], A.J.hand[i][0], 0.6)), y = [0, 1].map((i) => lerp(A.J.elbow[i][1], A.J.hand[i][1], 0.6));
      return [A.cur.x + A.cur.face * ((q[0] + q[1]) / 2) * hs, A.cur.y + ((y[0] + y[1]) / 2) * hs];
    };
    OBJ.strap_load = {
      make: (g, o) => {
        const E = { G: el("g", {}, g) }, L0 = typeof o.load === "object" && o.load ? { ...(E30L[o.load.type] || {}), ...o.load } : E30L[o.load || "water_drum"] || E30L.water_drum;
        E.L = L0; E.LG = el("g", {}, E.G); E.LI = el("g", {}, E.LG);
        if (L0.type && H.PROPS[L0.type]) H.PROPS[L0.type](E.LI, { color: L0.color });
        else { el("path", { d: "M-11,-9 L11,-9 L11,9 L-11,9 Z", fill: L0.color || "#b98a55", stroke: H.INK, "stroke-width": 1, "stroke-linejoin": "round" }, E.LI); el("path", { d: "M-11,-9 L-8,-12 L14,-12 L11,-9 M11,9 L14,6 L14,-12", fill: "#9c7246", stroke: H.INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, E.LI); }
        E.ink = el("path", { fill: "none", stroke: H.INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, E.G);
        E.col = el("path", { fill: "none", stroke: o.color || "#1d1f22", "stroke-linejoin": "round", "stroke-linecap": "round" }, E.G);
        E.loops = el("path", { fill: "none", stroke: H.INK, "stroke-linejoin": "round" }, E.G);
        E.bang = el("path", { fill: "none", stroke: "#fff3c4", "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw: (E, o, t, on, S) => {
        const A = S.actors[o.a], B = S.actors[o.b];
        if (!on || !A || !B || !A.cur || !B.cur) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        if (!E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob && o.layer !== "back") ob.sortable = true; }
        o._z = o.z ?? Math.max(A.cur.y, B.cur.y) + 0.5;
        const a = handMid(A), b = forearmMid(B); if (!a || !b) return;
        const hsOf = (X) => (X.J && X.headPx ? Math.abs((X.headPx[1] - X.cur.y) / (X.J.head.c[1] || -85)) : 0), s = o.s || (hsOf(A) && hsOf(B) ? (hsOf(A) + hsOf(B)) / 2 : scaleAt(S.plate, (A.cur.y + B.cur.y) / 2)), L0 = E.L; // the carriers' own size
        // the sway: a slow pendulum + every jerk's hard swing dying out (deterministic in t)
        let sw = (o.swing ?? 1) * 3.2 * Math.sin(t * 2.3 + 0.7), jy = 0, bangK = 0;
        for (const tj of o.jerk || []) { const tau = t - tj; if (tau < 0) continue; sw += 16 * Math.exp(-3.2 * tau) * Math.sin(tau * 9.5) * (o.rail === "left" ? -1 : 1); if (tau < 0.12) jy = 2.4 * s * Math.sin((tau / 0.12) * Math.PI); if (o.rail && tau < 0.22) bangK = Math.max(bangK, 1 - tau / 0.22); }
        const sag = o.sag ?? 16, R = H.strapLine(a, b, { s, sag, half: L0.half ?? 8.6, w: L0.w ?? 11, swing: sw, dx: Math.sin(sw * D2R) * sag * s * 0.6 });
        const c = [R.c[0], R.c[1] + jy];
        const ctr = L0.c || [0, 0];
        E.LI.setAttribute("transform", `translate(${f1(-ctr[0])},${f1(-ctr[1])})`);
        E.LG.setAttribute("transform", `translate(${f1(c[0])},${f1(c[1])}) rotate(${f1((L0.rot || 0) + sw)}) scale(${(s * (L0.scale || 1)).toFixed(3)})`);
        E.ink.setAttribute("d", R.d); E.col.setAttribute("d", R.d); E.ink.setAttribute("stroke-width", f1(2.7 * s)); E.col.setAttribute("stroke-width", f1(1.7 * s));
        E.loops.setAttribute("d", [a, b].map((p) => `M${f1(p[0] - 2.2 * s)},${f1(p[1])} a${f1(2.2 * s)},${f1(1.4 * s)} 0 1,0 ${f1(4.4 * s)},0 a${f1(2.2 * s)},${f1(1.4 * s)} 0 1,0 ${f1(-4.4 * s)},0`).join(" ")); E.loops.setAttribute("stroke-width", f1(1.1 * s));
        if (bangK > 0) { // the load bangs on the rail: a short white burst at its side
          const sd = o.rail === "left" ? -1 : 1, p = [c[0] + sd * (L0.w ?? 11) * s, c[1]]; let d = "";
          for (let i = 0; i < 6; i++) { const an = (-60 + i * 24) * D2R, r0 = 3 * s, r1 = (6 + 5 * (1 - bangK)) * s; d += `M${f1(p[0] + sd * Math.cos(an) * r0)},${f1(p[1] + Math.sin(an) * r0)} L${f1(p[0] + sd * Math.cos(an) * r1)},${f1(p[1] + Math.sin(an) * r1)} `; }
          E.bang.setAttribute("d", d); E.bang.setAttribute("stroke-width", f1(1.4 * s)); E.bang.setAttribute("opacity", bangK.toFixed(2));
        } else E.bang.setAttribute("opacity", 0);
      },
    };
  }
  // ---- H2-E030 engine pass A END
  // ===== H2-E030 set pieces (agent B) ===== (unemployed × zombie, 2026-11-07). Guides: guide/vehicles.md "H2-E030" (scooter),
  // guide/set-pieces.md "H2-E030" (roll_cage, coins, coin_carpet, scaffold, scaffold_hatch, phone_ui delivery, door_hands,
  // foil_blanket), guide/boats.md "H2-E030" (houseboat). All additive: new OBJ types / BOAT kind / phone app — a shot without them
  // renders exactly as before. Hooks: mount chained on H2_E025.mount (no-op for shots without these objects); OBJ.boat.draw and
  // OBJ.phone_ui make / draw wrapped (they call the old code untouched unless kind "houseboat" / app "delivery").
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const PK = (g, d, fill, w, ex) => el("path", Object.assign({ d, fill: fill || "none", stroke: INK, "stroke-width": w ?? 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, ex || {}), g);
    const LN = (g, d, col, wi, wc) => { const G = el("g", {}, g); if (wi) el("path", { d, fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); if (wc) el("path", { d, fill: "none", stroke: col, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, G); return G; };
    const kv30 = (v, t, d0) => (v == null ? d0 : typeof v === "number" ? v : v === true ? 1 : keyAt(v, t, d0));
    const tl30 = (v) => (v == null ? [] : typeof v === "number" ? [v] : v.map((q) => (Array.isArray(q) ? q[0] : q)));
    // a time list or ranges: [t…] (each `dur` s long) | [[t0, t1]…] → on at t?
    const on30 = (v, t, dur) => (v === true ? true : !v ? false : (Array.isArray(v) ? v : [v]).some((q) => (Array.isArray(q) ? t >= q[0] && t < q[1] : t >= q && t < q + dur)));
    const since30 = (v, t, dur) => { let a = -1; for (const q of Array.isArray(v) ? v : v != null ? [v] : []) { const t0 = Array.isArray(q) ? q[0] : q, t1 = Array.isArray(q) ? q[1] : q + dur; if (t >= t0 && t < t1) a = t - t0; } return a; };
    const hh30 = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const star30 = (cx, cy, r1, r2, n, rot) => { let d = ""; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r1 : r2, a = rot + (i * Math.PI) / n; d += `${i ? "L" : "M"}${f1(cx + Math.cos(a) * r)},${f1(cy + Math.sin(a) * r)} `; } return d + "Z"; };
    const defHidden30 = (name) => { if (!OBJ[name]) Object.defineProperty(OBJ, name, { value: { make: () => ({}), draw: () => {} }, enumerable: false }); };
    defHidden30("__layer30");
    const layer30 = (S, z) => { const o = { type: "__layer30", z }, g = el("g", {}, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; };
    const sOf30 = (S, o, y, x) => (o.s || (S && S.plate ? scaleAt(S.plate, y, x) : 1)) * (o.scale || 1);
    // an actor's joint in stage px from the frame just drawn ("hand0" | "hand1" | "foot0" | "foot1" | "head" | "hip" | "neck")
    function jointPx30(S, key, at) {
      const A = S && S.actors[key]; if (!A || !A.cur || !A.J || A.cur.hidden) return null;
      const J = A.J, hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), f = A.cur.face || 1;
      const q = at === "hand0" ? J.hand[0] : at === "hand1" ? J.hand[1] : at === "foot0" ? J.foot[0] : at === "foot1" ? J.foot[1] : at === "hip" ? J.hip : at === "neck" ? J.neck : at === "head" ? J.head && J.head.c : J.hand[1];
      if (!q) return null;
      return [A.cur.x + f * q[0] * hs, A.cur.y + q[1] * hs];
    }

    // ---------------------------------------------------------------- shared: a path on the plate, measured in ground units
    // points (stage px) → a Catmull-Rom curve; length in rig units (px / the plate's scale at each piece), so a thing rolling along it
    // keeps a real ground speed while it shrinks into the distance / grows toward the camera
    function pathBuild30(pts, S, sFix) {
      const P = [], n = pts.length;
      for (let i = 0; i < n - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
        for (let k = 0; k < 16; k++) { const u = k / 16, u2 = u * u, u3 = u2 * u, q = [0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3)); if (p1[2] != null && p2[2] != null) q.push(lerp(p1[2], p2[2], u)); P.push(q); }
      }
      P.push(pts[n - 1].slice());
      const Lu = [0], Lp = [0];
      for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), sm = sFix || (P[i][2] != null ? (P[i][2] + P[i - 1][2]) / 2 : 0) || (S && S.plate ? scaleAt(S.plate, (P[i][1] + P[i - 1][1]) / 2, (P[i][0] + P[i - 1][0]) / 2) : 1) || 1; Lp.push(Lp[i - 1] + d); Lu.push(Lu[i - 1] + d / sm); }
      // the facing at each sample: the last clearly sideways heading (a stretch toward / away from the camera keeps it)
      const F = []; let fl = 0; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], d = Math.hypot(dx, b[1] - a[1]) || 1; if (Math.abs(dx / d) > 0.2) fl = dx > 0 ? 1 : -1; F.push(fl); }
      const f0 = F.find((v) => v) || 0; for (let i = 0; i < F.length && !F[i]; i++) F[i] = f0;
      return { P, Lu, Lp, F, total: Lu[Lu.length - 1] };
    }
    function pathAt30(B, l) {
      l = clamp(l, 0, B.total); let lo = 0, hi = B.Lu.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B.Lu[m] <= l) lo = m; else hi = m; }
      const a = B.P[lo], b = B.P[hi], u = (l - B.Lu[lo]) / Math.max(1e-6, B.Lu[hi] - B.Lu[lo]), tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1;
      return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), tx: tx / d, ty: ty / d, lp: lerp(B.Lp[lo], B.Lp[hi], u), f: B.F[u < 0.5 ? lo : hi], i: lo, s: a[2] != null && b[2] != null ? lerp(a[2], b[2], u) : null };
    }
    const psc30 = (S, o, p) => (p.s != null && !o.s ? p.s * (o.scale || 1) : sOf30(S, o, p.y, p.x));
    const heading30 = (B, l) => { const p = pathAt30(B, l); return Math.atan2(p.ty, p.tx); };

    // ================================================================ scooter (E030 #1)
    // { type: "scooter", id, x, y (wheels on the ground), s?, face?, color? (#c8322a red; the young rider's teal #1f8a8a), box?: true
    //   (a cube delivery box on the rear rack), boxColor?, moves?: [{ at, dur, to: [x, y], ease? }] | path?: { points: [[x, y]…], at?,
    //   dur? (eased) | speed? (u/s, 260) + ramp? (s to reach it, 0.8) }, lean? (max deg, 14: leans into the path's curves by its speed),
    //   tilt?: [[t, deg]], run?: [[t0, t1]] | true (engine running), kickstart?: { at, tries? (2), gap? (0.7) } (coughs, catches on the
    //   last try → runs on), lights?: [[t0, t1]] | true (headlamp + beam), horn?: [t…] | [[t0, t1]] (ring waves at the bars), bump?:
    //   [t…] (the front wheel rides over something: the nose kicks up), fallen?: true | [[t, 0..1]] (lying on its side; with run the
    //   rear wheel spins and it roars: smoke, shake), pin?: "<actor>" (lies across that actor's legs: fallen, drawn in front of him),
    //   wreck?: true (twisted front wheel, bent bars, cracked shield), z? } — 100 × 80 rig units (a person = 100). Riders: `ride: "<id>"`,
    //   seat "rider" (driver) | "pillion" (back): poses ride_scooter / ride_scooter_pillion (feet on the floor / pegs, hands on the
    //   grips / round the rider's waist), carried, leaned and bumped with it.
    const SCO = { wr: 11, rear: -30, front: 33, seats: { rider: [-16, 0], pillion: [-33, 0] }, alias: { driver: "rider", back: "pillion", passenger: "pillion" }, exhaust: [-51, -17] };
    if (!POSE.ride_scooter) POSE.ride_scooter = () => ({ lean: 12, bob: -4, legs: [{ ik: [24, -17] }, { ik: [22, -17] }], arms: [{ ik: [29, -66], elbow: "down" }, { ik: [30, -67], elbow: "down" }] });
    if (!POSE.ride_scooter_pillion) POSE.ride_scooter_pillion = () => ({ lean: 6, bob: -5, legs: [{ ik: [19, -19] }, { ik: [17, -20] }], arms: [{ ik: [19, -62], elbow: "down" }, { ik: [21, -63], elbow: "down" }] });
    function scKick(o) { const K = o.kickstart; if (!K) return null; const n = K.tries ?? 2, gap = K.gap ?? 0.7, at = K.at ?? 0; return { tries: Array.from({ length: n }, (_, i) => at + i * gap), caught: at + (n - 1) * gap }; }
    function scRun(o, t) { if (o.run === true) return true; if (inRanges(Array.isArray(o.run) ? o.run : null, t)) return true; const K = scKick(o); return !!(K && t >= K.caught && (o.stop == null || t < o.stop)); }
    // C pass (2026-11-07): the kick-start lever and the rider's leg on it. Per try the rider's near foot lifts onto the lever
    // (scooter_kick_up, 0.3 s before), stamps it down at the try time (scooter_kickstart: the cough), holds, then lifts for the next
    // try or settles back on the floor once it catches. The lever pedal follows the sole while the foot is on it, else stands up.
    // A rider at seat "rider" gets this automatically unless the shot gives that actor its own pose steps (do: [{ pose }]).
    let SC30N = 0;
    const SC_KICK = { pivot: [-19, -15], len: 13.8, up: Math.atan2(-12, -7), down: Math.atan2(11, -8) - 2 * Math.PI, pedalUpY: -27, pedalDnY: -4 };
    function scKickKeys(o) {
      if (o._scKK) return o._scKK; const K = scKick(o), ks = [];
      if (K) K.tries.forEach((tk, i) => { const nx = K.tries[i + 1]; if (!i) ks.push([tk - 0.42, "R"]); ks.push([tk - 0.12, "U"], [tk, "D"], [tk + 0.16, "D"]); if (nx == null) ks.push([tk + 0.6, "R"]); else if (nx - 0.42 - (tk + 0.16) > 0.3) ks.push([nx - 0.42, "R"]); });
      return (o._scKK = ks);
    }
    const lp30 = (A, B, u) => { const L = (a, b) => (typeof a === "number" && typeof b === "number" ? lerp(a, b, u) : Array.isArray(a) && Array.isArray(b) && a.length === b.length ? a.map((v, i) => L(v, b[i])) : a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b) ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, k in a && k in b ? L(a[k], b[k]) : u < 0.5 ? a[k] ?? b[k] : b[k] ?? a[k]])) : u < 0.5 ? a : b); return L(A, B); };
    const scKP = (k) => { const R = POSE.ride_scooter(); if (k === "R") return R; const P = POSE[k === "U" ? "scooter_kick_up" : "scooter_kickstart"]; if (P) return P(); return { ...R, legs: [{ ik: k === "U" ? [-6, -38] : [-10, -8] }, R.legs[1]] }; };
    // the rider's pose at t (null outside the kick), and how far down the lever is (0 up … 1 stamped)
    function scKickAt(o, t) {
      const ks = scKickKeys(o); if (!ks.length || t < ks[0][0] || t >= ks[ks.length - 1][0]) return null;
      let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++;
      const [ta, a] = ks[i], [tb, b] = ks[i + 1], v = clamp((t - ta) / Math.max(1e-3, tb - ta), 0, 1), u = a === "U" && b === "D" ? EASE.in(v) : smooth(v);
      const pose = lp30(scKP(a), scKP(b), u), ft = pose.legs && pose.legs[0] && pose.legs[0].ik;
      let lever = 0; if (ft) { const sole = ft[1] + 4; lever = clamp((sole - SC_KICK.pedalUpY) / (SC_KICK.pedalDnY - SC_KICK.pedalUpY), 0, 1) * clamp((2 - ft[0]) / 8, 0, 1); }
      return { pose, lever };
    }
    // lying on its side (fallen): the side silhouette turned ~85° about its long axis onto the ground, toward the camera by default
    // (fallDir: -1 = away) — handlebar and seat toward the camera, the wheels flat ellipses, the near side 11 u off the ground
    function scFall30(o, lv) { const ph = lv * 85 * D2R, ky = o.fallSlant ?? 0.45, away = o.fallDir === -1; return { sy: Math.cos(ph) + (away ? 1 : -1) * ky * Math.sin(ph), yo: -14 * Math.sin(ph), ys: -5 * Math.sin(ph) }; }
    function scState(o, t, S) {
      if (o._scT === t && o._scS) return o._scS;
      let x = o.x, y = o.y, f = o.face || 1, rot = 0, dist = 0;
      if (o.path && o.path.points && o.path.points.length > 1) {
        const B = o._scB || (o._scB = pathBuild30(o.path.points, S, o.s)), a = o.path.at ?? 0;
        const lAt = (tt) => { if (o.path.dur) return B.total * (EASE[o.path.ease || "inOut"] || EASE.inOut)(seg(tt, a, a + o.path.dur)); const v = o.path.speed ?? 260, r = o.path.ramp ?? 0.8, u = Math.max(0, tt - a); return Math.min(B.total, v * (u < r ? (u * u) / (2 * r) : u - r / 2)); };
        const l = lAt(t), p = pathAt30(B, l); x = p.x; y = p.y; dist = p.lp; if (p.f) f = p.f; if (p.s != null && !o.s) o._scPs = p.s;
        if (o.lean !== 0) {
          const h = 0.05, vpx = Math.abs(pathAt30(B, lAt(t + h)).lp - pathAt30(B, lAt(t - h)).lp) / (2 * h), dl = 10;
          let dth = heading30(B, l + dl) - heading30(B, l - dl); dth = Math.atan2(Math.sin(dth), Math.cos(dth));
          const s0 = sOf30(S, o, y, x), dlp = Math.max(1, pathAt30(B, l + dl).lp - pathAt30(B, l - dl).lp), k = dth / dlp;
          rot = clamp(Math.atan((vpx * vpx * k) / (558 * s0)) / D2R, -(o.lean ?? 14), o.lean ?? 14);
        }
      } else if (!o.pin) { [x, y] = tractorAt(o, t); dist = x - o.x; }
      let lv = o.fallen === true || o.pin ? 1 : Array.isArray(o.fallen) ? clamp(keyAt(o.fallen, t, 0), 0, 1) : 0, z = o.z;
      if (o.pin && S) { const A = S.actors[o.pin], a0 = jointPx30(S, o.pin, "foot0"), a1 = jointPx30(S, o.pin, "foot1"); const hp = jointPx30(S, o.pin, "hip"); if (a0 && a1) { const fx = (a0[0] + a1[0]) / 2, dir = hp ? Math.sign(fx - hp[0]) || 1 : 1, s1 = sOf30(S, o, A.cur.y, fx); x = fx + dir * 22 * s1 + (o.dx || 0); y = Math.max(a0[1], a1[1]) + 3 + (o.dy || 0); z = o.z ?? (A.cur.z ?? A.cur.y) + 1; } }
      const s = o.path && o._scPs != null && !o.s ? o._scPs * (o.scale || 1) : sOf30(S, o, y, x), run = scRun(o, t);
      rot += keyAt(o.tilt, t, 0);
      // body motion (local units): engine vibration, kick-start coughs (a jolt + a dark puff), bumps (nose up about the rear wheel)
      let vib = run ? Math.sin(t * 88) * (lv > 0.5 ? 1.2 : 0.45) : 0, cough = -1;
      const K = scKick(o); if (K) for (const tk of K.tries) { const u = t - tk; if (u >= 0 && u < 0.45) { cough = u; vib += -Math.sin(Math.min(1, u / 0.12) * Math.PI) * 1.6 + (u > 0.12 ? Math.sin(u * 60) * 0.8 * (1 - u / 0.45) : 0); } }
      let bump = 0; for (const tb of tl30(o.bump)) { const u = t - tb; if (u >= 0 && u < 0.5) bump = Math.max(bump, 7 * Math.sin(Math.min(1, u / 0.12) * Math.PI / 2) * (u < 0.12 ? 1 : Math.max(0, 1 - (u - 0.12) / 0.38))); }
      const st = { x, y, s, f, rot, vib, cough, bump, lv, run, dist, z: z ?? y, fo: { fallSlant: o.fallSlant, fallDir: o.fallDir } };
      o._scT = t; o._scS = st; return st;
    }
    // a local point (scooter units) → stage px with this frame's transform
    function scPt(st, q) { let [x, y] = q; if (st.bump) { const r = -st.bump * D2R, dx = x - SCO.rear, c = Math.cos(r), sn = Math.sin(r); [x, y] = [SCO.rear + dx * c - y * sn, dx * sn + y * c]; } y += st.vib; if (st.lv) { const q = scFall30(st.fo || {}, st.lv); y = q.yo + y * q.sy; } const r = st.rot * D2R, px = st.f * x * st.s, py = y * st.s; return [st.x + px * Math.cos(r) - py * Math.sin(r), st.y + px * Math.sin(r) + py * Math.cos(r)]; }
    function makeScooter(g, o) {
      const E = { g: el("g", {}, g) }, col = o.color || "#c8322a", dk = shadeHex(col, 0.72), steel = "#9aa3ab";
      E.beam = el("path", { d: "M37,-63 L170,-86 L170,-26 Z", fill: "#fff3c0", opacity: 0 }, E.g);
      E.shadow = el("ellipse", { cx: -4, cy: 2, rx: 54, ry: 9, fill: "#000", opacity: 0 }, E.g);
      // lying on its side (C pass): a near-black copy of the body (<use>) under the upper side = the thickness of the machine
      E.slab = el("use", { opacity: 0, style: "filter:grayscale(1) brightness(0.28)" }, E.g);
      E.body = el("g", {}, E.g);
      { const bid = "sc30b" + (++SC30N); E.body.setAttribute("id", bid); E.slab.setAttribute("href", "#" + bid); }
      const B = E.body;
      // wheels (behind the body): tyre, grey rim, hub + three spokes that turn
      const wheel = (cx) => { const w = el("g", {}, B); el("circle", { r: SCO.wr, fill: "#222", stroke: INK, "stroke-width": 2.4 }, w); el("circle", { r: 6, fill: "#aeb5bb", stroke: INK, "stroke-width": 1.4 }, w); const sp = el("g", {}, w); for (let k = 0; k < 3; k++) el("path", { d: `M0,0 L${f1(5.5 * Math.cos(k * 2.094))},${f1(5.5 * Math.sin(k * 2.094))}`, stroke: INK, "stroke-width": 1.3 }, sp); el("circle", { r: 1.6, fill: INK }, w); return { w, sp, cx }; };
      E.wr = wheel(SCO.rear);
      if (o.wreck) { E.wf = { w: el("g", {}, B), sp: null, cx: SCO.front }; el("ellipse", { rx: SCO.wr, ry: 6, fill: "#222", stroke: INK, "stroke-width": 2.4, transform: "rotate(38)" }, E.wf.w); el("ellipse", { rx: 6, ry: 3, fill: "#aeb5bb", stroke: INK, "stroke-width": 1.4, transform: "rotate(38)" }, E.wf.w); }
      else E.wf = wheel(SCO.front);
      // exhaust under the rear (behind the body), the kick lever, the pillion peg
      LN(B, "M-12,-15 L-44,-14 C-48,-14 -50,-15 -51,-17", "#5b6166", 4.2, 2.2);
      PK(B, "M-18,-20 L-11,-20", "none", 2.4);
      // the body: rear cowl over the back wheel, step-through floor, leg shield up to the headset
      PK(B, "M-52,-26 C-54,-36 -50,-43 -42,-44 L-4,-44 C0,-43 2,-36 0,-27 L-1,-18 L21,-18 L25,-55 C26,-61 32,-62 34,-57 L35,-30 C35,-24 31,-20 26,-17 L22,-13 L-4,-13 C-10,-13 -14,-17 -18,-21 C-22,-25 -26,-26 -32,-26 Z", col, 2.6);
      el("path", { d: "M-1,-18 L21,-18 L22,-14 L-2,-14 Z", fill: "#2f3337" }, B); // the rubber floor mat
      el("path", { d: "M23,-24 L26.5,-52", stroke: dk, "stroke-width": 2.2, fill: "none", "stroke-linecap": "round" }, B);
      el("path", { d: "M-46,-30 C-40,-34 -20,-35 -6,-33", stroke: dk, "stroke-width": 1.6, fill: "none", "stroke-linecap": "round" }, B);
      if (o.wreck) PK(B, "M27,-50 L30,-44 L28,-40 L31,-35 M33,-48 L30,-44", "none", 1.4);
      // front mudguard, the fork
      PK(B, o.wreck ? "M25,-20 C27,-26 38,-30 44,-25 L42,-21 C38,-25 30,-24 28,-17 Z" : "M24,-20 C26,-27 40,-27 43,-19 L40,-17 C38,-23 28,-23 27,-17 Z", col, 2);
      LN(B, o.wreck ? "M34,-27 L31,-14" : "M34,-27 L33,-11", "#7b838a", 3.2, 1.4);
      // seat, rear rack (+ the delivery box), tail light
      PK(B, "M-42,-44 C-43,-48 -40,-50 -34,-50 L-6,-49 C-2,-49 -1,-46 -3,-44 Z", "#262626", 2);
      LN(B, "M-51,-49 L-32,-49 M-48,-49 L-45,-43", steel, 3, 1.6);
      if (o.box) { const bc = o.boxColor || "#e2ddd0"; PK(B, "M-56,-76 L-27,-76 L-27,-50 L-56,-50 Z", bc, 2.4); el("path", { d: "M-56,-71 L-27,-71", stroke: shadeHex(bc, 0.72), "stroke-width": 1.6 }, B); PK(B, "M-46,-79 L-37,-79", "none", 2.2); }
      el("rect", { x: -54.5, y: -38, width: 3.2, height: 6, rx: 1, fill: "#d23b2f", stroke: INK, "stroke-width": 1 }, B);
      // headset, headlamp, mirror, handlebar + grip (bent down when wrecked)
      PK(B, "M18,-62 L33,-64 C35,-64 36,-61 35,-59 L20,-57 Z", col, 2);
      E.lamp = el("circle", { cx: 35.6, cy: -61.4, r: 3.2, fill: "#cfd3d6", stroke: INK, "stroke-width": 1.3 }, B);
      LN(B, "M22,-63 L19,-76", "#5b6166", 2, 0.9); el("ellipse", { cx: 19, cy: -77.5, rx: 3.4, ry: 2.2, fill: "#cfd8de", stroke: INK, "stroke-width": 1.3 }, B);
      LN(B, o.wreck ? "M21,-62 L14,-58" : "M21,-62 L12,-66", "#5b6166", 3.6, 1.8);
      PK(B, o.wreck ? "M14,-58 L10,-56" : "M13,-66 L9,-67.5", "none", 4.6);
      E.grip = o.wreck ? [12, -57] : [11, -66.5];
      // the kick-start lever on the near side of the engine cover (C pass): steel arm + pedal, pivot boss
      E.lever = LN2(B, "#aeb5bb", 3.6, 1.6);
      el("circle", { cx: SC_KICK.pivot[0], cy: SC_KICK.pivot[1], r: 2.2, fill: "#5b6166", stroke: INK, "stroke-width": 1.2 }, B);
      // lying on its side: a dark copy of the silhouette near the ground under the upper side = the thickness of the machine (C pass)
      E.lamp.setAttribute("data-k", "lamp");
      // exhaust puffs, kick-start coughs, horn rings (local units)
      E.puffs = Array.from({ length: 6 }, () => el("circle", { r: 3, fill: "#8a8f94", opacity: 0 }, E.g));
      E.cough = Array.from({ length: 3 }, () => el("circle", { r: 4, fill: "#4a4d50", opacity: 0 }, E.g));
      E.rings = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, E.g));
      return E;
    }
    function drawScooter(E, o, t, on, S) {
      E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
      const st = scState(o, t, S); o._z = st.z;
      const FL = st.lv ? scFall30(o, st.lv) : null;
      E.g.setAttribute("transform", `translate(${f2(st.x)},${f2(st.y)})` + (st.rot ? ` rotate(${f2(st.rot)})` : "") + ` scale(${f3(st.f * st.s)},${f3(st.s)})`);
      E.body.setAttribute("transform", (FL ? `translate(0,${f2(FL.yo)}) scale(1,${f3(FL.sy)}) ` : "") + (st.bump ? `rotate(${f2(-st.bump)},${SCO.rear},0) ` : "") + `translate(0,${f2(st.vib)})`);
      E.slab.setAttribute("opacity", FL && st.lv > 0.6 ? 1 : 0); if (FL) E.slab.setAttribute("transform", `translate(0,${f2(FL.ys - FL.yo)})`);
      E.shadow.setAttribute("opacity", f3(0.22 * st.lv)); E.shadow.setAttribute("ry", f1(3 + 9 * st.lv));
      { const kk = scKickAt(o, t), lv = kk ? kk.lever : 0, a = lerp(SC_KICK.up, SC_KICK.down, lv), [px, py] = SC_KICK.pivot, ex = px + Math.cos(a) * SC_KICK.len, ey = py + Math.sin(a) * SC_KICK.len, nx = -Math.sin(a) * 2.6, ny = Math.cos(a) * 2.6;
        setLN2(E.lever, `M${f1(px)},${f1(py)} L${f1(ex)},${f1(ey)} M${f1(ex - nx * 0.4 - 2.2)},${f1(ey - ny * 0.4)} L${f1(ex + 2.6)},${f1(ey)}`); }
      const roll = st.dist / (SCO.wr * st.s) / D2R * st.f, spin = st.lv > 0.5 && st.run ? t * 1700 : 0;
      E.wr.w.setAttribute("transform", `translate(${SCO.rear},${-SCO.wr})`); E.wr.sp.setAttribute("transform", `rotate(${f1(roll + spin)})`);
      E.wf.w.setAttribute("transform", `translate(${SCO.front},${-SCO.wr})`); if (E.wf.sp) E.wf.sp.setAttribute("transform", `rotate(${f1(roll)})`);
      const lit = on30(o.lights, t, 1e9) && st.lv < 0.5;
      E.lamp.setAttribute("fill", lit ? "#fff6c8" : "#cfd3d6"); E.beam.setAttribute("opacity", lit ? 0.22 : 0);
      const roar = st.run && st.lv > 0.5;
      const EX = FL ? [SCO.exhaust[0], FL.yo + SCO.exhaust[1] * FL.sy] : SCO.exhaust;
      E.puffs.forEach((p, k) => { const age = (t * (roar ? 2.2 : 1.5) + k / 6) % 1, [ex, ey] = EX; p.setAttribute("cx", f1(ex - age * (roar ? 34 : 22))); p.setAttribute("cy", f1(ey - age * (roar ? 22 : 12))); p.setAttribute("r", f1((roar ? 4 : 2.4) + age * (roar ? 12 : 7))); p.setAttribute("opacity", st.run ? f3((roar ? 0.6 : 0.42) * (1 - age)) : 0); });
      E.cough.forEach((p, k) => { const u = st.cough - k * 0.05; if (u < 0 || u > 0.7) { p.setAttribute("opacity", 0); return; } const [ex, ey] = EX; p.setAttribute("cx", f1(ex - 4 - u * 30 - k * 4)); p.setAttribute("cy", f1(ey - u * 14 - k * 2)); p.setAttribute("r", f1(4 + u * 16)); p.setAttribute("opacity", f3(0.75 * (1 - u / 0.7))); });
      const hs = since30(o.horn, t, 0.6);
      E.rings.forEach((p, i) => { if (hs < 0 || st.lv > 0.5) { p.setAttribute("opacity", 0); return; } const age = ((hs + i * 0.1) % 0.3) / 0.3, r = 4 + 12 * age; p.setAttribute("d", `M${f1(40 + r * 0.5)},${f1(-62 - r)} A${f1(r)},${f1(r)} 0 0,1 ${f1(40 + r * 0.5)},${f1(-62 + r)}`); p.setAttribute("opacity", f3(0.95 * (1 - age))); });
    }
    OBJ.scooter = {
      make: (g, o) => makeScooter(g, o),
      draw: (E, o, t, on, S) => drawScooter(E, o, t, on, S),
      seat(o, sk, t, S) {
        const k = SCO.alias[sk] || (SCO.seats[sk] ? sk : "rider"), st = scState(o, t, S), p = scPt(st, SCO.seats[k]);
        const kk = k === "rider" ? scKickAt(o, t) : null;
        return { x: p[0], y: p[1], s: st.s, face: st.f, rot: st.rot + (st.bump ? -st.f * st.bump : 0), z: st.z + (k === "rider" ? 1 : 0.6), pose: kk ? kk.pose : k === "rider" ? "ride_scooter" : "ride_scooter_pillion" };
      },
    };

    // ================================================================ roll_cage (E030 #2: the Day 27 mass kill) + coins + coin_carpet
    // { type: "roll_cage", id, path: [[x, y]…] (stage px: the ramp from where the cages stand down into the tunnel; a smooth curve
    //   through the points; size follows the plate's ground along it), t0? (0: the brake off / the shove of the first cage), count? (1),
    //   gap? (s between cages, 1.1), queue? (px: cages after the first wait in line behind the start; without it each appears at its
    //   start time), v0? (u/s, 30), acc? (u/s², 120: gathers speed down the slope, never slows), plough? (bodies a cage knocks down
    //   before it jams, 4), pile? (u: a later cage stops this far short of the one before, 40), tip? (deg, 55: how far a jammed cage
    //   tips over), crowds? (indexes of the stage crowds it hits; default all), crash? (u: radius of the dead killed where a cage jams,
    //   46; ×1.9 knocked down and getting up), coins? (true: each jammed cage's sacks burst into a `coins` spray; n per cage, 70),
    //   shake? (px, 4 per jam; false = none), tear?: { actor, hand? (1), at? } (the last cage tears out of that hand: a white impact
    //   star at the fist), state?: "crushed" (aftermath: every cage already jammed, tipped and burst at the path's end), s?, scale?,
    //   color? (#9aa3ab steel), sack? (#a39e91 canvas), face? } — a steel roll cage on four castors, mesh sides, two shelves, packed with
    //   grey canvas coin sacks (44 × 108 rig units ≈ 0.8 × 1.9 m). The dead in the path go down flat under it (the crowd kill events of
    //   the tank pass: thrown, lying still, eyes closed), the cage rattles, sways and leaves speed lines, jams in the pile, tips, its
    //   mesh buckles and the sacks split into silver hail. Each cage sorts with the actors at its own ground y.
    const RC = { w: 22, h: 108, dx: 13, dy: -9, base: -8 };
    const sackD = (cx, yb, w, h) => `M${f1(cx - w / 2)},${f1(yb)} C${f1(cx - w / 2 - 2)},${f1(yb - h * 0.62)} ${f1(cx - w * 0.32)},${f1(yb - h)} ${f1(cx - 3)},${f1(yb - h * 0.94)} L${f1(cx - 2)},${f1(yb - h - 4)} L${f1(cx + 2)},${f1(yb - h - 4)} L${f1(cx + 3)},${f1(yb - h * 0.94)} C${f1(cx + w * 0.32)},${f1(yb - h)} ${f1(cx + w / 2 + 2)},${f1(yb - h * 0.62)} ${f1(cx + w / 2)},${f1(yb)} Z`;
    const sackBurstD = (cx, yb, w, h) => `M${f1(cx - w / 2 - 3)},${f1(yb)} C${f1(cx - w / 2 - 2)},${f1(yb - h * 0.4)} ${f1(cx - w * 0.2)},${f1(yb - h * 0.55)} ${f1(cx - 2)},${f1(yb - h * 0.42)} L${f1(cx + 1)},${f1(yb - h * 0.58)} L${f1(cx + 4)},${f1(yb - h * 0.36)} C${f1(cx + w * 0.3)},${f1(yb - h * 0.5)} ${f1(cx + w / 2 + 3)},${f1(yb - h * 0.3)} ${f1(cx + w / 2 + 3)},${f1(yb)} Z`;
    // C pass (2026-11-07): the cage is a box in 3D (RC3: L along the travel × W across × H frame, on castors b high). Its long axis
    // follows the path heading on the ground — side view when the path runs across the frame, front / back view when it runs in depth,
    // every angle between — projected with the plate's depth slant (persp [ox, oy]: a step into depth moves ox toward the frame centre
    // and oy up the screen per unit); it scales with the path's own `s` (or the plate's ground). Faces turned away are drawn first
    // (dark, dim mesh), then the floor, shelves and sacks (deepest first, tipped with the cage), then the near mesh and frame.
    const RC3 = { L: 44, W: 40, H: 108, b: 8, lv: [10, 44, 77], sh: [42, 75] };
    const RC3F = { front: [[1, 2, 6, 5], "W"], back: [[0, 3, 7, 4], "W"], left: [[0, 1, 5, 4], "L"], right: [[3, 2, 6, 7], "L"] };
    const LN2 = (g, col, wi, wc) => ({ a: el("path", { fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), b: el("path", { fill: "none", stroke: col, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
    const setLN2 = (q, d) => { q.a.setAttribute("d", d); q.b.setAttribute("d", d); };
    function makeCage(o, k) {
      const G = el("g", {}, null), steel = o.color || "#9aa3ab", sk = o.sack || "#a39e91";
      const C = { G, k };
      C.spill = el("g", { opacity: 0 }, G);
      for (let i = 0; i < 26; i++) { const u = hh30(i, k + 3), v = hh30(i, k + 9); el("ellipse", { cx: f1(-30 + u * 64), cy: f1(-8 + v * 16), rx: 2.6, ry: 1.2, fill: "#d3d8dc", stroke: "#6b7379", "stroke-width": 0.5 }, C.spill); }
      C.speed = Array.from({ length: 4 }, () => el("path", { stroke: "#e8ecef", "stroke-width": 2.2, "stroke-linecap": "round", fill: "none", opacity: 0 }, G));
      C.cast = Array.from({ length: 4 }, () => { const w = el("g", {}, G); return { w, stem: el("path", { stroke: INK, "stroke-width": 2, fill: "none" }, w), c: el("circle", { r: 4, fill: "#262626", stroke: INK, "stroke-width": 1.4 }, w), sp: el("path", { stroke: "#8a9096", "stroke-width": 1.2, fill: "none" }, w) }; });
      C.backFill = el("path", { fill: "#2a2e31", opacity: 0.55 }, G);
      C.backMesh = el("path", { stroke: "#5d646a", "stroke-width": 0.9, fill: "none", opacity: 0.8 }, G);
      C.backEdge = LN2(G, shadeHex(steel, 0.78), 3.4, 1.6);
      C.floor = el("path", { fill: "#3b3f44", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, G);
      // three levels: (a shelf) + four sacks each (whole / burst), re-ordered by depth every frame
      C.lv = [0, 1, 2].map((j) => {
        const Lg = el("g", {}, G), shelf = j ? el("path", { fill: shadeHex(steel, 0.5), stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, Lg) : null, Sg = el("g", {}, Lg);
        const sacks = [0, 1, 2, 3].map((i) => {
          const g = el("g", {}, Sg), w = 19 + ((i + j) % 2) * 2, h = 27 - ((i + j * 2) % 3), col = (i + j) % 3 === 1 ? shadeHex(sk, 0.86) : sk;
          const whole = el("g", {}, g);
          PK(whole, sackD(0, 0, w, h), col, 1.8);
          el("path", { d: `M-3,${f1(-h + 5)} L3,${f1(-h + 4)}`, stroke: INK, "stroke-width": 1.6 }, whole);
          el("path", { d: `M${f1(-w * 0.28)},-3 C${f1(-w * 0.3)},${f1(-h * 0.4)} ${f1(-w * 0.15)},${f1(-h * 0.6)} -3,${f1(-h * 0.7)}`, stroke: shadeHex(col, 0.78), "stroke-width": 1.2, fill: "none" }, whole);
          const burst = el("g", { opacity: 0 }, g); PK(burst, sackBurstD(0, 0, w, h), col, 1.8);
          return { g, whole, burst, u: (i % 2 ? 1 : -1) * (RC3.L / 4 - 1), v: (i < 2 ? -1 : 1) * (RC3.W / 4 - 1) };
        });
        return { shelf, Sg, sacks };
      });
      C.floorF = el("path", { fill: "#3b3f44", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, G); // the base when it is turned to the camera (tipped)
      C.frontMesh = el("path", { stroke: "#4d5459", "stroke-width": 0.9, fill: "none", opacity: 0.9 }, G);
      C.frontEdge = LN2(G, steel, 4.2, 2);
      C.crumple = el("path", { stroke: INK, "stroke-width": 1.6, fill: "none", opacity: 0 }, G);
      C.dust = Array.from({ length: 7 }, () => el("ellipse", { fill: "#cdc4b2", opacity: 0 }, G));
      return C;
    }
    // the ground axes of a cage this frame: T = the travel direction on the ground (x across, d into depth), the projection slant
    function rcAxes30(o, q, twist) {
      const ox = o.persp ? o.persp[0] : clamp((960 - q.x) / 2400, -0.32, 0.32), oy = o.persp ? o.persp[1] : 0.38;
      let gx, gd;
      if (o.view != null) { const a = (typeof o.view === "number" ? o.view : { side: 0, front: 90, back: -90 }[o.view] ?? 0) * D2R, fx = Math.sign(q.tx) || o.face || 1; gx = Math.cos(a) * fx; gd = -Math.sin(a); }
      else { gd = -q.ty / oy; gx = q.tx - gd * ox; }
      if (Math.hypot(gx, gd) < 1e-6) gx = o.face || 1;
      const h = Math.atan2(gd, gx) + (twist || 0) * D2R;
      return { ox, oy, Tx: Math.cos(h), Td: Math.sin(h) };
    }
    // the cage run: pure function of the shot (computed once at mount): each cage's start, jam time / place, tip, its kills
    function rcPlan(o, S) {
      if (o._rcPlan) return o._rcPlan;
      const B = pathBuild30(o.path, S), n = o.count ?? 1, gap = o.gap ?? 1.1, t0 = o.t0 ?? 0, v0 = o.v0 ?? 30, acc = o.acc ?? 120, plough = o.plough ?? 4, pile = o.pile ?? 40;
      const crash = o.crash ?? 46, H = (S && S.shotDur) || 12, plan = { B, cages: [], ev: [] };
      const lOf = (u) => (u <= 0 ? 0 : v0 * u + 0.5 * acc * u * u);
      const crowds = S ? S.crowds.map((cw, ci) => ({ cw, ci })).filter(({ cw, ci }) => cw.C.kind !== "animal" && (!o.crowds || o.crowds.includes(ci))) : [];
      const dead = new Set();
      const memPos = (cw, m, t) => crowdState(cw.C, m, crowdClock(cw.C, t));
      let prevStop = null, prevS = null;
      for (let k = 0; k < n; k++) {
        const ts = t0 + k * gap, cg = { k, t0: ts, stopT: null, stopL: B.total, hits: 0, tipSign: 1, hh: hh30(k, 5) };
        if (o.state === "crushed") { cg.stopT = -1e9; cg.stopL = Math.max(0, B.total - k * pile * 0.9); const p = pathAt30(B, cg.stopL); cg.f = p.f || o.face || 1; cg.tipSign = cg.f * (k % 2 ? 0.7 : 1); cg.tipDir = k % 2 ? 0.7 : 1; plan.cages.push(cg); continue; }
        const lim = prevStop != null ? Math.max(0, prevStop - pile) : B.total;
        for (let t = ts; t < ts + 30 && t < H + 6; t += 1 / 60) {
          const l = lOf(t - ts);
          if (l >= lim) { cg.stopT = ts + (function () { let lo = 0, hi = t - ts; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (lOf(m) < lim) lo = m; else hi = m; } return hi; })(); cg.stopL = lim; break; }
          const p = pathAt30(B, l), s = psc30(S, o, p), rx = (RC.w + 8) * s, ry = Math.max(14 * s, Math.abs(p.ty) * 26 * s);
          for (const { cw, ci } of crowds) cw.m.forEach((m, i) => {
            const key = ci + ":" + i; if (dead.has(key)) return;
            const q = memPos(cw, m, t), ex = (q.x - p.x) / rx, ey = (q.y - p.y) / ry; if (ex * ex + ey * ey >= 1) return;
            dead.add(key); cg.hits++;
            const vel = acc * (t - ts) + v0, side = Math.abs(p.tx) > 0.3 ? Math.sign(p.tx) : q.x >= p.x ? 1 : -1, ms = scaleAt(S.plate, q.y, q.x, cw.C.ground) * (cw.C.scale || 1);
            plan.ev.push({ ci, i, e: { kind: "kill", t: crowdClock(cw.C, t), dir: side, u0: clamp(vel / 420, 0.22, 0.8), h: hh30(i, ci + 11), thr: 0.55, dy: p.ty * 22 * ms, lie: hh30(i, ci + 2) < 0.6 ? "lie_back" : "lie_side", _rc30: true, rs: (prevS = rcStyle30(o, "plough", hh30(i, ci * 7 + k * 13 + 31), vel, prevS)), ts: t, tx: p.tx, ty: p.ty, lh: l, _x: rcX30({ cg, plan, o, S }) } });
          });
          if (cg.hits >= plough) { cg.stopT = t + 0.08; cg.stopL = Math.min(B.total, lOf(t + 0.08 - ts)); break; }
        }
        if (cg.stopT == null) { let lo = 0, hi = 40; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lOf(m) < B.total) lo = m; else hi = m; } cg.stopT = ts + hi; cg.stopL = B.total; }
        const p = pathAt30(B, cg.stopL), s = psc30(S, o, p); cg.s = s; cg.f = p.f || o.face || 1; cg.tipSign = cg.f * (k % 3 === 2 ? -0.6 : 1); cg.tipDir = k % 3 === 2 ? -0.6 : 1; cg.vStop = v0 + acc * (cg.stopT - ts); cg.at = [p.x, p.y]; cg.tan = [p.tx, p.ty];
        // the jam: the dead round it go down (inside crash: killed; out to ×1.9: knocked onto their backsides, getting up)
        for (const { cw, ci } of crowds) cw.m.forEach((m, i) => {
          const key = ci + ":" + i; if (dead.has(key)) return;
          const q = memPos(cw, m, cg.stopT), d = Math.hypot((q.x - p.x) / s, ((q.y - p.y) / s) * 1.8); if (d >= crash * 1.9) return;
          const ms = scaleAt(S.plate, q.y, q.x, cw.C.ground) * (cw.C.scale || 1), dir = q.x >= p.x ? 1 : -1;
          if (d < crash) { dead.add(key); plan.ev.push({ ci, i, e: { kind: "kill", t: crowdClock(cw.C, cg.stopT + 0.03 + d / 900), dir, u0: 0.3 + 0.3 * (1 - d / crash), h: hh30(i, ci + 13), thr: 0.6, dy: (q.y - p.y) * 0.2, lie: hh30(i, ci + 4) < 0.5 ? "lie_back" : "lie_side", _rc30: true, rs: (prevS = rcStyle30(o, "jam", hh30(i, ci * 5 + k * 11 + 17), cg.vStop, prevS)), ts: cg.stopT + 0.03 + d / 900, jam: true, tx: p.tx, ty: p.ty, lh: cg.stopL, _x: rcX30({ cg, plan, o, S }) } }); }
          else plan.ev.push({ ci, i, e: { kind: "knock", t: crowdClock(cw.C, cg.stopT + 0.05 + d / 700), fall: 0.5, sit: 1 + 1.3 * hh30(i, ci + 17), rise: 1.1, px: dir * 18 * ms, py: (q.y - p.y) * 0.06, _rc30: true } });
        });
        prevStop = cg.stopL; plan.cages.push(cg);
      }
      return (o._rcPlan = plan);
    }
    function rcCageState(o, plan, cg, t, S) {
      const crushed = o.state === "crushed", ts = cg.t0, v0 = o.v0 ?? 30, acc = o.acc ?? 120;
      let l, v = 0, tau = -1;
      if (crushed) { l = cg.stopL; tau = 9; }
      else if (t < ts) l = 0; else if (t < cg.stopT) { const u = t - ts; l = v0 * u + 0.5 * acc * u * u; v = v0 + acc * u; } else { l = cg.stopL; tau = t - cg.stopT; }
      let p = pathAt30(plan.B, l);
      if (!crushed && t < ts && o.queue && cg.k > 0) { const a = plan.B.P[0], b = plan.B.P[Math.min(4, plan.B.P.length - 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; p = { ...p, x: a[0] - ((b[0] - a[0]) / d) * o.queue * cg.k, y: a[1] - ((b[1] - a[1]) / d) * o.queue * cg.k }; }
      const s = p.s != null ? p.s * (o.scale || 1) : sOf30(S, o, p.y, p.x), f = tau >= 0 ? cg.f : p.f || o.face || 1;
      return { x: p.x, y: p.y, s, f, l, v, tau, tx: p.tx, ty: p.ty, vis: crushed || cg.k === 0 || o.queue || t >= ts - 0.02 };
    }
    function drawCage(o, plan, C, t, S, layer) {
      const cg = plan.cages[C.k], q = rcCageState(o, plan, cg, t, S);
      C.G.setAttribute("opacity", q.vis ? 1 : 0); if (!q.vis) return;
      if (layer) layer.o.z = q.y + (q.tau >= 0 ? 0.5 : 0);
      const { L, W, H, b } = RC3;
      // jammed: tips about its leading (or, one in three, trailing) bottom edge — a fast fall, one bounce, settles — slews round a
      // little and its mesh buckles; rolling: a sway about the long axis and a rattle bounce
      let tip = 0, sway = 0, jy = 0, twist = 0;
      if (q.tau >= 0) {
        const T = (o.tip ?? 55) * (0.75 + 0.45 * cg.hh) * (cg.tipDir ?? 1), u = q.tau;
        tip = T * (u < 0.32 ? EASE.in(u / 0.32) : 1 - 0.12 * Math.sin(Math.min(1, (u - 0.32) / 0.3) * Math.PI) * Math.max(0, 1 - (u - 0.32) / 0.3));
        twist = (cg.hh - 0.5) * 44 * EASE.out(clamp(u / 0.3, 0, 1));
      } else if (q.v > 0) { sway = Math.sin(t * 11 + C.k * 1.7) * Math.min(4, q.v / 80); jy = Math.abs(Math.sin(t * 23 + C.k)) * Math.min(2.2, q.v / 140); }
      const bent = q.tau >= 0 ? clamp(q.tau / 0.3, 0, 1) : 0, X = rcAxes30(o, q, twist), Nx = -X.Td, Nd = X.Tx;
      const ta = tip * D2R, ct = Math.cos(ta), st = Math.sin(ta), pu = tip >= 0 ? L / 2 : -L / 2, sa = sway * D2R, cs = Math.cos(sa), ss = Math.sin(sa);
      // local (u along, v across, h up) → world (x, d, h) → screen units
      const W3 = (u, v, h) => {
        if (bent && h > b + 2) { const k = (h - b) / H; h = b + (h - b) * (1 - 0.07 * bent); u += 6 * bent * k * (tip >= 0 ? 1 : -1); v += 4 * bent * k * (cg.hh > 0.5 ? 1 : -1); }
        if (sway) { const v2 = v * cs - h * ss; h = v * ss + h * cs; v = v2; }
        h += jy;
        if (tip) { const du = u - pu; u = pu + du * ct + h * st; h = -du * st + h * ct; }
        return [u * X.Tx + v * Nx, u * X.Td + v * Nd, h];
      };
      const P2 = (w) => [w[0] + w[1] * X.ox, -w[2] - w[1] * X.oy];
      const V3 = [-X.ox, 1, -X.oy];
      const cw = [[-L / 2, -W / 2, b], [L / 2, -W / 2, b], [L / 2, W / 2, b], [-L / 2, W / 2, b]];
      const C3 = [...cw, ...cw.map((p) => [p[0], p[1], b + H])].map((p) => W3(p[0], p[1], p[2])), C2 = C3.map(P2);
      const mid3 = W3(0, 0, b + H / 2);
      C.G.setAttribute("transform", `translate(${f2(q.x)},${f2(q.y)}) scale(${f3(q.s)})`);
      const pt = (p) => `${f1(p[0])},${f1(p[1])}`, L2 = (a, c, u) => [lerp(a[0], c[0], u), lerp(a[1], c[1], u)];
      let bF = "", bM = "", bE = "", fM = "", fE = "", best = null;
      for (const [nm, [ix, kind]] of Object.entries(RC3F)) {
        const F = ix.map((i) => C3[i]), n = [0, 1, 2].map((j) => (F[0][j] + F[1][j] + F[2][j] + F[3][j]) / 4 - mid3[j]), dot = n[0] * V3[0] + n[1] * V3[1] + n[2] * V3[2];
        const [A, B, Cc, D] = ix.map((i) => C2[i]), n1 = Math.round((kind === "W" ? W : L) / 7), n3 = Math.round(H / 7);
        let m = ""; for (let i = 1; i < n1; i++) m += `M${pt(L2(A, B, i / n1))} L${pt(L2(D, Cc, i / n1))} `; for (let i = 1; i < n3; i++) m += `M${pt(L2(A, D, i / n3))} L${pt(L2(B, Cc, i / n3))} `;
        const e = `M${pt(A)} L${pt(B)} L${pt(Cc)} L${pt(D)} Z `;
        if (dot >= 0) { bF += e; bM += m; bE += e; } else { fM += m; fE += e; if (!best || dot < best.dot) best = { dot, A, B, Cc, D }; }
      }
      // the shelves' outline on the near faces + the open top's rim
      const shelfQ = (h) => [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]].map((p) => P2(W3(p[0], p[1], h)));
      const top = [4, 5, 6, 7].map((i) => C2[i]); fE += `M${pt(top[0])} L${pt(top[1])} L${pt(top[2])} L${pt(top[3])} Z `;
      C.backFill.setAttribute("d", bF); C.backMesh.setAttribute("d", bM); setLN2(C.backEdge, bE);
      { const fl = `M${pt(C2[0])} L${pt(C2[1])} L${pt(C2[2])} L${pt(C2[3])} Z`, n = [0, 1, 2].map((j) => (C3[0][j] + C3[1][j] + C3[2][j] + C3[3][j]) / 4 - mid3[j]), fr = n[0] * V3[0] + n[1] * V3[1] + n[2] * V3[2] < 0; C.floor.setAttribute("d", fr ? "" : fl); C.floorF.setAttribute("d", fr ? fl : ""); }
      C.frontMesh.setAttribute("d", fM); setLN2(C.frontEdge, fE);
      // shelves + sacks (deepest first; each sack stands up the cage's own up direction)
      const bur = q.tau >= 0.1 && o.coins !== false ? 1 : 0;
      C.lv.forEach((Lv, j) => {
        if (Lv.shelf) { const Q = shelfQ(RC3.sh[j - 1]); Lv.shelf.setAttribute("d", `M${pt(Q[0])} L${pt(Q[1])} L${pt(Q[2])} L${pt(Q[3])} Z`); }
        const hb = RC3.lv[j];
        Lv.sacks.map((sk) => { const w = W3(sk.u, sk.v, hb), up = W3(sk.u, sk.v, hb + 10), p = P2(w), p2 = P2(up); return { sk, d: w[1], p, a: Math.atan2(p2[0] - p[0], -(p2[1] - p[1])) / D2R }; })
          .sort((A2, B2) => B2.d - A2.d).forEach(({ sk, p, a }) => { Lv.Sg.appendChild(sk.g); sk.g.setAttribute("transform", `translate(${f1(p[0])},${f1(p[1])}) rotate(${f1(a)})`); sk.whole.setAttribute("opacity", 1 - bur); sk.burst.setAttribute("opacity", bur); });
      });
      // buckled mesh: two creases across the most open near side
      if (best && bent) { const { A, B, Cc, D } = best, Q = (u, v) => L2(L2(A, B, u), L2(D, Cc, u), v); C.crumple.setAttribute("d", `M${pt(Q(0.06, 0.32))} L${pt(Q(0.48, 0.47))} L${pt(Q(0.94, 0.38))} M${pt(Q(0.08, 0.72))} L${pt(Q(0.55, 0.6))} L${pt(Q(0.95, 0.8))}`); C.crumple.setAttribute("opacity", f2(bent)); }
      else C.crumple.setAttribute("opacity", 0);
      // castors (the frame bottom stands on them) — spokes turn with the distance rolled
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c], i) => { const Cw = C.cast[i], w0 = W3(a * (L / 2 - 4), c * (W / 2 - 4), 4), w1 = W3(a * (L / 2 - 4), c * (W / 2 - 4), b), p0 = P2(w0), p1 = P2(w1); Cw.stem.setAttribute("d", `M${pt(p0)} L${pt(p1)}`); Cw.c.setAttribute("cx", f1(p0[0])); Cw.c.setAttribute("cy", f1(p0[1])); Cw.sp.setAttribute("d", `M${f1(p0[0] - 2.6)},${f1(p0[1])} L${f1(p0[0] + 2.6)},${f1(p0[1])}`); Cw.sp.setAttribute("transform", `rotate(${f1((q.l / 4) / D2R)},${f1(p0[0])},${f1(p0[1])})`); });
      // speed lines trail from the back edge, against the travel on the screen
      const sp = clamp((q.v - 120) / 260, 0, 1), tdx = X.Tx + X.Td * X.ox, tdy = -X.Td * X.oy, tl = Math.hypot(tdx, tdy) || 1;
      C.speed.forEach((p, i) => { const h = 20 + i * 24, a = P2(W3(-L / 2, (i % 2 ? 1 : -1) * W * 0.3, h)), len = 30 + 40 * sp + (i % 2) * 14, ph = (t * 7 + i * 0.37) % 1, o0 = 8 + ph * 10; p.setAttribute("d", `M${f1(a[0] - (tdx / tl) * o0)},${f1(a[1] - (tdy / tl) * o0)} L${f1(a[0] - (tdx / tl) * (o0 + len))},${f1(a[1] - (tdy / tl) * (o0 + len))}`); p.setAttribute("opacity", f3(0.75 * sp * (1 - ph * 0.5))); });
      // the silver spill on the ground ahead of it once the sacks split
      if (bur) { const lead = P2([X.Tx * (L / 2 + 8), X.Td * (L / 2 + 8), 0]); C.spill.setAttribute("transform", `translate(${f1(lead[0])},${f1(lead[1])})`); C.spill.setAttribute("opacity", 1); } else C.spill.setAttribute("opacity", 0);
      // dust: kicked up where it jams
      C.dust.forEach((d, i) => { const u = q.tau - i * 0.03; if (u < 0 || u > 1.3) { d.setAttribute("opacity", 0); return; } const a = (i / 7) * Math.PI * 2, r = 10 + 46 * EASE.out(Math.min(1, u / 0.9)); d.setAttribute("cx", f1(Math.cos(a) * r * 1.1)); d.setAttribute("cy", f1(-6 - Math.abs(Math.sin(a)) * r * 0.35 - u * 10)); d.setAttribute("rx", f1(10 + 16 * u)); d.setAttribute("ry", f1(5 + 7 * u)); d.setAttribute("opacity", f3(0.55 * (1 - u / 1.3))); });
    }
    // C pass (2026-11-07): how the dead go down under a cage — varied like motion 8's fight falls, chosen per body (seeded) and
    // believable for a heavy steel cart: most knocked flat (backward when it faced the cage, forward when hit from behind), some
    // thrown ahead, some dragged down UNDER it (drawn behind the cage while it rolls over them / once it has jammed on them), a few
    // spun aside or folding to their knees. Every one lies still afterwards, eyes closed, a dry dust puff on the body at the hit
    // and on the ground where it lands. `falls` on the roll_cage: [names] (equal weights) | { name: weight } restricts / weights them.
    const RC_FALLS = {
      plough: { flat: 0.42, thrown: 0.2, under: 0.2, spin: 0.12, knees: 0.06 },
      jam: { crumple: 0.24, flat: 0.26, under: 0.22, knees: 0.14, spin: 0.08, thrown: 0.06 },
    };
    const RC_FALL_KEY = { thrown: ["thrown", 0.75], spin: ["spin", 0.72], crumple: ["crumple", 0.66], knees: ["knees", 0.9], under: ["fwd", 0.42] };
    function rcStyle30(o, kind, r, vel, prev) {
      let W = RC_FALLS[kind];
      if (Array.isArray(o.falls) && o.falls.length) W = Object.fromEntries(o.falls.filter((n) => RC_FALLS.jam[n] != null || n === "flat").map((n) => [n, 1]));
      else if (o.falls && typeof o.falls === "object") W = o.falls;
      W = { ...W }; if (kind === "plough" && W.thrown != null && vel > 260) W.thrown *= 1.8; // a fast cage throws more of them
      const names = Object.keys(W).filter((n) => W[n] > 0); if (!names.length) return "flat";
      const pick = (x) => { const tot = names.reduce((a, n) => a + W[n], 0); let acc = 0; for (const n of names) { acc += W[n] / tot; if (x < acc) return n; } return names[names.length - 1]; };
      let s = pick(r); if (s === prev && names.length > 1) s = pick((r + 0.37) % 1); // never the same fall twice in a row
      return s;
    }
    const SHUT30 = { eyes: "closed", mouth: "none", noBlink: true };
    const rcX30 = (ctx) => () => ctx; // the cage context of a kill event as a function (events stay JSON-safe: validate serializes the crowds)
    function rcFall30(C, m, e, tau, sh, dx, dy, plate, z) {
      const cs = crowdState(C, m, e.t - sh), x0 = cs.x + dx, y0 = cs.y + dy, ms = scaleAt(plate, y0, x0, C.ground) * (C.scale || 1);
      const f0 = cs.mv && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.phased && cs.P.face !== undefined ? phaseFace(cs.P, x0, m.face) : cs.dir || m.face || 1;
      const tx = e.tx || 0, ty = e.ty || 0, across = Math.abs(tx) > 0.3, tsx = Math.sign(tx) || e.dir || 1;
      let key, dur, face = f0, push = [0, 0], lift = 0;
      const sp = 0.5 + 0.5 * (e.u0 ?? 0.5), hh = e.h ?? 0.5;
      let rs = e.rs; if (rs === "thrown" && across && f0 === tsx) rs = "flat"; // thrown back only when it faced the cage
      if (rs === "flat") { const back = across ? f0 === -tsx : hh < 0.5; key = back ? "back" : "fwd"; dur = 0.62; push = [tx * 46 * sp + (across ? 0 : (back ? -f0 : f0) * 14), ty * 30 * sp]; }
      else if (rs === "under") { key = across && f0 === -tsx ? "back" : "fwd"; dur = 0.42; push = [tx * 18, ty * 14]; }
      else if (rs === "thrown") { [key, dur] = RC_FALL_KEY.thrown; push = [tx * 120 * sp + (across ? 0 : -f0 * 40), ty * 60 * sp]; lift = (24 + 40 * sp) * (0.8 + 0.4 * hh); }
      else if (rs === "spin") { [key, dur] = RC_FALL_KEY.spin; const side = e.dir || 1; push = [tx * 30 + side * (across ? 10 : 46), ty * 20 + (across ? 12 : 0)]; }
      else { [key, dur] = RC_FALL_KEY[rs] || RC_FALL_KEY.crumple; push = [tx * 12, ty * 8]; }
      if (e.jam) { push[0] += (e.dir || 1) * (8 + 22 * hh); push[1] += (hh - 0.5) * 10; } // the jam flings them out round the pile
      const J0 = joints(z ? POSE.z_stand() : POSE.stand()), J = downJ(key, tau, J0, dur), pu = EASE.out(clamp(tau / (dur * 0.7), 0, 1));
      const ul = clamp(tau / (dur * 0.55), 0, 1), hgt = lift ? lift * 4 * ul * (1 - ul) * ms : 0;
      const x = x0 + push[0] * ms * pu, y = y0 + push[1] * ms * pu;
      // under the cage: drawn behind it while it passes over / once it has jammed on top
      let cy = y;
      const X3 = e._x && e._x();
      if (e.rs === "under" && X3) { const tS = e.ts + tau, q = rcCageState(X3.o, X3.plan, X3.cg, tS, X3.S); if (q.tau >= 0 || q.l - e.lh < RC3.L * 1.6) cy = Math.min(y, q.y - 1); }
      m.cy = cy;
      draw(m.F, { x, y: y - hgt, s: ms, face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.14 ? SHUT30 : null, t: tau, noShadow: !!hgt });
      bodyPuff(m.F, J, tau, true);
      // ground dust where it lands
      if (!m.F._d30) m.F._d30 = el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g);
      const ua = tau - dur * 0.6;
      if (ua < 0 || ua > 0.7) m.F._d30.setAttribute("opacity", 0);
      else { m.F._d30.setAttribute("cx", f1(key === "back" || key === "thrown" || key === "spin" ? -18 : 18)); m.F._d30.setAttribute("cy", f1(-2 - 6 * ua)); m.F._d30.setAttribute("rx", f1(9 + 20 * ua)); m.F._d30.setAttribute("ry", f1(2.5 + 5 * ua)); m.F._d30.setAttribute("opacity", f3(0.45 * (1 - ua / 0.7))); }
    }
    // the crowd hook for crowds a cage hits: its own falls for the cage kills, the tank pass's memberHook for everything else
    function rcHook30(C, m, mi, tz, plate, z) {
      const ev = C._e25ev && C._e25ev[mi], G = H2_E025 && H2_E025._g25;
      const k = ev ? ev.findIndex((e) => e._rc30 && e.rs && e.kind === "kill") : -1;
      if (k < 0 || tz < ev[k].t) { if (m.F._d30) m.F._d30.setAttribute("opacity", 0); return G && G.memberHook ? G.memberHook(C, m, mi, tz, plate, z) : null; }
      let sh = 0, dx = 0, dy = 0;
      for (let i = 0; i < k; i++) { const e = ev[i]; if (e.kind !== "knock" || e.t > ev[k].t) continue; const D = e.fall + e.sit + e.rise, u = clamp((ev[k].t - e.t) / D, 0, 1); sh += D * u; dx += e.px * u; dy += e.py * u; }
      if (m.F._cp25) m.F.g.removeAttribute("clip-path");
      if (m.F._d25) m.F._d25.setAttribute("opacity", 0);
      rcFall30(C, m, ev[k], tz - ev[k].t, sh, dx, dy, plate, z);
      return true;
    }
    OBJ.roll_cage = {
      make(g, o) { const n = o.count ?? 1, E = { g: el("g", {}, g), cages: [] }; for (let k = 0; k < n; k++) E.cages.push(makeCage(o, k)); E.tear = el("path", { fill: "#ffffff", stroke: INK, "stroke-width": 1.4, opacity: 0 }, null); return E; },
      draw(E, o, t, on, S) {
        if (!o.path || o.path.length < 2) return;
        const plan = rcPlan(o, S);
        if (!E.mounted) rcLayers(E, o, S);
        E.g.setAttribute("opacity", on ? 1 : 0);
        E.cages.forEach((C) => { C.G.setAttribute("opacity", on ? 1 : 0); if (on) drawCage(o, plan, C, t, S, C.layer); });
        // the hand torn by the last cage: a white impact star at the fist for 0.25 s
        if (o.tear && on) { const T = o.tear, last = plan.cages[plan.cages.length - 1], ta = T.at ?? (last ? last.t0 + 0.12 : 0), u = t - ta, h = jointPx30(S, T.actor, "hand" + (T.hand ?? 1));
          if (h && u >= 0 && u < 0.28) { const A = S.actors[T.actor], s = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1); E.tear.setAttribute("d", star30(h[0], h[1], 2.5 * s * (1 + u * 3), 9 * s * (1 + u * 2), 7, u * 4)); E.tear.setAttribute("opacity", f3(1 - u / 0.28)); } else E.tear.setAttribute("opacity", 0); }
        else E.tear.setAttribute("opacity", 0);
      },
    };
    // mount: the crowd kill / knock events (the tank pass's per-member events: C._e25ev + C._e25 = memberHook), coins sprays, shakes
    function rcLayers(E, o, S) { E.mounted = true; E.cages.forEach((C) => { if (o.layer === "back") E.g.appendChild(C.G); else { const L = layer30(S, o.y ?? 0); L.g.appendChild(C.G); C.layer = L; } }); if (S.front) S.front.appendChild(E.tear); else E.g.appendChild(E.tear); }
    function rcMount(S, ob) {
      if (ob.E && !ob.E.mounted) rcLayers(ob.E, ob.o, S);
      const o = ob.o; if (!o.path || o.path.length < 2) return;
      o._rcPlan = null; const plan = rcPlan(o, S), G = H2_E025 && H2_E025._g25;
      if (o.state !== "crushed" && G && G.memberHook) {
        for (const cw of S.crowds) if (cw.C._e25ev) cw.C._e25ev.forEach((L, i) => { if (L) cw.C._e25ev[i] = L.filter((e) => !e._rc30); });
        for (const { ci, i, e } of plan.ev) { const C = S.crowds[ci].C; C._e25ev = C._e25ev || []; (C._e25ev[i] ||= []).push(e); }
        S.crowds.forEach((cw) => { const C = cw.C; if (C._e25ev && C._e25ev.some((L) => L && L.length)) { C._e25ev.forEach((L) => L && L.sort((a, b) => a.t - b.t)); C._e25 = rcHook30; } }); // C pass: rcHook30 draws the cage kills, memberHook the rest
      }
      const st = S.shot.stage;
      for (const cg of plan.cages) {
        if (o.state !== "crushed" && o.shake !== false && cg.stopT > 0) { st.fx = st.fx || {}; (st.fx.shake = st.fx.shake || []); if (!st.fx.shake.some((q) => q._rc30 && q[0] === cg.stopT)) { const sh = [cg.stopT, 0.3, typeof o.shake === "number" ? o.shake : 4]; sh._rc30 = true; st.fx.shake.push(sh); } }
        if (o.coins === false || o.state === "crushed") continue;
        const s = cg.s || sOf30(S, o, cg.at[1], cg.at[0]), co = { type: "coins", x: cg.at[0] + cg.f * 10 * s, y: cg.at[1] + 2, at: cg.stopT + 0.1, n: typeof o.coins === "number" ? o.coins : 70, dir: [cg.tan[0], cg.tan[1]], speed: 60 + Math.min(220, cg.vStop * 0.45), h0: 50, seed: (o.id || "rc") + cg.k, _stage: S, s };
        const g = el("g", {}, null); S.objs.push({ o: co, g, E: OBJ.coins.make(g, co, `${S.shot.id}rc${cg.k}`), sortable: true }); co.z = cg.at[1] + 3;
      }
    }

    // ---------------------------------------------------------------- coins: a burst of silver coins bouncing and rolling
    // { type: "coins", x, y (the ground point under the burst), at, n? (60), dir? ([dx, dy] screen direction of travel, or ±1; default
    //   [1, 0]), speed? (u/s, 160), spread? (deg, 55), h0? (u above the ground they start, 40), s?, scale?, size? (1), seed?, z? } — silver
    //   discs flung out of a burst sack: they fly flipping and glinting, bounce three or four times (each lower), roll on and settle
    //   flat, a few twinkling on. Sorted with the actors at y (`layer: "back"` / `front: true` to force). "Silver hail" down a ramp =
    //   the dir of the ramp + a big n (roll_cage spawns one per jammed cage).
    OBJ.coins = {
      make(g, o) {
        const S = o._stage, E = { g: el("g", {}, g), C: [] }, n = o.n ?? 60, r0 = rng(hash("coins" + (o.seed ?? o.x + "_" + o.y)));
        for (let i = 0; i < n; i++) { const c = { e: el("ellipse", { fill: "#d3d8dc", stroke: "#5f676d", "stroke-width": 0.6, opacity: 0 }, E.g), gl: el("path", { fill: "#ffffff", opacity: 0 }, E.g), dt: r0() * 0.3, sp: 0.35 + r0() * 0.85, ang: (r0() - 0.5) * 2, up: 0.35 + r0() * 0.75, w: 7 + r0() * 14, ph: r0() * 6.28, tilt: (r0() - 0.5) * 120, tw: r0() }; E.C.push(c); }
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (o.layer !== "back" && !o.front && !E.ad) { E.ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
        o._z = o.z ?? o.y;
        const s = sOf30(S, o, o.y, o.x), d0 = Array.isArray(o.dir) ? o.dir : [o.dir ?? 1, 0], dl = Math.hypot(d0[0], d0[1]) || 1, ux = d0[0] / dl, uy = d0[1] / dl, nx = -uy, ny = ux;
        const sp = (o.speed ?? 160) * s, spread = (o.spread ?? 55) * D2R, g = 1500 * s, e = 0.42, h0 = (o.h0 ?? 40) * s, rr = 2.7 * (o.size ?? 1) * s, tc = 0.85;
        E.C.forEach((c) => {
          const u = t - (o.at ?? 0) - c.dt;
          if (u < 0) { c.e.setAttribute("opacity", 0); c.gl.setAttribute("opacity", 0); return; }
          const a = c.ang * spread, V = sp * c.sp, vx = Math.cos(a), vy = Math.sin(a), D = V * tc * (1 - Math.exp(-u / tc));
          const gx = o.x + (ux * vx + nx * vy) * D, gy = o.y + (uy * vx + ny * vy) * D * 0.55;
          // height: the first flight from h0, then bounces (restitution e), then on the ground
          let U = c.up * 520 * s, hgt = 0, tt = u, landed = false;
          const T0 = (U + Math.sqrt(U * U + 2 * g * h0)) / g;
          if (tt < T0) hgt = h0 + U * tt - 0.5 * g * tt * tt; else { tt -= T0; let vb = Math.sqrt(U * U + 2 * g * h0) * e, k = 0; while (k < 4) { const Tb = (2 * vb) / g; if (tt < Tb) { hgt = vb * tt - 0.5 * g * tt * tt; break; } tt -= Tb; vb *= e; k++; } if (k >= 4) landed = true; }
          const flying = !landed, spin = flying ? c.ph + u * (14 + c.w) : c.ph + (T0 + 1.2) * (14 + c.w), ry = flying ? Math.max(0.18, Math.abs(Math.cos(spin))) : 0.42;
          const sz = sOf30(S, o, gy, gx) / Math.max(1e-6, s) * rr;
          c.e.setAttribute("cx", f1(gx)); c.e.setAttribute("cy", f1(gy - hgt)); c.e.setAttribute("rx", f2(Math.max(1.3, sz))); c.e.setAttribute("ry", f2(Math.max(0.6, sz * ry)));
          c.e.setAttribute("transform", flying ? `rotate(${f1(c.tilt)},${f1(gx)},${f1(gy - hgt)})` : ""); c.e.setAttribute("opacity", 1);
          const glint = flying ? Math.abs(Math.cos(spin)) > 0.96 : Math.sin(t * (2 + c.tw * 3) + c.ph * 3) > 0.985;
          if (glint) { c.gl.setAttribute("d", star30(gx, gy - hgt, sz * 0.35, sz * 2.6, 4, 0.3)); c.gl.setAttribute("opacity", 0.95); } else c.gl.setAttribute("opacity", 0);
        });
      },
    };

    // ---------------------------------------------------------------- coin_carpet: a region of the ground covered in silver coins
    // { type: "coin_carpet", poly?: [[x, y]…] | area?: [x0, y0, x1, y1] (stage px of the ground), density? (1), tilt? (0.45: how flat
    //   the coins look — 0.3 a low eye, 0.7 looking down from high), glints? (60: twinkling sun stars), color? (#cfd4d8), alpha? (0.95),
    //   edge? (true: loose coins scattered along the border), seed? } — a carpet of silver discs sized by the plate's ground (smaller in
    //   the distance), dense enough to read as a field, with sun glints coming and going. In the back layer (people stand on it).
    OBJ.coin_carpet = {
      make(g, o) {
        const S = o._stage, poly = o.poly || (o.area ? [[o.area[0], o.area[1]], [o.area[2], o.area[1]], [o.area[2], o.area[3]], [o.area[0], o.area[3]]] : [[600, 700], [1300, 700], [1300, 900], [600, 900]]);
        const id = "cc30" + String(o.id || "c").replace(/[^a-zA-Z0-9_-]/g, "") + Math.round(poly[0][0]) + Math.round(poly[0][1]);
        const E = { g: el("g", {}, g), poly }, defs = el("defs", {}, E.g), cp = el("clipPath", { id: id + "cp" }, defs), pts = poly.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" ");
        el("polygon", { points: pts }, cp);
        const col = o.color || "#cfd4d8", dark = shadeHex(col, 0.62), lite = shadeHex(col, 1.12), y0 = Math.min(...poly.map((p) => p[1])), y1 = Math.max(...poly.map((p) => p[1])), x0 = Math.min(...poly.map((p) => p[0])), x1 = Math.max(...poly.map((p) => p[0]));
        // a ragged rim: the fill drawn a little outside the line with a dashed silver edge, so it reads as heaped coins, not a sheet
        el("polygon", { points: pts, fill: "none", stroke: shadeHex(col, 0.92), "stroke-width": 6, "stroke-dasharray": "0.1 6.5", "stroke-linecap": "round", "stroke-linejoin": "round" }, E.g);
        const G = el("g", { "clip-path": `url(#${id}cp)`, opacity: o.alpha ?? 1 }, E.g);
        el("polygon", { points: pts, fill: shadeHex(col, 0.88) }, G);
        // big soft sheen patches (the sun on the heaped field: brighter and duller drifts)
        const rm = rng(hash(id + "m")), Wd = x1 - x0, Hd = y1 - y0;
        for (let i = 0; i < 26; i++) el("ellipse", { cx: f1(x0 + rm() * Wd), cy: f1(y0 + rm() * Hd), rx: f1(Wd * (0.06 + rm() * 0.12)), ry: f1(Hd * (0.04 + rm() * 0.08)), fill: rm() < 0.55 ? lite : dark, opacity: f2(0.3 + rm() * 0.25) }, G);
        // the coins: perspective bands, each a tile of overlapping discs (a rim shadow + face + a bright crescent) at the plate's size there
        const tilt = o.tilt ?? 0.45, dens = o.density ?? 1, sA = sOf30(S, o, y0, (x0 + x1) / 2), sB = sOf30(S, o, y1, (x0 + x1) / 2), nb = clamp(Math.ceil(Math.abs(Math.log(Math.max(1e-3, sB) / Math.max(1e-3, sA))) / Math.log(1.12)), 1, 14);
        for (let b = 0; b < nb; b++) {
          const ya = y0 + (Hd * b) / nb, yb = y0 + (Hd * (b + 1)) / nb, s = sOf30(S, o, (ya + yb) / 2, (x0 + x1) / 2), rc = Math.max(1.8, (2.6 * s) / Math.sqrt(dens)), W = rc * 8.5, Hh = W * tilt;
          const pid = `${id}p${b}`, pat = el("pattern", { id: pid, patternUnits: "userSpaceOnUse", width: f2(W), height: f2(Hh), x: f1(x0 + b * 3.7), y: f1(ya) }, defs);
          const r0 = rng(hash(pid)), sw = Math.max(0.25, 0.12 * rc);
          for (let i = 0; i < 36; i++) {
            const cx = r0() * W, cy = r0() * Hh, rx = rc * (0.85 + r0() * 0.3), ry = rx * tilt * (0.7 + r0() * 0.6), c2 = r0() < 0.25 ? lite : r0() < 0.4 ? shadeHex(col, 0.9) : col;
            const wr = [[0, 0]]; if (cx < rx) wr.push([W, 0]); if (cx > W - rx) wr.push([-W, 0]); if (cy < ry * 1.4) wr.push([0, Hh]); if (cy > Hh - ry * 1.4) wr.push([0, -Hh]);
            for (const [ox, oy] of wr) {
              el("ellipse", { cx: f2(cx + ox), cy: f2(cy + oy + ry * 0.35), rx: f2(rx), ry: f2(ry), fill: dark }, pat);
              el("ellipse", { cx: f2(cx + ox), cy: f2(cy + oy), rx: f2(rx), ry: f2(ry), fill: c2, stroke: "#6b7379", "stroke-width": f2(sw) }, pat);
              if (rx > 2.4) el("path", { d: `M${f2(cx + ox - rx * 0.6)},${f2(cy + oy - ry * 0.2)} Q${f2(cx + ox)},${f2(cy + oy - ry * 0.95)} ${f2(cx + ox + rx * 0.6)},${f2(cy + oy - ry * 0.2)}`, stroke: "#ffffff", "stroke-width": f2(sw * 1.3), fill: "none", opacity: 0.7 }, pat);
            }
          }
          el("rect", { x: f1(x0), y: f1(ya - 0.5), width: f1(Wd), height: f1(yb - ya + 1), fill: `url(#${pid})` }, G);
        }
        // loose coins spilling past the border
        if (o.edge !== false) { const r0 = rng(hash(id + "edge")); for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < L / 9; k++) { const u = r0(), x = lerp(a[0], b[0], u) + (r0() - 0.5) * 18, y = lerp(a[1], b[1], u) + (r0() - 0.5) * 10, s = sOf30(S, o, y, x), rx = Math.max(1.4, 16 * s * 0.17); el("ellipse", { cx: f1(x), cy: f1(y), rx: f2(rx), ry: f2(rx * tilt), fill: r0() < 0.3 ? lite : col, stroke: "#6b7379", "stroke-width": f2(Math.max(0.3, 0.8 * s)) }, E.g); } } }
        // glints: sun stars inside the polygon, each twinkling on its own phase (never smaller than a few px: they must read far off)
        const r1 = rng(hash(id + "gl")); E.gl = [];
        for (let i = 0, tries = 0; i < (o.glints ?? 60) && tries < 3000; tries++) { const x = lerp(x0, x1, r1()), y = lerp(y0, y1, r1()); if (!inPoly(poly, x, y)) continue; i++; E.gl.push({ e: el("path", { fill: "#ffffff", opacity: 0 }, E.g), x, y, ph: r1() * 6.28, rate: 1.4 + r1() * 2.2, s: sOf30(S, o, y, x) }); }
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        E.gl.forEach((q) => { const v = Math.sin(t * q.rate + q.ph); if (v < 0.8) { q.e.setAttribute("opacity", 0); return; } const k = (v - 0.8) / 0.2, R = Math.max(7, 10 * q.s) * k + 1; q.e.setAttribute("d", star30(q.x, q.y, Math.max(0.8, R * 0.14), R, 4, 0.2)); q.e.setAttribute("opacity", f3(0.95 * k)); });
      },
    };

    // ================================================================ houseboat (E030 #4): a narrowboat with a wooden cabin
    // boat { kind: "houseboat", color? (cabin #2f5d3a), hull? (#1e2124), trim? (window frames #e8dcc0), roof?, count? (1: a line of
    //   them roped together astern, each its own gentle bob), colors? ([cabin colour of each boat in the line]), gap? (u, 70),
    //   horn?: [t…] | [[t0, t1]] (ring waves from the cabin front), lamps?: true (the two lanterns on poles swing with the hull;
    //   `lights` lights them) + every boat key (run → exhaust from the stern pipe + wake; moves (backing off = moving against face);
    //   lights; tilt; bob) } — 940 × 150 rig units (≈ 16.5 m): low dark hull, raised bow, long cabin with a row of small windows, a
    //   chimney, a handrail along the roof, a low rail on the bow deck, a brass tiller. Seats: bow / sit1 (bow deck, standing / sitting),
    //   stern (at the tiller), roof / roof2 (standing on the cabin roof), side (on the gunwale). Lean out over the bow rail to grab
    //   someone in the water: rider at `bow` with pose lean_out_grab / lean_pull (+ grip) — the person hauled over is an actor at the
    //   hull side with sink edge "water", then `go` up onto the deck.
    BOAT.houseboat = { L: 940, lw: 3.4, color: "#2f5d3a", wl: [-462, 470], keel: 22, sway: 0.7, vRef: 60, exhaust: [-330, -134], navR: 4,
      seats: { bow: [372, -36], sit1: [400, -36], stern: [-424, -36], roof: [60, -126], roof2: [-150, -126], side: [180, -36] }, sit: ["sit1"],
      hooks: [[-300, -126], [300, -126]], nav: [] };
    // C pass (2026-11-07): each boat behind the lead is its own hull on a rope — its own bob and roll, a tow lag (it trails the lead's
    // moves by 0.45 s a boat: the gap opens up to 18 u when towed, closes up to 30 u when the lead slows or backs), the lead's pitch
    // echoed late, and a slow yaw (the hull swinging a little toward / away from the camera: it shortens by up to 5 %).
    // Seats on every boat: "<seat>@<index>" (index 0 = the lead; "bow@1" = the bow of the second boat, "roof@2" …).
    function hbFollow30(o, k, t, S, bp) {
      const M = BOAT.houseboat, gap = o.gap ?? 70, ph = (hash(String(o.id || "hb")) % 628) / 100, f = bp.f || 1, s = bp.s || 1;
      let lag = 0; for (let j = 1; j <= k; j++) { const d = ((boatXY(o, t - 0.45 * j)[0] - boatXY(o, t - 0.45 * (j - 1))[0]) * f) / s; lag += d < 0 ? 18 * Math.tanh(d / 18) : 30 * Math.tanh(d / 30); }
      const echo = boatPose(o, Math.max(0, t - 0.3 * k), S).rot - bp.rot;
      return { ox: -k * (M.L + gap), dx: lag, dy: 3 * Math.sin(t * 1.6 + ph * 1.3 + k * 2.3), a: 1.3 * Math.sin(t * 1.1 + ph + k * 1.9) + echo * f, sx: 1 - 0.025 * (1 + Math.sin(t * 0.7 + ph + k * 2.1)) };
    }
    const hbSub30 = (F2, q) => { const r = F2.a * D2R, x = q[0] * F2.sx, y = q[1]; return [F2.ox + F2.dx + x * Math.cos(r) - y * Math.sin(r), F2.dy + x * Math.sin(r) + y * Math.cos(r)]; };
    BOAT.houseboat.seatAt = (o, seat, t, S, bp) => {
      const m = /^([a-z0-9_]+)@(\d+)$/i.exec(String(seat || "")); if (!m) return null;
      const M = BOAT.houseboat, sk = M.seats[m[1]] ? m[1] : "bow", k = Math.min(+m[2], Math.max(1, o.count ?? 1) - 1);
      if (k <= 0) return { sk, p: boatPt(bp, M.seats[sk]), rot: 0 };
      const F2 = hbFollow30(o, k, t, S, bp); return { sk, p: boatPt(bp, hbSub30(F2, M.seats[sk])), rot: F2.a * bp.f };
    };
    function hbDraw30(H, o, col, k) {
      const hull = o.hull || "#1e2124", trim = o.trim || "#e8dcc0", roof = o.roof || shadeHex(col, 0.62), brass = "#b8903a";
      // hull: low, black, a raised bow sweeping up, a rounded counter stern; a lighter gunwale line + a black rubbing strake
      H.P("M-462,-34 L380,-34 C430,-34 462,-42 480,-56 C474,-22 456,6 420,18 L-430,18 C-458,10 -470,-10 -462,-34 Z", hull);
      H.line("M-460,-30 L382,-30 C430,-30 458,-38 474,-50", shadeHex(hull, 2.2), 0, 2.4);
      H.line("M-452,-8 L440,-8", INK, 0, 2.2);
      // cabin, roof overhang, doors at both ends, windows with cream frames
      H.P("M-360,-34 L-360,-112 Q-360,-118 -352,-118 L292,-118 Q300,-118 300,-112 L300,-34 Z", col);
      H.P("M-368,-118 L308,-118 L305,-127 L-366,-127 Z", roof);
      H.P("M-352,-40 L-352,-104 L-320,-104 L-320,-40 Z", shadeHex(col, 0.82), 2.2); H.line("M-336,-104 L-336,-40", INK, 0, 1.6);
      H.P("M262,-40 L262,-104 L292,-104 L292,-40 Z", shadeHex(col, 0.82), 2.2);
      for (let i = 0; i < 9; i++) { const x = -290 + i * 60; H.P(`M${x - 3},-104 L${x + 37},-104 L${x + 37},-66 L${x - 3},-66 Z`, trim, 2); H.glass(`M${x + 2},-99 L${x + 32},-99 L${x + 32},-71 L${x + 2},-71 Z`); }
      // handrail along the roof edge + posts, the chimney, the bow deck rail, fenders, the tiller
      H.line("M-344,-136 L284,-136", "#8a8f94", 3, 1.4); for (let x = -340; x <= 280; x += 104) H.line(`M${x},-127 L${x},-136`, "#8a8f94", 2.4, 1.1);
      H.P("M176,-127 L176,-152 L190,-152 L190,-127 Z", "#2a2a2a", 2); H.P("M174,-156 L192,-156 L192,-150 L174,-150 Z", brass, 1.6);
      H.line("M316,-36 L316,-62 M360,-38 L360,-64 M404,-40 L404,-66 M316,-62 L404,-66 L446,-60", "#8a8f94", 3, 1.4);
      for (const x of [-410, -60, 250]) H.P(`M${x - 7},-30 Q${x - 7},-36 ${x},-36 Q${x + 7},-36 ${x + 7},-30 L${x + 7},-14 Q${x + 7},-8 ${x},-8 Q${x - 7},-8 ${x - 7},-14 Z`, "#6a5236", 1.6);
      H.P("M478,-50 Q486,-46 484,-38 Q480,-30 472,-34 Z", "#6a5236", 1.6);
      H.line("M-452,-36 C-456,-52 -470,-60 -488,-62", brass, 5, 2.6);
      // lamp poles (bow + stern) with a bracket; the lanterns are separate groups that swing (made by the caller)
      H.line("M436,-40 L436,-122 L452,-122 M-440,-36 L-440,-120 L-456,-120", "#3b3f44", 3.4, 1.6);
    }
    BOAT_DRAW.houseboat = (H, M, o) => {
      const sub = (ox) => { const g = el("g", {}, H.g), base = H.g.children.length; return { g, ox, base }; };
      const adopt = (sb) => { const kids = Array.from(H.g.children).slice(sb.base); kids.forEach((c) => { if (c !== sb.g) sb.g.appendChild(c); }); };
      const n = Math.max(1, o.count ?? 1), gap = o.gap ?? 70, cols = o.colors || [], lead = o.color || M.color, X = { subs: [], lamps: [], ropes: [] };
      for (let k = 0; k < n; k++) {
        const ox = -k * (M.L + gap), sb = sub(ox), col = k ? cols[k] || cols[k % Math.max(1, cols.length)] || ["#7a2a2a", "#2a4a7a", "#5a4a2a"][(k - 1) % 3] : lead;
        hbDraw30(H, o, col, k); adopt(sb); sb.g.setAttribute("transform", `translate(${ox},0)`); X.subs.push(sb);
        if (o.lamps !== false) for (const [px, py] of [[452, -122], [-456, -120]]) { const lg = el("g", {}, sb.g); el("path", { d: "M0,0 L0,6", stroke: INK, "stroke-width": 1.6 }, lg); const halo = el("circle", { cx: 0, cy: 14, r: 22, fill: "#ffd98a", opacity: 0 }, lg); el("path", { d: "M-5,6 L5,6 L6,20 L-6,20 Z", fill: "#2e3236", stroke: INK, "stroke-width": 1.6 }, lg); const glass = el("path", { d: "M-3.4,8.5 L3.4,8.5 L4,17.5 L-4,17.5 Z", fill: "#e9d9a8" }, lg); X.lamps.push({ g: lg, px, py, k, halo, glass }); }
        if (k) { const r = el("path", { fill: "none", stroke: "#c9a96a", "stroke-width": 2.6, "stroke-linecap": "round" }, H.g); X.ropes.push({ e: r, k }); }
      }
      X.rings = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, H.g));
      H.g.__hb30 = X;
    };
    {
      const bd0 = OBJ.boat.draw;
      OBJ.boat.draw = (B, o, t, on, S) => {
        const r = bd0(B, o, t, on, S);
        if (o.kind !== "houseboat" || !B.hull || !B.hull.__hb30) return r;
        const X = B.hull.__hb30, M = BOAT.houseboat, lit = inRanges(o.lights, t), ph = (hash(String(o.id || "hb")) % 628) / 100, bp = boatPose(o, t, S);
        // followers bob on their own (a small roll + heave about their middle), ropes sag between them
        X.subs.forEach((sb, k) => { if (!k) { sb.F = { ox: 0, dx: 0, dy: 0, a: 0, sx: 1 }; return; } const F2 = hbFollow30(o, k, t, S, bp); sb.F = F2; sb.g.setAttribute("transform", `translate(${f2(F2.ox + F2.dx)},${f2(F2.dy)}) rotate(${f2(F2.a)},0,0) scale(${f3(F2.sx)},1)`); sb.dy = F2.dy; sb.a = F2.a; });
        X.ropes.forEach((R) => { const k = R.k, A0 = hbSub30(X.subs[k - 1].F, [-452, -40]), B0 = hbSub30(X.subs[k].F, [476, -48]), rel = X.subs[k].F.dx - X.subs[k - 1].F.dx, sag = clamp(14 + rel * 0.6, 3, 34) * (0.9 + 0.1 * Math.sin(t * 1.3 + k)); /* towed: taut; slack when it closes up */ R.e.setAttribute("d", `M${f1(A0[0])},${f1(A0[1])} Q${f1((A0[0] + B0[0]) / 2)},${f1((A0[1] + B0[1]) / 2 + sag)} ${f1(B0[0])},${f1(B0[1])}`); });
        // lanterns: hang straight down whatever the hull does, swing a little behind its roll (pendulum lag)
        X.lamps.forEach((Lp) => { const sb = X.subs[Lp.k], roll = bp.rot + (sb.a || 0), sw = -roll * 1.6 + 6 * Math.sin(t * 2.3 + ph + Lp.px * 0.01) * (o.bob ?? 1); Lp.g.setAttribute("transform", `translate(${Lp.px},${Lp.py}) rotate(${f2(sw)})`); Lp.halo.setAttribute("opacity", lit ? 0.35 : 0); Lp.glass.setAttribute("fill", lit ? "#ffe8a0" : "#e9d9a8"); });
        const hs = since30(o.horn, t, 0.9);
        X.rings.forEach((p, i) => { if (hs < 0 || !on) { p.setAttribute("opacity", 0); return; } const age = ((hs + i * 0.12) % 0.36) / 0.36, rr = 10 + 40 * age; p.setAttribute("d", `M${f1(310 + rr * 0.5)},${f1(-120 - rr)} A${f1(rr)},${f1(rr)} 0 0,1 ${f1(310 + rr * 0.5)},${f1(-120 + rr * 0.6)}`); p.setAttribute("opacity", f3(0.95 * (1 - age))); });
        // a water edge under each follower (the lead has the engine's own)
        if (!X.edges) X.edges = X.subs.slice(1).map(() => el("path", { fill: "none", stroke: "#e2f1f6", "stroke-linecap": "round", opacity: 0.9 }, B.foam));
        X.edges.forEach((p, j) => { const F2 = X.subs[j + 1].F || { ox: X.subs[j + 1].ox, dx: 0, dy: 0, a: 0, sx: 1 }, a = boatPt(bp, hbSub30(F2, [M.wl[0], 0])), b = boatPt(bp, hbSub30(F2, [M.wl[1], 0])), lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); p.setAttribute("d", on ? `M${f1(lo)},${f1(bp.wy)} L${f1(hi)},${f1(bp.wy)}` : ""); p.setAttribute("stroke-width", f2(Math.max(1.2, M.L * 0.006 * bp.s))); });
        return r;
      };
    }

    // ================================================================ scaffold (cut-away frame) + scaffold_hatch (E030 #5)
    // { type: "scaffold", x, y (the ground line under the left standard), s?, bays? (3), bay? (u, 137 ≈ 2.4 m), lifts? (3), lift? (u, 114 ≈
    //   2 m), boards?: [lift numbers boarded] (default every lift), net?: true (green debris netting over the outer face), toe?: true,
    //   rail?: true (guard rail + mid rail on each boarded lift), braces?: true, color? (tube #8e979f), board? (#c49a5a), z?, layer? } — a
    //   tube-and-fitting scaffold in elevation: standards, ledgers, transoms (dots), facade braces, boards with toe boards, guard
    //   rails, couplers. Lift n's deck top is y − n × lift × s (stage px). Back layer by default (people climb and walk in front).
    function scafGeom(o, S) { const s = sOf30(S, o, o.y, o.x); return { s, bays: o.bays ?? 3, bay: o.bay ?? 137, lifts: o.lifts ?? 3, lift: o.lift ?? 114 }; }
    OBJ.scaffold = {
      make(g, o) {
        const S = o._stage, Gm = scafGeom(o, S), E = { g: el("g", {}, g) }, tube = o.color || "#8e979f", board = o.board || "#c49a5a", W = Gm.bays * Gm.bay, Hh = Gm.lifts * Gm.lift + 60;
        const G = el("g", { transform: `translate(${f1(o.x)},${f1(o.y)}) scale(${f3(Gm.s)})` }, E.g);
        const boards = o.boards || Array.from({ length: Gm.lifts }, (_, i) => i + 1);
        let st = "", led = "", br = "";
        for (let i = 0; i <= Gm.bays; i++) st += `M${i * Gm.bay},0 L${i * Gm.bay},${-Hh} `;
        for (let j = 1; j <= Gm.lifts; j++) led += `M-14,${-j * Gm.lift} L${W + 14},${-j * Gm.lift} `;
        if (o.braces !== false) for (let i = 0; i < Gm.bays; i += 2) for (let j = 0; j < Gm.lifts; j++) br += `M${i * Gm.bay},${-j * Gm.lift} L${(i + 1) * Gm.bay},${-(j + 1) * Gm.lift} `;
        LN(G, br, shadeHex(tube, 0.9), 4.2, 2);
        LN(G, st, tube, 5, 2.6);
        LN(G, led, tube, 4.6, 2.4);
        for (const j of boards) {
          const y = -j * Gm.lift;
          PK(G, `M-10,${y} L${W + 10},${y} L${W + 10},${y + 6} L-10,${y + 6} Z`, board, 1.8);
          let seam = ""; for (let x = 40; x < W; x += 96) seam += `M${x},${y} L${x},${y + 6} `; el("path", { d: seam, stroke: shadeHex(board, 0.7), "stroke-width": 1.2 }, G);
          if (o.toe !== false) PK(G, `M-10,${y} L${W + 10},${y} L${W + 10},${y - 9} L-10,${y - 9} Z`, shadeHex(board, 0.9), 1.6);
          if (o.rail !== false) LN(G, `M-12,${y - 57} L${W + 12},${y - 57} M-12,${y - 30} L${W + 12},${y - 30}`, tube, 3.8, 1.8);
        }
        let cp = ""; for (let i = 0; i <= Gm.bays; i++) for (let j = 1; j <= Gm.lifts; j++) cp += `M${i * Gm.bay - 3},${-j * Gm.lift - 3} L${i * Gm.bay + 3},${-j * Gm.lift - 3} L${i * Gm.bay + 3},${-j * Gm.lift + 3} L${i * Gm.bay - 3},${-j * Gm.lift + 3} Z `;
        el("path", { d: cp, fill: "#5b6166", stroke: INK, "stroke-width": 1 }, G);
        for (let i = 0; i <= Gm.bays; i++) PK(G, `M${i * Gm.bay - 9},0 L${i * Gm.bay + 9},0 L${i * Gm.bay + 9},-3 L${i * Gm.bay - 9},-3 Z`, "#5b6166", 1.4);
        if (o.net) { const ng = el("g", { opacity: 0.32 }, G); el("rect", { x: -16, y: -Hh, width: W + 32, height: Hh - 6, fill: o.netColor || "#3f7a4e" }, ng); let nl = ""; for (let x = -16; x < W + 16; x += 12) nl += `M${x},${-Hh} L${x},-6 `; el("path", { d: nl, stroke: "#20402a", "stroke-width": 0.8 }, ng); }
        return E;
      },
      draw(E, o, t, on) { E.g.setAttribute("opacity", on ? 1 : 0); o._z = o.z ?? o.y; },
    };
    // { type: "scaffold_hatch", x (the hinge end of the hatch), y (the deck top), s?, w? (u, 46 ≈ 0.8 m), hinge?: "left" | "right" (default
    //   left: the lid swings up and over toward the left), open?: [[t, 0..1]] | open: [t…] + shut: [t…] (each swing takes `dur`, 0.5 s), max?
    //   (deg, 105: open = past upright, resting back), deck?: [x0, x1] (stage px: draw a board deck round the hole; omit over a painted /
    //   `scaffold` deck), ladder?: true | { down? (u, 114), up? (u, 57), lean? (deg, 8) } (a ladder through the hole), color?, board?, z? }
    //   — a trap hatch in a scaffold board deck, side view: the lid (a board panel with a stop batten) swings about its hinge, a small dust
    //   tap + jolt when it bangs shut. The climber is an actor going up / down the ladder (`go` gait "climb", `offWalk`, fixed `s`) — he
    //   passes through the hole in front of the deck. Back layer by default (`layer: "actors"` + z to sort it).
    function hatchV(o, t) {
      if (Array.isArray(o.open) && o.open.length && Array.isArray(o.open[0])) return clamp(keyAt(o.open, t, 0), 0, 1);
      const ev = [...tl30(o.open).map((q) => [q, 1]), ...tl30(o.shut).map((q) => [q, 0])].sort((a, b) => a[0] - b[0]), d = o.dur ?? 0.5;
      let v = o.start ?? 0; for (const [q, to] of ev) { if (t < q) break; const u = clamp((t - q) / d, 0, 1); v = lerp(v, to, to ? EASE.inOut(u) : EASE.in(u)); }
      return v;
    }
    OBJ.scaffold_hatch = {
      make(g, o) {
        const S = o._stage, s = sOf30(S, o, o.y, o.x), w = o.w ?? 46, side = o.hinge === "right" ? -1 : 1, board = o.board || "#c49a5a", E = { g: el("g", {}, g), s, w, side };
        E.G = el("g", { transform: `translate(${f1(o.x)},${f1(o.y)}) scale(${f3(side * s)},${f3(s)})` }, E.g);
        if (o.ladder) { const L = o.ladder === true ? {} : o.ladder, dn = L.down ?? 114, up = L.up ?? 57, ln = (L.lean ?? 8) * D2R, cx = w * 0.5, x0 = cx + Math.tan(ln) * dn * 0.5, x1 = cx - Math.tan(ln) * up * 0.5;
          let d = `M${f1(x0 - 9)},${dn} L${f1(x1 - 9)},${-up} M${f1(x0 + 9)},${dn} L${f1(x1 + 9)},${-up}`; for (let y = dn - 12; y > -up; y -= 14) { const x = lerp(x0, x1, (dn - y) / (dn + up)); d += ` M${f1(x - 9)},${y} L${f1(x + 9)},${y}`; }
          LN(E.G, d, o.color || "#9aa3ab", 4.4, 2.2); }
        if (o.deck) { const [a, b] = o.deck, xa = (a - o.x) / (side * s), xb = (b - o.x) / (side * s), lo = Math.min(xa, xb), hi = Math.max(xa, xb); PK(E.G, `M${f1(lo)},0 L0,0 L0,6 L${f1(lo)},6 Z M${w},0 L${f1(hi)},0 L${f1(hi)},6 L${w},6 Z`, board, 1.8); }
        el("path", { d: `M1,0 L${w - 1},0 L${w - 1},6 L1,6 Z`, fill: "#141618", opacity: 0.85 }, E.G); // the dark hole
        E.lid = el("g", {}, E.G);
        const lc = o.lidColor || shadeHex(board, 0.78); PK(E.lid, `M0,-0.5 L${w},-0.5 L${w},6.5 L0,6.5 Z`, lc, 2.2); PK(E.lid, `M${w * 0.3},6.5 L${w * 0.3},10 L${w * 0.7},10 L${w * 0.7},6.5`, shadeHex(lc, 0.75), 1.4); el("path", { d: `M${w * 0.5},-0.5 L${w * 0.5},6.5`, stroke: shadeHex(lc, 0.7), "stroke-width": 1.2 }, E.lid); el("ellipse", { cx: w * 0.86, cy: -2.6, rx: 3.2, ry: 2.2, fill: "none", stroke: "#3b3f44", "stroke-width": 1.6 }, E.lid);
        PK(E.G, "M-3,-2 L3,-2 L3,3 L-3,3 Z", "#5b6166", 1.2); // the hinge
        E.dust = Array.from({ length: 6 }, () => el("ellipse", { fill: "#d8cfbb", opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return; o._z = o.z ?? o.y;
        const v = hatchV(o, t), a = -(o.max ?? 105) * v;
        let jolt = 0, dust = -1; for (const q of tl30(o.shut)) { const u = t - q - (o.dur ?? 0.5); if (u >= 0 && u < 0.9) { dust = u; jolt = u < 0.15 ? Math.sin((u / 0.15) * Math.PI) * 1.2 : 0; } }
        if (Array.isArray(o.open) && o.open.length && Array.isArray(o.open[0])) for (let i = 1; i < o.open.length; i++) if (o.open[i][1] <= 0.02 && o.open[i - 1][1] > 0.3) { const u = t - o.open[i][0]; if (u >= 0 && u < 0.9) { dust = u; jolt = u < 0.15 ? Math.sin((u / 0.15) * Math.PI) * 1.2 : 0; } }
        E.lid.setAttribute("transform", `translate(0,${f2(-jolt)}) rotate(${f2(a)},0,0)`);
        E.dust.forEach((d, i) => { if (dust < 0) { d.setAttribute("opacity", 0); return; } const u = dust, x = (i / 5) * E.w, r = 3 + 10 * u; d.setAttribute("cx", f1(x + (i % 2 ? 4 : -4) * u * 3)); d.setAttribute("cy", f1(-2 - u * 8)); d.setAttribute("rx", f1(r * 1.3)); d.setAttribute("ry", f1(r * 0.6)); d.setAttribute("opacity", f3(0.6 * (1 - u / 0.9))); });
      },
    };

    // ================================================================ phone_ui app "delivery" (E030 #6): the green rider app
    // phone_ui { app: "delivery", order: { customer, dropoff, note?, fee?, at? (the order card slides in, default at + 0.5), buzz?: true }, accept?:
    //   t (the green button is pressed: ACCEPTED ✓), title? ("New order"), status? ("Online"), time?, hold?, x, y, w, at, front } — the
    //   phone (in hand to camera with `hold`, or a full-screen insert with a big w) shows the rider app: green header bar with the online
    //   switch, a map strip with the route, the NEW ORDER card (customer, drop-off line, note line, fee) and a big ACCEPT button with a
    //   countdown ring; the phone buzzes (shakes) as the order comes in. Text comes from the shot, English, short.
    {
      const mk0 = OBJ.phone_ui.make, dr0 = OBJ.phone_ui.draw;
      OBJ.phone_ui.make = (g, o, id) => {
        if (o.app !== "delivery") return mk0(g, o, id);
        const base = { ...o, app: undefined, messages: [], notice: undefined }; o._dl30 = base;
        const E = mk0(g, base, id), handG = o.hold ? E.G.children[E.G.children.length - 1] : null, x = o.x ?? 1380, y = o.y ?? 560, w = o.w || 430, h = w * 2.02, L = x - w / 2, T = y - h / 2, sx = L + 18, sw = w - 36, sy = T + 18, sh = h - 36, k = w / 430;
        const F = "Inter, 'Segoe UI', Arial, sans-serif", txt = (s, a, p) => { const tt = el("text", Object.assign({ "font-family": F }, a), p); tt.textContent = s; return tt; };
        const GR = "#19a34a", cpid = "dl30" + (id != null ? String(id).replace(/[^\w-]/g, "_") + "_" : "") + Math.round(sx) + Math.round(sy), cp = el("clipPath", { id: cpid }, el("defs", {}, E.G));
        el("rect", { x: sx, y: sy, width: sw, height: sh, rx: 44 * k }, cp);
        const A = el("g", { "clip-path": `url(#${cpid})` }, E.G), D = { A, k };
        E.G.setAttribute("data-layout-allow-overlap", ""); // the delivery screen is painted over the base chat screen on purpose (hyperframes check: content_overlap)
        el("rect", { x: sx, y: sy, width: sw, height: sh, fill: "#eef1ee" }, A);
        // header: status bar on green, app bar: menu, title, online switch
        el("rect", { x: sx, y: sy, width: sw, height: 150 * k, fill: GR }, A);
        txt(o.time || "12:41", { x: sx + 34 * k, y: sy + 38 * k, "font-size": 22 * k, "font-weight": 700, fill: "#ffffff" }, A);
        el("rect", { x: sx + sw / 2 - 52 * k, y: sy + 12 * k, width: 104 * k, height: 28 * k, rx: 14 * k, fill: "#000" }, A);
        for (let i = 0; i < 4; i++) el("rect", { x: sx + sw - 128 * k + i * 9 * k, y: sy + (34 - 6 - i * 4) * k, width: 6 * k, height: (6 + i * 4) * k, rx: 1, fill: "#ffffff" }, A);
        el("rect", { x: sx + sw - 82 * k, y: sy + 20 * k, width: 40 * k, height: 18 * k, rx: 5 * k, fill: "none", stroke: "#ffffff", "stroke-width": 2.5 * k }, A);
        el("rect", { x: sx + sw - 78 * k, y: sy + 24 * k, width: 22 * k, height: 10 * k, rx: 2, fill: "#ffffff" }, A);
        for (let i = 0; i < 3; i++) el("rect", { x: sx + 26 * k, y: sy + (78 + i * 11) * k, width: 30 * k, height: 4.5 * k, rx: 2 * k, fill: "#ffffff" }, A);
        txt(o.title || "Rider", { x: sx + 72 * k, y: sy + 100 * k, "font-size": 30 * k, "font-weight": 800, fill: "#ffffff" }, A);
        const onl = o.online !== false; // engine pass D: online: false = the switch off (grey, knob left, "Offline")
        el("rect", { x: sx + sw - 150 * k, y: sy + 76 * k, width: 126 * k, height: 40 * k, rx: 20 * k, fill: onl ? "#0f7a35" : "#7d8a80" }, A);
        el("circle", { cx: onl ? sx + sw - 46 * k : sx + sw - 128 * k, cy: sy + 96 * k, r: 16 * k, fill: "#ffffff" }, A);
        txt(o.status || (onl ? "Online" : "Offline"), { x: onl ? sx + sw - 138 * k : sx + sw - 106 * k, y: sy + 103 * k, "font-size": 17 * k, "font-weight": 700, fill: "#ffffff" }, A);
        // map strip: streets, a river, the route (dashed) from you (dot) to the drop-off pin
        const my = sy + 150 * k, mh = sh * 0.36;
        el("rect", { x: sx, y: my, width: sw, height: mh, fill: "#dfe7dc" }, A);
        el("path", { d: `M${sx},${my + mh * 0.72} C${sx + sw * 0.3},${my + mh * 0.6} ${sx + sw * 0.6},${my + mh * 0.95} ${sx + sw},${my + mh * 0.8}`, stroke: "#9cc7de", "stroke-width": 16 * k, fill: "none" }, A);
        let st = ""; for (let i = 1; i < 6; i++) st += `M${sx + (sw * i) / 6},${my} L${sx + (sw * i) / 6 + 30 * k},${my + mh} M${sx},${my + (mh * i) / 6} L${sx + sw},${my + (mh * i) / 6 - 20 * k} `;
        el("path", { d: st, stroke: "#ffffff", "stroke-width": 6 * k, fill: "none" }, A);
        const ax = sx + sw * 0.22, ay = my + mh * 0.62, bx = sx + sw * 0.74, by = my + mh * 0.3;
        D.route = el("path", { d: `M${ax},${ay} L${ax + sw * 0.18},${ay - mh * 0.05} L${bx - sw * 0.1},${by + mh * 0.18} L${bx},${by}`, stroke: GR, "stroke-width": 7 * k, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": `${14 * k} ${9 * k}`, opacity: 0 }, A);
        // engine pass D: the waiting pulse round the "you" dot (idle, online)
        D.pulse = [0, 1].map(() => el("circle", { cx: ax, cy: ay, r: 12 * k, fill: "none", stroke: GR, "stroke-width": 4 * k, opacity: 0 }, A));
        el("circle", { cx: ax, cy: ay, r: 12 * k, fill: "#2b7de9", stroke: "#ffffff", "stroke-width": 4 * k }, A);
        D.pin = el("g", { opacity: 0 }, A); el("path", { d: `M${bx},${by} C${bx - 18 * k},${by - 22 * k} ${bx - 18 * k},${by - 46 * k} ${bx},${by - 46 * k} C${bx + 18 * k},${by - 46 * k} ${bx + 18 * k},${by - 22 * k} ${bx},${by} Z`, fill: "#e5402f", stroke: "#ffffff", "stroke-width": 3 * k }, D.pin); el("circle", { cx: bx, cy: by - 31 * k, r: 6 * k, fill: "#ffffff" }, D.pin);
        // the order card (slides up over the map's lower edge)
        const O = o.order || {}, cy0 = my + mh - 30 * k, ch = sh - (cy0 - sy) - 20 * k;
        // engine pass D — the IDLE screen (no `order`, or before order.at): a waiting card under the order card — a green radar
        // ring, "No orders yet", "Waiting for orders nearby…", today's line (`idle: { title, line, sub }` override; offline: "You're
        // offline" / "Go online to get orders"); the order card covers it as it slides in.
        {
          const I = o.idle || {}, iy = cy0, cx = sx + sw / 2;
          D.idle = el("g", {}, A);
          el("rect", { x: sx + 14 * k, y: iy, width: sw - 28 * k, height: ch, rx: 26 * k, fill: "#ffffff", stroke: "#cfd6cf", "stroke-width": 2 * k }, D.idle);
          const ry = iy + 118 * k;
          D.radar = [0, 1, 2].map(() => el("circle", { cx, cy: ry, r: 20 * k, fill: "none", stroke: onl ? GR : "#9aa59c", "stroke-width": 3.5 * k, opacity: 0 }, D.idle));
          el("circle", { cx, cy: ry, r: 34 * k, fill: onl ? "#dff3e5" : "#e8ebe8" }, D.idle);
          // a small scooter-and-box glyph in the radar's centre (no text, no logo)
          const gx = cx, gy = ry + 6 * k, ic = onl ? GR : "#7d8a80";
          el("rect", { x: gx - 4 * k, y: gy - 30 * k, width: 20 * k, height: 16 * k, rx: 2 * k, fill: ic }, D.idle);
          el("path", { d: `M${gx - 20 * k},${gy - 2 * k} L${gx + 16 * k},${gy - 2 * k} L${gx + 20 * k},${gy - 20 * k}`, fill: "none", stroke: ic, "stroke-width": 5 * k, "stroke-linecap": "round", "stroke-linejoin": "round" }, D.idle);
          el("circle", { cx: gx - 16 * k, cy: gy + 4 * k, r: 7 * k, fill: "none", stroke: ic, "stroke-width": 4 * k }, D.idle);
          el("circle", { cx: gx + 16 * k, cy: gy + 4 * k, r: 7 * k, fill: "none", stroke: ic, "stroke-width": 4 * k }, D.idle);
          txt(I.title || (onl ? "No orders yet" : "You're offline"), { x: cx, y: ry + 92 * k, "font-size": 32 * k, "font-weight": 800, fill: "#1b1f22", "text-anchor": "middle" }, D.idle);
          txt(I.line || (onl ? "Waiting for orders nearby…" : "Go online to get orders"), { x: cx, y: ry + 132 * k, "font-size": 22 * k, fill: "#5a6166", "text-anchor": "middle" }, D.idle);
          const sub = I.sub ?? (onl ? "Today · 0 deliveries" : "");
          if (sub) { el("rect", { x: sx + 40 * k, y: ry + 162 * k, width: sw - 80 * k, height: 52 * k, rx: 26 * k, fill: "#f2f4f2" }, D.idle); txt(sub, { x: cx, y: ry + 196 * k, "font-size": 20 * k, "font-weight": 700, fill: "#4a5156", "text-anchor": "middle" }, D.idle); }
          D.onl = onl;
        }
        D.card = el("g", {}, A);
        el("rect", { x: sx + 14 * k, y: cy0, width: sw - 28 * k, height: ch, rx: 26 * k, fill: "#ffffff", stroke: "#cfd6cf", "stroke-width": 2 * k }, D.card);
        el("rect", { x: sx + 34 * k, y: cy0 + 26 * k, width: 150 * k, height: 34 * k, rx: 17 * k, fill: "#fde8c4" }, D.card);
        txt(String(O.label || "NEW ORDER").toUpperCase(), { x: sx + 109 * k, y: cy0 + 50 * k, "font-size": 18 * k, "font-weight": 800, fill: "#b8640a", "text-anchor": "middle" }, D.card);
        if (O.fee) txt(O.fee, { x: sx + sw - 38 * k, y: cy0 + 54 * k, "font-size": 30 * k, "font-weight": 800, fill: "#1b1f22", "text-anchor": "end" }, D.card);
        const wrap = (s, fs, maxW) => { const out = []; let ln = ""; for (const wd of String(s || "").split(/\s+/).filter(Boolean)) { const c = ln ? ln + " " + wd : wd; if (textWidth(c, fs) <= maxW || !ln) ln = c; else { out.push(ln); ln = wd; } } if (ln) out.push(ln); return out; };
        const tx = sx + 36 * k, maxW = sw - 72 * k; let ly = cy0 + 104 * k;
        wrap(O.customer || "Customer", 34 * k, maxW).slice(0, 1).forEach((l) => { txt(l, { x: tx, y: ly, "font-size": 34 * k, "font-weight": 800, fill: "#1b1f22" }, D.card); ly += 44 * k; });
        el("circle", { cx: tx + 9 * k, cy: ly - 8 * k, r: 9 * k, fill: "#e5402f" }, D.card);
        wrap(O.dropoff || "", 24 * k, maxW - 30 * k).slice(0, 2).forEach((l) => { txt(l, { x: tx + 30 * k, y: ly, "font-size": 24 * k, fill: "#3a4045" }, D.card); ly += 32 * k; });
        if (O.note) { ly += 6 * k; const nl = wrap("Note: " + O.note, 22 * k, maxW - 24 * k).slice(0, 3); el("rect", { x: tx - 8 * k, y: ly - 26 * k, width: maxW + 16 * k, height: nl.length * 30 * k + 16 * k, rx: 12 * k, fill: "#f2f4f2" }, D.card); nl.forEach((l) => { txt(l, { x: tx + 6 * k, y: ly, "font-size": 22 * k, "font-style": "italic", fill: "#4a5156" }, D.card); ly += 30 * k; }); }
        const bY = sy + sh - 110 * k;
        D.btn = el("rect", { x: sx + 34 * k, y: bY, width: sw - 68 * k, height: 76 * k, rx: 38 * k, fill: GR }, D.card);
        D.btnTxt = txt("ACCEPT", { x: sx + sw / 2, y: bY + 50 * k, "font-size": 30 * k, "font-weight": 800, fill: "#ffffff", "text-anchor": "middle" }, D.card);
        D.okTxt = txt("ACCEPTED ✓", { x: sx + sw / 2, y: bY + 50 * k, "font-size": 30 * k, "font-weight": 800, fill: "#ffffff", "text-anchor": "middle", opacity: 0 }, D.card);
        D.ring = el("circle", { cx: sx + sw - 80 * k, cy: bY + 38 * k, r: 22 * k, fill: "none", stroke: "#ffffff", "stroke-width": 5 * k, opacity: 0.9 }, D.card);
        D.ringC = 2 * Math.PI * 22 * k; D.ring.setAttribute("stroke-dasharray", `${f1(D.ringC)} ${f1(D.ringC)}`);
        D.cardY = sh; D.cy0 = cy0; D.x = x; D.y = y;
        if (handG) E.G.appendChild(handG); // the holding hand stays over the app
        E.dl30 = D; return E;
      };
      OBJ.phone_ui.draw = (E, o, t, on, S) => {
        if (!E.dl30) return dr0(E, o, t, on, S);
        dr0(E, o._dl30 || o, t, on, S);
        const D = E.dl30, k = D.k, O = o.order || {}, a0 = O.at ?? (o.at || 0) + 0.5, v = EASE.out(seg(t, a0, a0 + 0.35)), acc = o.accept;
        D.card.setAttribute("transform", `translate(0,${f1((1 - v) * 620 * k)})`);
        // engine pass D: no order = the idle screen only (no card, route, pin or buzz); with an order the idle card shows until it slides in
        const hasO = !!o.order, iv = hasO ? 1 - v : 1;
        D.card.setAttribute("opacity", hasO ? 1 : 0);
        D.idle.setAttribute("opacity", f2(iv > 0.02 ? 1 : 0));
        D.radar.forEach((c, i) => { const ph = (t * 0.7 + i / 3) % 1; c.setAttribute("r", f1((34 + 70 * ph) * k)); c.setAttribute("opacity", f3(D.onl && iv > 0.02 ? 0.7 * (1 - ph) : 0)); });
        D.pulse.forEach((c, i) => { const ph = (t * 0.9 + i / 2) % 1; c.setAttribute("r", f1((12 + 26 * ph) * k)); c.setAttribute("opacity", f3(D.onl && iv > 0.02 ? 0.8 * (1 - ph) : 0)); });
        D.route.setAttribute("opacity", hasO && v > 0.5 ? 1 : 0); D.pin.setAttribute("opacity", hasO && v > 0.5 ? 1 : 0);
        D.route.setAttribute("stroke-dashoffset", f1(-t * 40 * k));
        const pressed = acc != null && t >= acc, pu = acc != null ? t - acc : -1;
        D.btn.setAttribute("fill", pressed ? "#0f7a35" : "#19a34a"); D.btnTxt.setAttribute("opacity", pressed ? 0 : 1); D.okTxt.setAttribute("opacity", pressed ? 1 : 0);
        D.btn.setAttribute("transform", pu >= 0 && pu < 0.18 ? `translate(${f1(D.x)},${f1(D.y)}) scale(0.96) translate(${f1(-D.x)},${f1(-D.y)})` : "");
        const left = pressed ? 0 : clamp(1 - (t - a0) / (O.timer ?? 30), 0, 1); D.ring.setAttribute("stroke-dashoffset", f1(D.ringC * (1 - left))); D.ring.setAttribute("opacity", pressed ? 0 : 0.9);
        // buzz: the phone shakes in short bursts while the order waits (until accepted)
        const bu = t - a0; let sh = 0; if (hasO && O.buzz !== false && bu >= 0 && !pressed) { const ph = bu % 1.2; if (ph < 0.45) sh = Math.sin(ph * 95) * 3.2 * (1 - ph / 0.45); }
        const u = EASE.out(seg(t, o.at || 0, (o.at || 0) + 0.35));
        E.G.setAttribute("transform", `translate(${f2(sh)},${f1((1 - u) * 760)}) rotate(${f2(sh * 0.5)} ${D.x} ${D.y})`);
      };
    }

    // ================================================================ door_hands (E030 #7): arms of the dead through a closing gap
    // { type: "door_hands", doors?: ["<plates_meta door>", "<door>"] (the two leaves whose leading edges make the gap — slide or leaf
    //   kind, opened by the shot's slidedoor / hinge objects with those `door` names; one name = the gap between that leaf and its shut
    //   line) | gap?: { x, y (floor at the gap centre), h (px, door height), w: [[t, px]] (gap width keys) }, n? (3 arms), at?, until?,
    //   pull?: t (yanked back through the gap in 0.2 s: kicked / a door slam), side? (1: the arms reach out toward +x / the camera side;
    //   -1 the other way), reach? (u, 26), color? (grey-green hands #a9b8a3), s? } — bold black stick forearms pushed out through the gap
    //   at different heights, grey-green hands with long thin fingers clawing; the arms only fit while the gap is wider than an arm,
    //   wriggle, and are squeezed as it narrows. Drawn just in front of the doors.
    function leafEdge30(S, name, t, vFix) {
      const D = (plateMeta(S.plate).doors || {})[name]; if (!D) return null;
      const ob = vFix == null ? S.objs.find((x) => x.o.door === name && (x.o.type === "slidedoor" || x.o.type === "hinge")) : null, v = vFix != null ? vFix : ob ? clamp(keyAt(ob.o.open, t, 0), 0, 1) : 0, Q = D.quad;
      if (D.kind === "slide") { const k = (D.dir || 1) * (D.travel ?? 0.96) * v, u = (D.dir || 1) > 0 ? k : 1 + k; return [[lerp(Q[0][0], Q[1][0], u), lerp(Q[0][1], Q[1][1], u)], [lerp(Q[3][0], Q[2][0], u), lerp(Q[3][1], Q[2][1], u)], (D.dir || 1) > 0 ? -1 : 1]; }
      if (D.kind === "leaf") { const hi = HINGE_OF[D.hinge || "left"], fr = [0, 1, 2, 3].filter((i) => hi[i] !== i), ph = (v * Math.PI) / 2; const P = fr.map((i) => { const Hh = Q[hi[i]], C = Q[i], Op = D.open[i]; return [Hh[0] + (C[0] - Hh[0]) * Math.cos(ph) + (Op[0] - Hh[0]) * Math.sin(ph), Hh[1] + (C[1] - Hh[1]) * Math.cos(ph) + (Op[1] - Hh[1]) * Math.sin(ph)]; }).sort((a, b) => a[1] - b[1]); return [P[0], P[1], D.hinge === "right" ? -1 : 1]; }
      return null;
    }
    // C pass (2026-11-07): each arm has an elbow (two bones solved like a puppet limb: upper arm out of the gap, elbow mostly hanging
    // low, forearm to the wrist) that lunges in and out, and a grey-green palm with four two-joint fingers + a thumb that open wide
    // and clutch shut on their own rhythm (`grab`: clutch rate in Hz, 1.6; fingers fly open when the arm is yanked back).
    OBJ.door_hands = {
      make(g, o) {
        const n = o.n ?? 3, E = { g: el("g", {}, g), A: [] }, col = o.color || "#a9b8a3", r0 = rng(hash("dh" + (o.id || "") + n));
        for (let i = 0; i < n; i++) {
          const G = el("g", {}, E.g);
          const arm = el("path", { fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, G);
          const fing = el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, G);
          const hand = el("ellipse", { rx: 3, ry: 2.4, fill: col, stroke: INK, "stroke-width": 1.4 }, G);
          E.A.push({ G, arm, hand, fing, u: 0.3 + (0.4 * (i + 0.5)) / n + (r0() - 0.5) * 0.08, ph: r0() * 6.28, len: 0.8 + r0() * 0.35, ang: (r0() - 0.5) * 50, lag: r0() * 0.25, bend: r0() < 0.75 ? 1 : -1, gr: 0.8 + r0() * 0.5, up: 0.4 + r0() * 0.15 });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        E.g.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        let top, bot, gw;
        if (o.doors && o.doors.length) {
          // one door: the gap runs from its moving edge to the line where that edge sits shut (the jamb it closes on)
          const a = leafEdge30(S, o.doors[0], t), b = o.doors[1] ? leafEdge30(S, o.doors[1], t) : leafEdge30(S, o.doors[0], t, 0); if (!a || !b) return;
          const e2 = b; top = [(a[0][0] + e2[0][0]) / 2, (a[0][1] + e2[0][1]) / 2]; bot = [(a[1][0] + e2[1][0]) / 2, (a[1][1] + e2[1][1]) / 2]; gw = b ? Math.abs(((a[0][0] + a[1][0]) - (b[0][0] + b[1][0])) / 2) : 0;
        } else if (o.gap) { const G = o.gap, w = kv30(G.w, t, 40); top = [G.x, G.y - G.h]; bot = [G.x, G.y]; gw = w; } else return;
        o._z = o.z ?? Math.max(top[1], bot[1]) + 2;
        const H = bot[1] - top[1], s = o.s || H / 120, side0 = o.side ?? (o.doors && o.doors.length > 1 ? 0 : 1), reach = (o.reach ?? 38) * s;
        const pulled = o.pull != null ? clamp((t - o.pull) / 0.2, 0, 1) : 0, fit = clamp((gw - 3.2 * s) / (8 * s), 0, 1), rate = o.grab ?? 1.6;
        const P = (q) => `${f1(q[0])},${f1(q[1])}`;
        E.A.forEach((A, i) => {
          const side = side0 === 0 ? (i % 2 ? 1 : -1) : side0, u0 = t - (o.at ?? 0) - A.lag, ext = clamp(u0 / 0.35, 0, 1) * fit * (1 - pulled);
          if (ext <= 0.02) { A.G.setAttribute("opacity", 0); return; }
          A.G.setAttribute("opacity", 1);
          const p = [lerp(top[0], bot[0], A.u), lerp(top[1], bot[1], A.u)], wig = Math.sin(t * 7 + A.ph) * 6, a = (A.ang + wig) * D2R;
          // two bones: the upper arm out of the gap, the forearm; the wrist lunges in and out so the elbow works
          const Lf = reach * A.len * 1.12, la = Lf * A.up * ext, lb = Lf * (1 - A.up) * ext, r = (la + lb) * (0.74 + 0.2 * (0.5 + 0.5 * Math.sin(t * 2.6 * A.gr + A.ph)));
          let dx = side * Math.cos(a), dy = Math.sin(a) * 0.6 + 0.15; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
          const w = [p[0] + dx * r, p[1] + dy * r], th = Math.acos(clamp((la * la + r * r - lb * lb) / Math.max(1e-6, 2 * la * r), -1, 1)), sg = A.bend * side;
          const ea = Math.atan2(dy, dx) + sg * th, e = [p[0] + Math.cos(ea) * la, p[1] + Math.sin(ea) * la];
          A.arm.setAttribute("d", `M${f1(p[0] - side * 4 * s)},${f1(p[1])} L${P(e)} L${P(w)}`); A.arm.setAttribute("stroke-width", f2(3.2 * s));
          // the hand: palm along the forearm, fingers clutching on the arm's own rhythm (wide open when it is yanked back)
          const fa = Math.atan2(w[1] - e[1], w[0] - e[0]), gc = pulled > 0 ? 0 : smooth(clamp(0.5 + 0.75 * Math.sin(t * rate * 2 * Math.PI * A.gr + A.ph), 0, 1)), cs = side;
          const hc = [w[0] + Math.cos(fa) * 2.4 * s, w[1] + Math.sin(fa) * 2.4 * s];
          A.hand.setAttribute("cx", f1(hc[0])); A.hand.setAttribute("cy", f1(hc[1])); A.hand.setAttribute("rx", f2(3.6 * s)); A.hand.setAttribute("ry", f2(2.7 * s)); A.hand.setAttribute("stroke-width", f2(1.3 * s));
          A.hand.setAttribute("transform", `rotate(${f1(fa / D2R)},${f1(hc[0])},${f1(hc[1])})`);
          let d = "";
          for (let j = 0; j < 4; j++) {
            const spread = lerp(0.34, 0.09, gc) * (j - 1.5), b0 = fa + spread + Math.sin(t * 9 + A.ph + j) * 0.06, k1 = lerp(0.15, 1.25, gc) * cs, l1 = (4.6 + (j === 1 || j === 2 ? 1 : 0)) * s, l2 = 3.8 * s;
            const base = [hc[0] + Math.cos(fa) * 2.6 * s + Math.cos(fa + Math.PI / 2) * (j - 1.5) * 1.2 * s, hc[1] + Math.sin(fa) * 2.6 * s + Math.sin(fa + Math.PI / 2) * (j - 1.5) * 1.2 * s];
            const m = [base[0] + Math.cos(b0 + k1 * 0.5) * l1, base[1] + Math.sin(b0 + k1 * 0.5) * l1], tip = [m[0] + Math.cos(b0 + k1 * 1.6) * l2, m[1] + Math.sin(b0 + k1 * 1.6) * l2];
            d += `M${P(base)} L${P(m)} L${P(tip)} `;
          }
          { const tb = fa - cs * lerp(1.0, 0.45, gc), tb2 = tb + cs * lerp(0.2, 0.9, gc), b = [hc[0] - Math.cos(fa) * 0.5 * s, hc[1] - Math.sin(fa) * 0.5 * s], m = [b[0] + Math.cos(tb) * 4 * s, b[1] + Math.sin(tb) * 4 * s], tip = [m[0] + Math.cos(tb2) * 3 * s, m[1] + Math.sin(tb2) * 3 * s]; d += `M${P(b)} L${P(m)} L${P(tip)}`; }
          A.fing.setAttribute("d", d); A.fing.setAttribute("stroke-width", f2(1.4 * s));
        });
      },
    };

    // ================================================================ foil_blanket (E030 #8): a silver emergency blanket on a body
    // { type: "foil_blanket", actor, at?, slide?: t (he sits up: the blanket slips down off the chest to the legs, then slides off onto the
    //   floor beside him over `dur`, 1.1 s), until?, color? (#c9ced3), gold?: true (the gold face showing) } — crinkled silver foil over a
    //   lying body from the neck to the feet, following the joints every frame (it rises and falls with the breathing / the twitch),
    //   creases and white highlights; after the slide it lies in a crumpled heap on the floor. Drawn just in front of the actor.
    OBJ.foil_blanket = {
      make(g, o) {
        const col = o.gold ? "#d9b75e" : o.color || "#c9ced3", E = { g: el("g", {}, g) };
        E.body = el("path", { fill: col, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, E.g);
        E.crease = el("path", { fill: "none", stroke: shadeHex(col, 0.7), "stroke-width": 1.1, "stroke-linecap": "round" }, E.g);
        E.hi = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.9 }, E.g);
        E.gl = el("path", { fill: "#ffffff", opacity: 0 }, E.g);
        return E;
      },
      draw(E, o, t, on, S) {
        const A = S.actors[o.actor]; if (!on || !A || !A.cur || !A.J || A.cur.hidden) { E.g.setAttribute("opacity", 0); return; }
        E.g.setAttribute("opacity", 1);
        const cur = A.cur, J = A.J, hs = (cur.rideS || cur.sNow || 1) * (A.spec.height || 1), f = cur.face || 1, P = (q) => [cur.x + f * q[0] * hs, cur.y + q[1] * hs];
        o._z = o.z ?? (cur.z ?? cur.y) + 0.5;
        const dur = o.dur ?? 1.1, u = o.slide != null ? clamp((t - o.slide) / dur, 0, 1) : 0, c = clamp(u / 0.45, 0, 1), off = clamp((u - 0.45) / 0.55, 0, 1);
        const neck = P(J.neck), hip = P(J.hip), kn = [P(J.knee[0]), P(J.knee[1])], ft = [P(J.foot[0]), P(J.foot[1])], gy = cur.y + 5 * hs;
        // the covered line: neck (or over the head: `head: true`) → hip → knees → feet (from the hip once it has slipped); the top
        // edge rides 11 u above the joints (a drape ≈ 0.2 m over the body)
        const head = o.head && J.head && J.head.c ? P(J.head.c) : null, top0 = head ? [head[0] + Math.sign(head[0] - hip[0] || -f) * 9 * hs, head[1]] : neck;
        const start = [lerp(top0[0], hip[0], c), lerp(top0[1], hip[1], c)], kneeT = kn[0][1] < kn[1][1] ? kn[0] : kn[1], footFar = Math.abs(ft[0][0] - hip[0]) > Math.abs(ft[1][0] - hip[0]) ? ft[0] : ft[1];
        const lift = 11 * hs, st0 = start, pts = [st0, [lerp(start[0], hip[0], 0.5), lerp(start[1], hip[1], 0.5)], hip, kneeT, footFar].map((p) => [p[0], p[1] - lift]);
        const end = [footFar[0] + Math.sign(footFar[0] - start[0] || f) * 7 * hs, gy];
        const beg = [st0[0] - Math.sign(footFar[0] - st0[0] || f) * 5 * hs, gy];
        // sliding off: the whole sheet drifts to the floor beside the legs and flattens into a heap
        const heap = [lerp(hip[0], footFar[0], 0.5) + f * 4 * hs, gy], k = EASE.inOut(off);
        const T = (p, i) => [lerp(p[0], heap[0] + (i - 3) * 9 * hs * (1 - 0.3 * k), k), lerp(p[1], gy - (i % 2 ? 7 : 3) * hs, k)];
        const top = [beg, ...pts, end].map((p, i) => T(p, i));
        let d = `M${f1(top[0][0])},${f1(gy)} L${f1(top[0][0])},${f1(top[0][1])}`;
        for (let i = 1; i < top.length; i++) { const a = top[i - 1], b = top[i], m = [(a[0] + b[0]) / 2 + Math.sin(i * 2.3 + t * 0.6) * 1.2 * hs, (a[1] + b[1]) / 2 - 2 * hs]; d += ` Q${f1(m[0])},${f1(m[1])} ${f1(b[0])},${f1(b[1])}`; }
        d += ` L${f1(top[top.length - 1][0])},${f1(gy)} Z`;
        E.body.setAttribute("d", d); E.body.setAttribute("stroke-width", f2(Math.max(1, 1.6 * hs)));
        // creases (fixed in the sheet: between the top points) + highlights
        let cr = "", hl = "";
        for (let i = 1; i < top.length - 1; i++) { const a = top[i], b = top[i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; cr += `M${f1(a[0])},${f1(a[1] + 2 * hs)} L${f1(m[0] + 3 * hs)},${f1(gy - 2 * hs)} M${f1(m[0])},${f1(m[1] + 1 * hs)} L${f1(b[0] - 2 * hs)},${f1((m[1] + gy) / 2)} `; hl += `M${f1(a[0] + 2 * hs)},${f1(a[1] + 1.4 * hs)} L${f1(m[0])},${f1(m[1] + 1 * hs)} `; }
        E.crease.setAttribute("d", cr); E.crease.setAttribute("stroke-width", f2(Math.max(0.6, 1 * hs)));
        E.hi.setAttribute("d", hl); E.hi.setAttribute("stroke-width", f2(Math.max(0.8, 1.4 * hs)));
        const gv = Math.sin(t * 2.1 + 1.3); if (gv > 0.9) { const p = top[2]; E.gl.setAttribute("d", star30(p[0], p[1] + 1.5 * hs, 0.8 * hs, 5 * hs, 4, 0.3)); E.gl.setAttribute("opacity", f3((gv - 0.9) * 9)); } else E.gl.setAttribute("opacity", 0);
      },
    };

    // ---------------------------------------------------------------- mount: sortable layers + the cage run (no-op without these types)
    const SORT30 = new Set(["scooter", "foil_blanket", "door_hands", "coins"]);
    function mount30(S) {
      for (const ob of [...S.objs]) {
        const o = ob.o;
        if (SORT30.has(o.type) && o.layer !== "back" && !o.front) ob.sortable = true;
        if ((o.type === "scaffold" || o.type === "scaffold_hatch") && o.layer === "actors") ob.sortable = true;
        if (o.type === "roll_cage") rcMount(S, ob);
      }
    }
    HOOKS.onMount("e030_set", { post: mount30 });
  }
  // ===== H2-E030 set pieces (agent B) END =====
  // ---- H2-E030 engine pass D (2026-11-08) — stage `prop` at the plate's ground scale. Guide: guide/cast-items.md "H2-E030 engine pass D".
  // { type: "prop", prop, x, y, ground: true, scale? (× figure units, 1) } = the prop drawn at the size it has in a figure's hand at that
  //   floor spot (scaleAt the plate's ground at y) instead of the raw px `scale` (3): a hat on the floor = head-sized, a dropped tool = hand-sized.
  // A free-standing coat_stand (no `carry`) always fits: full height = the figure height at its feet × `size` (1 ≈ 1.75 m), standing
  //   upright with x, y = the bottom of its round base on the floor (`scale` is ignored; `fit: false` = the old raw-scale drawing).
  // Shots without `ground` / a free coat_stand go through the old make / draw untouched.
  {
    const mk0 = OBJ.prop.make, dr0 = OBJ.prop.draw;
    const STAND_H30D = 43.3, STAND_FOOT30D = 31.4; // rig.js PROPS.coat_stand: knob top −11.9 … base bottom 31.4
    const fitStand = (o) => (o.prop === "coat_stand" || o.prop === "pallet_stand") && o.fit !== false && !o.carry; // motion 13 pass: + pallet_stand (same frame)
    OBJ.prop.make = (g, o, id) => {
      if (!fitStand(o)) return mk0(g, o, id);
      const G = el("g", {}, g), inner = el("g", { transform: `translate(0,${-STAND_FOOT30D})` }, G);
      H.PROPS[o.prop](inner, o); return { G, d30: true };
    };
    OBJ.prop.draw = (E, o, t, on, S) => {
      const st = fitStand(o);
      if (!st && !o.ground) return dr0(E, o, t, on, S);
      const SS = S || o._stage, y = o.y, x = o.x, s0 = SS && SS.plate ? scaleAt(SS.plate, y, x) : 1;
      const sc = st ? (s0 * 100 * (o.size ?? 1)) / STAND_H30D : s0 * (o.scale ?? 1);
      return dr0(E, Object.assign({}, o, { scale: sc }), t, on, S);
    };
  }
  // ---- H2-E030 engine pass D END