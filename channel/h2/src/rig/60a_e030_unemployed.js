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