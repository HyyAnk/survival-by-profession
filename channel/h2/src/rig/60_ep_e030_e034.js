  // ===== H2-E030 engine pass A (2026-11-07, Unemployed × Zombie) — additive only. Guides: guide/cast-items.md "H2-E030",
  // guide/fight-matrix.md (spike + stand families). Hair curly_topknot (+ the `curls` hair key: loose curls over the head that
  // swing), props podger / coat_stand / lifting_straps, body items, poses.
  const H2_E030 = {}; // helpers exported as H2.E030 (strapLine, the tool reaches)
  {
    const e30ept = (E, a) => [E[0] + E[2] * Math.cos(a * D2R), E[1] + E[3] * Math.sin(a * D2R)];
    const e30scal = (cx, cy, rx, ry, a0, a1, n, k) => { let d = ""; for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * (i / n)) * D2R, p = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], ch = (Math.abs(a1 - a0) * D2R / n) * (rx + ry) / 2; d += ` A${n2(ch * (k || 0.6))},${n2(ch * (k || 0.6))} 0 0,1 ${P(p)}`; } return d; };
    const e30curl = (pts) => pts.map(([x, y]) => `M${n2(x)},${n2(y)} c0.8,-1.2 2.1,-1 2.5,0.2`).join(" ");
    const inE = (E, p) => ((p[0] - E[0]) / E[2]) ** 2 + ((p[1] - E[1]) / E[3]) ** 2 < 1;
    // where the bun outline meets the cap (as curly_bun): cap angles a1 / a2, bun angles b1 / b2
    const join = (cap, bun) => {
      let a1 = 270, a2 = 270, b1 = 180, b2 = 360;
      for (let a = 180; a <= 270; a += 0.5) if (inE(bun, e30ept(cap, a))) { a1 = a; break; }
      for (let a = 360; a >= 270; a -= 0.5) if (inE(bun, e30ept(cap, a))) { a2 = a; break; }
      for (let b = 90; b <= 270; b += 0.5) if (!inE(cap, e30ept(bun, b))) { b1 = b; break; }
      for (let b = 450; b >= 270; b -= 0.5) if (!inE(cap, e30ept(bun, b))) { b2 = b; break; }
      return [a1, b1, b2, a2];
    };
    // a loose corkscrew curl hanging from its root (x, y): a tapered wavy ribbon `len` long, waving `dir` (+1 / −1) first.
    // Returns { d, p } (p = the root = its swing pivot) — the `curls` entry format
    const e30ringlet = (x, y, len, dir, w) => {
      // a fat corkscrew ringlet: the top a point tucked into the hair mass (no flat end shows), both edges scalloped (3 turns, the
      // right edge half a turn behind the left), a gentle S drift `dir`, tapering a little to a round tip
      const n = 24, hw0 = (w || 3) / 2, L = [], R = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, cx = x + dir * 0.9 * Math.sin(u * Math.PI * 1.2), cy = y + len * u, k = Math.min(1, u * 6) * (1 - 0.3 * u);
        L.push([cx - k * hw0 * (0.75 + 0.5 * Math.abs(Math.sin(u * Math.PI * 3))), cy]);
        R.push([cx + k * hw0 * (0.75 + 0.5 * Math.abs(Math.cos(u * Math.PI * 3))), cy]);
      }
      const r = Math.max(0.5, (R[n][0] - L[n][0]) / 2);
      return { d: "M" + P([x, y]) + " L" + L.slice(1).map(P).join(" L") + ` A${n2(r)},${n2(r)} 0 0,0 ${P(R[n])} L` + R.slice(1, n).reverse().map(P).join(" L") + " Z", p: [x, y] };
    };
    {
      // curly_topknot (H2-E030 Hazel): dark curly hair scalloped round the hairline, pulled up into a TALL round curly bun right on
      // top of the crown (taller and higher than curly_bun: a pinched neck where it is gathered, the bun's top ≈ 24.6 above the head
      // centre against curly_bun's ≈ 20) + two small loose ringlets at the temples (key `curls`: drawn over the head, they swing).
      // One seamless outline (women's set v2): the bun joins the cap where the outlines cross.
      const sCap = [0, -0.4, 11.2, 11], sBun = [-0.6, -17.4, 6.2, 7.2], fCap = [0, -0.6, 11.3, 11.1], fBun = [0, -17.6, 6.6, 7.2];
      const [sa1, sb1, sb2, sa2] = join(sCap, sBun), [fa1, fb1, fb2, fa2] = join(fCap, fBun);
      const top = (cap, bun, a0, A1, B1, B2, A2, a3) => ` L${P(e30ept(cap, a0))}` + e30scal(...cap, a0, A1, Math.max(2, Math.round((A1 - a0) / 13))) + ` L${P(e30ept(bun, B1))}` + e30scal(...bun, B1, B2, 14) + ` L${P(e30ept(cap, A2))}` + e30scal(...cap, A2, a3, Math.max(2, Math.round((a3 - A2) / 13)));
      const sideD = "M-9.6,2.8" + top(sCap, sBun, 166, sa1, sb1, sb2, sa2, 344) +
        " C12.4,-1.6 11.6,1 10,0.2 C8.6,-4.4 5.2,-6.8 1.4,-6.6 C-1.8,-6.4 -3.8,-4.6 -4.6,-1.8 C-5.2,0.2 -6.6,2 -8.2,5.6 A10,10 0 0,1 -9.6,2.8 Z";
      const frontD = "M-9.8,3.4" + top(fCap, fBun, 166, fa1, fb1, fb2, fa2, 374) + " L9.8,3.4 C9,-1.6 6.4,-6.2 0,-6.6 C-6.4,-6.2 -9,-1.6 -9.8,3.4 Z";
      const backD = "M-10.4,1.6" + top(fCap, fBun, 166, fa1, fb1, fb2, fa2, 374) + " L10.4,1.6 C9.4,7.4 4.6,10.4 0,10.4 C-4.6,10.4 -9.4,7.4 -10.4,1.6 Z";
      // the gathered neck of the knot: a soft band line across it
      const band = (cap, bun, A1, A2) => { const p1 = e30ept(cap, A1), p2 = e30ept(cap, A2), m = [(p1[0] + p2[0]) / 2, Math.min(p1[1], p2[1]) - 1.4]; return ` M${P([p1[0] + 0.6, p1[1] - 0.6])} Q${P(m)} ${P([p2[0] - 0.6, p2[1] - 0.6])}`; };
      HAIR.curly_topknot = {
        side: sideD, front: frontD, back: backD,
        lines: {
          side: e30curl([[-4.6, -21.4], [-1.2, -23], [1.6, -20.6], [-5, -16.6], [-1.6, -17.6], [1.8, -15.6], [-7.6, -4.6], [-6.4, -9], [-1.6, -9.4], [3.4, -9.2]]) + band(sCap, sBun, sa1, sa2),
          front: e30curl([[-4.4, -21.6], [-0.4, -23], [3, -21], [-3.8, -16.6], [0.8, -17.2], [-8.6, -6.6], [5.8, -8], [-4.6, -9.4], [1.4, -10]]) + band(fCap, fBun, fa1, fa2),
          back: e30curl([[-4.4, -21.6], [-0.4, -23], [3, -21], [-3.8, -16.6], [0.8, -17.2], [-7, -2], [4.4, -2.6], [-5.4, -7.4], [2, -8], [-1.6, 1.6]]) + band(fCap, fBun, fa1, fa2),
        },
        curls: {
          side: [e30ringlet(-3.2, -4.6, 9.4, -1)],
          front: [e30ringlet(-9, -3, 8.6, -1), e30ringlet(9, -3, 8.6, 1)],
          back: [e30ringlet(-9.8, -0.6, 8.2, -1), e30ringlet(9.8, -0.6, 8.2, 1)],
        },
        curlAmp: 0.9,
      };
    }

    // ---- PROP podger { color? (#9aa3ab steel), grip?, ink?, reverse?: true (icepick grip: the spike out of the little-finger side),
    // lying?: true (free stage prop flat on a floor) } — a scaffolder's podger spanner: a long thick tapered steel handle-spike (the
    // striking end, FORWARD) with a closed ring-spanner head (hex hole) as the pommel. Held at the grip band: hand-tool frame (+y = on
    // along the forearm): the spike runs from the fist to its blunt point at y = PODGER_TIP (14), the ring head (centre y −9, Ø 7)
    // sits behind the fist (≈ 27 units overall with the ink; redesigned 2026-11-09, was a needle-thin 22.8). In a CQB pose
    // (J.cqb.blade, the knife / spike poses) it lies at that pose's blade angle like the combat knife; else along the forearm (hangs
    // spike-down from a hanging arm). Fight matrix family `spike` (below).
    const PODGER_TIP = 14;
    // Redesign 2026-11-09 (engine agent H, owner: "it reads as a needle"): a chunky closed RING head with a hexagonal see-through hole
    // (Ø 7 + ink), a short neck flaring into it, a THICK handle (2.9 at the grip) with a darker grip band where the fist holds it, then
    // a long smooth taper to a blunt point at y = PODGER_TIP. Drawn as one silhouette: an ink pass (every part `ink` = 0.85 wider) under
    // a steel fill pass, so neck / ring / handle share one bold outline; one light highlight along the shaft + a glint on the ring.
    // { color?, grip? (band colour #4b535a), ink? (outline, 0.85) }. Fight geometry unchanged: the fist at 0, the point at 14.
    const podgerShape = (g, o) => {
      const c = (o && o.color) || "#9aa3ab", gc = (o && o.grip) || "#4b535a", k = (o && o.ink) ?? 0.85, T = PODGER_TIP;
      const RC = -9, R = 3.5, RH = 1.75; // ring centre (y), outer radius, hex hole circumradius
      const hex = (r) => { let d = ""; for (let i = 0; i < 6; i++) { const a = (i * 60) * D2R; d += (i ? " L" : "M") + n2(r * Math.cos(a)) + "," + n2(RC + r * Math.sin(a)); } return d + " Z"; };
      const disc = (r) => `M${n2(-r)},${RC} a${n2(r)},${n2(r)} 0 1,0 ${n2(2 * r)},0 a${n2(r)},${n2(r)} 0 1,0 ${n2(-2 * r)},0 Z`;
      const handle = `M-1.45,-3.6 L-1.4,3.2 C-1.3,7.5 -0.95,10.6 -0.55,12.9 Q0,${n2(2 * T - 12.9)} 0.55,12.9 C0.95,10.6 1.3,7.5 1.4,3.2 L1.45,-3.6 Z`;
      const neck = "M-1.45,-3.2 C-1.5,-4.3 -1.75,-5.3 -2.05,-6.3 L2.05,-6.3 C1.75,-5.3 1.5,-4.3 1.45,-3.2 Z"; // corners inside the ring
      // ink pass: handle + neck stroked 2k (fill ink), the ring as an ink annulus (outer R + k, hole exact)
      for (const d of [handle, neck]) el("path", { d, fill: INK, stroke: INK, "stroke-width": n2(2 * k), "stroke-linejoin": "round" }, g);
      el("path", { d: disc(R + k) + " " + hex(RH), fill: INK, "fill-rule": "evenodd" }, g);
      // steel pass (the hole keeps a thin inner ink edge ≈ 0.4)
      el("path", { d: neck, fill: c }, g);
      el("path", { d: handle, fill: c }, g);
      el("path", { d: disc(R) + " " + hex(RH + 0.46), fill: c, "fill-rule": "evenodd" }, g);
      // the grip band where the fist holds it (a dark wrap, thin ink lines at its ends)
      el("path", { d: "M-1.45,-2.7 L1.45,-2.7 L1.41,2.7 L-1.41,2.7 Z", fill: gc }, g);
      el("path", { d: "M-1.45,-2.7 L1.45,-2.7 M-1.41,2.7 L1.41,2.7", stroke: INK, "stroke-width": 0.35 }, g);
      // metal: one highlight along the shaft (fades toward the point) + a short glint on the ring
      el("path", { d: "M0.6,3.6 C0.62,7.2 0.48,9.9 0.26,11.9", fill: "none", stroke: "#eef1f3", "stroke-width": 0.55, "stroke-linecap": "round", opacity: 0.9 }, g);
      el("path", { d: "M0.42,-4.4 L0.5,-3.4", fill: "none", stroke: "#eef1f3", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.8 }, g);
      el("path", { d: `M${n2(2.65 * Math.cos(-150 * D2R))},${n2(RC + 2.65 * Math.sin(-150 * D2R))} A2.65,2.65 0 0,1 ${n2(2.65 * Math.cos(-75 * D2R))},${n2(RC + 2.65 * Math.sin(-75 * D2R))}`, fill: "none", stroke: "#eef1f3", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.9 }, g);
    };
    PROPS.podger = (g, o) => {
      // lying: true (a free stage prop on a floor / bed / table, 2026-11-09): flat on its side, spike to +x, origin = the middle of its
      // lower edge on the surface, a soft contact shadow under it (use it with `ground: true, scale: 1` in a wide, 3–5 for an insert).
      if (o && o.lying) {
        el("ellipse", { cx: 0.4, cy: -0.4, rx: 14.4, ry: 1.5, fill: "#000", opacity: 0.18 }, g);
        podgerShape(el("g", { transform: "translate(-0.75,-4.35) rotate(-90)" }, g), o);
        return;
      }
      podgerShape(g, o);
      g.__place = (J, st, pr) => {
        const cur = pr || o || {}, i = cur.hand ?? 1, C = J.cqb, d0 = cur.reverse ? 96 : 0;
        const w = C && C.bw && C.blade && C.blade[i] != null ? C.bw[i] : 0;
        if (!w && !d0) return false; // the old placement: along the forearm
        const rel = lerp(d0, w ? C.blade[i] : d0, w), h = J.hand[i], e = J.elbow[i];
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + rel + (cur.rot || 0))}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
    // ---- BODY belt_podger { color? }: the podger pushed through the belt on the near hip, ring head just above the belt, the spike
    // down along the thigh (a little forward). Hidden while either hand holds a `podger` (prop / prop2): it is in the hand then.
    // Draw it with the arm-layer idiom (guide/cast-items.md "H2-E030": `arm1: { pose: "podger_reach" }` → `prop: { type: "podger" }`).
    BODY.belt_podger = {
      over: true,
      make: (F, a, g) => { const k = el("g", {}, g); podgerShape(k, a); return { k }; },
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "podger") || (F.prop2 && F.prop2.type === "podger"));
        if (held || J.view === "front" && a.front === false) { o.k.setAttribute("opacity", 0); return; }
        o.k.setAttribute("opacity", 1);
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const c = add(add(J.hip, mul(u, 2.4)), mul(perp, side ? 1.4 : back ? 5.4 : -5.4)), d = [perp[0] * (side ? 0.3 : 0.12) - u[0], perp[1] * (side ? 0.3 : 0.12) - u[1]];
        o.k.setAttribute("transform", `translate(${P(c)}) rotate(${n2(Math.atan2(d[1], d[0]) / D2R - 90)}) scale(0.95)`);
      },
    };

    // ---- the `spike` family poses (podger, and any short spike / awl / ice pick / screwdriver later): one hand (hand 1) drives the
    // point; the knife blows of the CQB kit with the spike's reach (their blade angle = the spike's direction), + a stab UP at a head a
    // stair above (`spike_up`: the fist rising high, the point hooked up-forward into it). hand 0 stays in the knife guard / free.
    const e30armTo = (p, i, T, elbow) => {
      const J0 = joints({ ...p, arms: undefined, cqb: undefined }), side = (p.view || "side") === "side", sg = side ? 1 : i === 0 ? -1 : 1;
      const [e, h] = ik(J0.sh, T, L.upper, L.lower, elbow || (side ? "down" : i === 0 ? "left" : "right"));
      const a = Math.atan2(e[0] - J0.sh[0], e[1] - J0.sh[1]) / D2R, f = Math.atan2(h[0] - e[0], h[1] - e[1]) / D2R;
      return { a: sg * a, e: sg * (f - a) };
    };
    // a pose with each hand's tool direction (deg, 0 = level forward, + = down) → cqb.blade relative to the forearm (as QPose)
    const e30QPose = (p, arms, o) => {
      const A = arms.map((x) => (x.T ? e30armTo(p, arms.indexOf(x), x.T, x.elbow) : { a: x.a, e: x.e }));
      const out = { ...p, arms: A }, J = joints(out);
      const fa = (i) => Math.atan2(J.hand[i][1] - J.elbow[i][1], J.hand[i][0] - J.elbow[i][0]) / D2R;
      out.cqb = { blade: arms.map((x, i) => { if (x.blade == null) return null; let d = x.blade - fa(i); while (d > 180) d -= 360; while (d < -180) d += 360; return +d.toFixed(2); }), hand: (o && o.hand) ?? 1 };
      if (o && o.tip != null) out.reachTip = o.tip;
      return out;
    };
    const SPK = { reachTip: PODGER_TIP };
    const SPIKE = {
      spike_thrust: () => ({ ...POSE.blade_thrust_r(), ...SPK }),
      spike_hook: () => ({ ...POSE.blade_hook_r(), ...SPK }),
      spike_rise: () => ({ ...POSE.blade_up_r(), ...SPK }),
      spike_mid: () => ({ ...POSE.blade_mid_r(), ...SPK }),
      spike_low: () => ({ ...POSE.blade_low_r(), ...SPK }),
      spike_ground: () => ({ ...POSE.blade_ground_r(), ...SPK }),
      // up at a head a stair above: wound low at the hip (point down-forward), then the fist rises high and the point hooks up into it
      spike_up_wind: () => e30QPose({ lean: 8, bob: 9, ht: 4, legs: [{ ik: [16, 0] }, { ik: [-18, 0] }] }, [{ T: [17, -64], blade: -50 }, { T: [2, -52], elbow: "down", blade: 30 }], { tip: PODGER_TIP }),
      spike_up: () => e30QPose({ lean: 4, bob: 3, ht: -8, legs: [{ ik: [26, 0] }, { ik: [-22, 0] }] }, [{ T: [11, -62], blade: -40 }, { T: [27, -88], elbow: "down", blade: -34 }], { tip: PODGER_TIP }),
      // the hand at the belt_podger's ring head on the near hip (the draw / put-back arm layer)
      podger_reach: () => ({ lean: 6, bob: 2, ht: 4, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 18, e: 30 }, { ik: [2.4, -48], elbow: "back" }] }),
      // the hand over the shoulder into the open backpack (draws a tool out of it: the same arm-layer idiom)
      pack_reach: () => ({ lean: 8, bob: 2, ht: 6, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 18, e: 30 }, { ik: [-9, -92], elbow: "fwd" }] }),
    };
    for (const k in SPIKE) { if (POSE[k]) throw new Error("H2 rig: H2-E030 spike pose name taken: " + k); POSE[k] = SPIKE[k]; }
    if (H2_MATRIX) {
      const M = H2_MATRIX;
      M.WEAPON.podger = { fam: "spike", len: PODGER_TIP };
      M.BLOWS.spike = [["spike_up", "spike_up_wind"], ["spike_thrust", "blade_thrust_r_wind"], ["spike_hook", "blade_hook_r_wind"], ["spike_mid", "blade_thrust_r_wind"], ["spike_low", "blade_low_r_wind"], ["spike_ground", "blade_ground_r_wind", 1]];
      M.VARIANTS.spike = [["spike_thrust", "blade_thrust_r_wind", "thrust"], ["spike_hook", "blade_hook_r_wind", "side"], ["spike_rise", "blade_up_r_wind", "up"], ["spike_up", "spike_up_wind", "up"], ["spike_mid", "blade_thrust_r_wind", "thrust"], ["spike_low", "blade_low_r_wind", "down"]];
      M.FLEN.spike = PODGER_TIP;
      for (const [pz] of M.VARIANTS.spike) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "spike";
    }

    // ---- PROP coat_stand { color? (#5d646b steel), carry?: true } — a heavy steel office coat stand: a round heavy disc base (≈ 9
    // units across, seen edge-on as a thick slab with a domed top), a straight pole (≈ 40), three short curved hooks + a knob at the
    // top. Hand-tool frame (+y = toward the BASE): the striking hand (hand 1, the front fist) grips 10 below the hooks, the base's
    // far face is STAND_TIP (31) past it; the other hand lands ON the pole 8 behind it toward the hooks (grip2 −8). `carry: true` =
    // carried upright by one hand at mid-pole (give the actor's prop `upright: true`; pose stand_carry): base low, hooks up.
    const STAND_TIP = 31;
    PROPS.coat_stand = (g, o) => {
      const c = (o && o.color) || "#5d646b";
      const k = el("g", {}, g);
      pole(k, "M0,-9.6 L0,29.2", c, 3.2, 1.8);
      el("path", { d: "M0.45,-7 L0.45,27", stroke: "#c3cad0", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.8 }, k);
      // three hooks (two out to the sides, one toward the viewer, shorter) curling up at their tips + the knob
      el("path", { d: "M0,-8.8 C-2.6,-7.4 -6,-7.6 -6.4,-11.4 M0,-8.8 C2.6,-7.4 6,-7.6 6.4,-11.4 M0,-6.4 C1.4,-4 3.6,-4.4 3.8,-6.8", fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linecap": "round" }, k);
      el("path", { d: "M0,-8.8 C-2.6,-7.4 -6,-7.6 -6.4,-11.4 M0,-8.8 C2.6,-7.4 6,-7.6 6.4,-11.4 M0,-6.4 C1.4,-4 3.6,-4.4 3.8,-6.8", fill: "none", stroke: c, "stroke-width": 0.9, "stroke-linecap": "round" }, k);
      el("circle", { cx: 0, cy: -10.6, r: 1.25, fill: c, stroke: INK, "stroke-width": 0.7 }, k);
      // the heavy disc base, edge-on: a domed top over a thick slab
      el("path", { d: `M-4.7,${STAND_TIP - 2.2} C-3.4,${STAND_TIP - 4.4} 3.4,${STAND_TIP - 4.4} 4.7,${STAND_TIP - 2.2} L4.7,${STAND_TIP - 0.4} C4.7,${STAND_TIP + 0.2} -4.7,${STAND_TIP + 0.2} -4.7,${STAND_TIP - 0.4} Z`, fill: c, stroke: INK, "stroke-width": 0.95, "stroke-linejoin": "round" }, k);
      el("path", { d: `M-3.6,${STAND_TIP - 2.6} C-2,${STAND_TIP - 3.8} 2,${STAND_TIP - 3.8} 3.6,${STAND_TIP - 2.6}`, fill: "none", stroke: "#c3cad0", "stroke-width": 0.5, opacity: 0.8 }, k);
      g.__place = (J, st, pr) => {
        const cur = pr || o || {};
        if (!cur.carry) return false;
        const i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], up = cur.upright ?? true;
        const ang = (up ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (cur.rot || 0);
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)}) translate(0,-13)`); // the fist at mid-pole
        return true;
      };
    };
    // ---- PROP pallet_stand { color? (#6b7178 galvanised steel), carry?: true } (motion 13 pass, H2-E036 2026-11-16) — a steel pallet /
    // load stand: a square-tube post, a flat cradle bar on top with two turned-up lips, a splayed two-foot base with side braces. Same
    // hand-tool frame, size and grips as the coat_stand (base = STAND_TIP), so it takes every `stand` family pose (swing, ram, low,
    // ground) and the fight matrix; free-standing (stage `prop`) it fits to the figure height at its feet like the coat_stand (`size`).
    PROPS.pallet_stand = (g, o) => {
      const c = (o && o.color) || "#6b7178", k = el("g", {}, g), T = STAND_TIP;
      pole(k, "M0,-8.6 L0,28.6", c, 3.4, 2);
      el("path", { d: "M0.5,-6 L0.5,26.5", stroke: "#c9cfd4", "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.8 }, k);
      // the cradle: a flat bar across the top, lips turned up at both ends
      el("path", { d: "M-7.2,-12.4 L-7.2,-9.2 L7.2,-9.2 L7.2,-12.4 L6,-12.4 L6,-10.6 L-6,-10.6 L-6,-12.4 Z", fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, k);
      // the base: two splayed feet + braces up the post, rubber pads
      el("path", { d: `M0,${T - 7} L-5.6,${T - 0.6} M0,${T - 7} L5.6,${T - 0.6} M-5.6,${T - 0.6} L5.6,${T - 0.6}`, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, k);
      el("path", { d: `M0,${T - 7} L-5.6,${T - 0.6} M0,${T - 7} L5.6,${T - 0.6} M-5.6,${T - 0.6} L5.6,${T - 0.6}`, fill: "none", stroke: c, "stroke-width": 1.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, k);
      el("path", { d: `M-7,${T - 1.4} L-4.2,${T - 1.4} L-4.2,${T + 0.2} L-7,${T + 0.2} Z M4.2,${T - 1.4} L7,${T - 1.4} L7,${T + 0.2} L4.2,${T + 0.2} Z`, fill: "#26292c", stroke: INK, "stroke-width": 0.6 }, k);
      g.__place = (J, st, pr) => {
        const cur = pr || o || {};
        if (!cur.carry) return false;
        const i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], up = cur.upright ?? true;
        const ang = (up ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (cur.rot || 0);
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)}) translate(0,-13)`);
        return true;
      };
    };
    // the `stand` family poses: hand 1 (front fist) drives the base, hand 0 on the pole 8 behind it (aim = the pole's screen angle =
    // forearm 1's; 0 level forward, + down). Contact heights (base face, rig units above the feet): swing_hi ≈ −96 (a stair above),
    // swing ≈ −84 (a standing head), ram ≈ −63 (chest / a crouching head; the pin), low ≈ −45, ground = a head on the floor
    const stp = (p, a1, aim, tip) => Object.assign(p, { arms: [p.arms ? p.arms[0] : { a: 20, e: 20 }, { a: a1, e: 90 - aim - a1 }], aim, grip2: [-8, 0], elbow2: "down", ...(tip ? { reachTip: STAND_TIP } : {}) });
    const STAND = {
      stand_carry: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 14, e: 4 }] }), // carry: true, upright
      stand_ready: () => stp({ lean: 6, bob: 3, ht: 4, legs: [{ a: 16, k: 10 }, { a: -14, k: 4 }] }, 30, 30),
      // the big two-hand swing: wound right up over the rear shoulder (base high behind) → arced over into the head
      stand_swing_wind: () => stp({ lean: -12, bob: 5, ht: -4, legs: [{ a: 30, k: 30 }, { a: -24, k: 8 }] }, 170, -130),
      stand_swing: () => stp({ lean: 18, bob: 6, ht: 8, legs: [{ a: 40, k: 42 }, { a: -34, k: 2 }] }, 105, -20, 1),
      stand_swing_hi: () => stp({ lean: 10, bob: 4, ht: 0, legs: [{ a: 36, k: 30 }, { a: -30, k: 2 }] }, 112, -30, 1),
      // drawn back to the ribs, then the base rammed straight out — arms locked, legs driving (the pin: hold it)
      stand_ram_wind: () => stp({ lean: 2, bob: 6, ht: 2, legs: [{ ik: [18, 0] }, { ik: [-24, 0] }] }, 10, 0),
      stand_ram: () => stp({ lean: 22, bob: 8, ht: 6, legs: [{ ik: [30, 0] }, { ik: [-30, 0] }] }, 90, 0, 1),
      // a flat side swing low (a crouching / kneeling head): wound back at the hip, base behind
      stand_side_wind: () => stp({ lean: -4, bob: 8, ht: 2, legs: [{ a: 30, k: 30 }, { a: -24, k: 8 }] }, -40, 170),
      stand_low: () => stp({ lean: 30, bob: 14, ht: 12, legs: [{ a: 46, k: 58 }, { a: -30, k: 8 }] }, 80, 10, 1),
      // base slammed straight down onto a head on the floor: lifted pole-upright (base down) to the chest, then driven down
      stand_ground_wind: () => stp({ lean: 10, bob: 4, ht: 2, legs: [{ ik: [18, 0] }, { ik: [-20, 0] }] }, 150, 70),
      stand_ground: () => ({ ...stp({ lean: 34, bob: 16, ht: 16, legs: [{ ik: [20, 0] }, { ik: [-22, 0] }] }, 62, 74, 1), ground: true }),
    };
    for (const k in STAND) { if (POSE[k]) throw new Error("H2 rig: H2-E030 stand pose name taken: " + k); POSE[k] = STAND[k]; }
    if (H2_MATRIX) {
      const M = H2_MATRIX;
      M.WEAPON.coat_stand = { fam: "stand", len: STAND_TIP };
      M.WEAPON.pallet_stand = { fam: "stand", len: STAND_TIP }; // motion 13 pass: a new prop, no older shot holds it
      M.BLOWS.stand = [["stand_swing_hi", "stand_swing_wind"], ["stand_swing", "stand_swing_wind"], ["stand_ram", "stand_ram_wind"], ["stand_low", "stand_side_wind"], ["stand_ground", "stand_ground_wind", 1]];
      M.VARIANTS.stand = [["stand_swing", "stand_swing_wind", "down"], ["stand_swing_hi", "stand_swing_wind", "up"], ["stand_ram", "stand_ram_wind", "thrust"], ["stand_low", "stand_side_wind", "side"]];
      M.FLEN.stand = STAND_TIP;
      for (const [pz] of M.VARIANTS.stand) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "stand";
    }

    // ---- LIFTING STRAPS KIT (movers' black lifting straps, a loop at each end). Colour `color` (#1d1f22), ink edge.
    const STRAP_C = "#1d1f22";
    const band = (g, d, c, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 1.1, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: c || STRAP_C, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g); el("path", { d, fill: "none", stroke: "#5b6066", "stroke-width": 0.35, "stroke-dasharray": "1.6 1.4", "stroke-linecap": "round", opacity: 0.8 }, g); };
    // prop lifting_straps { color? }: a pair carried bunched in one fist, two long loops hanging (upright; swings when carried)
    PROPS.lifting_straps = (g, o) => {
      const c = (o && o.color) || STRAP_C;
      band(g, "M-0.6,0.4 C-3.6,6 -4.2,13 -1.8,15.4 C0.2,17.2 2.6,14.6 2.2,8.6 C1.9,4.6 1.2,1.8 0.6,0.2", c, 1.5);
      band(g, "M0.4,0.6 C2.6,4 3.8,8.4 3,10.6 C2.2,12.4 0.2,11 0,6.6", c, 1.5);
      el("ellipse", { cx: 0, cy: 0.2, rx: 2.1, ry: 1.3, fill: c, stroke: INK, "stroke-width": 0.7 }, g);
    };
    PROP_UPRIGHT.add("lifting_straps"); PROP_HANG.add("lifting_straps");
    // prop strap_fly { color?, len? (34) }: ONE strap swung by its end loop — streaming out from the fist (in a CQB pose at the
    // pose's tool angle, cqb.blade; else along the forearm), a gentle S, the far loop open (it wraps a dead one's legs: strap_whip)
    const STRAP_LEN = 34;
    PROPS.strap_fly = (g, o) => {
      const c = (o && o.color) || STRAP_C, Ln = (o && o.len) || STRAP_LEN;
      band(g, `M0,0 C-2.6,${n2(Ln * 0.3)} 2.6,${n2(Ln * 0.62)} 0,${n2(Ln - 3)}`, c, 1.6);
      band(g, `M0,${n2(Ln - 3)} C-3.4,${n2(Ln - 2.4)} -3.6,${n2(Ln + 2.6)} 0,${n2(Ln + 2.4)} C3.2,${n2(Ln + 2.2)} 2.8,${n2(Ln - 2)} 0.4,${n2(Ln - 2.6)}`, c, 1.4);
      el("ellipse", { cx: 0, cy: 0, rx: 1.9, ry: 1.2, fill: c, stroke: INK, "stroke-width": 0.7 }, g);
      g.__place = (J, st, pr) => {
        const cur = pr || o || {}, i = cur.hand ?? 1, C = J.cqb, w = C && C.bw && C.blade && C.blade[i] != null ? C.bw[i] : 0;
        if (!w) return false;
        const h = J.hand[i], e = J.elbow[i];
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + C.blade[i] * w + (cur.rot || 0))}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
    // H2.strapLine(a, b, o) — the strap of a two-person load carry in SCREEN px: from the upper carrier's hands `a` down under the
    // load to the lower carrier's forearms `b`. o = { s (px per rig unit), sag (rig units the load hangs below the lower end, 16),
    // half (the load's half-height under its centre, rig units, 8.6 = a drum on its side), w (load half-width, 10), swing (deg),
    // dx (px the load swings out) } → { d (the strap path), c (the load centre), ang (deg, the load's tilt), under: [l, r] }
    function strapLine(a, b, o = {}) {
      const s = o.s || 1, sag = (o.sag ?? 16) * s, half = (o.half ?? 8.6) * s, w = (o.w ?? 10) * s, sw = (o.swing || 0) * D2R;
      const low = [(a[0] + b[0]) / 2 + (o.dx || 0), Math.max(a[1], b[1]) + sag], c = [low[0], low[1] - half];
      const rot = (p) => rotP(p, c, sw), l = rot([low[0] - w * 0.8, low[1]]), r = rot([low[0] + w * 0.8, low[1]]);
      const lo = a[0] < b[0] ? [l, r] : [r, l];
      return { d: `M${P(a)} Q${P([lerp(a[0], lo[0][0], 0.3), lerp(a[1], lo[0][1], 0.75)])} ${P(lo[0])} L${P(lo[1])} Q${P([lerp(b[0], lo[1][0], 0.3), lerp(b[1], lo[1][1], 0.75)])} ${P(b)}`, c, ang: o.swing || 0, under: lo };
    }
    // BODY strap_carry { color?, back? (16: how far the loop runs back behind the carrier, rig units), rider?: false (only round
    // the waist) } on the CARRIER of a piggyback (pose carry_back, the rider ride_back + attach): one black strap looped round both
    // bodies at the hips — from the carrier's front round his lower back and behind the rider's seat (drawn over both)
    BODY.strap_carry = {
      over: true,
      make: (F, a, g) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: a.color || STRAP_C, "stroke-width": 2, "stroke-linejoin": "round" }, g), buckle: el("path", { fill: "#9aa3ab", stroke: INK, "stroke-width": 0.6 }, g) }),
      draw: (o, J, a) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", B = lerpP(J.sh, J.hip, 0.72);
        const back = a.rider === false ? 3 : a.back ?? 16, fr = side ? 3.4 : 6.4, hh = 3.4;
        const pt = (x, y) => add(add(B, mul(perp, x)), mul(u, y));
        let d;
        if (!side) d = `M${P(pt(-fr, 0))} L${P(pt(fr, 0))}`;
        else { const f = pt(fr, 0), bk = pt(-back, 0); d = `M${P(f)} C${P(pt(fr, hh * 1.3))} ${P(pt(-back, hh * 1.3))} ${P(bk)} C${P(pt(-back, -hh * 1.3))} ${P(pt(fr, -hh * 1.3))} ${P(f)} Z`; }
        o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
        const q = side ? pt(fr - 0.4, 0) : pt(0, 0);
        o.buckle.setAttribute("d", `M${n2(q[0] - 1.2)},${n2(q[1] - 1.4)} L${n2(q[0] + 1.2)},${n2(q[1] - 1.4)} L${n2(q[0] + 1.2)},${n2(q[1] + 1.4)} L${n2(q[0] - 1.2)},${n2(q[1] + 1.4)} Z`);
      },
    };
    // poses (side view, both carriers facing UP the stair = the way they climb): the upper carrier leans forward, arms down-back
    // holding the strap's loop behind his hips; the lower one stands below, forearms through the other loop, the load low in front
    // of him. Cycles strap_top_walk / strap_bottom_walk = the same arms over a short careful stair step (go … cycle).
    const STR = {
      strap_carry_top: () => ({ lean: 22, bob: 3, ht: 6, legs: [{ a: 22, k: 30 }, { a: -12, k: 8 }], arms: [{ ik: [-12, -40], elbow: "back" }, { ik: [-10, -38], elbow: "back" }] }),
      strap_carry_bottom: () => ({ lean: -6, bob: 4, ht: -4, legs: [{ a: 20, k: 28 }, { a: -10, k: 6 }], arms: [{ ik: [17, -50], elbow: "down" }, { ik: [15, -48], elbow: "down" }] }),
      // b) the whip: the strap swung round overhead behind (wind), then cracked out low so its end loop wraps the shins (tip ≈ 36
      // ahead at shin height). Hand 1 holds `strap_fly`. strike { pose: "strap_whip", wind: "strap_whip_wind", pt: "knee", down: "legs", tool: 34 }
      strap_whip_wind: () => e30QPose({ lean: -10, bob: 4, ht: -6, legs: [{ ik: [18, 0] }, { ik: [-20, 0] }] }, [{ a: 30, e: 50 }, { T: [-8, -100], elbow: "fwd", blade: -160 }], { tip: STRAP_LEN }),
      strap_whip: () => e30QPose({ lean: 26, bob: 10, ht: 10, legs: [{ ik: [26, 0] }, { ik: [-24, 0] }] }, [{ a: -20, e: 40 }, { T: [26, -48], elbow: "down", blade: 38 }], { tip: STRAP_LEN }),
    };
    for (const k in STR) { if (POSE[k]) throw new Error("H2 rig: H2-E030 strap pose name taken: " + k); POSE[k] = STR[k]; }
    const strapWalk = (key) => (ph) => { const w = CYCLE.walk(ph, { swing: 12, knee: 30 }), b = STR[key](); return { ...b, bob: (b.bob || 0) + w.bob, legs: w.legs }; };
    CYCLE.strap_top_walk = strapWalk("strap_carry_top"); CYCLE.strap_bottom_walk = strapWalk("strap_carry_bottom");
    H2_E030.strapLine = strapLine; H2_E030.STRAP_LEN = STRAP_LEN; H2_E030.PODGER_TIP = PODGER_TIP; H2_E030.STAND_TIP = STAND_TIP;

    // ---- BODY ITEMS
    // bandage_hand `wrap: true` (opt-in; the plain white ball stays the default): a palm wrapped in a strip — the white pad with two
    // crossing wrap lines and a short loose tail (Hazel's cut palm, the hero's torn hand)
    const bh0 = BODY.bandage_hand;
    BODY.bandage_hand = {
      ...bh0,
      make: (F, a, g) => { const o = bh0.make(F, a, g); if (a.wrap) { o.wl = el("path", { fill: "none", stroke: INK, "stroke-width": 0.55, "stroke-linecap": "round", opacity: 0.75 }, g); o.tail = el("path", { fill: "#f4f1ea", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); } return o; },
      draw: (o, J, a, st, F) => {
        bh0.draw(o, J, a, st, F);
        if (!o.wl) return;
        const i = a.hand ?? 1, h = J.hand[i], e = J.elbow[i], an = Math.atan2(h[1] - e[1], h[0] - e[0]), d = [Math.cos(an), Math.sin(an)], n = [-d[1], d[0]];
        const q = (x, y) => P([h[0] + d[0] * x + n[0] * y, h[1] + d[1] * x + n[1] * y]);
        o.wl.setAttribute("d", `M${q(-1.9, -1.7)} L${q(1.2, 2.2)} M${q(-0.6, -2.5)} L${q(2.2, 1)} M${q(-2.4, 0.6)} L${q(0.2, 2.6)}`);
        o.tail.setAttribute("d", `M${q(-2.2, 1.2)} L${q(-5.2, 2.4)} L${q(-4.8, 3.4)} L${q(-1.8, 2.2)} Z`);
      },
    };
    // burn_wrap { leg: 0|1 (1 = the far / rear leg), color? (the burn, #d8432f) }: a burn on the calf under clear cling film — a red
    // patch along the calf seen through a pale translucent wrap with a thin edge and a glint
    BODY.burn_wrap = {
      over: true,
      make: (F, a, g) => ({ red: el("path", { fill: "none", stroke: a.color || "#d8432f", "stroke-width": 3.2, "stroke-linecap": "round" }, g), film: el("path", { fill: "none", stroke: "#e8f4fb", "stroke-width": 5.6, "stroke-linecap": "butt", opacity: 0.55 }, g), edge: el("path", { fill: "none", stroke: "#7d9aa8", "stroke-width": 0.5, opacity: 0.9 }, g), glint: el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.95 }, g) }),
      draw: (o, J, a) => {
        const i = a.leg ?? 1, k = J.knee[i], f = J.foot[i], p = (u) => lerpP(k, f, u), an = Math.atan2(f[1] - k[1], f[0] - k[0]), n = [-Math.sin(an), Math.cos(an)];
        o.red.setAttribute("d", `M${P(p(0.3))} L${P(p(0.62))}`);
        o.film.setAttribute("d", `M${P(p(0.18))} L${P(p(0.76))}`);
        const s = (u, w) => P(add(p(u), mul(n, w)));
        o.edge.setAttribute("d", `M${s(0.18, -2.8)} L${s(0.18, 2.8)} M${s(0.76, -2.8)} L${s(0.76, 2.8)} M${s(0.3, -2.8)} L${s(0.42, 2.8)} M${s(0.5, -2.8)} L${s(0.62, 2.8)}`);
        o.glint.setAttribute("d", `M${s(0.24, -1.9)} L${s(0.4, -1.9)}`);
        if (a.film === false) { o.film.setAttribute("d", ""); o.edge.setAttribute("d", ""); o.glint.setAttribute("d", ""); } // `film: false` = the open burn before it is wrapped
      },
    };
    // arm_scar { hand: 0|1, stitches?: true }: a thin pale scar line down the forearm (the elbow-to-wrist middle), drawn over the arm
    BODY.arm_scar = {
      over: true,
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: a.color || "#f3ece2", "stroke-width": 0.9, "stroke-linecap": "round" }, g), st: a.stitches ? el("path", { fill: "none", stroke: a.color || "#f3ece2", "stroke-width": 0.5, "stroke-linecap": "round" }, g) : null }),
      draw: (o, J, a) => {
        const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], an = Math.atan2(h[1] - e[1], h[0] - e[0]), n = [-Math.sin(an) * 0.4, Math.cos(an) * 0.4];
        o.s.setAttribute("d", `M${P(add(lerpP(e, h, 0.24), n))} L${P(add(lerpP(e, h, 0.5), mul(n, -1)))} L${P(add(lerpP(e, h, 0.78), n))}`);
        if (o.st) o.st.setAttribute("d", [0.34, 0.5, 0.66].map((u) => { const c = lerpP(e, h, u), m = [-Math.sin(an) * 1.5, Math.cos(an) * 1.5]; return `M${P(add(c, m))} L${P(add(c, mul(m, -1)))}`; }).join(" "));
      },
    };
    // ---- H2-E030 engine pass F (2026-11-08): arm_scar `bold: true` = a thicker, brighter scar readable at full-figure framing:
    // an ink-backed white zig-zag over the elbow-to-wrist span (0.16–0.86) and clear stitch ticks (`stitches` default 5 when
    // bold; a number = that many; false = none), each tick ink-backed so it reads where it crosses the plate. `width` = the scar
    // line's width (default 0.9 thin / 1.5 bold); `color` (bold default #fff7f2). Without `bold` the thin scar is unchanged.
    const scar0 = BODY.arm_scar;
    BODY.arm_scar = {
      ...scar0,
      make: (F, a, g) => {
        if (!a.bold) return a.width != null ? (() => { const o = scar0.make(F, a, g); o.s.setAttribute("stroke-width", a.width); return o; })() : scar0.make(F, a, g);
        const w = a.width ?? 1.5, c = a.color || "#fff7f2", pr = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
        return { bold: true, sb: el("path", { ...pr, stroke: INK, "stroke-width": w + 0.9 }, g), stb: el("path", { ...pr, stroke: INK, "stroke-width": 0.75 + 0.8 }, g),
          s: el("path", { ...pr, stroke: c, "stroke-width": w }, g), st: el("path", { ...pr, stroke: c, "stroke-width": 0.75 }, g), n: a.stitches === false ? 0 : typeof a.stitches === "number" ? a.stitches : 5 };
      },
      draw: (o, J, a, ...r) => {
        if (!o.bold) return scar0.draw(o, J, a, ...r);
        const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], an = Math.atan2(h[1] - e[1], h[0] - e[0]), nx = -Math.sin(an), ny = Math.cos(an);
        const pt = (u, w) => P(add(lerpP(e, h, u), [nx * w, ny * w]));
        const d = `M${pt(0.16, 0.55)} L${pt(0.34, -0.55)} L${pt(0.52, 0.55)} L${pt(0.7, -0.55)} L${pt(0.86, 0.4)}`;
        const sd = Array.from({ length: o.n }, (_, k) => { const u = 0.24 + (0.54 * k) / Math.max(1, o.n - 1); return `M${pt(u, 2.3)} L${pt(u, -2.3)}`; }).join(" ");
        o.sb.setAttribute("d", d); o.s.setAttribute("d", d); o.stb.setAttribute("d", sd); o.st.setAttribute("d", sd);
      },
    };
    // waistcoat `tablet: true` (Gus): a small dark tablet edge peeking out of the chest pocket (a plain dark slab, NO screen text);
    // side / front views (hidden from the back). `tabletColor` (#26292d)
    const wc0 = BODY.waistcoat;
    BODY.waistcoat = {
      ...wc0,
      make: (F, a, g) => { const o = wc0.make(F, a, g); if (a.tablet) { o.tab = el("path", { fill: a.tabletColor || "#26292d", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g); o.pk = el("path", { fill: "none", stroke: INK, "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.8 }, g); } return o; },
      draw: (o, J, a, st, F) => {
        wc0.draw(o, J, a, st, F);
        if (!o.tab) return;
        if (J.view === "back") { o.tab.setAttribute("d", ""); o.pk.setAttribute("d", ""); return; }
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", c = add(lerpP(J.sh, J.hip, 0.3), mul(perp, side ? 1.6 : -3.2));
        const q = (x, y) => P(add(add(c, mul(perp, x)), mul(u, y)));
        o.tab.setAttribute("d", `M${q(-1.8, -1)} L${q(1.6, -1)} L${q(1.8, 4.6)} L${q(-1.6, 4.6)} Z`); // the slab sticks up out of the pocket
        o.pk.setAttribute("d", `M${q(-2.6, -1.2)} L${q(2.6, -1.2)}`); // the pocket's edge across it
      },
    };
    // PROP delivery_pack { color? (#f07d1a) }: the cube delivery backpack as a free / held thing (shrugged off, thrown, floating):
    // a rounded cube with a lid seam and two shoulder straps; held by a strap (hand at the top), upright
    PROPS.delivery_pack = (g, o) => {
      const c = (o && o.color) || "#f07d1a";
      el("path", { d: "M-3,0.6 C-3.4,3 -2,4 -1,4.6 M3,0.6 C3.4,3 2,4 1,4.6", fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, g);
      el("rect", { x: -8, y: 4, width: 16, height: 15, rx: 1.6, fill: c, stroke: INK, "stroke-width": 1.2 }, g);
      el("path", { d: "M-8,7.4 L8,7.4", stroke: INK, "stroke-width": 0.6, opacity: 0.6 }, g);
    };
    PROP_UPRIGHT.add("delivery_pack"); PROP_HANG.add("delivery_pack");

    // ---- POSES (side view facing right; limb 0 = lead / near, limb 1 = rear). Each eases in / out of a stand without a limb leaving
    // its joint (owner QA rule: joints() keeps every limb attached; IK targets inside reach)
    const ride0 = () => (POSE.ride_scooter ? POSE.ride_scooter() : { lean: 12, bob: -4, legs: [{ ik: [24, -17] }, { ik: [22, -17] }], arms: [{ ik: [29, -66], elbow: "down" }, { ik: [30, -67], elbow: "down" }] });
    const ACT = {
      // kicks a rubber wedge under a door: the lead foot sweeps forward LOW along the floor (wind: foot drawn back, toe down)
      kick_wedge_wind: () => ({ lean: 6, bob: 3, ht: 6, legs: [{ ik: [-14, -5] }, { ik: [-2, 0] }], arms: [{ a: 26, e: 20 }, { a: -18, e: 24 }] }),
      kick_wedge: () => ({ lean: 2, bob: 4, ht: 10, legs: [{ ik: [26, -2] }, { ik: [-8, 0] }], arms: [{ a: 30, e: 16 }, { a: -24, e: 20 }] }),
      // a struggle at arm's length: the lead forearm jammed up under a lunging dead one's jaw (≈ 22 ahead at its chin), the other hand
      // shoving its shoulder, the body leaning back and braced (pair with the dead's `z_reach`-type lunge ≈ 30 units ahead)
      hold_off: () => ({ lean: -14, bob: 6, ht: -8, legs: [{ ik: [18, 0] }, { ik: [-20, 0] }], arms: [{ ik: [22, -78], elbow: "down" }, { ik: [24, -66], elbow: "down" }] }),
      // hooks a dead one's collar (the hand at its neck ≈ 20 ahead, high) and hauls it backward off someone: leaning far back,
      // rear leg braced, the other arm swinging back for balance
      haul_collar_reach: () => ({ lean: 18, bob: 4, ht: 6, legs: [{ ik: [20, 0] }, { ik: [-16, 0] }], arms: [{ a: -10, e: 30 }, { ik: [24, -74], elbow: "down" }] }),
      haul_collar: () => ({ lean: -24, bob: 8, ht: -10, legs: [{ ik: [14, 0] }, { ik: [-24, 0] }], arms: [{ a: -40, e: 30 }, { ik: [12, -70], elbow: "down" }] }),
      // a backpack slides off: one shoulder dips, the arm sweeps down and back out of the strap (pair with the backpack body item
      // gone + a free `prop: delivery_pack` dropping from the shoulder)
      shrug_off: () => ({ lean: 8, bob: 3, ht: 14, sway: 3, legs: [{ a: 8, k: 6 }, { a: -8, k: 4 }], arms: [{ a: 10, e: 14 }, { a: -46, e: 10 }] }),
      // lifts a person up to another's reaching hand: from a crouch with the hands under the other's foot / waist (lift_low) to a
      // full stretch, arms straight up over the head (lift_to). The lifted one rides on the hands (attach) in reach_up_high
      lift_low: () => ({ lean: 14, bob: 18, ht: 6, legs: [{ ik: [14, 0] }, { ik: [-14, 0] }], arms: [{ ik: [14, -40], elbow: "down" }, { ik: [16, -42], elbow: "down" }] }),
      lift_to: () => ({ lean: -4, bob: 0, ht: -10, legs: [{ ik: [12, 0] }, { ik: [-12, 0] }], arms: [{ ik: [8, -96], elbow: "fwd" }, { ik: [10, -95], elbow: "fwd" }] }),
      // astride the scooter (B's ride_scooter seat), the near foot raised onto the kick-start lever, then stamped down hard
      scooter_kick_up: () => { const b = ride0(); return { ...b, lean: (b.lean || 0) - 4, legs: [{ ik: [-6, -38] }, b.legs[1]] }; },
      scooter_kickstart: () => { const b = ride0(); return { ...b, lean: (b.lean || 0) + 6, bob: (b.bob || 0) + 2, legs: [{ ik: [-10, -8] }, b.legs[1]] }; },
    };
    for (const k in ACT) { if (POSE[k]) throw new Error("H2 rig: H2-E030 pose name taken: " + k); POSE[k] = ACT[k]; }
  }
  // ===== H2-E030 engine pass D (2026-11-08) — additive. Guide: guide/cast-items.md "H2-E030 engine pass D".
  // PROP hat { kind: "<any HEADWEAR type: conductor_cap, cap, beanie, hard_hat, moto_helmet …>", color?, band?, peak?, visor?,
  //   <the headwear's option flags, e.g. up: true>, view?: "side"|"front"|"back" (side), lying?: true, tilt? (deg; held −14 by default),
  //   hooked?: true, lining? (colour | false: the dark opening shown when the hat is not sitting crown-up) }
  //   = that headwear item OFF the head, drawn from the same HEADWEAR paths (crown, band, peak, lines, shine) at head size:
  //   • in a hand (default): crown up (screen-up, no `carry` needed), the fist on its back rim, the hat out in front of the fist;
  //   • hooked: true — hanging from the fingers by the brim, crown tipped forward-down (a cap dangling from a hand);
  //   • lying: true — resting on its rim, crown up, origin = the middle of its lower edge (a free stage `prop` on the floor: give it
  //     `ground: true` so it is head-sized at that spot; `tilt` leans it, `tilt: 90` / `-90` = knocked over on its side).
  //   Pocketing it = the prop step `prop: null` (no pockets are drawn on clothing).
  {
    const bbox30D = (ds) => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const d of ds) { const n = (d || "").match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []; for (let i = 0; i + 1 < n.length; i += 2) { const x = +n[i], y = +n[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } return Number.isFinite(x0) ? { x0, x1, y0, y1 } : { x0: -10.5, x1: 10.5, y0: -14, y1: -3.5 }; };
    PROPS.hat = (g, o) => {
      o = o || {};
      const kind = o.kind || "cap", hw0 = HEADWEAR[kind];
      if (!hw0) throw new Error("H2: prop hat — unknown headwear kind " + kind);
      const op = hw0.opts ? Object.keys(hw0.opts).filter((k) => o[k]).map((k) => hw0.opts[k]) : [], hw = op.length ? Object.assign({}, hw0, ...op) : hw0;
      const v = o.view || "side", col = o.color || hw.fill || "#666";
      const crown = hw[v] || hw.side || "", band = (hw.band && hw.band[v]) || "", peak = (hw.peak && hw.peak[v]) || "";
      const b = bbox30D([crown, band, peak]);
      const tf = o.lying ? `rotate(${n2(o.tilt || 0)}) translate(${n2(-(b.x0 + b.x1) / 2)},${n2(-b.y1)})`
        : o.hooked ? `rotate(${n2(112 + (o.tilt || 0))}) translate(${n2(-b.x0 - 0.4)},${n2(-b.y1 + 0.8)})`
        : `rotate(${n2(o.tilt ?? -14)}) translate(${n2(-b.x0 - 0.4)},${n2(-b.y1 + 0.8)})`;
      const h = el("g", { transform: tf }, g), rimX = (b.x0 + b.x1) / 2, rimR = Math.max(4, (Math.min(b.x1, 11.5) - Math.max(b.x0, -11.5)) / 2 - 0.6);
      // lying crown-up: a soft contact shadow on the floor under the rim
      if (o.lying && Math.abs(o.tilt || 0) < 45) el("ellipse", { cx: n2(rimX), cy: n2(b.y1 + 0.4), rx: n2(rimR + 3), ry: 1.6, fill: "#000", opacity: 0.22 }, h);
      const cp = el("path", { d: crown, fill: col, stroke: INK, "stroke-width": hw.strokeW ?? 1.3, "stroke-linejoin": "round", "fill-rule": hw.fillRule || "evenodd" }, h);
      if (hw.opacity != null || o.opacity != null) cp.setAttribute("fill-opacity", o.opacity ?? hw.opacity);
      if (band) el("path", { d: band, fill: o.band || (hw.bandKey && o[hw.bandKey]) || (hw.bandFill === "same" ? col : hw.bandFill) || "#1c1c1e", stroke: INK, "stroke-width": hw.bandW ?? 1.2, "stroke-linejoin": "round" }, h);
      if (peak) el("path", { d: peak, fill: o.peak || hw.peakFill || "#18181a", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, h);
      if (hw.lines && hw.lines[v]) el("path", { d: hw.lines[v], fill: "none", stroke: o.lineColor || hw.lineColor || INK, "stroke-width": hw.lineW || 0.5, opacity: hw.lineOpacity ?? 0.85, "stroke-linecap": "round", "stroke-linejoin": "round" }, h);
      if (hw.peakHi && hw.peakHi[v]) el("path", { d: hw.peakHi[v], fill: "none", stroke: hw.hiColor || "#8a8a92", "stroke-width": hw.hiW || 0.6, "stroke-linecap": "round" }, h);
      // off the head and not sitting crown-up: the dark lining of its opening shows at the rim (seen from below / the side) — this is
      // what makes an empty hat read as a hat, not a solid block
      if (!o.lying || Math.abs(o.tilt || 0) >= 45) {
        const r = bbox30D([crown, band]), cx = (r.x0 + r.x1) / 2, rx = Math.max(3, (r.x1 - r.x0) / 2 - 0.9);
        el("ellipse", { cx: n2(cx), cy: n2(r.y1 - 0.3), rx: n2(rx), ry: 2.8, fill: typeof o.lining === "string" ? o.lining : "#1b1d21", stroke: INK, "stroke-width": 1, opacity: o.lining === false ? 0 : 1 }, h);
      }
    };
    PROP_UPRIGHT.add("hat");
  }
  // ===== H2-E030 engine pass D END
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
  // ===== H2-E031 engine pass A (2026-11-10, Baseball Player × Zombie) — additive only. Guides: guide/cast-items.md "Cast items
  // (H2-E031 baseball — pass A)", guide/fight-matrix.md "Bat family v2 + bat_handle (H2-E031)". Body jersey, ball_bag,
  // softball_glove, fox_suit; headwear fox_head; props bat v2 (forearm frame, wood, broken), bat_handle, bat_barrel, baseball,
  // ball_bag, softball_glove, fox_head (held / worn / lying), radar_gun, hoe, forklift_keys, pebble, crowbar (= pry_bar); bat /
  // throw / slide / hoe poses; the throwing hand for agent B's `throw` step (H2.E031A.THROW_HAND / ballAt).
  const H2_E031A = {};
  {
    const E31 = H2_E031A;
    const M10q = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 10); };
    const nv = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const ink2 = (g, c, wi, wc) => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": wi, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: c, "stroke-width": wc, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
    const set2 = (o, d) => { o.ink.setAttribute("d", d); o.col.setAttribute("d", d); };
    const fpath = (g, d, fill, sw, extra) => el("path", { d, fill, stroke: INK, "stroke-width": sw ?? 0.8, "stroke-linejoin": "round", ...(extra || {}) }, g);
    const line = (g, d, c, w, extra) => el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    // a point in a local frame: origin o, +y along f (unit), +x across it (n = [-f1, f0] rotated so +x = screen right when f points down)
    const fr = (o, f) => { const n = [-f[1], f[0]]; return (x, y) => [o[0] + f[0] * y - n[0] * x, o[1] + f[1] * y - n[1] * x]; };

    // ---- BODY jersey: { type: "jersey", color? (cream #efe6cf), sleeve?: "short" (to the elbow, default) | "long" (to the wrist) }
    // A plain baseball / softball jersey in ONE solid colour: a loose torso panel worn out over the belt (the hem a little below the
    // hip), wide sleeves to the elbow, a V neck in front view. No number, no text, no piping, no buttons (look rule 5.9). Differs from
    // `polo` (sleeves stop well above the elbow, tucked hem) and `combat_shirt` (fitted, long sleeves, stand collar).
    BODY.jersey = {
      make: (F, a, g) => { const c = a.color || "#efe6cf"; const long = a.sleeve === "long"; const sw = long ? [6, 4] : [6.8, 4.8], back = ink2(g, c, sw[0], sw[1]), torso = el("path", { fill: c, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g), fold = el("path", { fill: "none", stroke: shadeOf(c, 0.78), "stroke-width": 0.6, "stroke-linecap": "round" }, g), front = ink2(g, c, sw[0], sw[1]); return { long, sleeves: [back, front], torso, fold }; },
      draw: (o, J) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", front = J.view === "front";
        const w1 = side ? 4.4 : 6.6, w2 = side ? 4.8 : 6.8;
        const top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, -2.2)), n = J.neck;
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
        const neckL = add(add(n, mul(perp, -2.6)), mul(u, -0.6)), neckR = add(add(n, mul(perp, 2.6)), mul(u, -0.6)), vee = add(n, mul(u, -4.2));
        const topEdge = front ? `L${P(neckL)} L${P(vee)} L${P(neckR)} L${P(tr)}` : `Q${P(add(top, mul(u, 1.4)))} ${P(tr)}`;
        o.torso.setAttribute("d", `M${P(tl)} ${topEdge} L${P(br)} Q${P(add(bot, mul(u, -0.8)))} ${P(bl)} Z`);
        o.fold.setAttribute("d", side ? `M${P(add(add(bot, mul(perp, -2.6)), mul(u, 3.4)))} L${P(add(add(bot, mul(perp, 2.4)), mul(u, 3.8)))}` : "");
        [0, 1].forEach((i) => {
          const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75));
          set2(o.sleeves[i], o.long ? `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.86))}` : `M${P(s0)} L${P(lerpP(J.sh, J.elbow[i], 0.92))}`);
        });
      },
    };

    // ---- BALLS: the practice baseball (a white ball, two red seam arcs — thin, they read only when big), drawn about its centre.
    // scuffed = grass / dirt stains; note = black marker scribbles on the side (the readable note words are agent B's insert / object).
    const ballArt = (g, c, r, o) => {
      o = o || {};
      el("circle", { cx: n2(c[0]), cy: n2(c[1]), r: n2(r), fill: o.color || "#f8f6ef", stroke: INK, "stroke-width": n2(Math.max(0.45, r * 0.32)) }, g);
      if (o.scuffed) { el("path", { d: ell(c[0] - r * 0.25, c[1] + r * 0.3, r * 0.5, r * 0.32), fill: "#8fa067", opacity: 0.55 }, g); el("path", { d: ell(c[0] + r * 0.35, c[1] - r * 0.35, r * 0.28, r * 0.2), fill: "#a08a62", opacity: 0.5 }, g); }
      line(g, `M${n2(c[0] - r * 0.62)},${n2(c[1] - r * 0.62)} Q${n2(c[0] - r * 0.15)},${n2(c[1])} ${n2(c[0] - r * 0.62)},${n2(c[1] + r * 0.62)} M${n2(c[0] + r * 0.62)},${n2(c[1] - r * 0.62)} Q${n2(c[0] + r * 0.15)},${n2(c[1])} ${n2(c[0] + r * 0.62)},${n2(c[1] + r * 0.62)}`, "#c8322a", n2(Math.max(0.18, r * 0.16)));
      if (o.note) line(g, `M${n2(c[0] - r * 0.05)},${n2(c[1] - r * 0.4)} l${n2(r * 0.3)},${n2(r * 0.12)} l${n2(r * 0.12)},${n2(r * 0.3)} M${n2(c[0] - r * 0.02)},${n2(c[1] + r * 0.05)} l${n2(r * 0.36)},${n2(r * 0.05)}`, "#151515", n2(Math.max(0.2, r * 0.15)));
    };
    E31.BALL_R = 2; E31.BALL_OFF = 2;
    E31.ballArt = ballArt;
    // the ball's centre in the hand (figure units): the fist + BALL_OFF along the forearm (the fingertips)
    E31.ballAt = (J, hand = 1) => { const h = J.hand[hand], e = J.elbow[hand], f = nv(sub(h, e)); return add(h, mul(f, E31.BALL_OFF)); };
    // ---- PROP baseball { scuffed?, note?, color?, r? (2) } — held at the fingertips (forearm frame); as a free stage prop the
    // origin is its centre. PROP pebble { color? } — a small grey river stone, same hold.
    PROPS.baseball = (g, o) => ballArt(g, [0, E31.BALL_OFF], (o && o.r) || E31.BALL_R, o);
    PROPS.pebble = (g, o) => { fpath(g, `M-1.3,0.9 C-1.6,1.9 -0.9,2.9 0.2,2.9 C1.4,2.9 1.8,2 1.5,1.1 C1.2,0.3 -0.8,0.1 -1.3,0.9 Z`, (o && o.color) || "#8d9196", 0.55); line(g, "M-0.4,1.2 L0.6,1.1", "#c2c6ca", 0.35); };

    // ---- BAT v2 (the forearm frame the bar-family poses and the fight matrix use: WEAPON bat = 44 past the fist). The old club bat
    // (H2-E012) was drawn ACROSS the fist (+x: a hanging hand held it out level like a hammer; at contact it pointed up). At motion
    // ≥ 10, or with any new field (wood / broken / v2), the bat runs ON along the forearm: knob 5 behind the fist (room for the
    // second hand), handle, taper, barrel, end at 44.4. wood: "ash" (pale natural, a faint grain line) | "maple_black" (glossy black
    // display bat) | default (the old warm tan). broken: true = only the jagged splintered handle (prefer the type `bat_handle` —
    // the fight matrix reads the type: bat_handle = the spike family). A pose may set the bat's own angle (J.cqb.blade, like the
    // podger: the bat poses below); a bat that would poke into the floor tips forward to clear it. lying: true = a free stage prop
    // flat on the floor (+x), origin = the middle of its lower edge.
    const BAT_TIP = 44, BAT_HANDLE_TIP = 14;
    const WOOD = { ash: { c: "#e2cc98", hi: "#f7ecd2", grain: "#c3a66c", knob: "#d7bd85", core: "#f3e3bf" }, maple_black: { c: "#1b1b1e", hi: "#9aa0a8", grain: null, knob: "#111113", core: "#efdcb4" }, tan: { c: "#c49a5e", hi: "#e3c28c", grain: null, knob: "#3b2414", core: "#ecd3a4" } };
    const woodOf = (o) => WOOD[(o && o.wood) || "tan"] || WOOD.tan;
    const BAT_D = "M-0.95,-4.6 L-1.05,14 C-1.3,18 -2.4,21 -2.5,24 L-2.75,42.4 Q-2.75,44.4 0,44.4 Q2.75,44.4 2.75,42.4 L2.5,24 C2.4,21 1.3,18 1.05,14 L0.95,-4.6 Z";
    const HANDLE_D = "M-0.95,-4.6 L-1.08,10.6 L-1.7,13.4 L-0.75,12.3 L-0.95,15.6 L0.05,12.9 L0.62,16.2 L0.98,12.6 L1.75,14.4 L1.2,10.6 L0.95,-4.6 Z";
    const SPLINT_D = "M-1.08,10.6 L-1.7,13.4 L-0.75,12.3 L-0.95,15.6 L0.05,12.9 L0.62,16.2 L0.98,12.6 L1.75,14.4 L1.2,10.6 Z";
    const batArt = (g, o) => {
      const W = woodOf(o);
      if (o && o.broken) {
        fpath(g, HANDLE_D, W.c, 0.85);
        fpath(g, SPLINT_D, W.core, 0.55); // the pale wood inside the break (also on the black bat)
        line(g, "M-0.3,11.6 L-0.4,14.2 M0.6,11.4 L0.55,14.8", shadeOf(W.core, 0.78), 0.3);
      } else {
        fpath(g, BAT_D, W.c, 0.9);
        if (W.grain) line(g, "M-0.9,20 C-1.3,27 -1.2,35 -1.1,42", W.grain, 0.4, { opacity: 0.8 });
        line(g, "M1.25,23 L1.5,41.6", W.hi, (o && o.wood) === "maple_black" ? 0.85 : 0.6, { opacity: (o && o.wood) === "maple_black" ? 0.85 : 0.75 });
      }
      el("ellipse", { cx: 0, cy: -5.1, rx: 1.95, ry: 0.85, fill: W.knob, stroke: INK, "stroke-width": 0.6 }, g);
    };
    // the bat's screen angle in the hand (deg: 0 = forward level, + = down): the forearm, + the pose's own bat angle (J.cqb.blade)
    const batPlace = (g, o, len) => (J, st, pr) => {
      const cur = pr || o || {}, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i];
      if (cur.upright) return false;
      const C = J.cqb, w = C && C.bw && C.blade && C.blade[i] != null ? C.bw[i] : 0;
      let a = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R + (w ? C.blade[i] * w : 0) + (cur.rot || 0);
      // carried from a hanging arm (no pose angle): the wrist cocks the end forward a little, so the bat never reads as a third leg
      if (!w && !cur.rot) { const fa = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R; a -= 24 * clamp01(1 - Math.abs(fa - 90) / 40); }
      // floor clearance (an upright body only): a bat hanging from a low hand tips forward (or back) so its end stays above the floor
      const upOk = J.up && J.up[1] < -0.7 && !J.squash;
      const tipY = h[1] + len * Math.sin(a * D2R);
      if (upOk && tipY > -0.8 && h[1] < -8) { const s0 = clamp01((-0.8 - h[1]) / len), a0 = Math.asin(s0) / D2R; a = Math.cos(a * D2R) >= 0 ? a0 : 180 - a0; }
      g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(a - 90)}) scale(${n2(cur.scale || 1)})`);
      return true;
    };
    E31.batAngle = (J, hand = 1) => { const h = J.hand[hand], e = J.elbow[hand], C = J.cqb, w = C && C.bw && C.blade && C.blade[hand] != null ? C.bw[hand] : 0; return Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R + (w ? C.blade[hand] * w : 0); };
    const batOld = PROPS.bat;
    PROPS.bat = (g, o) => {
      if (o && o.lying) { el("ellipse", { cx: 19.6, cy: -0.3, rx: 25, ry: 1.4, fill: "#000", opacity: 0.18 }, g); batArt(el("g", { transform: `translate(${o.broken ? -6 : -20},-2.9) rotate(-90)` }, g), o); return; }
      if (!(o && (o.wood || o.broken || o.v2)) && !M10q()) return batOld(g, o); // below motion 10: the old drawing, unchanged
      batArt(g, o);
      g.__place = batPlace(g, o, o && o.broken ? BAT_HANDLE_TIP : BAT_TIP);
    };
    // bat_handle { wood? } — the jagged splintered handle of a broken bat, a stab weapon (fight matrix family `spike`, 14 past the fist)
    PROPS.bat_handle = (g, o) => {
      const oo = { ...(o || {}), broken: true };
      if (o && o.lying) return PROPS.bat(g, { ...oo, lying: true });
      batArt(g, oo);
      g.__place = batPlace(g, oo, BAT_HANDLE_TIP);
    };
    // bat_barrel { wood? } — the broken-off top of the bat (free stage prop: centred, spin it with go.spin; lying: true = on the floor)
    PROPS.bat_barrel = (g, o) => {
      const W = woodOf(o), k = o && o.lying ? el("g", { transform: "translate(0,-2.8) rotate(-90)" }, g) : el("g", { transform: "translate(0,-28)" }, g);
      if (o && o.lying) el("ellipse", { cx: 0, cy: -0.2, rx: 17, ry: 1.2, fill: "#000", opacity: 0.18 }, g);
      const kk = o && o.lying ? el("g", { transform: "translate(0,-28)" }, k) : k;
      fpath(kk, "M-1.15,11 L-1.3,14 C-1.4,18 -2.4,21 -2.5,24 L-2.75,42.4 Q-2.75,44.4 0,44.4 Q2.75,44.4 2.75,42.4 L2.5,24 C2.4,21 1.4,18 1.3,14 L1.2,11.4 L0.6,13.6 L0.1,10.8 L-0.5,13.2 Z", W.c, 0.9);
      fpath(kk, "M-1.15,11 L-0.5,13.2 L0.1,10.8 L0.6,13.6 L1.2,11.4 L1.3,14 L-1.3,14 Z", W.core, 0.5);
      line(kk, "M1.25,23 L1.5,41.6", W.hi, 0.6, { opacity: 0.75 });
    };

    // ---- BODY ball_bag { color? (#1d1e20), open?: true, strap? } — a black canvas bag of practice balls slung across the back on a
    // diagonal strap (side: the bag behind the back, mouth up by the shoulder; front: the strap across the chest + the bag's end at
    // the hip; back: the whole bag diagonal over the back). open: true = a few white balls show at the mouth.
    const capsule = (c, ax, len, r) => {
      const a = add(c, mul(ax, -len / 2)), b = add(c, mul(ax, len / 2)), p = [-ax[1], ax[0]];
      const d = `M${P(add(a, mul(p, r)))} L${P(add(b, mul(p, r)))} A${n2(r)},${n2(r)} 0 0,0 ${P(add(b, mul(p, -r)))} L${P(add(a, mul(p, -r)))} A${n2(r)},${n2(r)} 0 0,0 ${P(add(a, mul(p, r)))} Z`;
      return { d, a, b, p };
    };
    BODY.ball_bag = {
      over: true,
      make: (F, a, g) => {
        const c = a.color || "#1d1e20", sc = a.strap || "#2b2c2f";
        return { strapK: el("path", { fill: "none", stroke: INK, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), strap: el("path", { fill: "none", stroke: sc, "stroke-width": 1.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
          bag: el("path", { fill: c, stroke: INK, "stroke-width": 1.15, "stroke-linejoin": "round" }, g), hi: el("path", { fill: "none", stroke: "#55585e", "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.85 }, g),
          mouth: el("path", { fill: "#0d0d0e", stroke: INK, "stroke-width": 0.6 }, g), balls: el("g", {}, g) };
      },
      draw: (o, J, a) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const A = (k, d) => add(add(J.sh, mul(perp, k)), mul(u, -d));
        const dg = (deg) => { const t = deg * D2R; return add(mul(perp, Math.cos(t)), mul(u, Math.sin(t))); };
        let c, ax, len = 18, r = 3.9, strap, vis = true;
        if (side) { c = A(-5.6, 11); ax = dg(66); strap = `M${P(A(-1.8, -0.8))} Q${P(A(3.9, 2))} ${P(A(3.4, 13))} L${P(add(J.hip, mul(perp, -1.2)))}`; }
        else if (back) { c = A(0.4, 12); ax = dg(-40); strap = `M${P(A(-5.4, -0.4))} L${P(A(-6.8, 4.2))} M${P(A(6.8, 22))} L${P(A(5.8, 26))}`; }
        else { strap = `M${P(A(4.8, -0.2))} L${P(A(-6.6, 25))}`; c = A(-9.6, 25.5); ax = dg(-62); len = 8; r = 3; vis = true; }
        o.strapK.setAttribute("d", strap); o.strap.setAttribute("d", strap);
        const q = capsule(c, ax, len, r);
        o.bag.setAttribute("d", q.d);
        o.hi.setAttribute("d", J.view === "front" ? "" : `M${P(add(add(c, mul(ax, -len * 0.38)), mul(q.p, -r * 0.55)))} L${P(add(add(c, mul(ax, len * 0.3)), mul(q.p, -r * 0.55)))}`);
        while (o.balls.firstChild) o.balls.removeChild(o.balls.firstChild);
        // the mouth = the end nearer the shoulder (side: the upper end; back: the upper-right end)
        const top = q.a[1] < q.b[1] ? q.a : q.b, inward = nv(sub(c, top));
        if (a.open && J.view !== "front") {
          const m = add(top, mul(inward, 1.2));
          o.mouth.setAttribute("d", ell(m[0], m[1], r * 0.85, r * 0.55));
          [[-1.5, -0.6], [1.4, -0.9], [0, -2.2]].forEach(([x, y]) => ballArt(o.balls, add(add(m, mul(q.p, x)), mul(inward, y)), 1.55, {}));
        } else o.mouth.setAttribute("d", "");
        void vis;
      },
    };
    // PROP ball_bag { open?: true, count? (0–9, default 7 when open), scuffed?, lying?: true, color? } — held: hanging below the fist by
    // its two handles (upright, swings when carried); lying: true = a free stage prop on the floor, unzipped, the balls heaped in its
    // open mouth (origin = the floor under its middle; `scale` ≈ 1 next to figures, 4–6 in a close / insert).
    PROPS.ball_bag = (g, o) => {
      o = o || {};
      const c = o.color || "#1d1e20", n = Math.max(0, Math.min(9, o.count ?? (o.open || o.lying ? 7 : 0)));
      if (o.lying) {
        el("ellipse", { cx: 0, cy: 0, rx: 13, ry: 1.6, fill: "#000", opacity: 0.2 }, g);
        fpath(g, "M-12,-0.4 C-12.6,-4 -11,-7.6 -7.4,-8 L7.4,-8 C11,-7.6 12.6,-4 12,-0.4 Z", c, 1.1);
        fpath(g, "M-8.6,-7.4 C-6,-10.4 6,-10.4 8.6,-7.4 C6,-6.2 -6,-6.2 -8.6,-7.4 Z", "#0b0b0c", 0.7); // the open mouth
        line(g, "M-10.4,-2.6 L10.4,-2.6", "#4a4d52", 0.6, { opacity: 0.8 });
        const spots = [[-5.6, -8.2], [-2, -8.6], [1.6, -8.5], [5.2, -8.1], [-3.8, -10.2], [-0.2, -10.6], [3.4, -10.1], [-1.9, -12], [1.7, -11.9]];
        spots.slice(0, n).forEach(([x, y], i) => ballArt(g, [x, y], 1.75, { scuffed: o.scuffed && i % 2 === 0 }));
        return;
      }
      line(g, "M-0.4,0 C-3,1.8 -4.6,4.4 -5,6.6 M0.4,0 C3,1.8 4.6,4.4 5,6.6", INK, 1.5); line(g, "M-0.4,0 C-3,1.8 -4.6,4.4 -5,6.6 M0.4,0 C3,1.8 4.6,4.4 5,6.6", "#2b2c2f", 0.8);
      fpath(g, "M-9.4,10.4 C-9.6,7.6 -8,6.4 -6,6.4 L6,6.4 C8,6.4 9.6,7.6 9.4,10.4 C9.2,13 8,14 6,14 L-6,14 C-8,14 -9.2,13 -9.4,10.4 Z", c, 1.1);
      line(g, "M-7,8.4 L7,8.4", "#55585e", 0.6, { opacity: 0.8 });
      if (o.open) { fpath(g, "M-5.4,6.6 C-3,5.2 3,5.2 5.4,6.6 C3,7.6 -3,7.6 -5.4,6.6 Z", "#0b0b0c", 0.55); [[-2.4, 5.6], [0.4, 5.2], [3, 5.7]].slice(0, Math.max(1, Math.min(3, n))).forEach(([x, y]) => ballArt(g, [x, y], 1.45, {})); }
    };
    PROP_UPRIGHT.add("ball_bag"); PROP_HANG.add("ball_bag");

    // ---- softball glove (tan leather, webbing, a darker pocket). Drawn in a hand frame: origin = the hand, +y = on along the forearm.
    const gloveArt = (g, o) => {
      const c = (o && o.color) || "#c8894a", dk = shadeOf(c, 0.72), lc = (o && o.lace) || "#5a3417";
      fpath(g, "M-2.2,-2.2 L2.2,-2.2 L2.6,1 C4.6,1.2 6.2,2.6 6.4,4.6 C6.6,6.2 5.6,7 4.4,6.6 C4.6,8.4 3.8,9.8 2.4,10.4 C0.4,11.2 -1.8,11 -3,10 C-4.2,9 -4.4,7.2 -4,5.4 C-3.8,3.6 -3.2,1.8 -2.6,1 Z", c, 1);
      fpath(g, "M-2.4,3.2 C-1,2.4 1.6,2.6 2.4,3.6 C2.8,5.6 2,7.8 0.2,8.4 C-1.6,8.6 -2.8,7 -2.6,5.2 Z", dk, 0.5); // the pocket
      line(g, "M2.6,1.2 L4.4,6.6 M3.2,2.2 L5.4,3.4 M3.7,3.6 L5.9,4.6 M4,5 L5.6,5.9", lc, 0.45); // the web between thumb and fingers
      line(g, "M-2.4,9.2 L-1.6,10.6 M-0.4,9.8 L0,11 M1.4,9.6 L1.9,10.6", dk, 0.45); // finger seams
      fpath(g, "M-2.3,-2.2 L2.3,-2.2 L2.4,-0.6 L-2.4,-0.6 Z", dk, 0.55); // the wrist strap
      if (o && o.name) { const t = el("text", { x: 0, y: -1, "text-anchor": "middle", "font-family": "Permanent Marker, Comic Sans MS, cursive", "font-size": 1.5, "font-weight": 700, fill: "#1a1a1a" }, g); t.textContent = String(o.name); }
    };
    // BODY softball_glove { hand?: 0 (the LEFT hand — the glove hand; 1 = the other), color? (#c8894a), lace? } — worn on the hand,
    // following the forearm (catching: raise_hand / reach_forward; at rest it hangs by the leg).
    BODY.softball_glove = {
      over: true,
      make: (F, a, g) => { const k = el("g", {}, g); gloveArt(k, a); return { k }; },
      draw: (o, J, a) => { const i = a.hand ?? 0, h = J.hand[i], e = J.elbow[i]; o.k.setAttribute("transform", `translate(${P(h)}) rotate(${n2(Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90)}) scale(0.95)`); },
    };
    // PROP softball_glove { name? ("JO": inked inside the strap — reads in a close / insert), lying?: true, color? } — held up by its
    // strap, fingers up, the pocket to the viewer (upright); lying: true = on a floor / truck bed on its side (origin = the floor).
    PROPS.softball_glove = (g, o) => {
      if (o && o.lying) { el("ellipse", { cx: 0, cy: 0, rx: 6.6, ry: 1.1, fill: "#000", opacity: 0.2 }, g); gloveArt(el("g", { transform: "translate(-1.2,-4.6) rotate(-100)" }, g), { ...o, name: null }); return; }
      gloveArt(el("g", { transform: "translate(0,-0.6) rotate(180)" }, g), { ...(o || {}), name: null });
      if (o && o.name) { const tg = el("g", {}, g), t = el("text", { x: 0.2, y: -0.9, "text-anchor": "middle", "font-family": "Permanent Marker, Comic Sans MS, cursive", "font-size": 2.1, "font-weight": 700, fill: "#1a1a1a" }, tg); t.textContent = String(o.name); g.__unmirror = tg; } // upright + readable when the figure faces left
    };
    PROP_UPRIGHT.add("softball_glove");

    // ---- MASCOT: fox_suit (body) + fox_head (headwear / held / worn prop / lying). Colours: orange #ec7a22, white #f6f2ea, dark #1b1b1d.
    const FOX = { o: "#ec7a22", w: "#f6f2ea", d: "#1b1b1d", in: "#f2dcc0" };
    // BODY fox_suit { color? (orange), bib? (white), tail?: false } — a giant orange fox costume: a loose body suit (wide torso panel,
    // straight sides), thick orange sleeves over the arms (black paws = the hands) and legs (dark feet), a long pointed white chest bib
    // (never a round patch), a big bushy tail from the back of the hip with a white tip (swings with the walk, motion 3). Works on a
    // zombie: the grey-green head shows when the fox head is off.
    BODY.fox_suit = {
      make: (F, a, g) => {
        const c = a.color || FOX.o, w = a.bib || FOX.w;
        const tailB = el("g", {}, g);
        const o = { tailB: { body: fpath(tailB, "", c, 1.2), tip: fpath(tailB, "", w, 0.9) }, legs: [ink2(g, c, 7.6, 5.6), ink2(g, c, 7.6, 5.6)], feet: [ink2(g, FOX.d, 5.2, 3.6), ink2(g, FOX.d, 5.2, 3.6)], armB: ink2(g, c, 7.2, 5.2), torso: fpath(g, "", c, 1.3), bib: fpath(g, "", w, 0.9), armF: ink2(g, c, 7.2, 5.2) };
        const tailF = el("g", {}, g); o.tailF = { body: fpath(tailF, "", c, 1.2), tip: fpath(tailF, "", w, 0.9) };
        return o;
      },
      draw: (o, J, a, st) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const w1 = side ? 5.8 : 8.2, w2 = side ? 6.4 : 8.8;
        const top = add(J.sh, mul(u, 2)), bot = add(J.hip, mul(u, -1.6));
        const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2)), mid = lerpP(top, bot, 0.5);
        o.torso.setAttribute("d", `M${P(tl)} Q${P(add(top, mul(u, 1.8)))} ${P(tr)} Q${P(add(mid, mul(perp, w2 + 1.2)))} ${P(br)} Q${P(add(bot, mul(u, -1.2)))} ${P(bl)} Q${P(add(mid, mul(perp, -w2 - 1.2)))} ${P(tl)} Z`);
        // the bib: front view a long point from the neck down the chest; side view a sliver along the chest edge; back view none
        const n = J.neck;
        if (back) o.bib.setAttribute("d", "");
        else if (side) { const p0 = add(add(n, mul(perp, 1.8)), mul(u, -0.6)), p1 = add(add(top, mul(perp, w1 + 0.6)), mul(u, -3)), p2 = add(lerpP(top, bot, 0.62), mul(perp, w2 + 0.4)); o.bib.setAttribute("d", `M${P(p0)} Q${P(p1)} ${P(p2)} Q${P(add(lerpP(top, bot, 0.4), mul(perp, w1 - 2.4)))} ${P(add(add(n, mul(perp, -0.6)), mul(u, -1.4)))} Z`); }
        else { const pL = add(add(n, mul(perp, -3.8)), mul(u, -0.8)), pR = add(add(n, mul(perp, 3.8)), mul(u, -0.8)), tip = lerpP(top, bot, 0.7); o.bib.setAttribute("d", `M${P(pL)} Q${P(add(lerpP(top, bot, 0.3), mul(perp, -4.6)))} ${P(tip)} Q${P(add(lerpP(top, bot, 0.3), mul(perp, 4.6)))} ${P(pR)} Q${P(add(n, mul(u, -1.6)))} ${P(pL)} Z`); }
        // legs + arms (sleeves); paws = the black hand circles drawn over them
        [0, 1].forEach((i) => { set2(o.legs[i], `M${P(add(J.hip, mul(perp, side ? 0 : (i ? 1 : -1) * 3)))} L${P(J.knee[i])} L${P(lerpP(J.knee[i], J.foot[i], 0.86))}`); set2(o.feet[i], `M${P(lerpP(J.knee[i], J.foot[i], 0.84))} L${P(J.foot[i])} L${P(J.toe[i])}`); });
        const arm = (i) => { const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.7)); return `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.9))}`; };
        set2(o.armB, arm(0)); set2(o.armF, arm(1));
        // the tail: from the back of the hip, out and down, then curling up to a white tip (side: behind the body; back: over it; front: a
        // tuft peeking out at one side). Swing: motion-3 secondary motion (st.sec) or a slow idle sway.
        const sw = st && st.sec ? Math.max(-14, Math.min(14, 0.5 * ((st.sec.s || 0) + (st.sec.b || 0)))) : 2.5 * Math.sin(((st && st.t) || 0) * 2.1);
        if (a.tail === false) { [o.tailB, o.tailF].forEach((T) => { T.body.setAttribute("d", ""); T.tip.setAttribute("d", ""); }); return; }
        const base = side ? add(add(J.hip, mul(perp, -w2 + 1)), mul(u, 2)) : back ? add(J.hip, mul(u, 1)) : add(add(J.hip, mul(perp, w2 - 1)), mul(u, 1));
        const outD = side ? mul(perp, -1) : back ? mul(perp, 0.35) : mul(perp, 1);
        const r = sw * D2R, rot = (v) => [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)];
        const dn = mul(u, -1), k = side ? 1 : back ? 0.9 : 0.55;
        const P1 = add(base, rot(add(mul(outD, 9 * k), mul(dn, 7 * k)))), P2 = add(base, rot(add(mul(outD, 17 * k), mul(dn, 4 * k)))), P3 = add(base, rot(add(mul(outD, 22 * k), mul(dn, -5 * k))));
        const fat = 4.4 * k + 0.6, nrm2 = (p, q) => { const d = nv(sub(q, p)); return [-d[1], d[0]]; };
        const n1 = nrm2(base, P2), n3 = nrm2(P2, P3);
        const body = `M${P(add(base, mul(n1, 2)))} Q${P(add(P1, mul(n1, fat)))} ${P(add(P2, mul(n3, fat)))} Q${P(add(P3, mul(n3, fat * 0.7)))} ${P(add(P3, mul(nv(sub(P3, P2)), 2.4)))} Q${P(add(P3, mul(n3, -fat * 0.7)))} ${P(add(P2, mul(n3, -fat * 0.9)))} Q${P(add(P1, mul(n1, -fat * 0.8)))} ${P(add(base, mul(n1, -2)))} Z`;
        const tq = lerpP(P2, P3, 0.42), tip = `M${P(add(tq, mul(n3, fat * 0.95)))} Q${P(add(P3, mul(n3, fat * 0.7)))} ${P(add(P3, mul(nv(sub(P3, P2)), 2.4)))} Q${P(add(P3, mul(n3, -fat * 0.7)))} ${P(add(tq, mul(n3, -fat * 0.95)))} Q${P(tq)} ${P(add(tq, mul(n3, fat * 0.95)))} Z`;
        const [on, off] = back ? [o.tailF, o.tailB] : [o.tailB, o.tailF];
        on.body.setAttribute("d", body); on.tip.setAttribute("d", tip); off.body.setAttribute("d", ""); off.tip.setAttribute("d", "");
      },
    };
    // the giant fox head (head units: the stick head = radius 10 at 0,0; the costume head ≈ 1.5 × it, ears up to −30). parts[view] =
    // [[d, fill, strokeW], …] drawn in order.
    const FOXHEAD = {
      side: [
        ["M-14,6 C-16.4,-4 -13.4,-13.6 -6.4,-16.8 L-9.2,-30 L-1.4,-18.2 C3,-18.4 8,-15.4 11,-10.4 C15,-7.4 20,-4.4 22.2,-1.2 C23.2,0.8 22.4,3.8 19.4,5 C14.4,7 9.4,8.2 5.2,9.4 C0.4,12.4 -8.8,12.4 -14,6 Z", "o", 1.3],
        ["M5.2,9.4 C9.4,8.2 14.4,7 19.4,5 L19.6,2.8 C15,3.8 10,3.2 6.2,1.2 C2.2,0 -1.2,3 -2,7 C0,10.2 2.8,10.2 5.2,9.4 Z", "w", 0.8],
        ["M-7.6,-26.6 L-5.4,-18.2 L-2.6,-18.6 Z", "in", 0.6],
        ["M-9.2,-30 L-8.1,-25.4 L-5.6,-25.8 Z", "d", 0.6],
        [ell(21.3, -0.6, 1.7, 1.4), "d", 0.6],
        [ell(7.2, -8.6, 2.5, 3.1), "w", 0.8],
        [ell(8.1, -8.2, 1.2, 1.7), "d", 0],
        ["M4.4,-12.6 Q7.4,-14 10.2,-12.4", "none", 0.9],
        ["M12.6,4.4 Q15.4,5.8 18.2,4.4", "none", 0.75],
      ],
      front: [
        ["M-15,4 C-17,-6 -13,-14 -7,-16 L-11,-30 L-1.6,-17.6 C-0.6,-17.8 0.6,-17.8 1.6,-17.6 L11,-30 L7,-16 C13,-14 17,-6 15,4 L18.4,9.6 L9.4,9.2 C5.4,13 -5.4,13 -9.4,9.2 L-18.4,9.6 Z", "o", 1.3],
        ["M-8.4,4.6 C-6.4,-1 -2.4,-2.4 0,-2.4 C2.4,-2.4 6.4,-1 8.4,4.6 C6.4,10.6 -6.4,10.6 -8.4,4.6 Z", "w", 0.8],
        ["M-9.8,-26.4 L-3.6,-17.6 L-7.4,-16.4 Z M9.8,-26.4 L3.6,-17.6 L7.4,-16.4 Z", "in", 0.6],
        ["M-11,-30 L-9,-25.6 L-7.4,-26.6 Z M11,-30 L9,-25.6 L7.4,-26.6 Z", "d", 0.6],
        [ell(0, 1.2, 2.3, 1.7), "d", 0.6],
        [ell(-5.6, -6.8, 2.4, 3) + " " + ell(5.6, -6.8, 2.4, 3), "w", 0.8],
        [ell(-5.2, -6.4, 1.15, 1.6) + " " + ell(5.2, -6.4, 1.15, 1.6), "d", 0],
        ["M-8.6,-11 Q-5.6,-12.6 -2.8,-11 M2.8,-11 Q5.6,-12.6 8.6,-11", "none", 0.9],
        ["M-3,6.4 Q0,8.6 3,6.4", "none", 0.75],
      ],
      back: [
        ["M-15,4 C-17,-6 -13,-14 -7,-16 L-11,-30 L-1.6,-17.6 C-0.6,-17.8 0.6,-17.8 1.6,-17.6 L11,-30 L7,-16 C13,-14 17,-6 15,4 L18.4,9.6 L9.4,9.2 C5.4,13 -5.4,13 -9.4,9.2 L-18.4,9.6 Z", "o", 1.3],
        ["M-11,-30 L-9,-25.6 L-7.4,-26.6 Z M11,-30 L9,-25.6 L7.4,-26.6 Z", "d", 0.6],
        ["M-6,4 Q0,6.4 6,4", "none", 0.6],
      ],
    };
    const foxCol = (k, o) => (k === "o" ? (o && o.color) || FOX.o : k === "w" ? FOX.w : k === "d" ? FOX.d : k === "in" ? FOX.in : "none");
    const foxDraw = (els, view, o) => { const parts = FOXHEAD[view] || FOXHEAD.side; els.forEach((e, i) => { const p = parts[i]; if (!p) { e.setAttribute("d", ""); return; } e.setAttribute("d", p[0]); e.setAttribute("fill", foxCol(p[1], o)); e.setAttribute("stroke-width", p[2]); e.setAttribute("stroke", p[2] ? INK : "none"); }); };
    const foxEls = (g) => Array.from({ length: 9 }, () => el("path", { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, g));
    // HEADWEAR fox_head { color? } — worn (the whole stick head inside it: the dot face is hidden). The main shape is the headwear
    // path; the muzzle, ears, nose, painted eyes come from an init hook (redrawn per view). Taking it off on screen: give the actor
    // the PROP fox_head with worn: true instead (below), then a plain prop step — the cast variant then has no fox_head headwear.
    HEADWEAR.fox_head = { fill: FOX.o, side: FOXHEAD.side[0][0], front: FOXHEAD.front[0][0], back: FOXHEAD.back[0][0] };
    HEADWEAR.fox_head.init = (F, w, i) => {
      const g = el("g", {}); const ref = F.wear[i]; if (ref && ref.nextSibling) F.head.insertBefore(g, ref.nextSibling); else F.head.appendChild(g);
      const els = foxEls(g);
      let last = null;
      let lh = "";
      (F.hooks ||= []).push((view) => { if ((F.lieHat || "") !== lh) { lh = F.lieHat || ""; if (lh) g.setAttribute("transform", lh); else g.removeAttribute("transform"); } if (view === last) return; last = view; foxDraw(els, view, w); els[0].setAttribute("d", ""); }); // [0] = the headwear path itself; a lying head tips the details with the hat (lieHat)
    };
    // PROP fox_head { worn?: true, lying?: true, color? } — the costume head as a thing. Held (default): in both hands in front of the
    // chest, face forward (pose hold_head_big; origin = hand 1, the head above the hands). worn: true = drawn ON the wearer's head
    // (like the headwear, over the face) — step `prop: { type: "fox_head" }` (worn off) = pulled off into the hands; then `prop: null`
    // + a free stage prop fox_head dropping. lying: true = on the floor / the mat, tipped on its side (origin = the floor).
    PROPS.fox_head = (g, o) => {
      o = o || {};
      if (o.lying) { const k = el("g", { transform: "translate(0,-12.4) rotate(-78) scale(0.95)" }, g); el("ellipse", { cx: 0, cy: 0, rx: 16, ry: 1.8, fill: "#000", opacity: 0.2 }, g); foxDraw(foxEls(k), "side", o); return; }
      const hand = el("g", {}, g), hk = el("g", { transform: "translate(3,-5) scale(0.94)" }, hand); const he = foxEls(hk); foxDraw(he, "side", o);
      // the worn form: a layer outside the prop group, after the head (setProp removes it with the prop: the `__front` convention)
      const fig = g.parentNode && g.parentNode.parentNode; let front = null, fe = null, fview = null;
      if (fig) { front = el("g", {}); const head = g.parentNode.nextSibling; fig.insertBefore(front, head && head.nextSibling ? head.nextSibling : null); fe = foxEls(front); g.__front = front; }
      g.__place = (J, st, pr) => {
        const cur = pr || o, i = cur.hand ?? 1, h = J.hand[i];
        if (cur.worn && front) {
          hand.setAttribute("opacity", 0); front.setAttribute("opacity", 1);
          if (J.view !== fview) { fview = J.view; foxDraw(fe, J.view || "side", o); }
          front.setAttribute("transform", `translate(${P(J.head.c)}) rotate(${n2(J.head.ang)})`);
        } else { hand.setAttribute("opacity", 1); if (front) front.setAttribute("opacity", 0); }
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };

    // ---- PROP radar_gun { color? (#1b1c1e), reading? ("94": digits on the small rear screen, readable only when big) } — the handheld
    // speed gun: a pistol-shaped body with a wide lens bell at the front (dark glass + a glint), a pistol grip and trigger, a small
    // screen on top at the back. Aimed like the pistol (gun frame: along the forearm, or the pose's aim): point / pistol poses.
    PROPS.radar_gun = (g, o) => {
      const c = (o && o.color) || "#1b1c1e";
      fpath(g, "M-3.4,-6.6 L6.4,-6.6 L9.2,-8 L9.2,-1 L6.4,-2.4 L-3.4,-2.4 Z", c, 0.85); // body + the lens bell
      fpath(g, "M9.2,-8 L10.2,-7.6 L10.2,-1.4 L9.2,-1 Z", "#2c3a44", 0.6); // the lens face (edge-on)
      line(g, "M9.75,-6.9 L9.75,-5.2", "#9fc4d8", 0.45);
      fpath(g, "M-2.2,-2.4 L1.8,-2.4 L1,4.2 L-2.8,3.6 Z", "#2a2c2f", 0.8); // grip
      line(g, "M1.8,-2.4 C2,-0.2 3.8,0 4.2,-2.2", INK, 0.65);
      fpath(g, "M-3,-8.2 L1.6,-8.2 L1.6,-6.6 L-3,-6.6 Z", "#3a3e44", 0.6); // the rear screen housing
      el("rect", { x: -2.5, y: -7.9, width: 3.6, height: 1, fill: "#9fe0a8", opacity: 0.9 }, g);
      if (o && o.reading != null) { const t = el("text", { x: -0.7, y: -7.05, "text-anchor": "middle", "font-family": "IBM Plex Mono, Consolas, monospace", "font-size": 0.95, "font-weight": 700, fill: "#14301a" }, g); t.textContent = String(o.reading); }
      g.__place = gunPlace(g);
    };

    // ---- PROP hoe { color? (handle #b08a54), blade? (#8e979e) } — a garden hoe ≈ 1.5 m: hand-tool frame (+y = on along the forearm),
    // the steel blade at the far end (50 past the fist) set square to the handle, the butt 30 behind. Two hands with the hoe poses
    // (hoe_raise → hoe_chop: the blade into the soil ahead); carried along the forearm otherwise (upright: true = beside the body).
    const HOE_TIP = 50;
    PROPS.hoe = (g, o) => {
      const hc = (o && o.color) || "#b08a54", bc = (o && o.blade) || "#8e979e";
      pole(g, `M0,-30 L0,${HOE_TIP + 0.6}`, hc, 3, 1.7);
      fpath(g, `M0.8,${HOE_TIP - 1.6} L-7.6,${HOE_TIP - 2.2} L-8.2,${HOE_TIP + 2.4} L0.8,${HOE_TIP + 2} Z`, bc, 0.85); // the blade (toward −x: faces the ground in a chop)
      line(g, `M-7.4,${HOE_TIP + 1.6} L-1,${HOE_TIP + 1.4}`, "#d5dade", 0.45);
      g.__place = batPlace(g, o, HOE_TIP + 2);
    };

    // ---- PROP forklift_keys { color? (fob #f07d1a) } — two keys on a ring with an orange plastic fob. hand: "mouth" = held in the
    // teeth (the fob in the mouth, the keys dangling). BODY lanyard_keys hides its key while the figure holds forklift_keys (they are
    // the same keys: Tess's lanyard recipe `{ type: "lanyard_keys", color: "#2b2b2b", keyColor: "#f07d1a" }`).
    PROPS.forklift_keys = (g, o) => {
      const c = (o && o.color) || "#f07d1a";
      if (o && o.hand === "mouth") { // in the teeth: the fob sticks out of the mouth, the ring and keys dangle from its front end
        fpath(g, "M-0.6,-1 L4.8,-1.2 L5,1.2 L-0.6,1 Z", c, 0.65);
        el("circle", { cx: 5.6, cy: 1.8, r: 1.05, fill: "none", stroke: "#8c9297", "stroke-width": 0.5 }, g);
        fpath(g, "M5.2,2.6 L5.9,2.6 L6,7.4 L5.5,8 L5.1,7.4 Z M6,2.5 L6.7,2.7 L7.8,6.6 L7.4,7.1 L7.2,6.4 L6.8,6.6 Z", "#c9ced2", 0.4);
        return;
      }
      fpath(g, "M-1.3,-1.2 L1.3,-1.2 L1.4,1.5 L-1.4,1.5 Z", c, 0.6); // the fob
      el("circle", { cx: 0, cy: 2.6, r: 1.05, fill: "none", stroke: "#8c9297", "stroke-width": 0.5 }, g);
      fpath(g, "M-0.4,3.4 L0.25,3.4 L0.35,8 L-0.1,8.6 L-0.5,8 Z M0.4,3.3 L1.1,3.5 L2.2,7.4 L1.8,7.9 L1.6,7.2 L1.2,7.4 Z", "#c9ced2", 0.4);
    };
    PROP_UPRIGHT.add("forklift_keys"); PROP_HANG.add("forklift_keys");
    { const lk = BODY.lanyard_keys, d0 = lk.draw; lk.draw = (o2, J, a, st, F) => { d0(o2, J, a, st, F); if (F && ((F.prop && F.prop.type === "forklift_keys") || (F.prop2 && F.prop2.type === "forklift_keys"))) o2.k.setAttribute("opacity", 0); }; }
    // crowbar = the pry bar (same drawing, same fight-matrix entry)
    PROPS.crowbar = (g, o) => PROPS.pry_bar(g, o);

    // ---- POSES (side view, facing +x). Every pose is a full body (legs + arms) so it blends from / to a stand with every limb on.
    // armTo: the FK arm (a, e) that puts hand i at T (rig units from the feet), elbow per side view
    const armTo = (p, i, T, elbow) => {
      const J0 = joints({ ...p, arms: undefined, cqb: undefined, aim: undefined, grip2: undefined }), side = (p.view || "side") === "side", sg = side ? 1 : i === 0 ? -1 : 1;
      const [e, h] = ik(J0.sh, T, L.upper, L.lower, elbow || (side ? "down" : i === 0 ? "left" : "right"));
      const a = Math.atan2(e[0] - J0.sh[0], e[1] - J0.sh[1]) / D2R, f = Math.atan2(h[0] - e[0], h[1] - e[1]) / D2R;
      return { a: sg * a, e: sg * (f - a) };
    };
    const wrap = (d) => { while (d > 180) d -= 360; while (d < -180) d += 360; return +d.toFixed(2); };
    // a two-hand tool pose: hand 1 at T1, the tool at screen angle `ang` (0 forward level, + down; the bat drawn there via cqb.blade),
    // hand 0 ON the tool g2 units along it from hand 1 (− = toward the knob / butt) — aim + grip2. o.tip = a blow (reachTip).
    const toolPose = (base, T1, ang, o = {}) => {
      const a1 = armTo(base, 1, T1, o.elbow || "down"), arm0 = o.arm0 || { a: 20, e: 40 };
      const p = { ...base, arms: [arm0, a1] }, J = joints(p);
      const fa = Math.atan2(J.hand[1][1] - J.elbow[1][1], J.hand[1][0] - J.elbow[1][0]) / D2R;
      const out = { ...p, cqb: { blade: [null, wrap(ang - fa)], hand: 1 } };
      if (!o.one) Object.assign(out, { aim: ang, grip2: [o.g2 ?? -4.2, 0], elbow2: o.elbow2 || "down" });
      if (o.tip) out.reachTip = o.tip;
      return out;
    };
    const B = (base, T1, ang, tip, o) => () => toolPose(base, T1, ang, { ...(o || {}), tip });
    const EZ = [{ a: 6, k: 2 }, { a: -5, k: 1 }];
    const BATP = {
      // the batter's load: hands back by the rear shoulder, bat up and back over it, weight on the back leg, the front foot light
      // ("hold the bat back and let it come") — the guard / wind of every bat swing
      bat_stance: B({ lean: -6, bob: 5, ht: 4, legs: [{ ik: [15, -1.4] }, { ik: [-15, 0] }] }, [-6, -82], -130),
      // the deeper coil just before a swing: hands further back, the bat flatter behind the head
      bat_swing_wind: B({ lean: -10, bob: 6, ht: 2, legs: [{ ik: [17, -1] }, { ik: [-15, 0] }] }, [-10, -80], -160),
      // contact (the bat's end at the head): level at a standing head, up at one a stair above, mid (a crouch / a stair below), low
      // (a kneeling head); the follow-throughs wrap the bat round over the front shoulder, the back foot up on its toe
      bat_swing_level: B({ lean: 14, bob: 6, ht: 4, legs: [{ ik: [24, 0] }, { ik: [-20, -1.5] }] }, [22, -72], -14, BAT_TIP),
      bat_swing_high: B({ lean: 6, bob: 3, ht: -6, legs: [{ ik: [24, 0] }, { ik: [-20, -1.5] }] }, [20, -84], -30, BAT_TIP),
      bat_swing_mid: B({ lean: 18, bob: 10, ht: 6, legs: [{ ik: [26, 0] }, { ik: [-22, -1] }] }, [22, -60], -2, BAT_TIP),
      bat_swing_low: B({ lean: 26, bob: 16, ht: 10, legs: [{ ik: [26, 0] }, { ik: [-22, -1] }] }, [22, -48], 6, BAT_TIP),
      bat_swing_follow: B({ lean: 6, bob: 4, ht: 0, legs: [{ ik: [20, 0] }, { ik: [-9, -2.6], bend: "fwd" }] }, [8, -86], -168),
      bat_swing_low_follow: B({ lean: 22, bob: 12, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-9, -2.4], bend: "fwd" }] }, [12, -70], -170),
      // the chop: raised overhead → down onto a head on the floor (bat_chop) / a padlock or a waist-high thing (bat_chop_mid) / a
      // standing head from above (bat_chop_high)
      bat_chop_wind: B({ lean: -4, bob: 4, ht: -8, legs: [{ ik: [18, 0] }, { ik: [-18, 0] }] }, [2, -98], -110),
      bat_chop: B({ lean: 34, bob: 18, ht: 14, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }] }, [28, -38], 48, BAT_TIP),
      bat_chop_mid: B({ lean: 20, bob: 8, ht: 8, legs: [{ ik: [22, 0] }, { ik: [-20, 0] }] }, [24, -62], 32, BAT_TIP),
      bat_chop_high: B({ lean: 18, bob: 6, ht: 2, legs: [{ ik: [26, 0] }, { ik: [-20, -1] }] }, [20, -92], 10, BAT_TIP),
      // the legs sweep: wound back low behind the hip → a flat swing at knee height (pt "knee", down "legs")
      bat_sweep_wind: B({ lean: 8, bob: 14, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }] }, [-12, -50], 172),
      bat_sweep: B({ lean: 22, bob: 18, ht: 8, legs: [{ ik: [26, 0] }, { ik: [-24, 0] }] }, [24, -36], 14, BAT_TIP),
      // carried on the rear shoulder (one hand)
      bat_shoulder: B({ lean: 2, legs: EZ }, [5, -66], -128, null, { one: true, arm0: { a: 8, e: 8 } }),
    };
    // carried in the LEFT hand angled down-forward while the right hand holds a ball at the chest (prop = baseball in hand 1, prop2 =
    // bat in hand 0 — "bat in your left hand, a ball in your right")
    BATP.bat_carry_l = () => {
      const base = { lean: 3, ht: 2, legs: EZ }, a1 = armTo(base, 1, [9, -66], "down"), a0 = { a: 12, e: 16 };
      const p = { ...base, arms: [a0, a1] }, J = joints(p), fa0 = Math.atan2(J.hand[0][1] - J.elbow[0][1], J.hand[0][0] - J.elbow[0][0]) / D2R;
      return { ...p, cqb: { blade: [wrap(58 - fa0), null], hand: 1 } };
    };
    // ---- the hoe (two hands, hand 0 twelve units up the handle toward the butt): raised over the shoulder → the blade into the soil
    const HOEP = {
      hoe_raise: B({ lean: -6, bob: 4, ht: -4, legs: [{ ik: [16, 0] }, { ik: [-16, 0] }] }, [2, -92], -118, null, { g2: -12 }),
      hoe_chop: B({ lean: 28, bob: 12, ht: 10, legs: [{ ik: [20, 0] }, { ik: [-18, 0] }] }, [24, -46], 60, null, { g2: -12 }),
    };
    // ---- THROWS (hand 1 = the throwing hand; hand 0 = the glove side, pointing at the target then tucked). Agent B's stage step `throw`
    // runs wind → release (t) → follow; THROW_HAND[pose] = the ball centre at that pose (rig units, facing +x).
    const THROWP = {
      // outfielder's crow hop: the skip (airborne), the landing on the rear foot with the arm cocked right back, the full overhand
      // release high in front of the head, the long follow-through (arm down across to the front knee, the back leg off the floor, knee bent, swinging through)
      throw_crowhop_skip: () => ({ lean: -2, bob: -4, ht: 2, legs: [{ a: 30, k: 40 }, { a: -10, k: 60 }], arms: [{ ik: [8, -70] }, { ik: [6, -71] }] }),
      throw_crowhop_wind: () => ({ lean: -14, bob: 6, ht: 2, legs: [{ ik: [18, -1.6] }, { ik: [-12, 0] }], arms: [{ ik: [20, -78] }, { ik: [-24, -82], elbow: "down" }] }),
      throw_crowhop: () => ({ lean: 22, bob: 8, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-22, -2] }], arms: [{ ik: [8, -58], elbow: "back" }, { ik: [22, -92], elbow: "down" }] }),
      throw_crowhop_follow: () => ({ lean: 42, bob: 10, ht: 10, legs: [{ ik: [20, 0] }, { a: -10, k: 70 }], arms: [{ ik: [4, -52], elbow: "back" }, { ik: [24, -30], elbow: "down" }] }),
      // the quick side-arm snap from the hip, no wind-up
      throw_hip_wind: () => ({ lean: 6, bob: 8, ht: 4, legs: [{ ik: [18, 0] }, { ik: [-16, 0] }], arms: [{ ik: [18, -66] }, { ik: [-10, -46], elbow: "down" }] }),
      throw_hip: () => ({ lean: 12, bob: 8, ht: 4, legs: [{ ik: [22, 0] }, { ik: [-18, 0] }], arms: [{ ik: [10, -60], elbow: "back" }, { ik: [26, -56], elbow: "down" }] }),
      throw_hip_follow: () => ({ lean: 16, bob: 8, ht: 6, legs: [{ ik: [22, 0] }, { ik: [-18, -1] }], arms: [{ ik: [6, -58], elbow: "back" }, { ik: [18, -44], elbow: "down" }] }),
      // thrown without turning: cocked across the chest, then whipped straight back (the ball leaves toward −x; the body keeps facing +x)
      throw_turnless_wind: () => ({ lean: 4, bob: 4, ht: 2, legs: [{ ik: [14, 0] }, { ik: [-12, 0] }], arms: [{ a: 10, e: 20 }, { ik: [10, -76], elbow: "down" }] }),
      throw_turnless: () => ({ lean: 0, bob: 4, ht: -4, legs: [{ ik: [14, 0] }, { ik: [-12, 0] }], arms: [{ a: 20, e: 20 }, { ik: [-24, -72], elbow: "down" }] }),
      throw_turnless_follow: () => ({ lean: 2, bob: 4, ht: -2, legs: [{ ik: [14, 0] }, { ik: [-12, 0] }], arms: [{ a: 18, e: 20 }, { ik: [-20, -60], elbow: "down" }] }),
      // over a rail, straight down a stairwell: the glove hand on the rail, the throwing hand up by the ear → driven down past the rail
      throw_down_wind: () => ({ lean: 24, bob: 4, ht: 10, legs: [{ ik: [10, 0] }, { ik: [-12, 0] }], arms: [{ ik: [22, -56] }, { ik: [8, -92], elbow: "down" }] }),
      throw_down: () => ({ lean: 38, bob: 6, ht: 16, legs: [{ ik: [10, 0] }, { ik: [-14, 0] }], arms: [{ ik: [22, -56] }, { ik: [30, -50], elbow: "down" }] }),
      throw_down_follow: () => ({ lean: 40, bob: 6, ht: 18, legs: [{ ik: [10, 0] }, { ik: [-14, 0] }], arms: [{ ik: [22, -56] }, { ik: [28, -42], elbow: "down" }] }),
      // underhand lob (a high arc onto a roof / over a wall): arm back low → swung up forward → high follow-through
      throw_lob_wind: () => ({ lean: 8, bob: 8, ht: 4, legs: [{ ik: [18, 0] }, { ik: [-16, 0] }], arms: [{ ik: [18, -62] }, { ik: [-14, -48], elbow: "back" }] }),
      throw_lob: () => ({ lean: -4, bob: 6, ht: -8, legs: [{ ik: [20, 0] }, { ik: [-16, -1] }], arms: [{ ik: [14, -64] }, { ik: [20, -88], elbow: "down" }] }),
      throw_lob_follow: () => ({ lean: -6, bob: 5, ht: -10, legs: [{ ik: [20, 0] }, { ik: [-16, -1.5] }], arms: [{ ik: [14, -66] }, { ik: [10, -96], elbow: "down" }] }),
    };
    // ---- the feet-first slide (under a gate at full run): drop → skid on the hip (front leg straight, the other bent under, arms
    // up; move it with a `slide: { d, dur }` step = the decelerating skid) → pop up onto the bent leg → run on
    const SLIDEP = {
      slide_drop: () => ({ lean: -24, bob: 18, ht: -6, legs: [{ ik: [28, -4] }, { ik: [6, 0] }], arms: [{ a: 120, e: 10 }, { a: 140, e: 10 }] }),
      slide_feet: () => ({ lean: -44, bob: 40, ht: -10, legs: [{ ik: [40, -1] }, { ik: [18, -1], bend: "up" }], arms: [{ a: 150, e: 0 }, { a: 166, e: 0 }] }),
      slide_pop: () => ({ lean: 22, bob: 22, ht: 4, legs: [{ ik: [16, 0] }, { ik: [-10, -1], bend: "down" }], arms: [{ a: 60, e: 20 }, { a: 40, e: 30 }] }),
    };
    // ---- a big thing held in both hands at the chest (the fox head: origin hand 1), and ripping a costume head off
    const MISCP = {
      hold_head_big: () => ({ lean: -3, ht: 4, legs: EZ, arms: [{ ik: [13, -58], elbow: "down" }, { ik: [15, -60], elbow: "down" }] }),
      head_pull_off: () => ({ lean: -6, ht: -6, legs: [{ a: 8, k: 4 }, { a: -8, k: 2 }], arms: [{ ik: [-2, -100], elbow: "back" }, { ik: [8, -100], elbow: "down" }] }),
    };
    const ADD = { ...BATP, ...HOEP, ...THROWP, ...SLIDEP, ...MISCP };
    for (const k in ADD) { if (POSE[k]) throw new Error("H2 rig: H2-E031 pose name taken: " + k); POSE[k] = ADD[k]; }
    E31.THROW_HAND = {};
    for (const k of Object.keys(THROWP)) { const J = joints(POSE[k]()); E31.THROW_HAND[k] = E31.ballAt(J, 1).map((v) => +v.toFixed(1)); }
    E31.THROW_STYLES = { crowhop: ["throw_crowhop_skip", "throw_crowhop_wind", "throw_crowhop", "throw_crowhop_follow"], hip: ["throw_hip_wind", "throw_hip", "throw_hip_follow"], turnless: ["throw_turnless_wind", "throw_turnless", "throw_turnless_follow"], down: ["throw_down_wind", "throw_down", "throw_down_follow"], lob: ["throw_lob_wind", "throw_lob", "throw_lob_follow"], over: ["throw_wind", "throw_release"] };
    E31.BAT_TIP = BAT_TIP; E31.BAT_HANDLE_TIP = BAT_HANDLE_TIP; E31.HOE_TIP = HOE_TIP;

    // ---- FIGHT MATRIX: the bat family on the two-hand bat poses (high → low → floor; the bat drawn at the pose's own angle and
    // measured there: cqbToolTip reads cqb.blade), motion-8 variety among them, bat_handle = spike (14), crowbar = bar (33)
    if (H2_MATRIX) {
      const M = H2_MATRIX;
      M.WEAPON.bat_handle = { fam: "spike", len: BAT_HANDLE_TIP };
      M.WEAPON.crowbar = { fam: "bar", len: 33 };
      M.BLOWS.bat = [["bat_swing_high", "bat_swing_wind"], ["bat_chop_high", "bat_chop_wind"], ["bat_swing_level", "bat_swing_wind"], ["bat_swing_mid", "bat_swing_wind"], ["bat_swing_low", "bat_swing_wind"], ["bat_chop", "bat_chop_wind", 1]];
      M.VARIANTS.bat = [["bat_swing_level", "bat_swing_wind", "side"], ["bat_chop_high", "bat_chop_wind", "down"], ["bat_swing_high", "bat_stance", "up"], ["bar_backhand", "bar_backhand_wind", "back"], ["bar_jab", "bar_jab_wind", "thrust"], ["bat_swing_mid", "bat_swing_wind", "side"], ["bat_swing_low", "bat_stance", "side"], ["bat_chop_mid", "bat_chop_wind", "down"]];
      for (const pz of ["bat_swing_level", "bat_swing_high", "bat_swing_mid", "bat_swing_low", "bat_chop", "bat_chop_mid", "bat_chop_high", "bat_sweep"]) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "bat";
    }
  }
  // ===== H2-E031 engine pass A END
  // ===== H2-E031 engine pass 2A (2026-11-10, the weak spots before the render) — additive only. Guides: guide/fights-combat.md
  // "Gun aim in back view (H2-E031 pass 2A)", guide/cast-items.md "Cast items (H2-E031 — pass 2A)", guide/everyday-acting.md
  // "H2-E031 pass 2A". Items: any gun aim pose in BACK view (core hooks H2_BACKAIM in joints() / blendKits()), body belt_cleaver,
  // cycle shake_head (head yaw: core hook H2_A2DRAW in draw()), ball_bag { lying, zipped, unzip }, poses heave_low / heave_up /
  // kneel_reach_low / crouch_reach_low / kneel_reach_knee / carry_heavy, water_crate { stack: 2 }.
  const H2_E031A2 = {};
  {
    const A2 = H2_E031A2;
    const fpath = (g, d, fill, sw, extra) => el("path", { d, fill, stroke: INK, "stroke-width": sw ?? 0.8, "stroke-linejoin": "round", ...(extra || {}) }, g);
    const line = (g, d, c, w, extra) => el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

    // ---- 1. GUN AIM IN BACK VIEW. Any aim pose whose pose object says view: "back" (pose mixer { base: "aim" | "aim_down" | "aim_up"
    // | "aim_kneel" | "hip_fire" | "aim_ground" | "pistol_aim" | "pistol_aim2", view: "back", yaw? }) is drawn from behind: the arms go
    // forward out of sight (the trigger elbow cocked out to the side, the support elbow low), the long gun's butt at the right shoulder
    // and the gun foreshortened into the depth with a yaw (deg, default 24, + = toward the figure's facing side, 18…60 either way), its far end
    // rising a little (the camera above the horizon) or dipping with the pose's aim (+ = down). A pistol: the gun arm straight forward
    // from the right shoulder (pistol_aim2: the other hand cupped under it). The legs stand square to the camera (a kneeling aim pose
    // kneels on the right knee). The gun drawing = the side drawing compressed along its length (H2.gunMuzzle follows, so the flash,
    // smoke, brass and tracer leave the far end). Carried guns (gunHold: stand_back with a rifle) are untouched.
    const BA = { CE: 0.13, DN: 0.9, yaw: 24, ymin: 18, grip: 12, fore: 27, arm1: 26 };
    const baDir = (J, aim, yaw) => {
      const u = J.up, perp = [-u[1], u[0]], ca = Math.cos(aim * D2R), dx = ca * Math.sin(yaw * D2R), dy = -ca * Math.cos(yaw * D2R) * BA.CE + Math.sin(aim * D2R) * BA.DN;
      return add(mul(perp, dx), mul(u, -dy));
    };
    const baInfo = (v, o) => { const f = Math.hypot(v[0], v[1]) || 0.01; return { ...o, v, f, ang: Math.atan2(v[1], v[0]) / D2R }; };
    H2_BACKAIM = {
      joints(J, p) {
        // the aim (deg, + = down): a down-aim dips the far end; an up-aim only lifts it a little (seen from behind, a target high on the
        // screen is FAR away, not up: gunfire's auto-aim at such a point stays near level)
        const a0 = p.gunAim1 ? p.aim1 ?? 0 : p.aim ?? 0, aim = a0 < 0 ? Math.max(-40, a0) * 0.25 : Math.min(45, a0), y0 = clampN(p.yaw ?? BA.yaw, -60, 60), yaw = (y0 < 0 ? -1 : 1) * Math.max(BA.ymin, Math.abs(y0)); // |yaw| ≥ 18: a gun pointing straight away would hide behind the head
        const u = J.up, perp = [-u[1], u[0]], v = baDir(J, aim, yaw);
        const at = (x, y) => add(add(J.sh, mul(perp, x)), mul(u, -y)); // x = screen right (facing side), y = DOWN from the shoulder line
        const dot = (q) => (q[0] - J.sh[0]) * perp[0] + (q[1] - J.sh[1]) * perp[1];
        let kind;
        if (p.gunAim1) { // a pistol: the gun arm straight forward from the right shoulder
          kind = "pistol";
          const R = at(4.6, 0.6);
          J.hand[1] = add(R, mul(v, BA.arm1)); J.elbow[1] = add(R, mul(v, BA.arm1 * 0.5));
          if (p.gunAim1 === 2) { J.hand[0] = add(add(J.hand[1], mul(perp, -1)), mul(u, -1.8)); J.elbow[0] = at(-8.6, 7.2); }
          else { J.elbow[0] = at(-6.8, 13.8); J.hand[0] = at(-7.8, 27.4); }
        } else { // a long gun: butt at the right shoulder pocket, the trigger hand at the grip, the support hand under the handguard
          kind = "long";
          const S = at(5.2, -1.4);
          J.hand[1] = add(S, mul(v, BA.grip)); J.hand[0] = add(add(S, mul(v, BA.fore)), mul(u, -1.3));
          J.elbow[1] = at(Math.max(10.6, dot(J.hand[1]) + 2.6), 2.8); // the trigger elbow cocked out (chicken wing)
          J.elbow[0] = at(-9.2, 6.8); // the support elbow out and a little down (the upper arm reaching forward, foreshortened)
        }
        if ((p.bob || 0) < 12) { // standing: square to the camera, feet a little apart
          for (let i = 0; i < 2; i++) { const out = i ? 1 : -1, a = 10, k = 2, kn = add(J.hip, polar(L.thigh, out * a * D2R)), ft = add(kn, polar(L.shin, out * (a - k) * D2R)); J.knee[i] = kn; J.foot[i] = ft; J.toe[i] = [ft[0] + out * 3, ft[1]]; }
        } else { // kneeling on the right knee (its shin toward the camera), the left foot planted ahead (the knee up)
          const h = J.hip;
          J.knee[1] = [h[0] + 5.2, -2.6]; J.foot[1] = [h[0] + 4.4, -0.3]; J.toe[1] = [h[0] + 5.6, -0.3];
          J.knee[0] = [h[0] - 7.8, h[1] + 8.6]; J.foot[0] = [h[0] - 7.2, -0.3]; J.toe[0] = [h[0] - 10.2, -0.3];
        }
        J.backAim = baInfo(v, { kind, aim, yaw });
      },
      blend(A, B, J, u) {
        if (A.head.yaw || B.head.yaw) { J.head.yaw = lerp(A.head.yaw || 0, B.head.yaw || 0, u); J.head.yawV = lerp(A.head.yawV || 0, B.head.yawV || 0, u); }
        const a = A.backAim, b = B.backAim;
        if (a && b) J.backAim = baInfo(lerpP(a.v, b.v, u), { kind: (u < 0.5 ? a : b).kind, aim: lerp(a.aim, b.aim, u), yaw: lerp(a.yaw, b.yaw, u) });
        else if ((a || b) && J.view === "back") J.backAim = a || b;
      },
    };
    // the guns: in back view placed foreshortened along the back-aim direction (the side drawing compressed along its length)
    const backPlace = (g, J, pr) => {
      const B = J.backAim, sc = (pr && pr.scale) || 1, h = J.hand[(pr && pr.hand) ?? 1];
      // gun x (its length) → the foreshortened depth direction; gun y (its height: sight up, magazine down) stays world-vertical
      g.setAttribute("transform", `matrix(${n2(B.v[0] * sc)},${n2(B.v[1] * sc)},${n2(-J.up[0] * sc)},${n2(-J.up[1] * sc)},${n2(h[0])},${n2(h[1])})`);
      if (g.__hmag) g.__hmag.setAttribute("opacity", 0);
      return true;
    };
    for (const t of ["carbine", "marksman", "shotgun", "pistol", "rifle", "crossbow", "revolver"]) {
      const p0 = PROPS[t]; if (!p0) continue;
      PROPS[t] = (g, o) => { p0(g, o); const pl = g.__place; g.__place = (J, st, pr) => (J && J.backAim ? backPlace(g, J, pr) : pl ? pl(J, st, pr) : false); };
    }
    // the muzzle (+ eject port) of a gun aimed in back view: the side-view point re-projected through the foreshortened placement
    const gm0 = gunMuzzle;
    gunMuzzle = function (J, prop) {
      const m = gm0(J, prop);
      if (!m || !J || !J.backAim) return m;
      const B = J.backAim, i = (prop && typeof prop === "object" && prop.hand) ?? 1, h = J.hand[i], r0 = -m.ang * D2R, dn = [-J.up[0], -J.up[1]];
      const re = (q) => { const d = [q[0] - h[0], q[1] - h[1]], x = d[0] * Math.cos(r0) - d[1] * Math.sin(r0), y = d[0] * Math.sin(r0) + d[1] * Math.cos(r0); return [h[0] + x * B.v[0] + y * dn[0], h[1] + x * B.v[1] + y * dn[1]]; };
      return { p: re(m.p), eject: re(m.eject), ang: B.ang };
    };
    // the CQB pistol aims mark themselves (gunAim1: 1 one hand, 2 both hands; aim1 = their aim) so view: "back" can draw them
    for (const [k, n] of [["pistol_aim", 1], ["pistol_aim2", 2], ["pistol_click", 1]]) { const f0 = POSE[k]; if (f0) POSE[k] = (arg) => ({ ...f0(arg), gunAim1: n, aim1: k === "pistol_click" ? (arg ?? 0) - 9 : arg ?? 0 }); }
    A2.BACK_AIM = BA;

    // ---- 2. BODY belt_cleaver { color? (blade #c3c8cc), handle? (#5a3d25), hip?: "right" (default: the near hip in side view) | "left"
    // (the far hip: behind the body in side view) } — the butcher's cleaver hooked through its hole on the belt, blade DOWN along the
    // thigh, edge forward. Hidden while either hand holds a `cleaver` (prop / prop2): it is in the hand then (the same hand-off idiom
    // as belt_podger: the arm-layer reach `belt_reach` → prop: { type: "cleaver" }).
    const cleaverShape = (g, o) => {
      const bc = (o && o.color) || "#c3c8cc", hc = (o && o.handle) || "#5a3d25";
      fpath(g, "M-1.15,-0.6 L1.15,-0.6 L1.15,7.4 L-1.15,7.4 Z", hc, 0.7);
      fpath(g, "M-1.6,7 L6.2,7 L6.2,19.6 C6.2,20.4 5.6,20.8 4.8,20.8 L-1.6,20.8 Z", bc, 0.9);
      line(g, "M5,8 L5,19.8", "#eef1f3", 0.7);
      el("circle", { cx: 0.9, cy: 9.8, r: 1, fill: "#3a3f44" }, g);
      fpath(g, "M-1.9,-1.9 C-1.9,-3.4 1.9,-3.4 1.9,-1.9 L1.9,0.2 L-1.9,0.2 Z", "#2b2c2f", 0.6); // the belt hook / loop
    };
    BODY.belt_cleaver = {
      make: (F, a, g) => { const k = el("g", {}, g); cleaverShape(k, a); return { k, g, layer: null }; },
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "cleaver") || (F.prop2 && F.prop2.type === "cleaver"));
        if (held) { o.k.setAttribute("opacity", 0); return; }
        o.k.setAttribute("opacity", 1);
        const left = a.hip === "left", side = J.view === "side", back = J.view === "back";
        // layer: over every other body item (an apron, a coat), under the arms layer / prop / head; the far hip in side view = behind
        const want = left && side ? "behind" : "over";
        if (F && o.layer !== want && F.g && F.armTop) { if (want === "behind") F.g.insertBefore(o.g, F.halo || F.body); else F.g.insertBefore(o.g, F.armTop); o.layer = want; }
        const u = J.up, perp = [-u[1], u[0]], sgn = left ? -1 : 1;
        const c = add(add(J.hip, mul(u, 3.2)), mul(perp, side ? (left ? -1.2 : 1.6) : back ? 5.6 * sgn : -5.6 * sgn));
        const d = [perp[0] * (side ? 0.16 : 0.06 * (back ? sgn : -sgn)) - u[0], perp[1] * (side ? 0.16 : 0.06 * (back ? sgn : -sgn)) - u[1]];
        const flip = !side && ((back && left) || (!back && !left)) ? " scale(-1,1)" : ""; // front / back: the edge faces outward
        o.k.setAttribute("transform", `translate(${P(c)}) rotate(${n2(Math.atan2(d[1], d[0]) / D2R - 90)}) scale(0.9)${flip}`);
      },
    };
    // the hand at the belt_cleaver's handle on the near hip (the draw / hang-back arm layer)
    POSE.belt_reach = () => ({ lean: 6, bob: 2, ht: 4, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 18, e: 30 }, { ik: [2.2, -46.5], elbow: "back" }] });

    // ---- 3. CYCLE shake_head { n? (3 shakes), amp? (1; 1.3 = hard), base? (a pose name to shake over: "stand_front" reads best;
    // default a relaxed side stand), lines?: false (no little motion arcs beside the head) } — "no": the head yaws left-right (the face
    // slides across the head, a small tilt with it), eased in and out, still after n shakes; rate ≈ 2.4 (3 = hard). Readable in side
    // and front view; a hard shake (amp ≥ 0.8) adds two short motion arcs either side of the head at the fast middle of each swing.
    const TAU2 = 2 * Math.PI;
    CYCLE.shake_head = (ph, o) => {
      o = o || {};
      const n = o.n ?? 3, amp = clampN(o.amp ?? 1, 0, 1.6), q = Math.max(0, ph);
      const env = q >= n ? 0 : Math.max(0, Math.min(1, q / 0.3, (n - q) / 0.4));
      const s = Math.sin(TAU2 * q), cv = Math.abs(Math.cos(TAU2 * q));
      const base = o.base && POSE[o.base] ? POSE[o.base]() : { lean: 2, ht: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: -6, e: 10 }] };
      return { ...base, ht: (base.ht || 0) + 4 * amp * env * s, hyaw: amp * env * s || 0, hyawV: o.lines === false ? 0 : amp * env * cv };
    };
    H2_A2DRAW = (F, J, st, view) => {
      const y = (J.head && J.head.yaw) || 0, v = (J.head && J.head.yawV) || 0;
      if (!y && !v && !F._yawOn) return;
      F._yawOn = !!(y || v);
      if (y && view !== "back") F.face.setAttribute("transform", `translate(${n2(clampN((view === "front" ? 3.3 : 3.8) * y, -3.8, 3.8))},${n2(-0.3 * Math.abs(y))})`); else F.face.removeAttribute("transform");
      if (!F._yawArc) { F._yawArc = el("path", { fill: "none", stroke: INK, "stroke-width": 1.15, "stroke-linecap": "round", opacity: 0 }, F.g); }
      const show = v > 0.55 && view !== "back" && Math.abs(y) < 0.8;
      if (!show) { F._yawArc.setAttribute("opacity", 0); return; }
      const c = J.head.c, a = (dx, s) => `M${P(add(c, [dx, -4.6]))} Q${P(add(c, [dx + s * 2.4, 0]))} ${P(add(c, [dx, 4.6]))}`;
      F._yawArc.setAttribute("d", `${a(-13.4, -1)} ${a(-16.2, -1)} ${a(13.4, 1)} ${a(16.2, 1)}`);
      F._yawArc.setAttribute("opacity", n2(Math.min(0.85, (v - 0.55) * 2.2)));
    };

    // ---- 4. ball_bag lying + zipped / unzip. PROPS.ball_bag { lying: true, zipped: true } = the bag shut on the floor (a domed top,
    // the zip line along it with its pull at one end, no mouth, no balls); + unzip: { at (s, the free prop's / actor's clock), dur? (0.9) }
    // = the pull runs along the top, the mouth opens behind it, the balls (count, default 7; scuffed) rise into view — ending as the
    // open lying bag. Without zipped the lying bag is the old open one (unchanged).
    const pb0 = PROPS.ball_bag;
    const ZIP = (x) => [x, -9.15 - 0.95 * (1 - (x / 8.8) * (x / 8.8))]; // the zip line along the domed top, x −8.8 … 8.8
    PROPS.ball_bag = (g, o) => {
      if (!(o && o.lying && (o.zipped || o.unzip))) return pb0(g, o);
      const c = o.color || "#1d1e20", n = Math.max(0, Math.min(9, o.count ?? 7));
      el("ellipse", { cx: 0, cy: 0, rx: 13, ry: 1.6, fill: "#000", opacity: 0.2 }, g);
      fpath(g, "M-12,-0.4 C-12.6,-4.4 -11.2,-8.4 -7.6,-9.4 C-2.6,-10.6 2.6,-10.6 7.6,-9.4 C11.2,-8.4 12.6,-4.4 12,-0.4 Z", c, 1.1);
      line(g, "M-10.4,-2.6 L10.4,-2.6", "#4a4d52", 0.6, { opacity: 0.8 });
      line(g, "M-5.6,-9.9 C-5,-12.6 -1.6,-12.6 -1,-10.2 M1,-10.2 C1.6,-12.6 5,-12.6 5.6,-9.9", "#2b2c2f", 1.2); // the two handles
      const zipD = (x0, x1) => { let d = ""; for (let k = 0; k <= 8; k++) { const q = ZIP(lerp(x0, x1, k / 8)); d += (k ? " L" : "M") + P(q); } return d; };
      const zipL = line(g, zipD(-8.8, 8.8), "#4f5359", 0.75);
      const teeth = line(g, "", "#6b7077", 0.45, { "stroke-dasharray": "0.5 0.7" });
      const mouth = fpath(g, "", "#0b0b0c", 0.7);
      const ballsG = el("g", {}, g);
      const spots = [[-5.6, -8.4], [-2, -8.8], [1.6, -8.7], [5.2, -8.3], [-3.8, -10.4], [-0.2, -10.8], [3.4, -10.3], [-1.9, -12.2], [1.7, -12.1]];
      const balls = spots.slice(0, n).map(([x, y], i) => { const b = el("g", { opacity: 0 }, ballsG); H2_E031A.ballArt(b, [x, y], 1.75, { scuffed: o.scuffed && i % 2 === 0 }); return { b, x }; });
      const pull = el("g", {}, g); fpath(pull, "M-0.7,-0.2 L0.7,-0.2 L0.9,2.6 L-0.9,2.6 Z", "#8a8f96", 0.5); el("circle", { cx: 0, cy: 0, r: 0.6, fill: "#5a5f66" }, pull);
      const U = o.unzip ? { at: o.unzip.at ?? 0, dur: o.unzip.dur ?? 0.9 } : null;
      const set = (t) => {
        const u = U ? smooth(seg(t, U.at, U.at + U.dur)) : 0, xp = lerp(-8.8, 8.8, u), w = smooth(seg(u, 0.15, 1)); // w: the mouth gapes
        const pp = ZIP(u >= 1 ? 8.8 : xp);
        pull.setAttribute("transform", `translate(${P(u >= 1 ? [9.6, -8.4] : pp)}) rotate(${u >= 1 ? -20 : 8})`);
        zipL.setAttribute("d", u > 0.02 ? zipD(xp, 8.8) : zipD(-8.8, 8.8));
        teeth.setAttribute("d", u > 0.02 ? zipD(xp, 8.8) : zipD(-8.8, 8.8));
        if (u <= 0.02) { mouth.setAttribute("d", ""); balls.forEach((B) => B.b.setAttribute("opacity", 0)); return; }
        // the open run (−8.8 … xp): a slit that gapes into the open mouth (rim bulging up, lip down) as w → 1
        const x1 = xp, up = 3.2 * w + 0.5, dn = 1.2 * w + 0.3, mid = (-8.8 + x1) / 2, a0 = ZIP(-8.8), a1 = ZIP(x1);
        mouth.setAttribute("d", `M${P(a0)} C${P([lerp(-8.8, mid, 0.4), a0[1] - up])} ${P([lerp(x1, mid, 0.4), a1[1] - up])} ${P(a1)} C${P([lerp(x1, mid, 0.4), a1[1] + dn])} ${P([lerp(-8.8, mid, 0.4), a0[1] + dn])} ${P(a0)} Z`);
        balls.forEach((B) => { const vis = B.x < x1 - 1.6 ? smooth(seg(w, 0.25, 0.9)) : 0; B.b.setAttribute("opacity", n2(vis)); B.b.setAttribute("transform", `translate(0,${n2(1.8 * (1 - vis))})`); });
      };
      set(0); g.__tick = set; g.__tickFree = true;
    };

    // ---- 5. low two-hand reach / heave poses (both hands = hand 0 and hand 1; figure units, facing +x)
    const KN = [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    Object.assign(POSE, (() => {
      const NEW = {
        // squat, back straight and tipped forward, arms straight down past the knees, both hands UNDER an edge at shin height ahead (a fallen
        // pallet, a beam): grip ≈ x 26–28, y −10
        heave_low: () => ({ lean: 48, bob: 26, ht: -14, legs: [{ ik: [5, 0] }, { ik: [-5, 0] }], arms: [{ ik: [25.8, -10.2], elbow: "back" }, { ik: [28.2, -10.8], elbow: "back" }] }),
        // the legs drive up, the back straight (leaning back a touch against the weight), the edge lifted to chest height ahead: hands ≈ y −58
        heave_up: () => ({ lean: -5, bob: 4, ht: -6, legs: [{ ik: [11, 0] }, { ik: [-10, 0] }], arms: [{ ik: [16.4, -57.6], elbow: "down" }, { ik: [19.4, -58.6], elbow: "down" }] }),
        // kneeling on one knee, leaning in, both hands down to the floor ahead (a bag, a body, a ball on the ground): hands ≈ x 20–23, y −3
        kneel_reach_low: () => ({ lean: 52, bob: 20, ht: 14, legs: KN, arms: [{ ik: [20, -3], elbow: "down" }, { ik: [23, -3.6], elbow: "down" }] }),
        // kneeling, both hands to a thing standing by the front knee (a bucket, a crate): hands ≈ x 17–19, y −12
        kneel_reach_knee: () => ({ lean: 34, bob: 20, ht: 16, legs: KN, arms: [{ ik: [16.6, -12.4], elbow: "down" }, { ik: [19, -13], elbow: "down" }] }),
        // squatting on both feet, both hands down to the floor ahead: hands ≈ x 19–22, y −2.5
        crouch_reach_low: () => ({ lean: 50, bob: 25, ht: 14, legs: [{ ik: [8, 0] }, { ik: [-6, 0] }], arms: [{ ik: [18.6, -2.6], elbow: "down" }, { ik: [21.6, -3.2], elbow: "down" }] }),
        // a heavy load hugged low in both arms (two stacked water crates, a box of tins): hands under it at belly height, leaning back
        carry_heavy: () => ({ lean: -8, bob: 2, ht: -4, legs: [{ a: 9, k: 6 }, { a: -9, k: 5 }], arms: [{ ik: [13.6, -48.6], elbow: "down" }, { ik: [17.2, -49.4], elbow: "down" }] }),
      };
      for (const k in NEW) if (POSE[k]) throw new Error("H2 rig: H2-E031 pass 2A pose name taken: " + k);
      return NEW;
    })());

    // ---- 7. beanie seen from BEHIND (B2's ask, brief item B2-7): the dome sub-path ran 2.4 units into the cuff band, the overlap
    // filled as a hole → a pale band + a dark line across the back of the head at eye level (read as a visor / a face on the W01
    // beanie dead: zo_city_parka, z_beanie …). At motion ≥ 10 the back-view dome stops at the cuff top. Side / front views and
    // episodes below motion 10 keep the old drawing (rendered episodes stay patch-safe).
    const BEANIE_BACK = "M-10.9,-3.4 C-11.3,-12.2 -5,-14.4 0,-14.4 C5,-14.4 11.3,-12.2 10.9,-3.4 Z M-11.2,0 L11.2,0 L11.2,-3.4 L-11.2,-3.4 Z";
    const M10b = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 10); };
    const sv0 = setView;
    setView = function (F, view) {
      const was = F.view;
      sv0(F, view);
      if (was === view || view !== "back" || !M10b() || !F.wear) return;
      (F.spec.headwear || []).forEach((w, i) => { if (w.type === "beanie" && F.wear[i]) F.wear[i].setAttribute("d", BEANIE_BACK); });
    };

    // ---- 6. water_crate { stack?: 2 (two crates, one on the other: the top crate sits on the lower crate's rim, its bottles hidden), color? }
    const wc0 = PROPS.water_crate;
    PROPS.water_crate = (g, o) => {
      const n = Math.max(1, Math.min(3, Math.round((o && o.stack) || 1)));
      if (n === 1) return wc0(g, o);
      // the stack sits level ON both hands (between them, a little ahead), whatever the forearms do: carry_heavy / carry_front
      const k0 = el("g", { transform: "translate(3,-7.4)" }, g);
      for (let k = 0; k < n; k++) wc0(el("g", { transform: `translate(${n2(k % 2 ? 0.6 : 0)},${n2(-11.2 * k)})` }, k0), o);
      g.__place = (J, st, pr) => {
        const c = lerpP(J.hand[0], J.hand[1], 0.5);
        g.setAttribute("transform", `translate(${P(c)}) rotate(${n2((pr && pr.rot) || 0)}) scale(${n2((pr && pr.scale) || 1)})`);
        return true;
      };
    };
  }
  // ===== H2-E031 engine pass 2A END
  // ---- H2-E033 engine pass O (rig items, 2026-11-11) — guide/cast-items.md "H2-E033 engine pass O (rig items)",
  // guide/animals-farm-site.md "H2-E033: the Labrador". Additive: only the new names / new fields draw anything new.
  {
    const keyV = (k, t, d0) => { // a number or keys [[t, v], …] (smoothstep between keys)
      if (k == null) return d0; if (typeof k === "number") return k; if (!Array.isArray(k) || !k.length) return d0;
      if (t <= k[0][0]) return k[0][1];
      for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) { const u = (t - k[i][0]) / Math.max(1e-6, k[i + 1][0] - k[i][0]); return lerp(k[i][1], k[i + 1][1], smooth(u)); }
      return k[k.length - 1][1];
    };
    const LEDC = { green: "#4dff8a", red: "#ff3b2f", amber: "#ffb43a" };
    // ---- 1. pistol `badge_light: "green" | "red" | "off"` — the station guard pistol: a small LED on the grip that lights green for a
    // station badge, red when it refuses a hand (pair with step `dry_fire`: the click). Redraws when the colour changes.
    {
      const p0 = PROPS.pistol;
      PROPS.pistol = (g, o) => {
        p0(g, o);
        if (!o || !o.badge_light) return;
        const c = LEDC[o.badge_light], lit = !!c;
        el("path", { d: "M-1.9,-2.3 L0.9,-2.3 L0.7,-0.5 L-2.1,-0.7 Z", fill: "#111214", stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round" }, g); // the LED window on the grip
        if (lit) el("circle", { cx: -0.6, cy: -1.45, r: 2.1, fill: c, opacity: 0.32 }, g);
        el("circle", { cx: -0.6, cy: -1.45, r: 0.62, fill: lit ? c : "#2b3035", stroke: lit ? "#f4fff6" : "none", "stroke-width": 0.2 }, g);
      };
    }
    // ---- 2. grip_trainer { squeeze?: 0..1 | [[t, v], …] (shot clock), reps?: per second (a squeeze-and-release loop instead),
    // color? (#e9ecef) } — a steel spring taped between two grey robot finger joints (Mara's grip trainer), held in the fist: the
    // two finger joints run on out of the fist, the spring between their ends; a squeeze closes them and compresses the spring.
    PROPS.grip_trainer = (g, o) => {
      const col = (o && o.color) || "#e9ecef", dk = "#3b4047";
      const R = el("g", {}, g);
      const fing = [0, 1].map(() => { const G = el("g", {}, R); return { G }; });
      for (const F of fing) {
        // two segments with a graphite knuckle between them and a rounded white tip, a grey tape band near the tip
        el("path", { d: "M-1.25,-1.4 L1.25,-1.4 L1.25,4.2 L-1.25,4.2 Z", fill: col, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, F.G);
        el("circle", { cx: 0, cy: 4.9, r: 1.15, fill: dk, stroke: INK, "stroke-width": 0.45 }, F.G);
        el("path", { d: "M-1.15,5.6 L1.15,5.6 L1.15,9.6 C1.15,10.7 -1.15,10.7 -1.15,9.6 Z", fill: col, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, F.G);
        el("path", { d: "M-1.3,7.1 L1.3,7.1 L1.3,8.5 L-1.3,8.5 Z", fill: "#9aa1a8", stroke: INK, "stroke-width": 0.35 }, F.G); // tape
        el("circle", { cx: 0, cy: 4.9, r: 0.38, fill: "#9aa1a8" }, F.G);
      }
      const spr = el("path", { fill: "none", stroke: INK, "stroke-width": 1.25, "stroke-linecap": "round", "stroke-linejoin": "round" }, R);
      const spr2 = el("path", { fill: "none", stroke: "#c9cfd4", "stroke-width": 0.55, "stroke-linecap": "round", "stroke-linejoin": "round" }, R);
      R.insertBefore(spr2, fing[0].G); R.insertBefore(spr, spr2);
      let cur = o || {};
      const set = (t) => {
        let v = cur.reps ? 0.5 - 0.5 * Math.cos(t * cur.reps * 2 * Math.PI) : keyV(cur.squeeze, t, 0);
        v = clamp01(v);
        const hw = 3.1 - 2.0 * v; // half gap between the finger joints at the spring
        fing[0].G.setAttribute("transform", `rotate(${n2(-9 + 7 * v)}) translate(${n2(-hw + 1.7)},0)`);
        fing[1].G.setAttribute("transform", `rotate(${n2(9 - 7 * v)}) translate(${n2(hw - 1.7)},0)`);
        const xs = -hw - 0.2, xe = hw + 0.2, y = 8.2, n = 5; let d = `M${n2(xs)},${y}`;
        for (let i = 1; i <= n * 2; i++) { const x = lerp(xs, xe, i / (n * 2)); d += ` L${n2(x)},${n2(y + (i % 2 ? -1.6 : 1.6) * (i === n * 2 ? 0 : 1))}`; }
        spr.setAttribute("d", d); spr2.setAttribute("d", d);
      };
      set(0);
      g.__place = (J, st, pr) => { if (pr) cur = pr; return false; };
      g.__tick = (t) => set(t); g.__tickFree = true;
    };
    // ---- 3. boat_hook { color? (#b08a5a wood; "#c9d0d6" = grey aluminium), carry?: "upright" | "shoulder" | "trail", tilt?, hand? (1),
    // scale? } — a harbour boat hook: a long pole with a steel head (a straight spike + a hook curving back) at the LEAD end. In the
    // pole family (fight matrix `pole`: pole_* poses, strike pose "auto", fight-gen hook / sweep / chop_down) it runs on along the rear
    // forearm exactly like the light_pole (lead end 150 past the rear fist, so the pole blows reach as measured), the short butt 14
    // behind the fist; the head always leads (pend is ignored). Carried upright: head UP, butt on the floor. Pose pole_hold_off = the
    // hook end jammed into a lunging chest, braced back (hold it off at the pole's length).
    {
      const PT = 150, PB = -14, PC = (PT + PB) / 2;
      PROPS.boat_hook = (g, o) => {
        const col = (o && o.color) || "#b08a5a", st0 = "#8a9299";
        const R = el("g", {}, g), S = el("g", {}, R);
        pole(S, `M0,${PB} L0,${PT - 4}`, col, 3.2, 1.8);
        el("path", { d: `M0.5,${PB + 4} L0.5,${PT - 8}`, stroke: shadeOf(col, 1.35), "stroke-width": 0.45, "stroke-linecap": "round", opacity: 0.8 }, S);
        pole(S, `M0,${PB} L0,${PB + 3}`, "#3b3f44", 3.6, 2.2); // the butt cap
        // the head: a steel ferrule, the straight spike on, a hook curving back off one side
        pole(S, `M0,${PT - 6} L0,${PT}`, "#6d757c", 3.8, 2.4);
        const sp = `M0,${PT} L0,${PT + 9}`;
        el("path", { d: sp, stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, S); el("path", { d: sp, stroke: st0, "stroke-width": 1.2, "stroke-linecap": "round" }, S);
        el("path", { d: `M-0.9,${PT + 8} L0,${PT + 11.2} L0.9,${PT + 8} Z`, fill: st0, stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, S);
        const hk = `M0,${PT + 1} C4.6,${PT + 1.6} 6.6,${PT + 5} 5.4,${PT + 8.4} C4.8,${PT + 9.8} 3.4,${PT + 9.6} 3.2,${PT + 8.4}`;
        el("path", { d: hk, fill: "none", stroke: INK, "stroke-width": 2.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, S);
        el("path", { d: hk, fill: "none", stroke: st0, "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, S);
        g.__place = (J, st, pr) => {
          const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === "boat_hook" ? st.prop : pr || o) || {}, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = cur.scale || 1;
          let tr, k = 0;
          if (J.aim != null && i === 1) { // a pole technique: along the rear forearm, the head leading
            const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (cur.rot || 0);
            tr = `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(sc)}) translate(0,${n2(J.pslide || 0)})`;
          } else {
            const mode = J.pcarry || cur.carry || "upright";
            if (mode === "shoulder") { const q = add(J.sh, [1, -3.5]); tr = `translate(${P(q)}) rotate(${n2(-78 + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(56 - PT)})`; }
            else if (mode === "trail") { const back = PT - PB - 22, th = Math.asin(Math.max(0, Math.min(0.9, -h[1] / back))) / D2R; tr = `translate(${P(h)}) rotate(${n2(-th - 90 + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(22 - PT)})`; }
            else { k = 1; const tl = cur.tilt ?? 6, foot = -h[1] / Math.cos(tl * D2R) / sc; tr = `translate(${P(h)}) rotate(${n2(tl + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(Math.min(0, foot - PT))})`; }
          }
          g.setAttribute("transform", tr);
          S.setAttribute("transform", k ? `translate(0,${PC}) scale(1,-1) translate(0,${-PC})` : "");
          return true;
        };
      };
      if (H2_MATRIX) H2_MATRIX.WEAPON.boat_hook = { fam: "pole", len: PT };
      // pole_hold_off: braced back, the boat hook level at chest height, the head ≈ 120 ahead of the rear fist (a chest at arm + pole)
      if (H2_E020P && H2_E020P.pp && !POSE.pole_hold_off) POSE.pole_hold_off = () => H2_E020P.pp({ lean: -14, bob: 6, ht: -2, legs: [{ ik: [26, 0] }, { ik: [-26, 0] }] }, -10, -4, { slide: -30 });
    }
    // ---- 5. protein_bar_box { open?: true (the lid torn up: wrapped bars inside), color? (#c9a46a card), band? (#2f8f6a) } — a small
    // card box of protein bars held by its top in one hand (upright); plain card + one solid colour band, no text.
    // protein_bar { open?: true (the wrapper torn back, the brown bar showing), color? (#b9c3c9 foil), band? } — one wrapped bar in the fist.
    PROPS.protein_bar_box = (g, o) => {
      const c = (o && o.color) || "#c9a46a", b = (o && o.band) || "#2f8f6a", dk = shadeOf(c, 0.72);
      if (o && o.open) {
        for (const [x, k] of [[-3.6, 0], [-1.2, 1], [1.2, 0], [3.6, 1]]) gp(g, `M${x - 1.05},2.4 L${x - 1.05},-1.4 L${x - 0.6},-2 L${x + 0.6},-2 L${x + 1.05},-1.4 L${x + 1.05},2.4 Z`, k ? "#b9c3c9" : b, 0.45);
        gp(g, "M-5.6,1 L-7.6,-3 L-6.4,-3.6 L-4.8,0.4 Z", c, 0.6); // the torn lid flaps
        gp(g, "M5.6,1 L7.4,-2.4 L6.2,-3 L4.8,0.4 Z", c, 0.6);
      } else gp(g, "M-5.6,0 L5.6,0 L5.6,1.6 L-5.6,1.6 Z", dk, 0.6); // the shut lid
      gp(g, "M-5.6,1 L5.6,1 L5.6,9.6 L-5.6,9.6 Z", c, 0.8);
      el("path", { d: "M-5.6,4.4 L5.6,4.4 L5.6,6.4 L-5.6,6.4 Z", fill: b, stroke: "none" }, g);
      el("path", { d: "M-5.6,1 L5.6,1", stroke: INK, "stroke-width": 0.6 }, g);
    };
    PROPS.protein_bar = (g, o) => {
      const c = (o && o.color) || "#b9c3c9", b = (o && o.band) || "#2f8f6a";
      if (o && o.open) {
        gp(g, "M-1.4,6.2 L1.4,6.2 L1.4,10.6 C0.6,11.2 -0.6,11.2 -1.4,10.6 Z", "#6b4a2f", 0.5); // the bar out of the wrapper
        el("path", { d: "M-0.8,7.6 L0.8,7.6 M-0.8,9.2 L0.8,9.2", stroke: "#4a321e", "stroke-width": 0.4 }, g);
        gp(g, "M-1.7,-2 L1.7,-2 L1.7,6.4 L0.9,5.4 L0.2,6.6 L-0.6,5.4 L-1.7,6.4 Z", c, 0.55); // the torn foil
      } else {
        gp(g, "M-1.7,-2 L1.7,-2 L1.7,9.8 L-1.7,9.8 Z", c, 0.55);
        el("path", { d: "M-1.9,9.6 L-1.4,10.6 L-0.7,9.6 L0,10.6 L0.7,9.6 L1.4,10.6 L1.9,9.6", fill: "none", stroke: INK, "stroke-width": 0.4 }, g); // crimped end
      }
      el("path", { d: "M-1.7,2.4 L1.7,2.4 L1.7,4 L-1.7,4 Z", fill: b, stroke: "none" }, g);
    };
    PROP_UPRIGHT.add("protein_bar_box");
    // ---- 6. site_radio { alarm?: true | [[t0, t1], …] (shot clock: the lamp flashes orange-red + a halo), color? (#f2b51c body),
    // lamp? (#ff6a1e) } — a chunky site radio / alarm unit: yellow body, grey end caps, a carry handle (held by it, hanging upright),
    // a round speaker grille, a dome lamp on top. A free `prop` object stands on its feet at (x, y). Sound: add
    // `ringwaves { follow: "<actor>", from: "hand" }` (held) or `ringwaves { x, y }` at the lamp (free).
    PROPS.site_radio = (g, o) => {
      const c = (o && o.color) || "#f2b51c", gy = "#5b6168", lampC = (o && o.lamp) || "#ff6a1e";
      const free = !!(o && o.type === "prop"), G = el("g", { transform: free ? "translate(0,-14.6)" : "" }, g);
      pole(G, "M-4.6,3.2 L-4.6,0 L4.6,0 L4.6,3.2", gy, 2.2, 1.1); // the carry handle
      gp(G, "M-8,3 L8,3 L8,14 L-8,14 Z", c, 0.9);
      gp(G, "M-8.8,3 L-6.6,3 L-6.6,14.6 L-8.8,14.6 Z M6.6,3 L8.8,3 L8.8,14.6 L6.6,14.6 Z", gy, 0.8); // the end caps / feet
      el("circle", { cx: -1.4, cy: 8.8, r: 3.6, fill: "#2b2f33", stroke: INK, "stroke-width": 0.7 }, G);
      for (const r of [2.6, 1.6, 0.6]) el("circle", { cx: -1.4, cy: 8.8, r, fill: "none", stroke: "#5b6168", "stroke-width": 0.45 }, G);
      gp(G, "M3.6,5.6 L5.6,5.6 L5.6,7.2 L3.6,7.2 Z", "#2b2f33", 0.4); // a knob + a button
      el("circle", { cx: 4.6, cy: 10.6, r: 0.9, fill: gy, stroke: INK, "stroke-width": 0.4 }, G);
      const halo = el("circle", { cx: 1, cy: 0.6, r: 6.4, fill: lampC, opacity: 0 }, G);
      const lamp = el("path", { d: "M-1.4,3 C-1.4,-0.6 3.4,-0.6 3.4,3 Z", fill: shadeOf(lampC, 0.55), stroke: INK, "stroke-width": 0.6 }, G);
      const cur = o || {};
      if (cur.alarm) {
        g.__tick = (t) => {
          const on = cur.alarm === true || (Array.isArray(cur.alarm) && cur.alarm.some(([a, b]) => t >= a && t < b));
          const k = on ? (Math.sin(t * 2 * Math.PI * 2.2) > 0 ? 1 : 0.25) : 0;
          lamp.setAttribute("fill", k > 0.5 ? "#ffd2a0" : shadeOf(lampC, on ? 0.9 : 0.55)); halo.setAttribute("opacity", n2(0.42 * k));
        };
        g.__tickFree = true; g.__tick(0);
      }
    };
    PROP_UPRIGHT.add("site_radio");
    // ---- 7. charge_crate { lid?: true (shut), color? (#6b6a3e olive), n? (6 charges), count? } — a crate of red quarry charge
    // cylinders, lid off (red caps and their wire tails over the rim). Carried in BOTH hands (it sits level between them: poses
    // carry_front / carry_heavy) or a free `prop` (origin = its foot). charge_stick { wire?: false, color? (#c8322a) } — one red
    // charge cylinder with a wire tail, in the fist (the hand on its middle).
    PROPS.charge_crate = (g, o) => {
      const c = (o && o.color) || "#6b6a3e", red = "#c8322a", n = (o && o.n) || 6;
      const free = !!(o && o.type === "prop"), G = el("g", { transform: free ? "translate(0,-9.4)" : "translate(0,1.4)" }, g);
      if (!(o && o.lid)) {
        for (let k = 0; k < n; k++) {
          const x = -7.6 + (15.2 * (k + 0.5)) / n;
          gp(G, `M${n2(x - 1.1)},1.6 L${n2(x - 1.1)},-2.6 C${n2(x - 1.1)},-3.4 ${n2(x + 1.1)},-3.4 ${n2(x + 1.1)},-2.6 L${n2(x + 1.1)},1.6 Z`, red, 0.5);
          el("path", { d: `M${n2(x)},-3.1 C${n2(x + 0.6)},-5 ${n2(x + 1.8)},-5.2 ${n2(x + 2.1)},-4.2`, fill: "none", stroke: k % 2 ? "#f2d24a" : "#2b2f33", "stroke-width": 0.45, "stroke-linecap": "round" }, G);
        }
      }
      gp(G, "M-9,0 L9,0 L9,8 L-9,8 Z", c, 0.9);
      el("path", { d: "M-9,2.6 L9,2.6 M-9,5.4 L9,5.4", stroke: shadeOf(c, 0.7), "stroke-width": 0.6 }, G);
      gp(G, "M-9,0 L-7.4,0 L-7.4,8 L-9,8 Z M7.4,0 L9,0 L9,8 L7.4,8 Z", shadeOf(c, 0.82), 0.6);
      if (o && o.lid) gp(G, "M-9.4,-1.4 L9.4,-1.4 L9.4,0.4 L-9.4,0.4 Z", shadeOf(c, 1.12), 0.7);
      if (!free) g.__place = (J, st, pr) => { const q = lerpP(J.hand[0], J.hand[1], 0.5); g.setAttribute("transform", `translate(${P(q)}) rotate(${n2((pr && pr.rot) || 0)}) scale(${n2((pr && pr.scale) || 1)})`); return true; };
    };
    PROPS.charge_stick = (g, o) => {
      const red = (o && o.color) || "#c8322a";
      gp(g, "M-1.3,-4.6 L1.3,-4.6 L1.3,5.4 C1.3,6.2 -1.3,6.2 -1.3,5.4 Z", red, 0.55);
      el("path", { d: "M-1.3,-3.2 L1.3,-3.2", stroke: shadeOf(red, 0.6), "stroke-width": 0.5 }, g);
      if (!(o && o.wire === false)) for (const [col, dx] of [["#2b2f33", -0.4], ["#f2d24a", 0.4]]) el("path", { d: `M${dx},-4.6 C${dx},-8 ${dx - 3},-8.6 ${dx - 4.2},-11.6`, fill: "none", stroke: col, "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    };
    // ---- 8. tablet { cracked: true } — a crack across the top corner of the glass, a small impact star; the screen still glows.
    {
      const t0 = PROPS.tablet;
      PROPS.tablet = (g, o) => {
        t0(g, o);
        if (!(o && o.cracked)) return;
        const d = "M11,-14.4 L8.8,-15.4 L6.2,-17.8 M8.8,-15.4 L9.4,-17.8 M8.8,-15.4 L7.2,-14.2 L5.4,-14.6 M8.8,-15.4 L11,-16.6 M7.2,-14.2 L7.6,-12.4";
        el("path", { d, fill: "none", stroke: "#1d2a33", "stroke-width": 0.55, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        el("path", { d, fill: "none", stroke: "#f4fbff", "stroke-width": 0.22, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.9 }, g);
        el("circle", { cx: 8.8, cy: -15.4, r: 0.55, fill: "#f4fbff", opacity: 0.85 }, g);
      };
    }
    // ---- 4. fire_extinguisher { hang: true } — carried hanging by its carry handle (screen-up, swinging a little with the walk):
    // the black head with lever + handle at the fist, a small gauge, the red cylinder below, the black hose curling down its side.
    // (Without `hang` the old drawing along the forearm is unchanged — the club swing.) `color` (#c8102e).
    {
      const fe0 = PROPS.fire_extinguisher;
      PROPS.fire_extinguisher = (g, o) => {
        if (!(o && o.hang)) return fe0(g, o);
        const c = o.color || "#c8102e";
        const G = el("g", {}, g);
        gp(G, "M-3.2,0.6 L3.6,0.6 L3.2,-1.4 L-2.6,-1.4 Z", "#2b2f33", 0.6); // handle + lever
        gp(G, "M-1.6,0.6 L1.6,0.6 L1.8,3.6 L-1.8,3.6 Z", "#3b3f44", 0.6); // the valve head
        el("circle", { cx: 2.9, cy: 2.4, r: 1.2, fill: "#f4f4f0", stroke: INK, "stroke-width": 0.45 }, G); // gauge
        el("path", { d: "M2.9,2.4 L3.5,1.8", stroke: "#c8102e", "stroke-width": 0.35 }, G);
        gp(G, "M-3.6,5.2 C-3.6,3.6 3.6,3.6 3.6,5.2 L3.6,18.6 C3.6,19.6 -3.6,19.6 -3.6,18.6 Z", c, 0.9); // cylinder
        el("path", { d: "M-2.4,6 L-2.4,17.6", stroke: shadeOf(c, 1.45), "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.7 }, G);
        el("path", { d: "M-3.6,9.6 L3.6,9.6 L3.6,12.6 L-3.6,12.6 Z", fill: o.band || "#f4f4f0", stroke: "none", opacity: o.band ? 1 : 0.85 }, G); // label band (`band` = its colour)
        el("path", { d: "M-1.4,2.2 C-5.6,3 -6,8 -5,12.4 C-4.6,14.2 -4,15 -3.7,15.2", fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, G); // hose
        g.__place = (J, st, pr) => {
          const cur = pr || o, h = J.hand[cur.hand ?? 1];
          const sw = st && st.sec && cur.swing !== false ? Math.max(-14, Math.min(14, J.view === "side" ? 0.6 * ((st.sec.s || 0) + 1.3 * (st.sec.b || 0)) : 0.4 * (st.sec.w || 0))) : 0;
          g.setAttribute("transform", `translate(${P(h)}) rotate(${n2((cur.rot || 0) + sw)}) scale(${n2(cur.scale || 1)})`);
          return true;
        };
      };
    }
    // ---- fire_extinguisher `band` (H2-E018 v11, 2026-11-21): a solid colour band round the cylinder — blue (#2f6fd0) = dry powder,
    // black (#17191b) = CO2 (the story's job reflex reads it). Hanging: the label band takes the colour; club (along the forearm): a band
    // across the cylinder near the head. Without `band` = as before.
    {
      const fe1 = PROPS.fire_extinguisher;
      PROPS.fire_extinguisher = (g, o) => {
        fe1(g, o);
        if (!o || !o.band || o.hang) return;
        el("path", { d: "M7.4,-3.4 L10.6,-3.4 L10.6,3.4 L7.4,3.4 Z", fill: o.band, stroke: INK, "stroke-width": 0.5 }, g);
      };
    }
    // ---- 9. the Labrador's jaw (closed = the approved head) + the big-dog bark cycle `woof`, free prop dog_bed
    {
      const L0 = SPECIES.labrador;
      if (L0 && L0.head2) {
        const h0 = L0.head2;
        L0.head2 = (F, h, col, eye) => {
          h0(F, h, col, eye);
          // drawn under the head: the mouth inside, then the lower jaw (closed it lies inside the muzzle outline)
          const mouthIn = el("path", { d: "M3.2,1.3 L9.8,1.5 L8.6,6 L4.4,4.4 Z", fill: "#6e2a2e", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, null);
          const tongue = el("path", { d: "M5.2,3.6 C6.6,3.2 8,3.6 8.4,4.6 C7,5 5.8,4.6 5.2,3.6 Z", fill: "#d0606a", stroke: "none" }, null);
          const jaw = el("g", {}, null);
          el("path", { d: "M3.4,1.5 L9.5,1.25 C10,1.5 9.8,1.75 9.3,1.8 L4,2.45 C3.4,2.4 3.2,1.9 3.4,1.5 Z", fill: col, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, jaw);
          const mg = el("g", { opacity: 0 }, null); mg.appendChild(mouthIn); mg.appendChild(tongue);
          h.insertBefore(jaw, h.firstChild); h.insertBefore(mg, jaw);
          // open: a full lower jaw (thicker than the closed sliver, which must stay inside the approved muzzle) swings down
          const thick = el("path", { d: "M3.4,1.5 L9.5,1.25 C10.2,1.6 10,2.6 9.2,2.9 L4.2,3.6 C3.2,3.5 2.9,2.2 3.4,1.5 Z", fill: col, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round", opacity: 0 }, jaw);
          F.jaw = { setAttribute: (k, v) => { jaw.setAttribute(k, v); const a = parseFloat(String(v).replace(/^rotate\(/, "")) || 0; thick.setAttribute("opacity", a > 4 ? 1 : 0); } };
          F.mouthIn = mg; F.jawMax = 32; F.jawPv = "3.2 1.3";
        };
      }
      // woof: the big dog's bark — the head thrust forward and down with each bark, the jaw wide, the front legs braced, a jolt
      ANIMAL_CYCLE.woof = (ph) => {
        const p = APOSE.alert(), u = ((ph % 1) + 1) % 1, k = u < 0.32 ? Math.sin((u / 0.32) * Math.PI) : 0;
        p.legs = [{ a: 16, k: 0 }, { a: 10, k: 0 }, { a: -12, k: 8 }, { a: -16, k: 10 }]; // forelegs braced forward, hind set back
        p.beak = 0.04 + 0.96 * k; p.neck = 44 - 26 * k; p.tilt = 1.5 + 3.5 * k; p.bob = 0.8 * k; p.tail = 0.5;
        return p;
      };
      APOSE.woof = () => ANIMAL_CYCLE.woof(0.16);
      // paws_up: reared up on the hind legs, the forepaws up on a rail / the bow / a sill, head high (a dog looking over the bow of
      // a boat: ride seat "bow" + step pose paws_up — the hull hides the hind legs, the head and forepaws show over the gunwale)
      APOSE.paws_up = () => ({ legs: [{ a: 98, k: 30 }, { a: 86, k: 26 }, { a: 30, k: -24 }, { a: 24, k: -20 }], neck: 40, tilt: -34, tail: 0.5 });
      // dog_bed { color? (#5a6e7a), cushion? (#c9c1ae), part?: "back" | "front" } — an oval padded dog bed with a raised rim, a free
      // `prop` (origin = the floor under its middle, ≈ 46 units wide). A dog lying in it: actor `lie` at the bed's x, y − 2 × s.
      // part "back" = the base, the cushion and the back rim (draw it behind the dog); "front" = only the low front rim (a second
      // prop object with `layer: "actors"` / `front: true`, so the rim hides the dog's legs).
      PROPS.dog_bed = (g, o) => {
        const c = (o && o.color) || "#5a6e7a", cu = (o && o.cushion) || "#c9c1ae", part = o && o.part;
        if (part !== "front") {
          el("ellipse", { cx: 0, cy: 0.6, rx: 24, ry: 5.4, fill: "#000", opacity: 0.18 }, g);
          gp(g, "M-23,-2 C-23,-11 23,-11 23,-2 C23,2.6 -23,2.6 -23,-2 Z", c, 1.1); // the back rim + base
          gp(g, "M-18.6,-2.4 C-18.6,-7.4 18.6,-7.4 18.6,-2.4 C18.6,0.6 -18.6,0.6 -18.6,-2.4 Z", cu, 0.8); // the cushion
          el("path", { d: "M-12,-3.4 C-6,-4.6 6,-4.6 12,-3.4", fill: "none", stroke: shadeOf(cu, 0.8), "stroke-width": 0.6 }, g);
        }
        if (part !== "back") gp(g, "M-22.6,-1.4 C-16,3.4 16,3.4 22.6,-1.4 C22.8,1.8 21,3.8 16,4.4 C6,5.4 -6,5.4 -16,4.4 C-21,3.8 -22.8,1.8 -22.6,-1.4 Z", shadeOf(c, 1.08), 1); // the low front rim
      };
    }
  }
  // ---- H2-E033 engine pass O END
  // ---- H2-E033 engine pass 2F (rig items, 2026-11-11) — guides: close-quarters.md "Hand-0 pistol aim (pass 2F)", ground-fights.md
  // "Rest shapes (pass 2F)" + "Bodies on steep stairs (pass 2F)", fights-combat.md "Reload kneeling / crouched + shotgun shells (pass 2F)".
  // Everything here is NEW names / fields (rendered pictures unchanged): pistol aims `<aim>_l`, rest poses `rest_*` + `slump_wall`,
  // cycle `reload` with `pose` / `kind: "shells"` (no field = the old cycle, byte-identical), the shell drawn in hand 0 (J.shell).
  const H2_E033F = {};
  {
    // 2. the one-hand pistol aims for a gun in hand 0 (the LEFT hand): the same pose with the arms swapped — an arm layer `arm0`
    // with `pistol_aim_l` aims the left forearm along the bore (the stage's gunfire `aim_fix` uses them for hand-0 rounds)
    for (const k of ["pistol_aim", "pistol_aim2", "pistol_aim_back", "pistol_point_blank", "pistol_click"]) {
      const f0 = POSE[k]; if (!f0 || POSE[k + "_l"]) continue;
      POSE[k + "_l"] = (arg) => {
        const p = f0(arg), c = p.cqb, o = { ...p, arms: p.arms ? [p.arms[1], p.arms[0]] : p.arms };
        delete o.gunAim1; delete o.aim1;
        if (c) o.cqb = { ...c, blade: c.blade ? [c.blade[1], c.blade[0]] : c.blade, hand: c.hand == null ? c.hand : 1 - c.hand, rev: Array.isArray(c.rev) ? [c.rev[1], c.rev[0]] : c.rev };
        return o;
      };
    }
    // 4. REST SHAPES — the lie a kill fall ends in (stage: strike / hit / down `rest: "style"`, crowd `rest: "mixed"`). v = 0..1 per body
    // (a small seeded variation). rot −90 = head BEHIND the way it faced (on the back), rot +90 = head AHEAD (face down).
    const vv = (v) => (v == null ? 0.5 : v);
    const RP = {
      // on the back, flat: one arm flung back over the head, the other along the side, the head rolled a little
      rest_back: (v) => { v = vv(v); return { lean: 2 - 4 * v, rot: -90, pivot: [0, 0], lift: -2, ht: -8 + 16 * v, legs: [{ a: 4 + 10 * v, k: 6 * v }, { a: -4, k: 2 }], arms: [{ a: 152 + 18 * v, e: 12 }, { a: 14 + 10 * v, e: 8 }] }; },
      // on the back, one knee up (the foot flat on the floor near the hip), the arm on that side out over the chest
      rest_back_knee: (v) => { v = vv(v); return { lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: 6 * v, legs: [{ a: 46 + 10 * v, k: 98 + 14 * v }, { a: -2, k: 2 }], arms: [{ a: 28 + 10 * v, e: 74 }, { a: 8, e: 6 }] }; },
      // thrown on the back: both arms flung back over the head, legs splayed
      rest_back_arms: (v) => { v = vv(v); return { lean: -4, rot: -90, pivot: [0, 0], lift: -2, ht: -12 + 8 * v, legs: [{ a: 22 + 10 * v, k: 14 }, { a: -14, k: 22 + 10 * v }], arms: [{ a: 172, e: -6 }, { a: 144 + 14 * v, e: 22 }] }; },
      // face down, head ahead: one arm reaching on ahead, the other bent at the side, a calf lifted
      rest_front_reach: (v) => { v = vv(v); return { lean: 0, rot: 90, pivot: [0, 0], lift: -2, ht: -70, legs: [{ a: 4, k: 6 + 10 * v }, { a: -6, k: 24 + 18 * v }], arms: [{ a: 172, e: 0 }, { a: 30 + 30 * v, e: 80 }] }; },
      // face down, head ahead: arms under the head, one leg bent up at the knee
      rest_front_leg: (v) => { v = vv(v); return { lean: 0, rot: 90, pivot: [0, 0], lift: -2, ht: -64, legs: [{ a: 2, k: 4 }, { a: -10, k: 62 + 16 * v }], arms: [{ a: 128 + 16 * v, e: 46 }, { a: 154, e: 14 }] }; },
      // curled: knees drawn up to the chest, arms folded in (head behind)
      rest_curl: (v) => { v = vv(v); return { lean: 10, rot: -90, pivot: [0, 0], lift: -2, ht: 12, legs: [{ a: 74 + 10 * v, k: 124 }, { a: 58 + 10 * v, k: 112 + 10 * v }], arms: [{ a: 36, e: 96 }, { a: 24, e: 110 }] }; },
      // folded over the knees: knelt, then down onto the face (rump up a little, head ahead on the floor, arms limp ahead)
      rest_knees_fold: (v) => { v = vv(v); return { lean: 84 + 4 * v, bob: 34, ht: 24, legs: [{ ik: [-8, 0], bend: "down" }, { ik: [-15, 0], bend: "down" }], arms: [{ a: 70, e: 6 }, { a: 84 - 10 * v, e: -4 }] }; },
      // 5. slumped against a wall behind (a dead / unconscious body sitting): back leaning on it, head dropped onto the chest, arms
      // dead at the sides, legs out (the back is ≈ 11 units behind the root: stage `against` puts it on the wall)
      slump_wall: (v) => { v = vv(v); return { lean: -16, bob: 42, ht: 30 + 10 * v, legs: [{ ik: [38, -1], bend: "up" }, { ik: [28 + 6 * v, -1], bend: "up" }], arms: [{ a: 6, e: 6 }, { a: -10 + 8 * v, e: 4 }] }; },
      // 3. a dead one a few treads ABOVE lunging down at the one below (stage slope_fix inserts it before a blow its head is too high
      // for): sunk low on bent knees over the step, both arms clawing down — the head ≈ 38 units lower and ≈ 10 forward of z_stand's
      z_reach_down: () => ({ lean: 36, bob: 35, ht: 18, legs: [{ ik: [15, 0], bend: "fwd" }, { ik: [-11, 0], bend: "fwd" }], arms: [{ a: 62, e: 10 }, { a: 74, e: 4 }] }),
    };
    for (const k in RP) { if (POSE[k]) throw new Error("H2 rig: pass 2F pose name taken: " + k); POSE[k] = RP[k]; }
    // the rest shapes each fall style can end in: [head behind (driven back), head ahead (driven forward)] — the stage picks by the
    // blow's direction, else the body's seed
    H2_E033F.REST = { back: [["rest_back", "rest_back_knee"], null], thrown: [["rest_back_arms", "rest_back"], null], spin: [["rest_back_arms"], ["rest_front_reach"]],
      fwd: [null, ["rest_front_reach", "rest_front_leg"]], fold: [["rest_curl"], ["rest_front_leg"]], crumple: [["rest_curl"], ["rest_knees_fold"]], knees: [null, ["rest_knees_fold", "rest_front_reach"]] };
    H2_E033F.RP = RP;

    // 6. RELOAD kneeling / crouched (cycle `reload` + `pose: "kneel" | "crouch"`) and the SHOTGUN SHELL FEED (`kind: "shells"`, `n` shells
    // thumbed into the tube one by one under the receiver, then the pump racked). No field = the old standing magazine cycle.
    const STANCE = {
      stand: { lean: 6, legs: [{ a: 10, k: 6 }, { a: -10, k: 3 }] },
      kneel: { lean: 8, bob: 22, legs: [{ ik: [16, 0], bend: "up" }, { a: -4, k: 96 }] }, // on the rear knee, the front foot planted
      crouch: { lean: 16, bob: 14, legs: [{ ik: [11, 0] }, { ik: [-8, 0] }] },
    };
    const shOf = (b) => joints({ lean: b.lean, bob: b.bob || 0, legs: b.legs }).sh, SH0 = shOf(STANCE.stand);
    const reload0 = CYCLE.reload;
    // gun-frame point (ready hold, aim `ar` deg) → figure units for a shoulder `sh`
    const gunToFig = (sh, aim, q) => { const h1 = add(sh, GUN_HOLD.ready.h), r = aim * D2R; return [h1[0] + q[0] * Math.cos(r) - q[1] * Math.sin(r), h1[1] + q[0] * Math.sin(r) + q[1] * Math.cos(r)]; };
    CYCLE.reload = (ph, c) => {
      if (!c || (c.pose == null && c.kind == null)) return reload0(ph); // the old cycle, unchanged
      const st = STANCE[c.pose] || STANCE.stand, sh = shOf(st), d = [sh[0] - SH0[0], sh[1] - SH0[1]];
      if (c.kind !== "shells") { // the magazine reload in a lower stance: the same hands, moved with the shoulder
        const o = reload0(ph), out = { ...o, lean: st.lean, bob: st.bob || 0, legs: st.legs };
        if (o.arms && o.arms[0] && o.arms[0].ik) out.arms = [{ ...o.arms[0], ik: [o.arms[0].ik[0] + d[0], o.arms[0].ik[1] + d[1]] }, o.arms[1]];
        return out;
      }
      // shells: the trigger hand holds the gun at the chest, muzzle down-forward; the support hand: belt pouch → under the receiver →
      // thumbs it in → … n times; then onto the fore-end and racks it (the pump slides back 5 units and home)
      const p = ((ph % 1) + 1) % 1, n = Math.max(1, Math.round(c.n ?? 4)), aim = 30, base = { lean: st.lean, bob: st.bob || 0, ht: 14, legs: st.legs, gunHold: "ready", aim, arms: [{ a: 20, e: 40 }, { a: 20, e: 60 }] };
      const POUCH = [8 + d[0], -44 + d[1]], PORT = [5.2, 1.6], IN = [5.2, -1.4], FORE = [15, -2];
      const fig = (q) => gunToFig(sh, aim, q);
      const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
      const offGun = (P, shell) => ({ ...base, grip2: false, shell, arms: [{ ik: P, elbow: "down" }, base.arms[1]] });
      if (p < 0.8) {
        const k = Math.min(n - 1, Math.floor((p / 0.8) * n)), u = (p / 0.8) * n - k; // one shell: 0–0.3 to the pouch, 0.3–0.62 up to the port, 0.62–0.8 in, 0.8–1 back off
        if (u < 0.3) return offGun(lerp2(k === 0 ? fig(FORE) : fig(IN), POUCH, smooth(u / 0.3)), u > 0.22);
        if (u < 0.62) return offGun(lerp2(POUCH, fig(PORT), smooth((u - 0.3) / 0.32)), true);
        if (u < 0.8) return { ...base, grip2: lerp2(PORT, IN, smooth((u - 0.62) / 0.18)), shell: u < 0.74 };
        return { ...base, grip2: IN.slice() };
      }
      if (p < 0.86) return { ...base, grip2: lerp2(IN, FORE, smooth((p - 0.8) / 0.06)) };
      const kq = Math.sin(clamp01((p - 0.86) / 0.12) * Math.PI);
      return { ...base, grip2: [FORE[0] - 5 * kq, FORE[1]], cqb: { pump: 5 * kq } };
    };
    // the shell in the support hand (J.shell, set by joints from the pose): a red shell, brass base toward the palm, drawn in the gun's
    // frame like the reload magazine (created the first time a shell shows — nothing is added to a gun that never feeds one)
    H2_E033F.shell = (g, J, h, ang) => {
      if (!J.shell) { if (g.__shell) g.__shell.setAttribute("opacity", 0); return; }
      if (!g.__shell) { g.__shell = el("g", {}, g); gp(g.__shell, "M-1.6,-0.9 L2.4,-0.9 L2.4,0.9 L-1.6,0.9 Z", "#b8322a", 0.5); gp(g.__shell, "M-2.6,-1 L-1.6,-1 L-1.6,1 L-2.6,1 Z", "#d9a63a", 0.5); }
      const r = -ang * D2R, dd = [J.hand[0][0] - h[0], J.hand[0][1] - h[1]], q = [dd[0] * Math.cos(r) - dd[1] * Math.sin(r), dd[0] * Math.sin(r) + dd[1] * Math.cos(r)];
      g.__shell.setAttribute("opacity", 1); g.__shell.setAttribute("transform", `translate(${n2(q[0] + 1.2)},${n2(q[1] - 1.2)}) rotate(-70)`);
    };
  }
  // ---- H2-E033 engine pass 2F END (rig)
  // ---- H2-E034 engine pass A (ninja items, 2026-11-12) — guide/cast-items.md "Cast items (H2-E034 ninja)". Additive: only the new
  // names / new fields draw anything new — props kunai, shuriken, baby; body shuriken_pouch, kunai_belt, parachute_pack,
  // back_dressing, forearm_wraps, baby_sling; holster `at: "thigh"` (+ `suppressor`); hair top_knot; poses hold_baby, hold_baby_front,
  // thigh_reach. (Registrations elsewhere: matrix WEAPON.kunai below; stage.js THROWABLE / R_UNITS / CARRY.baby / draw_pistol `reach`.)
  const H2_E034A = {};
  {
    const nv = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const ink = (d, fill, w, g) => el("path", { d, fill, stroke: INK, "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    const line = (g, col, w, op) => el("path", { fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(op != null ? { opacity: op } : {}) }, g);
    const lum = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return 0.5; const v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255; };
    const stripD = (a, b, w0, w1) => { const d = nv(sub(b, a)), n = [-d[1], d[0]]; w1 = w1 ?? w0; return `M${P(add(a, mul(n, w0 / 2)))} L${P(add(b, mul(n, w1 / 2)))} L${P(sub(b, mul(n, w1 / 2)))} L${P(sub(a, mul(n, w0 / 2)))} Z`; };
    // a hand's held prop of a type (hand 1 = prop, hand 0 = prop2)
    const holds = (F, type) => [!!(F && F.prop2 && F.prop2.type === type), !!(F && F.prop && F.prop.type === type)];

    // ---- 1. kunai { color? (#17181b), ring? (true), reverse?: true (icepick grip), halo? (pale rim round a dark blade; false = none),
    // grip? (#34373c cord), lying?: true (a free floor prop: flat, blade to the right), centered?: true (drawn about its middle: the
    // thrown object) } — the black double-edged throwing knife: a leaf blade (point 12.6 units from the fist = the long combat_knife,
    // so every knife pose / strike / reach number is the same), a cord-wrapped grip with three wrap lines, a ring pommel behind the
    // fist. Held like combat_knife: forward grip along the forearm, `reverse` = icepick, a CQB pose's blade angle wins (J.cqb.blade).
    const KUN = { tip: 12.6, ringY: -8.4, ringR: 1.7, mid: 1.27 };
    const kunaiDraw = (R, o) => {
      const c = o.color || CQB_K.color, gc = o.grip || "#34373c", ring = o.ring !== false;
      const blade = "M-0.95,1.5 C-1.8,2.5 -2.35,4.2 -2.25,5.5 C-2.05,7.6 -1.05,10 0,12.6 C1.05,10 2.05,7.6 2.25,5.5 C2.35,4.2 1.8,2.5 0.95,1.5 Z";
      const grip = "M-1.05,-6.7 L1.05,-6.7 L1.05,1.5 L-1.05,1.5 Z", collar = "M-1.35,0.9 L1.35,0.9 L1.35,1.9 L-1.35,1.9 Z";
      if (o.halo !== false && lum(c) < 0.35) {
        el("path", { d: `${blade} ${grip}`, fill: "none", stroke: typeof o.halo === "string" ? o.halo : "#efe9da", "stroke-width": 2.6, "stroke-linejoin": "round", opacity: 0.9 }, R);
        if (ring) el("circle", { cx: 0, cy: KUN.ringY, r: KUN.ringR, fill: "none", stroke: typeof o.halo === "string" ? o.halo : "#efe9da", "stroke-width": 2.9, opacity: 0.9 }, R);
      }
      if (ring) { el("circle", { cx: 0, cy: KUN.ringY, r: KUN.ringR, fill: "none", stroke: INK, "stroke-width": 1.3 }, R); el("path", { d: `M0,${KUN.ringY + KUN.ringR} L0,-6.7`, stroke: INK, "stroke-width": 1.1 }, R); }
      ink(grip, gc, 0.65, R);
      line(R, "#8a9097", 0.45).setAttribute("d", "M-1,-5.2 L1,-4.1 M-1,-3.1 L1,-2 M-1,-1 L1,0.1");
      ink(blade, c, 0.75, R);
      ink(collar, gc, 0.5, R);
      line(R, "#4a4f56", 0.4).setAttribute("d", "M0,2.3 L0,11.2");
      line(R, "#e3e8ec", 0.7).setAttribute("d", "M1.35,2.6 C2,4.4 1.9,6.6 1.1,8.6 L0.35,11.4");
    };
    PROPS.kunai = (g, o) => {
      o = o || {};
      const R = el("g", {}, g); kunaiDraw(R, o);
      if (o.lying) R.setAttribute("transform", `translate(0,-2.1) rotate(-90) translate(0,${-KUN.mid})`);
      else if (o.centered) R.setAttribute("transform", `translate(0,${-KUN.mid})`);
      g.__place = (J, st, pr) => { // = combat_knife's CQB placement
        const cur = pr || o, i = cur.hand ?? 1, C = J.cqb, d0 = cur.reverse ? CQB_K.rev : 0;
        const w = C && C.bw && C.blade && C.blade[i] != null && !(cur.reverse && !(C.rev && C.rev[i])) ? C.bw[i] : 0;
        if (!w && !d0) return false; // along the forearm
        const rel = lerp(d0, w ? C.blade[i] : d0, w), h = J.hand[i], e = J.elbow[i];
        const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + rel + (cur.rot || 0);
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON) H2_MATRIX.WEAPON.kunai = { fam: "knife", len: KUN.tip }; // the fight matrix: a knife

    // ---- 2. shuriken { color? (#9aa0a6 steel), points? (4 | 8), size? (1), lying?: true (flat on the floor: foreshortened) } — a flat
    // steel star, bright facets + an ink edge + a dark centre hole (reads at figure size). Held flat to the viewer just past the fist
    // ("between the fingers"); thrown with step `throw` (the ball object spins it flat); 4 points = his, 8 = the training brother's.
    const starD = (n, R, r, rot) => { let d = ""; for (let k = 0; k < 2 * n; k++) { const a = (k / (2 * n)) * 2 * Math.PI - Math.PI / 2 + (rot || 0), rr = k % 2 ? r : R; d += (k ? " L" : "M") + n2(Math.cos(a) * rr) + "," + n2(Math.sin(a) * rr); } return d + " Z"; };
    const facetD = (n, R, r, rot) => { let d = ""; for (let k = 0; k < n; k++) { const a0 = (k / n) * 2 * Math.PI - Math.PI / 2 + (rot || 0), a1 = a0 - Math.PI / n; d += `M0,0 L${n2(Math.cos(a0) * R)},${n2(Math.sin(a0) * R)} L${n2(Math.cos(a1) * r)},${n2(Math.sin(a1) * r)} Z `; } return d; };
    const shurikenDraw = (R, o) => {
      const n = +o.points === 8 ? 8 : 4, s = o.size || 1, Ro = (n === 8 ? 3.2 : 3.6) * s, ri = (n === 8 ? 1.7 : 1.05) * s, c = o.color || "#9aa0a6", rot = n === 4 ? Math.PI / 4 : 0;
      ink(starD(n, Ro, ri, rot), c, 0.6, R);
      el("path", { d: facetD(n, Ro * 0.97, ri * 0.97, rot), fill: shadeOf(c, 1.38), opacity: 0.95 }, R);
      ink(starD(n, Ro, ri, rot), "none", 0.6, R);
      el("circle", { r: 0.62 * s, fill: "#1b1c1e", stroke: INK, "stroke-width": 0.3 }, R);
    };
    PROPS.shuriken = (g, o) => {
      o = o || {};
      const R = el("g", {}, g); shurikenDraw(R, o);
      if (o.lying) R.setAttribute("transform", `translate(0,${n2(-0.6 * (o.size || 1))}) scale(1,0.36)`);
      g.__place = (J, st, pr) => {
        const cur = pr || o, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], q = add(h, mul(nv(sub(h, e)), 2.2 * (cur.size || 1)));
        g.setAttribute("transform", `translate(${P(q)}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };

    // ---- 3. body shuriken_pouch { color? (#17181b), side? "left" | "right" } — a small black pouch on the belt at the hip, a flap
    // with no buckle (a pale edge line so black on a black jacket still reads). Side view: on the hip; front: the figure's left hip =
    // screen right (face 1); back: screen left.
    BODY.shuriken_pouch = {
      over: true,
      make: (F, a, g) => { const c = a.color || "#17181b"; return { b: ink("", c, 0.7, g), f: ink("", shadeOf(c, 1.7), 0.6, g), e: line(g, "#8a9097", 0.5, 0.9) }; },
      draw: (o, J, a) => {
        const u = J.up, pp = [-u[1], u[0]], dn = mul(u, -1), v = J.view, sL = a.side === "right" ? -1 : 1;
        const M = v === "front" ? add(add(J.hip, mul(pp, 6.4 * sL)), mul(u, 3.4)) : v === "back" ? add(add(J.hip, mul(pp, -6.4 * sL)), mul(u, 3.4)) : add(add(J.hip, mul(u, 3.6)), mul(pp, 2.6));
        const Q = (x, y) => P(add(add(M, mul(pp, x)), mul(dn, y))), w = v === "side" ? 2.7 : 2.3;
        o.b.setAttribute("d", `M${Q(-w, 0)} L${Q(w, 0)} L${Q(w, 4.9)} Q${Q(w, 6.3)} ${Q(w - 1.3, 6.3)} L${Q(-w + 1.3, 6.3)} Q${Q(-w, 6.3)} ${Q(-w, 4.9)} Z`);
        o.f.setAttribute("d", `M${Q(-w - 0.25, -0.6)} L${Q(w + 0.25, -0.6)} L${Q(w + 0.25, 2.1)} Q${Q(0, 3.5)} ${Q(-w - 0.25, 2.1)} Z`);
        o.e.setAttribute("d", `M${Q(-w + 0.3, 2)} Q${Q(0, 3.1)} ${Q(w - 0.3, 2)}`);
      },
    };

    // ---- 4. body kunai_belt { color? (#34373c grips), n? (3: 1..3) } — kunai handles with their rings tucked at the small of the back
    // (like knife_sheaths): side view a fan of handles up and back behind the lower back; back view side by side over the garment;
    // front: hidden. Each kunai held in a hand takes one handle away (n = how many he still carries).
    BODY.kunai_belt = {
      behind: true,
      make: (F, a, g) => {
        const front = el("g", {}, F.g), sc = el("g", {}, g), c = a.color || "#34373c";
        const ks = [0, 1, 2].map(() => ({ h: el("path", { fill: "none", stroke: "#efe9da", "stroke-width": 3.4, "stroke-linecap": "round", opacity: 0.55 }, sc), g: ink("", c, 0.6, sc), w: line(sc, "#8a9097", 0.4), r: el("circle", { r: 1.2, fill: "none", stroke: INK, "stroke-width": 1.05 }, sc) }));
        return { g, front, sc, ks };
      },
      draw: (o, J, a, st, F) => {
        const v = J.view, host = v === "front" ? o.g : o.front; if (o.sc.parentNode !== host) host.appendChild(o.sc); // over the garment (side + back)
        const held = holds(F, "kunai").filter(Boolean).length, n = Math.max(0, Math.min(3, (a.n ?? 3)) - held);
        const u = J.up, pp = [-u[1], u[0]], B = v === "back" ? lerpP(J.sh, J.hip, 0.86) : add(lerpP(J.sh, J.hip, 0.86), mul(pp, -3.9));
        const at = (x, y) => add(add(B, mul(pp, x)), mul(u, y));
        o.ks.forEach((K, k) => {
          const off = v === "front" || k >= n;
          if (off) { K.h.setAttribute("d", ""); K.g.setAttribute("d", ""); K.w.setAttribute("d", ""); K.r.setAttribute("r", 0); return; }
          const j = k - (n - 1) / 2; // −1 … 1
          const base = v === "back" ? at(j * 2.1, 0) : at(-0.5 * j, -0.8 * j), dir = v === "back" ? nv(add(mul(pp, j * 0.3), u)) : nv(add(mul(pp, -0.55 + 0.2 * j), mul(u, 0.83)));
          const tip = add(base, mul(dir, 5.6)), rc = add(tip, mul(dir, 1.25));
          K.h.setAttribute("d", `M${P(base)} L${P(tip)}`);
          K.g.setAttribute("d", stripD(base, tip, 1.9, 1.7));
          const nn = [-dir[1], dir[0]], m1 = lerpP(base, tip, 0.35), m2 = lerpP(base, tip, 0.68);
          K.w.setAttribute("d", `M${P(add(m1, mul(nn, -0.9)))} L${P(add(add(m1, mul(nn, 0.9)), mul(dir, 0.7)))} M${P(add(m2, mul(nn, -0.9)))} L${P(add(add(m2, mul(nn, 0.9)), mul(dir, 0.7)))}`);
          K.r.setAttribute("cx", n2(rc[0])); K.r.setAttribute("cy", n2(rc[1])); K.r.setAttribute("r", 1.2);
        });
      },
    };

    // ---- 5. holster `at: "thigh"` (+ `suppressor: true`, `side`, `color`) — a drop-leg holster strapped to the right thigh: it follows
    // that thigh (side view leg 1 = the figure's right; front leg 0; back leg 1), pistol grip up out of its top, two thigh straps and
    // a drop strap from the belt; `suppressor` = the long can showing below the holster. Grip and can gone while a hand holds a
    // pistol. Without `at` the old hip holster (same code path).
    const thighGeo = (J, a) => {
      const v = J.view, lft = a && a.side === "left", li = v === "front" ? (lft ? 1 : 0) : v === "back" ? (lft ? 0 : 1) : 1;
      const u = J.up, pp = [-u[1], u[0]], out = v === "front" ? mul(pp, lft ? 1 : -1) : v === "back" ? mul(pp, lft ? -1 : 1) : mul(pp, 0.35);
      const hp = J.hip, kn = J.knee[li], d = nv(sub(kn, hp)), n = [-d[1], d[0]], len = Math.hypot(kn[0] - hp[0], kn[1] - hp[1]);
      const ax = (t, o) => add(add(hp, mul(d, len * t)), mul(out, o));
      const A = ax(0.1, 1.5), B = ax(0.58, 1.5), back = v === "side" ? mul(pp, -1) : out;
      const Q = (b, x, y) => add(add(b, mul(n, x)), mul(d, y));
      const pouch = `M${P(Q(A, -2.2, 0))} L${P(Q(A, 2.2, 0))} L${P(Q(B, 1.7, -1))} Q${P(Q(B, 1.7, 0.6))} ${P(Q(B, 0, 0.6))} Q${P(Q(B, -1.7, 0.6))} ${P(Q(B, -1.7, -1))} Z`;
      const gt = add(add(A, mul(d, -4.4)), mul(back, 1.5)), gn = nv(sub(gt, A)), gq = [-gn[1], gn[0]];
      const grip = `M${P(add(A, mul(gq, -1.3)))} L${P(add(A, mul(gq, 1.3)))} L${P(add(gt, mul(gq, 1.05)))} L${P(add(gt, mul(gq, -1.25)))} Z`;
      const can = `M${P(Q(B, -0.85, 0.2))} L${P(Q(B, 0.85, 0.2))} L${P(Q(B, 0.85, 5.6))} Q${P(Q(B, 0, 6.3))} ${P(Q(B, -0.85, 5.6))} Z`;
      const straps = [0.28, 0.5].map((t) => { const c0 = ax(t, -2.1), c1 = ax(t, 3.4); return `M${P(c0)} L${P(c1)}`; }).join(" ");
      const drop = `M${P(add(hp, mul(out, 2.4)))} L${P(Q(A, 0, -0.4))}`;
      return { pouch, grip, can, straps, drop, hand: lerpP(A, gt, 0.55), clip: `M${P(Q(A, -2.5, -0.7))} L${P(Q(A, 2.5, -0.7))} L${P(Q(A, 2.5, 0.9))} L${P(Q(A, -2.5, 0.9))} Z` };
    };
    H2_E034A.thighGeo = thighGeo;
    {
      const h0 = BODY.holster;
      const mk = (F, a, g) => { const c = a.color || CQB_K.color; return { drop: line(g, INK, 1.2), st: thick(g, "#2e3136", 2.1, 1.1), can: ink("", "#141516", 0.6, g), grip: ink("", "#2c2e30", 0.6, g), pouch: ink("", c, 0.7, g), clip: ink("", shadeOf(c, 1.6), 0.5, g), hl: line(g, "#6b7077", 0.45, 0.9) }; };
      const dr = (o, J, a, st, F) => {
        const G = thighGeo(J, a), held = !!(F && ((F.prop && F.prop.type === "pistol") || (F.prop2 && F.prop2.type === "pistol")));
        o.drop.setAttribute("d", G.drop); setD(o.st, G.straps); o.pouch.setAttribute("d", G.pouch); o.clip.setAttribute("d", G.clip);
        o.grip.setAttribute("d", held ? "" : G.grip); o.can.setAttribute("d", held || !a.suppressor ? "" : G.can);
        o.hl.setAttribute("d", "");
      };
      BODY.holster = { ...h0, make: (F, a, g) => (a.at === "thigh" ? mk(F, a, g) : h0.make(F, a, g)), draw: (o, J, a, st, F) => (a.at === "thigh" ? dr(o, J, a, st, F) : h0.draw(o, J, a, st, F)) };
    }
    // pose thigh_reach — the rear hand down at a thigh-holster grip (step draw_pistol / holster_pistol `reach: "thigh_reach"`)
    POSE.thigh_reach = () => { const p = { lean: 6, bob: 4, ht: 6, legs: [{ a: 6, k: 2 }, { a: -5, k: 3 }] }, G = thighGeo(joints(p), {}); return { ...p, arms: [{ a: 20, e: 40 }, { ik: G.hand, elbow: "back" }] }; };

    // ---- 6. body parachute_pack { color? (#17181b), strap? (#3a3d42) } — a flat black parachute container on the back (side: a slab
    // behind the back; back: the whole container with its flap seam), two shoulder straps + a chest strap in grey so they read over a
    // black jacket (front: both straps + the chest strap; side: the near strap over the shoulder down to the hip).
    BODY.parachute_pack = {
      make: (F, a, g) => { const c = a.color || "#17181b", sc = a.strap || "#3a3d42"; return { box: ink("", c, 1.1, g), seam: line(g, "#5a5f66", 0.55), st: thick(g, sc, 2.6, 1.3) }; },
      draw: (o, J, a, st) => {
        const u = J.up, pp = [-u[1], u[0]], v = J.view, Q = (b, x, y) => add(add(b, mul(pp, x)), mul(u, y));
        const bob = (st && st.sec && st.sec.bob) || 0, top = add(J.sh, mul(u, 2 - bob)), bot = add(J.hip, mul(u, 2.4 - bob)), chest = lerpP(J.sh, J.hip, 0.24);
        const rq = (b0, b1, x0, x1, r) => `M${P(Q(b0, x0 + r, 0))} L${P(Q(b0, x1 - r, 0))} Q${P(Q(b0, x1, 0))} ${P(Q(b0, x1, -r))} L${P(Q(b1, x1, r))} Q${P(Q(b1, x1, 0))} ${P(Q(b1, x1 - r, 0))} L${P(Q(b1, x0 + r, 0))} Q${P(Q(b1, x0, 0))} ${P(Q(b1, x0, r))} L${P(Q(b0, x0, -r))} Q${P(Q(b0, x0, 0))} ${P(Q(b0, x0 + r, 0))} Z`;
        if (v === "front") {
          o.box.setAttribute("d", "");
          o.seam.setAttribute("d", "");
          setD(o.st, `M${P(Q(J.sh, -3.6, 0.6))} L${P(Q(J.hip, -4.2, 1.5))} M${P(Q(J.sh, 3.6, 0.6))} L${P(Q(J.hip, 4.2, 1.5))} M${P(Q(chest, -3.7, 0))} L${P(Q(chest, 3.7, 0))}`);
          return;
        }
        if (v === "back") {
          o.box.setAttribute("d", rq(top, bot, -7.6, 7.6, 2.2));
          o.seam.setAttribute("d", `M${P(Q(top, -6.4, -4.2))} L${P(Q(top, 6.4, -4.2))} M${P(Q(lerpP(top, bot, 0.62), -4.6, 0))} L${P(Q(lerpP(top, bot, 0.62), 4.6, 0))}`);
          setD(o.st, `M${P(Q(J.sh, -3.8, 1.2))} L${P(Q(top, -3.8, -1.2))} M${P(Q(J.sh, 3.8, 1.2))} L${P(Q(top, 3.8, -1.2))}`);
          return;
        }
        o.box.setAttribute("d", rq(top, bot, -10.2, -4.1, 1.6)); // B1 fix: behind the back (it covered half the torso: a white shirt read black)
        o.seam.setAttribute("d", `M${P(Q(top, -9.4, -4))} L${P(Q(top, -4.9, -4))}`);
        setD(o.st, `M${P(Q(top, -1.6, -0.4))} Q${P(Q(J.sh, 0.4, 2.6))} ${P(Q(J.sh, 2.6, -1.2))} L${P(Q(chest, 2.8, 0))} L${P(Q(J.hip, 2.2, 2.4))}`);
      },
    };

    // ---- 7. body back_dressing { color? (#f4f2ea), stain?: true | "#b0302a" (a small red seep, mild), torn?: true (the strip half
    // lifted) } — the stitched cut across his back: a long white gauze strip taped diagonally across the upper back (back view; side
    // view: the strip on the back of the torso; front: two tape ends over the left shoulder). For a bare stick body: hidden whenever
    // another body item covers the torso (a jacket, a shirt, a gi, overalls …).
    const NO_DRESS = new Set(["overalls", "dress", "robe", "boxing_robe", "ghillie_suit", "lifejacket", "apron", "ghillie_cape"]);
    BODY.back_dressing = {
      make: (F, a, g) => { const c = a.color || "#f4f2ea"; return { s: ink("", c, 0.7, g), fl: ink("", shadeOf(c, 0.93), 0.6, g), tp: el("path", { fill: "#d8d2c0", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g), sn: el("path", { fill: typeof a.stain === "string" ? a.stain : "#b0302a", opacity: 0.9 }, g), ln: line(g, shadeOf(c, 0.78), 0.4) }; },
      draw: (o, J, a, st, F) => {
        const clr = () => [o.s, o.fl, o.tp, o.sn, o.ln].forEach((p) => p.setAttribute("d", ""));
        if (F && F.acc && F.acc.some((x) => x.a !== a && x.o && (x.o.torso || NO_DRESS.has(x.a.type)))) return clr();
        const u = J.up, pp = [-u[1], u[0]], v = J.view, Q = (b, x, y) => add(add(b, mul(pp, x)), mul(u, y)), sp = (t) => lerpP(J.sh, J.hip, t);
        if (v === "front") { // two tape ends over the figure's left shoulder (screen right)
          clr();
          o.tp.setAttribute("d", `${stripD(Q(J.sh, 3.2, 1.2), Q(J.sh, 3.6, -2.6), 1.5)} ${stripD(Q(J.sh, 5.4, 0.6), Q(J.sh, 5.6, -2.4), 1.5)}`);
          return;
        }
        let A, B, w;
        if (v === "back") { A = Q(sp(0.02), -6.2, 0); B = Q(sp(0.7), 5.6, 0); w = 3.4; }
        else { A = Q(sp(0.04), -1.3, 0); B = Q(sp(0.58), -1.1, 0); w = 2.6; }
        const torn = !!a.torn, M = torn ? lerpP(A, B, 0.56) : B, d = nv(sub(B, A)), n = [-d[1], d[0]];
        o.s.setAttribute("d", stripD(A, M, w));
        if (torn) { // the lower half peeled up off the skin: turned out about the tear line, a little lighter
          const rot = v === "back" ? -32 : 26, r = rot * D2R, L1 = Math.hypot(B[0] - M[0], B[1] - M[1]) * 0.92, dd = [d[0] * Math.cos(r) - d[1] * Math.sin(r), d[0] * Math.sin(r) + d[1] * Math.cos(r)];
          o.fl.setAttribute("d", stripD(M, add(M, mul(dd, L1)), w, w * 0.92));
        } else o.fl.setAttribute("d", "");
        const tape = (c) => stripD(add(c, mul(d, -0.55)), add(c, mul(d, 0.55)), w + 1.6);
        o.tp.setAttribute("d", `${tape(add(A, mul(d, 0.6)))} ${torn ? "" : tape(add(B, mul(d, -0.6)))}`);
        o.ln.setAttribute("d", `M${P(add(lerpP(A, B, 0.2), mul(n, -w * 0.3)))} L${P(add(lerpP(A, B, torn ? 0.5 : 0.82), mul(n, -w * 0.3)))}`);
        if (a.stain) { const c = lerpP(A, B, 0.38), r1 = w * 0.32, r2 = w * 0.24; o.sn.setAttribute("d", `M${P(add(c, mul(d, -r1)))} Q${P(add(add(c, mul(d, -r1 * 0.2)), mul(n, r2 * 1.3)))} ${P(add(c, mul(d, r1)))} Q${P(add(add(c, mul(d, r1 * 0.3)), mul(n, -r2 * 1.2)))} ${P(add(c, mul(d, -r1)))} Z`); }
        else o.sn.setAttribute("d", "");
      },
    };

    // ---- 9. body forearm_wraps { color? (#8e949a steel grey), hand? 0 | 1 (default both) } — cloth bands wound from the wrist to just
    // below the elbow with four diagonal wrap lines (forearm_guards = solid foam pads; hand_wrap = the hand only). List after the jacket.
    BODY.forearm_wraps = {
      over: true,
      make: (F, a, g) => { const c = a.color || "#8e949a"; return { p: [0, 1].map(() => thick(g, c, 5.2, 3.5)), w: [0, 1].map(() => line(g, shadeOf(c, 0.6), 0.6)), e: [0, 1].map(() => line(g, shadeOf(c, 1.3), 0.5, 0.9)) }; },
      draw: (o, J, a) => [0, 1].forEach((i) => {
        if (a.hand != null && a.hand !== "both" && +a.hand !== i) { setD(o.p[i], ""); o.w[i].setAttribute("d", ""); o.e[i].setAttribute("d", ""); return; }
        const e = J.elbow[i], h = J.hand[i], A = lerpP(e, h, 0.2), B = lerpP(e, h, 0.9), d = nv(sub(B, A)), n = [-d[1], d[0]];
        setD(o.p[i], `M${P(A)} L${P(B)}`);
        let s = ""; for (let k = 1; k <= 4; k++) { const c = lerpP(A, B, k / 5); s += `M${P(add(add(c, mul(n, -1.6)), mul(d, -1)))} L${P(add(add(c, mul(n, 1.6)), mul(d, 1)))} `; }
        o.w[i].setAttribute("d", s.trim());
        o.e[i].setAttribute("d", `M${P(add(B, mul(n, -1.65)))} L${P(add(B, mul(n, 1.65)))}`);
      }),
    };

    // ---- 8. hair top_knot (men) — short-cropped cap (like crop / messy_short, a smooth edge) + a small tight knot high at the back of
    // the crown with a tie line (bun = the bigger women's knot). Not in any women's list.
    HAIR.top_knot = {
      side: "M-10.3,-0.6 C-11.2,-9.6 -5.2,-13 0.4,-12.7 C5.8,-12.7 10.7,-9.2 10.2,-3.4 C7.2,-6.2 3.2,-7.1 -0.6,-6.8 C-4.8,-6.4 -8.3,-4.3 -10.3,-0.6 Z M-7.7,-14.3 a2.5,2.2 0 1,1 5,0 a2.5,2.2 0 1,1 -5,0 Z",
      front: "M-10.3,-1.2 C-11.1,-10 -5.2,-12.9 0,-12.9 C5.2,-12.9 11.1,-10 10.3,-1.2 C8.4,-5.6 4.6,-7 0,-7 C-4.6,-7 -8.4,-5.6 -10.3,-1.2 Z M-2.4,-14.9 a2.4,2.1 0 1,1 4.8,0 a2.4,2.1 0 1,1 -4.8,0 Z",
      back: "M-10.6,1.6 C-11.6,-9.4 -5,-12.9 0,-12.9 C5,-12.9 11.6,-9.4 10.6,1.6 C9.4,5.6 5.4,8.2 0,8.5 C-5.4,8.2 -9.4,5.6 -10.6,1.6 Z M-2.4,-14.4 a2.4,2.1 0 1,1 4.8,0 a2.4,2.1 0 1,1 -4.8,0 Z",
      gloss: { side: "M-7.1,-12.6 L-3.7,-13", front: "M-2.1,-13.1 L2.1,-13.1", back: "M-2.1,-12.7 L2.1,-12.7" }, // the tie
    };

    // ---- 10. body baby_sling { color? (#f4f2ea), baby?: true (default) | false (the empty sling) } — a white cloth sling across the
    // body from the far shoulder to the near hip, a small swaddled baby in it at chest height (round white head, dot eyes, no hair,
    // peeking above the sling's edge). Back view: the strap only.
    // ---- 11. prop baby { color? (#f4f2ea) } — the swaddled baby held in both arms at the chest (cradled): the bundle lies across the
    // forearms, the head at the front end. Upright; pose hold_baby / hold_baby_front, or cast `carry` (stage CARRY.baby: both hands).
    const babyHead = (G, c, r) => { const H = { g: el("g", {}, G) }; H.c = el("circle", { r, fill: "#ffffff", stroke: INK, "stroke-width": 0.9 }, H.g); H.e = [0, 1].map(() => el("circle", { r: r * 0.13, fill: INK }, H.g)); H.hood = ink("", c, 0.8, H.g); return H; };
    const placeHead = (H, c, r, eyes) => { H.c.setAttribute("cx", n2(c[0])); H.c.setAttribute("cy", n2(c[1])); H.e.forEach((e, k) => { const q = eyes[k]; if (!q) { e.setAttribute("r", 0); return; } e.setAttribute("r", n2(r * 0.13)); e.setAttribute("cx", n2(c[0] + q[0] * r)); e.setAttribute("cy", n2(c[1] + q[1] * r)); }); };
    BODY.baby_sling = {
      make: (F, a, g) => { const c = a.color || "#f4f2ea"; return { band: ink("", c, 0.85, g), head: babyHead(g, c, 3.3), pouch: ink("", c, 0.9, g), fold: line(g, shadeOf(c, 0.75), 0.5) }; },
      draw: (o, J, a) => {
        const u = J.up, pp = [-u[1], u[0]], v = J.view, Q = (b, x, y) => add(add(b, mul(pp, x)), mul(u, y)), sp = (t) => lerpP(J.sh, J.hip, t), baby = a.baby !== false;
        const hideHead = () => { o.head.g.setAttribute("opacity", 0); };
        if (v === "back") { o.band.setAttribute("d", stripD(Q(J.sh, -4.2, 1), Q(J.hip, 5.2, 1.4), 3.2)); o.pouch.setAttribute("d", ""); o.fold.setAttribute("d", ""); hideHead(); o.head.hood.setAttribute("d", ""); return; }
        if (v === "front") {
          o.band.setAttribute("d", stripD(Q(J.sh, 4.4, 1), Q(J.hip, -5.4, 1.6), 3.2));
          const t0 = sp(0.2), b0 = sp(0.6), wx = baby ? 6.4 : 5;
          if (baby) { o.head.g.setAttribute("opacity", 1); placeHead(o.head, Q(t0, 0.4, 1.6), 3.3, [[-0.36, -0.05], [0.36, -0.05]]); } else hideHead();
          o.head.hood.setAttribute("d", "");
          o.pouch.setAttribute("d", `M${P(Q(t0, -wx, 0))} Q${P(Q(t0, 0, baby ? -1.4 : -0.6))} ${P(Q(t0, wx, 0))} Q${P(Q(sp(0.42), wx + (baby ? 1.2 : 0.2), 0))} ${P(Q(b0, wx * 0.6, 0))} Q${P(Q(b0, 0, -1.6))} ${P(Q(b0, -wx * 0.6, 0))} Q${P(Q(sp(0.42), -wx - (baby ? 1.2 : 0.2), 0))} ${P(Q(t0, -wx, 0))} Z`);
          o.fold.setAttribute("d", `M${P(Q(sp(0.33), -wx * 0.7, 0))} Q${P(Q(sp(0.4), 0, 0))} ${P(Q(sp(0.47), wx * 0.75, 0))}`);
          return;
        }
        // side: the band over the shoulder (back strap + front), the pouch bulging forward at the chest, the head peeking over its edge
        o.band.setAttribute("d", `${stripD(Q(J.sh, -1.6, 1.4), Q(J.hip, -2.6, 2.2), 2.6)} ${stripD(Q(J.sh, 0.4, 1.6), Q(sp(0.3), 2.6, 0), 2.6)}`);
        const t0 = sp(0.2), b0 = sp(0.62), ox = baby ? 9.2 : 4.6;
        if (baby) { o.head.g.setAttribute("opacity", 1); placeHead(o.head, Q(sp(0.17), 5.2, 1.4), 3.3, [[0.42, -0.08], [0.82, -0.08]]); } else hideHead();
        o.head.hood.setAttribute("d", "");
        o.pouch.setAttribute("d", `M${P(Q(t0, 0.6, 0))} L${P(Q(t0, ox - 1.2, 0.4))} Q${P(Q(sp(0.34), ox + 1, 0))} ${P(Q(sp(0.5), ox - 0.6, 0))} Q${P(Q(b0, ox * 0.5, -0.6))} ${P(Q(b0, 0.6, 0))} Z`);
        o.fold.setAttribute("d", `M${P(Q(sp(0.3), 1.6, 0))} Q${P(Q(sp(0.38), ox * 0.55, 0))} ${P(Q(sp(0.46), ox - 1.2, 0))}`);
      },
    };
    PROPS.baby = (g, o) => {
      o = o || {};
      const c = o.color || "#f4f2ea", R = el("g", {}, g);
      ink("M-14.4,-3.4 C-14.4,-7.2 -8,-8.4 -1.4,-8 C1.8,-7.8 3.6,-6.2 3.4,-3.8 C3.2,-0.6 0.6,1 -4.6,1 C-10,1 -14.4,0.4 -14.4,-3.4 Z", c, 0.95, R); // the swaddle
      line(R, shadeOf(c, 0.75), 0.5).setAttribute("d", "M-11.4,-6.8 C-9.4,-4.6 -8.6,-2.4 -8.8,0.4 M-6.2,-7.6 C-4.6,-5.4 -4,-2.8 -4.4,0.6");
      const H = babyHead(R, c, 3.4); placeHead(H, [2.6, -7.2], 3.4, [[0.3, -0.08], [0.7, -0.08]]);
      H.hood.setAttribute("d", "M-0.8,-10.6 C1.4,-11.6 4.6,-11.4 6.2,-9.6 L5.2,-9 C3.6,-10.2 1.4,-10.4 -0.2,-9.6 Z M-0.4,-3.6 C1.6,-3.2 4.2,-3.4 6,-4.6 L6.6,-3.4 C4.4,-2 1.6,-1.8 -0.8,-2.4 Z");
      if (o.centered) R.setAttribute("transform", "translate(5.5,3.5)");
    };
    PROP_UPRIGHT.add("baby");
    // poses: the baby cradled at the chest (side view: both forearms under the bundle; front view: across the chest)
    POSE.hold_baby = () => ({ lean: -3, ht: 10, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [3, -56], elbow: "down" }, { ik: [12, -58], elbow: "down" }] });
    POSE.hold_baby_front = () => ({ view: "front", ht: 8, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [-8, -53] }, { ik: [7, -55] }] });
  }
  // ---- H2-E034 engine pass A END
  // ---- H2-E034 engine pass B1 (rig: poses, cycles, props for the ninja stage items, 2026-11-12) — guides: set-pieces.md "H2-E034
  // engine pass B1", everyday-acting.md (quail / edge_walk). Additive: new names only. Poses quail, quail_front, quail_back, step_over_a,
  // step_over_b, hook_slide, hang_line, chute_hang, chute_flare, skydive, exit_dive, z_fall; cycles edge_walk, hand_over_hand,
  // haul_line; props slide_hook, stethoscope. (Stage side: stage.js block "H2-E034 engine pass B1".)
  {
    const nb = (k) => { if (POSE[k] || CYCLE[k]) throw new Error("H2 rig: E034 B1 name taken: " + k); };
    const ADD = {
      // QUAIL — a tight still ball on the floor (Day 19 / 47): squatting deep, chest on the thighs, head tucked down over the knees, arms
      // wrapped round the shins. Side / front / back view. Hold it still (`idle: false` keeps even the breathing out).
      quail: () => ({ lean: 41, bob: 38, hipX: -4, ht: 46, legs: [{ ik: [6, 0], bend: "up" }, { ik: [2.5, 0], bend: "up" }], arms: [{ ik: [13.5, -9], elbow: "down" }, { ik: [16, -11], elbow: "down" }] }), // upright crouched ball: feet flat, knees to the chest, head on the knees
      quail_front: () => ({ view: "front", bob: 45, ht: 0, legs: [{ a: 174, k: 177 }, { a: 174, k: 177 }], arms: [{ ik: [2.6, -12.5] }, { ik: [-2.6, -13.5] }] }),
      quail_back: () => ({ view: "back", bob: 45, legs: [{ a: 174, k: 177 }, { a: 174, k: 177 }], arms: [{ ik: [-6.5, -16] }, { ik: [6.5, -16] }] }),
      // stepping over a thread at ankle height: a = the lead knee lifted high over it, standing on the trail leg, arms a little out;
      // b = straddling it, the lead foot down beyond, the trail knee lifted to follow (step `step_over` keys both for you)
      step_over_a: () => ({ lean: 4, bob: 1, ht: 8, legs: [{ a: 62, k: 92 }, { a: -3, k: 2 }], arms: [{ a: 34, e: 20 }, { a: -16, e: 18 }] }),
      step_over_b: () => ({ lean: 6, bob: 4, ht: 10, legs: [{ a: 16, k: 4 }, { a: 38, k: 104 }], arms: [{ a: 28, e: 22 }, { a: -10, e: 16 }] }),
      // HOOK SLIDE — hanging under a sloping line from a folding hook (prop slide_hook) in both fists, legs tucked up; the actor's y = the
      // LINE (offWalk, fixed s). Step `ride_line` moves it along a `rope`.
      hook_slide: () => ({ lean: -6, bob: 108, ht: -10, air: true, legs: [{ a: 74, k: 96 }, { a: 62, k: 104 }], arms: [{ ik: [-0.6, 8.4], elbow: "back" }, { ik: [0.8, 8.2], elbow: "back" }] }),
      // a parachute harness: hanging, both hands up on the toggles (the lines run to the shoulders), legs loose / pulled to land
      chute_hang: () => ({ lean: 2, bob: 1, ht: -6, air: true, legs: [{ a: 12, k: 18 }, { a: 2, k: 9 }], arms: [{ ik: [-10, -97], elbow: "back" }, { ik: [9, -99], elbow: "back" }] }),
      chute_flare: () => ({ lean: -4, bob: 2, ht: 4, air: true, legs: [{ a: 26, k: 18 }, { a: 20, k: 12 }], arms: [{ ik: [5, -52], elbow: "back" }, { ik: [3, -50], elbow: "back" }] }),
      // freefall, belly to the earth, side view: back arched, arms out and bent up, knees bent (the body horizontal, head first)
      skydive: () => ({ lean: -16, ht: -22, rot: 90, pivot: [0, -46], air: true, legs: [{ a: -14, k: 64 }, { a: -24, k: 56 }], arms: [{ a: 118, e: -64 }, { a: 104, e: -58 }] }),
      // diving out of a door into the dark: crouched, launching forward, arms flung ahead
      exit_dive: () => ({ lean: 48, bob: 8, ht: 10, air: true, legs: [{ a: -38, k: 30 }, { a: 8, k: 34 }], arms: [{ a: 146, e: 8 }, { a: 128, e: 14 }] }),
      // a dead one dropping through glass / off an edge: arms flung up, legs bent, head back
      z_fall: () => ({ lean: -10, bob: -2, ht: -18, air: true, legs: [{ a: 26, k: 52 }, { a: -14, k: 34 }], arms: [{ a: 164, e: -24 }, { a: 138, e: 14 }] }),
      // BACK PAIN ("your back burns"): bent forward and a little sideways, knees soft, the near hand pressed flat to the lower back
      // (`back_pain`) or reaching over the shoulder to the upper back (`back_pain_high`), the other hand on the thigh, head down; front
      // view: leaning to one side, the hand on the side of the lower back. Give `expr: "worried"` (or a fight-gen `pain` beat).
      back_pain: () => ({ lean: 24, bob: 7, ht: 16, sway: 3, legs: [{ a: 12, k: 18 }, { a: -8, k: 10 }], arms: [{ ik: [14, -36], elbow: "down" }, { ik: [-9, -55], elbow: "back" }] }),
      back_pain_high: () => ({ lean: 18, bob: 5, ht: 18, legs: [{ a: 10, k: 14 }, { a: -8, k: 8 }], arms: [{ ik: [13, -38], elbow: "down" }, { ik: [-8.5, -63], elbow: "fwd" }] }),
      back_pain_front: () => ({ view: "front", sway: 9, bob: 6, ht: 8, legs: [{ a: 6, k: 10 }, { a: -4, k: 6 }], arms: [{ a: 22, e: 14 }, { ik: [9.5, -52] }] }),
    };
    for (const k in ADD) { nb(k); POSE[k] = ADD[k]; }
    // EDGE WALK — the slow silent walk on the outer edges of the feet (Day 33 / 47): knees soft, short deliberate steps with a high
    // lift and a slow set-down, the body level (no bob), arms held a little away from the body for balance. Not a crouch (sneak).
    nb("edge_walk"); CYCLE.edge_walk = (ph) => {
      const th = ph * 2 * Math.PI, set = (off) => Math.max(0, Math.sin(th + off + 1.3));
      return { lean: 3, bob: 4.5, ht: 6, sway: 1.4 * Math.sin(th), legs: [0, Math.PI].map((off) => ({ a: 13 * Math.sin(th + off) + 3, k: 12 + 30 * set(off) * set(off) })), arms: [0, Math.PI].map((off, i) => ({ a: 20 + 4 * i - 5 * Math.sin(th + off), e: 22 + 3 * i })) };
    };
    POSE.edge_walk = () => CYCLE.edge_walk(0.12);
    // HAND OVER HAND under a line (climbing back UP the cord, Day 27): hanging, facing along it, each hand grips for 60 % of the cycle
    // and swings forward to re-grip; the legs dangle and swing. Origin = the LINE. `o.x` (= go.cx) = the line's slope in degrees
    // (+ = rising ahead): the forward hand is higher. One cycle = 16 units of line. POSE.hang_line = hanging still from both hands.
    nb("hand_over_hand"); CYCLE.hand_over_hand = (ph, o) => {
      const sl = ((o && o.x) || 0) * D2R, g = 0.6, D = 16, sw = Math.sin(ph * 2 * Math.PI), tn = Math.tan(sl);
      const hand = (i) => { const p = (((ph + i * 0.5) % 1) + 1) % 1; let x, y; if (p < g) { x = 11 - (p / g) * g * D; y = 0; } else { const u = (p - g) / (1 - g); x = 11 - g * D + g * D * smooth(u); y = 2.6 * Math.sin(Math.PI * u); } return [x, y - x * tn + 1.6]; };
      return { lean: -12 + 3 * sw, bob: 100, ht: -20, air: true, legs: [{ a: 10 + 12 * sw, k: 14 + 6 * sw }, { a: 2 - 10 * sw, k: 18 - 4 * sw }], arms: [{ ik: hand(0), elbow: "back" }, { ik: hand(1), elbow: "back" }] };
    };
    POSE.hang_line = () => ({ lean: -12, bob: 100, ht: -20, air: true, legs: [{ a: 8, k: 14 }, { a: 0, k: 18 }], arms: [{ ik: [2, 1.6], elbow: "back" }, { ik: [8, 1.6], elbow: "back" }] });
    // HAUL LINE — standing, pulling a line in hand over hand at chest height (the sacks up the cord): one hand reaches forward-up along
    // the line while the other draws back to the chest, the body rocking back on each pull
    nb("haul_line"); CYCLE.haul_line = (ph) => {
      const th = ph * 2 * Math.PI, h = (off) => { const s = Math.sin(th + off); return [lerp(7, 27, 0.5 + 0.5 * s), lerp(-57, -69, 0.5 + 0.5 * s)]; };
      return { lean: -6 + 4 * Math.abs(Math.sin(th)), bob: 3, legs: [{ a: 16, k: 10 }, { a: -16, k: 4 }], arms: [{ ik: h(0), elbow: "down" }, { ik: h(Math.PI), elbow: "down" }] };
    };
    // ---- prop slide_hook { color? (#9aa0a6 steel), grip? (#2b2d31) } — a folding steel hook for sliding down a line: a short T handle in
    // both fists, a flat shank up 10 units, the J curl over the line ahead with a small roller. Upright (stays screen-up). With pose
    // hook_slide the curl sits on the actor's y (the line).
    PROPS.slide_hook = (g, o) => {
      o = o || {}; const c = o.color || "#9aa0a6";
      el("path", { d: "M-0.9,0.4 L-0.9,-8.6 L0.9,-8.6 L0.9,0.4 Z", fill: c, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); // shank
      el("path", { d: "M0,-8.2 C0,-11.6 3.6,-11.8 3.9,-8.6 L3.9,-7.4", fill: "none", stroke: INK, "stroke-width": 2.5, "stroke-linecap": "round" }, g); // the curl (ink)
      el("path", { d: "M0,-8.2 C0,-11.6 3.6,-11.8 3.9,-8.6 L3.9,-7.4", fill: "none", stroke: c, "stroke-width": 1.3, "stroke-linecap": "round" }, g);
      el("circle", { cx: 1.95, cy: -9.1, r: 1.05, fill: "#55595e", stroke: INK, "stroke-width": 0.45 }, g); // roller on the line
      el("path", { d: "M-3.2,0.2 L3.2,0.2 L3.2,2.1 L-3.2,2.1 Z", fill: o.grip || "#2b2d31", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); // T handle
      el("path", { d: "M-0.5,-7.6 L-0.5,-1", fill: "none", stroke: "#e3e8ec", "stroke-width": 0.4, "stroke-linecap": "round" }, g);
    };
    PROP_UPRIGHT.add("slide_hook");
    // ---- body flight_bag { color? (#2b2b2b), at? "hip" (default) | "chest", strap? (#55595e) } — the pilot's small black flight bag
    // clipped to the parachute harness: a soft rounded case with a flap and a grey clip strap up to the harness (side view: in front of
    // the hip / belly; front view: the figure's right side of the belly (screen left, face 1); back view: hidden). List it after the
    // garment (and after parachute_pack).
    BODY.flight_bag = {
      over: true,
      make: (F, a, g) => { const c = a.color || "#2b2b2b"; return { st: el("path", { fill: "none", stroke: a.strap || "#55595e", "stroke-width": 1.1, "stroke-linecap": "round" }, g), b: el("path", { fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g), f: el("path", { fill: shadeOf(c, 1.45), stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g), clip: el("path", { fill: "#9aa0a6", stroke: INK, "stroke-width": 0.35 }, g) }; },
      draw: (o, J, a) => {
        const v = J.view; if (v === "back") { for (const k of ["st", "b", "f", "clip"]) o[k].setAttribute("d", ""); return; }
        const u = J.up, pp = [-u[1], u[0]], chest = a.at === "chest", base = lerpP(J.sh, J.hip, chest ? 0.42 : 0.86);
        const M = v === "front" ? add(base, mul(pp, -3.6)) : add(base, mul(pp, 4.4)), Q = (x, y) => P(add(add(M, mul(pp, x)), mul(u, -y)));
        const w = v === "front" ? 3.1 : 2.6, h = 5.6;
        o.b.setAttribute("d", `M${Q(-w, -0.4)} L${Q(w, -0.4)} L${Q(w, h - 1.2)} Q${Q(w, h)} ${Q(w - 1.2, h)} L${Q(-w + 1.2, h)} Q${Q(-w, h)} ${Q(-w, h - 1.2)} Z`);
        o.f.setAttribute("d", `M${Q(-w - 0.2, -0.6)} L${Q(w + 0.2, -0.6)} L${Q(w + 0.2, 1.8)} Q${Q(0, 2.9)} ${Q(-w - 0.2, 1.8)} Z`);
        const top = v === "front" ? add(lerpP(J.sh, J.hip, 0.18), mul(pp, -3.4)) : add(J.sh, mul(pp, 2.4));
        o.st.setAttribute("d", `M${Q(0, -0.6)} L${P(top)}`);
        o.clip.setAttribute("d", `M${Q(-0.9, -1.6)} L${Q(0.9, -1.6)} L${Q(0.9, -0.4)} L${Q(-0.9, -0.4)} Z`);
      },
    };
    // ---- prop carbine `wrap: true | "<colour>"` (#8e949a steel grey) — a dull cloth wound round the handguard and the barrel (four
    // diagonal turns + two on the barrel, a loose end): "hide anything that shines". Without `wrap` = as before.
    {
      const c1 = PROPS.carbine;
      PROPS.carbine = (g, o) => {
        c1(g, o);
        if (!o || !o.wrap) return;
        const wc = typeof o.wrap === "string" ? o.wrap : "#8e949a", ln = shadeOf(wc, 0.62);
        gp(g, "M9.6,-6 L22.2,-5.9 L22.2,-0.9 L9.6,-0.8 Z", wc, 0.7); // the cloth over the handguard
        gp(g, "M22,-4.5 L27.2,-4.4 L27.2,-2.2 L22,-2.1 Z", wc, 0.6); // round the barrel
        el("path", { d: "M11,-6 L13,-0.8 M14,-6 L16,-0.8 M17,-5.9 L19,-0.9 M20,-5.9 L21.8,-1 M23.4,-4.5 L24.6,-2.1 M25.6,-4.4 L26.8,-2.2", fill: "none", stroke: ln, "stroke-width": 0.5, "stroke-linecap": "round" }, g);
        gp(g, "M15.4,-0.9 C15.6,0.8 14.8,1.8 13.6,2.4 L13,1.6 C13.8,1.1 14.2,0.3 14.2,-0.9 Z", wc, 0.5); // the loose end
      };
    }
    // ---- prop glow_stick { lit? (default true), color? (#7fe39a), halo? (× the halo radius, default 1) } (H2-E018 v11, 2026-11-21):
    // a thin plastic chemical light stick held in the fist (along the forearm, like `marker`): a pale tube with a bright green core and a
    // soft green halo when lit (no flame, no heat). A dropped / thrown one on a floor = a free prop + a `glow` object for its light.
    PROPS.glow_stick = (g, o) => {
      o = o || {}; const c = o.color || "#7fe39a", lit = o.lit !== false;
      if (lit) {
        const r = 9 * (o.halo ?? 1);
        el("ellipse", { cx: 5, cy: 0, rx: r * 1.25, ry: r, fill: c, opacity: 0.18 }, g);
        el("ellipse", { cx: 5, cy: 0, rx: r * 0.7, ry: r * 0.55, fill: c, opacity: 0.22 }, g);
      }
      el("path", { d: "M-1.2,-1 L10.4,-1 C11.4,-1 11.4,1 10.4,1 L-1.2,1 C-2.2,1 -2.2,-1 -1.2,-1 Z", fill: lit ? shadeOf(c, 1.15) : "#dfe7e0", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M0,0 L9.6,0", stroke: lit ? "#f2fff4" : "#b9c6bc", "stroke-width": 0.7, "stroke-linecap": "round", opacity: lit ? 0.95 : 0.6 }, g);
      el("path", { d: "M10.6,-0.6 C12,-0.6 12.6,0.8 11.6,1.4", fill: "none", stroke: INK, "stroke-width": 0.45 }, g); // the hanging loop
    };
    // ---- prop beaker { liquid? (#9fd3e6; null = empty), flask?: true (a conical flask instead) } (H2-E018 v11): lab glassware held like
    // `jar` (same frame): a clear glass beaker with a pouring lip and graduation ticks, liquid inside. Flames on it = a `fire` object.
    PROPS.beaker = (g, o) => {
      o = o || {}; const liq = o.liquid === undefined ? "#9fd3e6" : o.liquid;
      const body = o.flask ? "M-1.4,-10.6 L1.4,-10.6 L1.4,-7 L4.2,-1.2 C4.6,-0.4 4.2,0 3.4,0 L-3.4,0 C-4.2,0 -4.6,-0.4 -4.2,-1.2 L-1.4,-7 Z"
        : "M-3.4,0 L3.4,0 L3.6,-9.4 L4.4,-10.2 L-3.6,-10.2 L-3.6,-9.4 Z";
      if (liq) el("path", { d: o.flask ? "M-3.9,-0.6 L3.9,-0.6 L2.6,-3.6 L-2.6,-3.6 Z" : "M-3.2,-0.5 L3.2,-0.5 L3.3,-5.2 L-3.3,-5.2 Z", fill: liq, opacity: 0.8 }, g);
      el("path", { d: body, fill: "#e6f2f6", "fill-opacity": 0.35, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      if (!o.flask) el("path", { d: "M2.2,-3 L3.2,-3 M2.2,-5 L3.2,-5 M2.2,-7 L3.2,-7", stroke: INK, "stroke-width": 0.35 }, g);
      el("path", { d: o.flask ? "M-0.6,-9.6 L-0.6,-7.6" : "M-2.4,-8.4 L-2.2,-1.6", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, g);
    };
    // ---- carbine `bayonet: true` (H2-E018 v11, 2026-11-21: Cass's bayonet "while they are few") — a steel blade fixed under the
    // muzzle: a black ring on the barrel, the blade running on past the muzzle (point at x ≈ 40). Without it = as before.
    {
      const c2 = PROPS.carbine;
      PROPS.carbine = (g, o) => {
        c2(g, o);
        if (!o || !o.bayonet) return;
        gp(g, "M25.4,-4.6 L27,-4.6 L27,-0.6 L25.4,-0.6 Z", "#17191b", 0.6); // the mounting ring
        gp(g, "M26.6,-1.9 L37.2,-2.1 L40.4,-1.2 L37.2,-0.3 L26.6,-0.5 Z", "#c9cfd4", 0.7, { stroke: "#2a2d30" }); // the blade
        el("path", { d: "M28,-1.2 L37,-1.2", fill: "none", stroke: "#eef2f5", "stroke-width": 0.4, "stroke-linecap": "round" }, g);
      };
    }
    // ---- prop stethoscope { color? (#202226 tubing), metal? (#c9d0d6), centered?: true (about its middle: thrown / falling), lying?: true
    // (flat on a floor: the tubes in a loose loop) } — the ear tubes in a Y onto one tube, the round chest piece at the end
    PROPS.stethoscope = (g, o) => {
      o = o || {}; const tc = o.color || "#202226", mc = o.metal || "#c9d0d6", R = el("g", {}, g);
      const tube = o.lying ? "M-9,-1 C-12,-2.6 -11,-4.4 -7.4,-4 C-3.6,-3.6 -1,-1.6 2,-1.4 C5.2,-1.2 7.6,-2.8 9.6,-1.6" : "M-3.6,-9.6 C-4.6,-5.8 -2.6,-3.4 0,-2.2 C2.6,-3.4 4.6,-5.8 3.6,-9.6 M0,-2.2 C0.2,2 -1.4,5.2 0.6,8.4";
      el("path", { d: tube, fill: "none", stroke: INK, "stroke-width": 1.9, "stroke-linecap": "round" }, R);
      el("path", { d: tube, fill: "none", stroke: tc, "stroke-width": 1.0, "stroke-linecap": "round" }, R);
      const ears = o.lying ? [[-9, -1], [-7.4, -4]] : [[-3.6, -9.6], [3.6, -9.6]];
      ears.forEach(([x, y]) => el("circle", { cx: x, cy: y, r: 0.75, fill: mc, stroke: INK, "stroke-width": 0.35 }, R));
      const cp = o.lying ? [10.8, -1.4] : [0.6, 9.9];
      el("ellipse", { cx: cp[0], cy: cp[1], rx: 1.9, ry: o.lying ? 0.9 : 1.6, fill: mc, stroke: INK, "stroke-width": 0.55 }, R);
      el("ellipse", { cx: cp[0] - 0.4, cy: cp[1] - 0.3, rx: 0.8, ry: 0.45, fill: "#f2f5f7", opacity: 0.9 }, R);
      if (o.centered && !o.lying) R.setAttribute("transform", "translate(0,0)");
    };
  }
  // ---- H2-E034 engine pass B1 END (rig)
  // ---- H2-E034 engine pass C (rig, 2026-11-12): LYING TORSO GARMENTS. A tee / polo / jacket / coat / combat shirt / dress on a body lying
  // down (the torso within ~45° of horizontal: rest shapes, lie_*, crowd kills) was the standing box laid flat — square shoulders, square
  // hem, the arms hidden in a pile — and read as a coloured board across the bodies (H2-E034 sh_s10_027). Lying, the torso panel is drawn
  // body-shaped instead: rounded shoulders, a soft chest / back curve, a rounded hem. OPT-IN (F.softLie, set by the stage from crowd / actor
  // `soft_lie: true`): every older lying body stays as rendered. Upright figures are unchanged.
  {
    const lyingU = (J) => Math.abs(J.up[0]) > 0.7;
    const bodyPanel = (J, w1, w2, topOff, botOff) => {
      const u = J.up, pp = [-u[1], u[0]], top = add(J.sh, mul(u, topOff)), bot = add(J.hip, mul(u, botOff)), mid = lerpP(top, bot, 0.45);
      const A = add(top, mul(pp, -w1)), B = add(top, mul(pp, w1)), br = add(bot, mul(pp, w2 * 0.92)), bl = add(bot, mul(pp, -w2 * 0.92)), r = w1 * 0.95;
      return `M${P(bl)} Q${P(add(bot, mul(u, -1.1)))} ${P(br)} Q${P(add(mid, mul(pp, Math.max(w1, w2) + 1.1)))} ${P(B)} C${P(add(B, mul(u, r)))} ${P(add(A, mul(u, r)))} ${P(A)} Q${P(add(mid, mul(pp, -(Math.max(w1, w2) + 0.7))))} ${P(bl)} Z`;
    };
    const wrapG = (name, dims) => {
      const B0 = BODY[name]; if (!B0) return;
      BODY[name] = { ...B0, draw: (o, J, a, st, F) => { const r = B0.draw(o, J, a, st, F); const el2 = o.torso || o.d; if (el2 && F && F.softLie && J && J.up && lyingU(J)) el2.setAttribute("d", dims(J, a)); return r; } };
    };
    wrapG("polo", (J) => { const s = J.view === "side"; return bodyPanel(J, s ? 4.2 : 6.4, s ? 4.4 : 6.2, 1.6, 1); });
    wrapG("jacket", (J, a) => { const s = J.view === "side", coat = a.length === "coat"; return bodyPanel(J, s ? 4.2 : 6.4, s ? (coat ? 5.2 : 4.4) : coat ? 7.6 : 6.4, 1.6, coat ? -5 : 1); });
    wrapG("combat_shirt", (J) => { const s = J.view === "side"; return bodyPanel(J, s ? 4 : 6.5, s ? 3.6 : 5.5, 1.5, 0.6); });
    wrapG("dress", (J) => { // the skirt to the shins as before, the top rounded
      const u = J.up, pp = [-u[1], u[0]], s = J.view === "side", w1 = s ? 4 : 6, wh = s ? 4.2 : 5.2, top = add(J.sh, mul(u, 1.2)), hip = add(J.hip, mul(u, 3));
      const s0 = lerpP(J.knee[0], J.foot[0], 0.22), s1 = lerpP(J.knee[1], J.foot[1], 0.22), mid = lerpP(s0, s1, 0.5), spread = Math.abs((s0[0] - s1[0]) * pp[0] + (s0[1] - s1[1]) * pp[1]) / 2, hw = Math.max(spread + 4, s ? 8 : 9.5);
      const A = add(top, mul(pp, -w1)), B = add(top, mul(pp, w1)), r = w1 * 0.95;
      return `M${P(A)} C${P(add(A, mul(u, r)))} ${P(add(B, mul(u, r)))} ${P(B)} Q${P(add(lerpP(top, hip, 0.5), mul(pp, wh + 1)))} ${P(add(hip, mul(pp, wh)))} L${P(add(mid, mul(pp, hw)))} Q${P(add(mid, mul(u, -1.4)))} ${P(add(mid, mul(pp, -hw)))} L${P(add(hip, mul(pp, -wh)))} Q${P(add(lerpP(top, hip, 0.5), mul(pp, -(wh + 0.6))))} ${P(A)} Z`;
    });
  }
  // ---- H2-E034 engine pass C END (rig)
  // ---- H2-E034 upright throw (2026-11-13) — guide/baseballs.md "Upright throw". The stage step `throw { style: "upright" }`: a cold
  // throw standing STRAIGHT — feet planted as in `stand`, torso vertical, no crouch, no lunge, the free hand hanging at the side; only
  // the throwing arm (hand 1) moves: up beside the head (the blade behind the ear) → a short straight release forward at shoulder
  // height → the arm pointing at the target. Additive: new pose names only (stage.js block of the same name adds the style).
  {
    const LG = [{ a: 5, k: 2 }, { a: -5, k: 1 }], FREE = { a: 6, e: 8 };
    const ADD = {
      throw_upright_wind: () => ({ lean: 0, legs: LG, arms: [FREE, { ik: [-8, -84], elbow: "down" }] }),
      throw_upright: () => ({ lean: 2, legs: LG, arms: [FREE, { ik: [27, -79], elbow: "down" }] }),
      throw_upright_follow: () => ({ lean: 2, legs: LG, arms: [FREE, { ik: [26, -68], elbow: "down" }] }),
    };
    for (const k in ADD) { if (POSE[k]) throw new Error("H2 rig: E034 upright throw name taken: " + k); POSE[k] = ADD[k]; }
    if (H2_E031A.ballAt && H2_E031A.THROW_HAND) for (const k of Object.keys(ADD)) { const J = joints(POSE[k]()); H2_E031A.THROW_HAND[k] = H2_E031A.ballAt(J, 1).map((v) => +v.toFixed(1)); }
    if (H2_E031A.THROW_STYLES) H2_E031A.THROW_STYLES.upright = ["throw_upright_wind", "throw_upright", "throw_upright_follow"];
  }
  // ---- H2-E034 upright throw END (rig)