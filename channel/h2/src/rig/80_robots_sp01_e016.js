  // ---- H2-SP01 engine pass A (the machine hero "Nine", 2026-11-19) — guide/cast-items.md "H2-SP01 machine items". Additive: new
  // names only (machine_shell, machine_face, limp_arm); nothing drawn before changes.
  const H2_SP01 = {};
  {
    const SH = { fill: "#eef3f6", dark: "#aeb6bc", seam: "#7fd3ff", glow: "#9fe6ff", core: "#ffffff", ring: "#2f9fd6", panel: "#9aa6ae" };
    H2_SP01.SH = SH;
    const pth = (g, attrs) => el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs }, g);
    // the limb segments a part name covers (hand 0 = his LEFT arm, the dead laser; hand 1 = his RIGHT arm, the blade)
    const SEGS = {
      upper_l: (J) => [[J.sh, J.elbow[0]]], forearm_l: (J) => [[J.elbow[0], J.hand[0]]], arm_l: (J) => [[J.sh, J.elbow[0]], [J.elbow[0], J.hand[0]]],
      upper_r: (J) => [[J.sh, J.elbow[1]]], forearm_r: (J) => [[J.elbow[1], J.hand[1]]], arm_r: (J) => [[J.sh, J.elbow[1]], [J.elbow[1], J.hand[1]]],
      shoulder_r: (J) => [[J.sh, lerpP(J.sh, J.elbow[1], 0.5)]], shoulder_l: (J) => [[J.sh, lerpP(J.sh, J.elbow[0], 0.5)]],
      neck: (J) => [[J.neck, lerpP(J.neck, J.head.c, 0.3)]],
      shin_r: (J) => [[J.knee[1], J.foot[1]]], knee_r: (J) => [[lerpP(J.hip, J.knee[1], 0.7), lerpP(J.knee[1], J.foot[1], 0.3)]],
    };
    const segD = (list) => list.map(([a, b]) => `M${P(a)} L${P(b)}`).join(" ");
    // a torn-skin collar across a shell segment near its end A (pointing away from B): a short zigzag in ink
    const collar = (A, B, w) => {
      const v = sub(B, A), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l), n = [-d[1], d[0]], c = add(A, mul(d, Math.min(1.1, l * 0.25)));
      const q = (k, s) => P(add(add(c, mul(n, k * (w + 0.9))), mul(d, s)));
      return `M${q(1, 0)} L${q(0.5, 0.9)} L${q(0.05, -0.2)} L${q(-0.4, 0.8)} L${q(-1, 0)}`;
    };
    const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01;
    // BODY machine_shell { parts: ["forearm_l" | "upper_l" | "arm_l" | "forearm_r" | "upper_r" | "arm_r" | "shoulder_l" | "shoulder_r" |
    //   "neck" | "knee_r" | "shin_r" | "chest"], dark?: [part names drawn as dead grey metal — the crushed left arm from Day 25],
    //   crack?: true (the chest plate cracked over the cell, Day 51+), cell?: true (the power cell glows through the chest plate),
    //   slot?: false } — Nine's white ceramic shell where the skin is torn: each limb part = a white plated segment over the stick
    //   line (ink outline, a pale-blue seam, a cyan joint ring where two plated parts meet), a torn-skin zigzag where the skin goes on;
    //   "chest" = the chest plate over the upper torso (only when no jacket: Day 45+). While a laser_blade is out in hand 1, a glowing
    //   slot shows along the right forearm (on a plated forearm, or on the skin as a thin white slot when the forearm is still covered).
    BODY.machine_shell = {
      over: true,
      make: (F, a, g) => {
        const W = 3.4;
        return {
          W,
          chestInk: pth(g, { fill: SH.fill, stroke: INK, "stroke-width": 1.05 }),
          chestSeam: pth(g, { stroke: SH.panel, "stroke-width": 0.5 }),
          cellGlow: el("circle", { r: 2.6, fill: SH.seam, opacity: 0 }, g), cell: el("circle", { r: 1.25, fill: SH.glow, stroke: SH.ring, "stroke-width": 0.45, opacity: 0 }, g),
          crack: pth(g, { stroke: "#23282c", "stroke-width": 0.85 }), crackGlow: pth(g, { stroke: SH.seam, "stroke-width": 0.35, opacity: 0.8 }),
          ink: pth(g, { stroke: INK, "stroke-width": W + 1.9 }), fill: pth(g, { stroke: SH.fill, "stroke-width": W }),
          darkFill: pth(g, { stroke: SH.dark, "stroke-width": W }), dents: pth(g, { stroke: "#5d656b", "stroke-width": 0.55 }),
          seam: pth(g, { stroke: SH.seam, "stroke-width": 0.5, opacity: 0.95 }), collars: pth(g, { stroke: INK, "stroke-width": 0.7 }),
          rings: pth(g, { fill: "#dff6ff", stroke: INK, "stroke-width": 0.55 }), ringCore: pth(g, { fill: SH.seam, stroke: "none" }),
          slotInk: pth(g, { stroke: INK, "stroke-width": 2.6 }), slotFill: pth(g, { stroke: SH.fill, "stroke-width": 1.4 }), slotGlow: pth(g, { stroke: SH.glow, "stroke-width": 0.6 }),
        };
      },
      draw: (o, J, a, st, F) => {
        const parts = a.parts || [], dark = new Set(a.dark || []), W = o.W;
        const live = [], dead = [];
        for (const p of parts) { if (!SEGS[p]) continue; (dark.has(p) || (dark.has("arm_l") && /_l$/.test(p)) ? dead : live).push(...SEGS[p](J)); }
        const all = [...live, ...dead];
        o.ink.setAttribute("d", segD(all)); o.fill.setAttribute("d", segD(live)); o.darkFill.setAttribute("d", segD(dead));
        // seams: a pale-blue line down the middle of each live plate (inset from the ends)
        o.seam.setAttribute("d", live.map(([A, B]) => `M${P(lerpP(A, B, 0.18))} L${P(lerpP(A, B, 0.82))}`).join(" "));
        // dents / scratches on the dead metal
        o.dents.setAttribute("d", dead.map(([A, B]) => { const v = sub(B, A), l = Math.hypot(v[0], v[1]) || 1, n = [-v[1] / l, v[0] / l]; return `M${P(add(lerpP(A, B, 0.3), mul(n, -1.2)))} l${P(mul(n, 1.6))} M${P(add(lerpP(A, B, 0.62), mul(n, 0.9)))} L${P(add(lerpP(A, B, 0.74), mul(n, -0.8)))}`; }).join(" "));
        // joint rings where two plated segments meet (elbows); torn-skin collars at the free ends (not at the hand dot)
        let rd = "", cd = "", cored = "";
        const ends = [];
        all.forEach(([A, B], i) => { ends.push([A, B, i], [B, A, i]); });
        for (const [E, O, i] of ends) {
          const joined = all.some(([A, B], k) => k !== i && (near(A, E) || near(B, E)));
          const isLive = i < live.length;
          if (joined) { if (isLive && !rd.includes(P(E))) { rd += ell(E[0], E[1], 1.45, 1.45) + " "; cored += ell(E[0], E[1], 0.6, 0.6) + " "; } continue; }
          if (near(E, J.hand[0]) || near(E, J.hand[1]) || near(E, J.foot[1])) continue;
          if (near(E, J.sh) && all.some(([A, B]) => near(A, J.sh) || near(B, J.sh))) { const others = all.filter(([A, B], k) => k !== i && (near(A, J.sh) || near(B, J.sh))); if (others.length) continue; }
          cd += collar(E, O, W / 2) + " ";
        }
        o.rings.setAttribute("d", rd); o.ringCore.setAttribute("d", cored); o.collars.setAttribute("d", cd);
        // the chest plate (no jacket): upper torso, rounded, a centre seam; the cell glows through it; the crack runs over the cell
        if (parts.includes("chest") && J.view !== "back") {
          const u = J.up, pp = [-u[1], u[0]], side = J.view === "side", hw = side ? 2.7 : 4.6;
          const top = add(J.neck, mul(u, -0.6)), bot = lerpP(J.neck, J.hip, 0.62);
          const Q = (base, k) => P(add(base, mul(pp, k)));
          o.chestInk.setAttribute("d", `M${Q(top, -hw)} L${Q(top, hw)} L${Q(add(bot, mul(u, 1.6)), hw)} Q${Q(bot, hw)} ${Q(add(bot, mul(u, -0.4)), hw - 1.6)} L${Q(add(bot, mul(u, -0.4)), -hw + 1.6)} Q${Q(bot, -hw)} ${Q(add(bot, mul(u, 1.6)), -hw)} Z`);
          o.chestSeam.setAttribute("d", side ? `M${P(lerpP(top, bot, 0.15))} L${P(lerpP(top, bot, 0.85))}` : `M${P(lerpP(top, bot, 0.1))} L${P(lerpP(top, bot, 0.9))} M${Q(lerpP(top, bot, 0.55), -hw + 0.8)} L${Q(lerpP(top, bot, 0.55), hw - 0.8)}`);
          const cc = lerpP(top, bot, 0.36), on = a.cell !== false;
          for (const e of [o.cellGlow, o.cell]) { e.setAttribute("cx", n2(cc[0])); e.setAttribute("cy", n2(cc[1])); }
          const fl = a.flicker ? 0.55 + 0.45 * Math.abs(Math.sin((st.t || 0) * 13.7) * Math.sin((st.t || 0) * 5.3)) : 1;
          o.cellGlow.setAttribute("opacity", on ? n2(0.32 * fl) : 0); o.cell.setAttribute("opacity", on ? n2(fl) : 0);
          const cr = a.crack ? `M${Q(add(cc, mul(u, 3.4)), -1.6)} L${Q(add(cc, mul(u, 1.4)), 0.6)} L${Q(add(cc, mul(u, 0.2)), -0.5)} L${Q(add(cc, mul(u, -1.3)), 0.9)} L${Q(add(cc, mul(u, -3.2)), -0.3)} L${Q(add(cc, mul(u, -4.6)), 1.2)}` : "";
          o.crack.setAttribute("d", cr); o.crackGlow.setAttribute("d", cr && on ? cr : "");
        } else { for (const e of [o.chestInk, o.chestSeam, o.crack, o.crackGlow]) e.setAttribute("d", ""); o.cellGlow.setAttribute("opacity", 0); o.cell.setAttribute("opacity", 0); }
        // the blade slot along the right forearm while the blade is out
        const pr = F && F.prop, out = pr && pr.type === "laser_blade" ? (pr.g && pr.g.__out != null ? pr.g.__out : 1) : 0;
        if (a.slot !== false && out > 0.02 && J.view !== "back") {
          const A = lerpP(J.elbow[1], J.hand[1], 0.3), B = lerpP(J.elbow[1], J.hand[1], 0.95), d = `M${P(A)} L${P(B)}`;
          o.slotInk.setAttribute("d", d); o.slotFill.setAttribute("d", d); o.slotGlow.setAttribute("d", d); o.slotGlow.setAttribute("opacity", n2(0.5 + 0.5 * out));
        } else for (const e of [o.slotInk, o.slotFill, o.slotGlow]) e.setAttribute("d", "");
      },
    };
    // BODY machine_face { eye?: "blue" (default) | "off", flicker?: true (low power: the eye glow stutters), scarf?: true | { color?,
    //   slip?: t (shot time the scarf starts slipping off: 0.7 s down and off the face) }, side?: "right" } — the bare white shell of
    //   the right half of the face (Day 43+): a white plate with a torn-skin seam, panel lines and a glowing pale-blue eye in place of
    //   that dot eye (the eye goes dark on expression eyes_closed / sleeping or eye "off"). `scarf` = Sara's grey wool scarf tied over the
    //   white half (Day 45+), knot at the back of the head. Drawn over the head (the item moves its group above the head on first draw).
    BODY.machine_face = {
      make: (F, a, g) => {
        const top = el("g", {}, g);
        const plate = pth(top, { fill: SH.fill, stroke: INK, "stroke-width": 1.05 });
        const panel = pth(top, { stroke: SH.panel, "stroke-width": 0.5 });
        const torn = pth(top, { stroke: INK, "stroke-width": 0.75 });
        const glow = el("circle", { r: 3.1, fill: SH.seam, opacity: 0.35 }, top), iris = el("circle", { r: 1.55, fill: SH.glow, stroke: SH.ring, "stroke-width": 0.5 }, top), core = el("circle", { r: 0.62, fill: SH.core }, top);
        const sc = a.scarf ? el("g", {}, top) : null;
        const scarf = sc ? { band: pth(sc, { fill: (a.scarf.color) || "#8e9296", stroke: INK, "stroke-width": 1.0 }), wool: pth(sc, { stroke: shadeOf((a.scarf.color) || "#8e9296", 0.78), "stroke-width": 0.5 }), tails: pth(sc, { fill: (a.scarf.color) || "#8e9296", stroke: INK, "stroke-width": 0.9 }) } : null;
        return { g, top, plate, panel, torn, glow, iris, core, sc, scarf, lifted: false };
      },
      draw: (o, J, a, st, F) => {
        if (!o.lifted && F && F.g) { F.g.appendChild(o.g); o.lifted = true; } // above the head (and the face) from now on
        const view = J.view || "side";
        o.top.setAttribute("transform", `translate(${P(J.head.c)}) rotate(${n2(J.head.ang)})`);
        const hide = view === "back";
        o.top.setAttribute("opacity", hide ? 0 : 1);
        if (F && F.eyes) F.eyes.forEach((E, i) => E.g.setAttribute("opacity", !hide && ((view === "side" && i === 1) || (view === "front" && i === 0)) ? 0 : 1));
        if (hide) return;
        const side = view === "side";
        // the plate: side view = the front of the face past a jagged seam at x ≈ 4.6 (the mouth at 3.8 stays skin); front = his right half
        o.plate.setAttribute("d", side ? "M4.2,-9.07 L5.0,-6.2 L4.3,-3.6 L5.2,-1.2 L4.4,1.6 L5.3,4.4 L4.7,6.6 L5.2,8.54 A10,10 0 0 0 4.2,-9.07 Z"
          : "M-1.6,-9.87 L-0.9,-6.6 L-1.9,-3.4 L-1.1,-0.6 L-2.0,2.4 L-1.2,5.2 L-1.9,7.4 L-1.4,9.9 A10,10 0 0 1 -1.6,-9.87 Z");
        o.panel.setAttribute("d", side ? "M6.6,-7.4 Q8.6,-5 9.7,-2.1 M6.3,3.4 Q8.4,4.2 9.4,3.6 M5.6,6.2 L7.9,6.1" : "M-4.4,-8.6 Q-6.6,-6.8 -8.4,-4.4 M-4.6,3.6 Q-6.8,4.6 -8.6,4.0 M-3.4,6.8 L-6.2,7.4");
        o.torn.setAttribute("d", side ? "M4.2,-9.07 L5.0,-6.2 L4.3,-3.6 L5.2,-1.2 L4.4,1.6 L5.3,4.4 L4.7,6.6 L5.2,8.54" : "M-1.6,-9.87 L-0.9,-6.6 L-1.9,-3.4 L-1.1,-0.6 L-2.0,2.4 L-1.2,5.2 L-1.9,7.4 L-1.4,9.9");
        const ex = (st && st.expr) || "", off = a.eye === "off" || ex === "eyes_closed" || ex === "sleeping" || (st && st.exprOver && st.exprOver.eyes === "closed");
        const ec = side ? [6.2, -0.4] : [-3.2, -0.4];
        const fl = a.flicker ? 0.45 + 0.55 * Math.abs(Math.sin((st.t || 0) * 11.3) * Math.sin((st.t || 0) * 4.1 + 1)) : 1;
        for (const e of [o.glow, o.iris, o.core]) { e.setAttribute("cx", n2(ec[0])); e.setAttribute("cy", n2(ec[1])); }
        o.glow.setAttribute("opacity", off ? 0 : n2(0.35 * fl)); o.core.setAttribute("opacity", off ? 0 : n2(fl));
        o.iris.setAttribute("fill", off ? "#4a5258" : SH.glow); o.iris.setAttribute("stroke", off ? INK : SH.ring);
        if (o.scarf) {
          // the scarf: a grey wool band over the plate (wrapped round the head to a knot at the back), two short tails
          // side: a pad over the shell half (x > 3.6) + a strap over the crown to the knot at the back (the skin eye at x 1 stays clear);
          // front: the pad over his right half + a strap across the top of the head
          o.scarf.band.setAttribute("d", side ? "M3.6,-9.8 Q9.8,-8.6 11,-1 Q11.2,6.6 5.4,10.4 L3.9,9.2 Q4.9,0 3.6,-9.8 Z M3.0,-10.8 Q-2.6,-13.4 -8.8,-7.8 L-7.6,-5.6 Q-2.2,-10.4 4.6,-8.6 Z" : "M-1.0,-10.6 Q-8.8,-9 -11,-1 Q-11.2,6.4 -4.6,10.4 L-1.2,10.4 Q-0.4,0 -1.0,-10.6 Z M-1.2,-10.8 Q4.4,-12 9.4,-5.8 L8.2,-3.8 Q4,-9.2 -1.0,-8.4 Z");
          o.scarf.wool.setAttribute("d", side ? "M5.6,-8 Q9,-5 9.8,-0.6 M5.4,-3.6 Q8.4,0.4 8.8,5.2 M5.0,2.8 Q6.6,6 6.4,8.6 M0,-11.4 Q-4,-11 -6.8,-8" : "M-2.4,-8.6 Q-6.8,-6 -9,-1.4 M-2.4,-2.8 Q-6,0.6 -8.6,4.6 M-2.2,3.6 Q-3.8,6.4 -4.4,9");
          o.scarf.tails.setAttribute("d", side ? "M-8.6,-7.6 Q-11.8,-6.4 -10.6,-4.6 Q-8.4,-4.4 -7.4,-5.8 Z M-9.4,-5.8 Q-12.6,-1.8 -12.6,3.4 L-10.6,3.6 Q-10.6,-0.8 -8.2,-4.6 Z M-9.0,-5.4 Q-14.2,-3.8 -15.8,-0.2 L-13.8,0.6 Q-12.4,-2.2 -8.6,-4 Z" : "M8.0,-5.6 Q10.6,-6.2 10.8,-4 Q9.8,-2.8 8.4,-3.6 Z M9.6,-4.4 Q11.8,-0.6 11.2,3.6 L9.4,3.4 Q9.8,0 8.8,-3.2 Z");
          const s0 = a.scarf.slip, t = (st && st.t) || 0, k = s0 != null ? clamp01((t - s0) / 0.7) : 0;
          o.sc.setAttribute("transform", k > 0 ? `translate(${n2(2 * k)},${n2(22 * k * k)}) rotate(${n2(28 * k)})` : "");
          o.sc.setAttribute("opacity", n2(1 - clamp01((k - 0.55) / 0.45)));
        }
      },
    };
    // BODY limp_arm { hand?: 0 } — the crushed left arm (Day 25+): it hangs dead from the shoulder whatever the pose / cycle says
    // (a little forward of straight down; a cycle's sway does not move it).
    BODY.limp_arm = {
      lockArm: (J, a) => {
        const i = a.hand ?? 0, u = J.up, dn = mul(u, -1), perp = [-u[1], u[0]];
        if (J.view === "side") { const e = add(add(J.sh, mul(dn, 14.6)), mul(perp, 0.9)); J.elbow[i] = e; J.hand[i] = add(add(e, mul(dn, 13.4)), mul(perp, 1.9)); return; }
        const sg = i === 0 ? -1 : 1;
        J.elbow[i] = add(add(J.sh, mul(perp, sg * 5.2)), mul(dn, 14.0));
        J.hand[i] = add(add(J.elbow[i], mul(perp, sg * 0.9)), mul(dn, 13.6));
      },
      make: () => ({}),
      draw: () => {},
    };
    // ================= THE LASER BLADE =================
    // a value or time keys [[t, v], …] (shot time, smooth between keys)
    const keyAt = (v, t, d) => {
      if (v == null) return d; if (typeof v === "number") return v; if (!Array.isArray(v) || !v.length) return d;
      if (t <= v[0][0]) return v[0][1];
      for (let i = 1; i < v.length; i++) if (t <= v[i][0]) { const [t0, a0] = v[i - 1], [t1, a1] = v[i], u = clamp01((t - t0) / Math.max(1e-6, t1 - t0)), s = u * u * (3 - 2 * u); return a0 + (a1 - a0) * s; }
      return v[v.length - 1][1];
    };
    H2_SP01.keyAt = keyAt;
    const hexLerp = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = (s) => Math.round(((A >> s) & 255) + (((B >> s) & 255) - ((A >> s) & 255)) * u); return "#" + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, "0")).join(""); };
    const heatCol = (h, cold, warm, hot) => (h < 0.55 ? hexLerp(cold, warm, h / 0.55) : hexLerp(warm, hot, (h - 0.55) / 0.45));
    // PROP laser_blade { out?: 0..1 | [[t, v], …] (how far it has slid out of the forearm slot; 1 = full), heat?: 0..1 | [[t, v], …] (pale
    //   white-blue → amber → orange-red as it overheats: every ~90 s of cutting), steam?: true (cooling: wisps off the slot), len?: 1 } —
    //   Nine's blade of light: no hilt, a soft glow round a white core, in the SWORD frame (fight matrix family "sword", one-handed):
    //   in a sword pose it follows the pose's blade angle from 3 units past the fist; in any other pose it runs on along the forearm.
    //   Retracted (out 0) with heat left: a hot ember at the root and steam. The figure's machine_shell shows the slot while it is out.
    PROPS.laser_blade = (g, o) => {
      const blade = el("g", {}, g);
      const glow = pth(blade, { stroke: SH.seam, "stroke-width": 4.8, opacity: 0.3 }), mid = pth(blade, { stroke: SH.glow, "stroke-width": 2.2 }), core = pth(blade, { stroke: "#ffffff", "stroke-width": 0.95 });
      const ember = el("circle", { cx: 0, cy: 0, r: 1.5, fill: "#ff8a3a", opacity: 0 }, g), emberGlow = el("circle", { cx: 0, cy: 0, r: 3.2, fill: "#ffb36b", opacity: 0 }, g);
      const steamG = el("g", {}, g), steam = pth(steamG, { stroke: "#eef2f4", "stroke-width": 1.2, opacity: 0 });
      g.__out = keyAt(o && o.out, 0, 1);
      g.__place = (J, st) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === "laser_blade" ? st.prop : o) || {}, W = J.sw, t = (st && st.t) || 0;
        let i, ang;
        if (W) { i = W.hand; ang = W.aim; }
        else { i = cur.hand ?? 1; const h0 = J.hand[i], e0 = J.elbow[i]; ang = Math.atan2(h0[1] - e0[1], h0[0] - e0[0]) / D2R; }
        ang += cur.rot || 0;
        const h = J.hand[i], a = ang * D2R, gp = [h[0] + Math.cos(a) * SWG, h[1] + Math.sin(a) * SWG];
        g.setAttribute("transform", `translate(${P(gp)}) rotate(${n2(ang - 90)}) scale(${n2(cur.scale || 1)})`);
        const out = clamp01(keyAt(cur.out, t, 1) * (W ? W.out ?? 1 : 1)), heat = clamp01(keyAt(cur.heat, t, 0));
        g.__out = out;
        const Lb = SWB * (cur.len ?? 1) * (W ? W.len ?? 1 : 1) * out, fl = heat > 0.7 ? 1 + 0.12 * Math.sin(t * 41) : 1;
        const d = out > 0.01 ? `M0,0 L0,${n2(Lb)}` : "";
        glow.setAttribute("d", d); mid.setAttribute("d", d); core.setAttribute("d", d);
        glow.setAttribute("stroke", heatCol(heat, SH.seam, "#ffc56b", "#ff5a2a")); mid.setAttribute("stroke", heatCol(heat, SH.glow, "#fff0c0", "#ff9a5c")); core.setAttribute("stroke", heatCol(heat, "#ffffff", "#fffdf2", "#ffe7c8"));
        glow.setAttribute("stroke-width", n2(4.8 * fl)); glow.setAttribute("opacity", n2(0.3 + 0.12 * heat));
        const hotRoot = out < 0.05 ? heat : 0;
        ember.setAttribute("opacity", n2(hotRoot)); emberGlow.setAttribute("opacity", n2(0.35 * hotRoot));
        // steam rises in screen space off the slot while it cools
        const stOn = (cur.steam || hotRoot > 0.25) ? 1 : 0;
        steamG.setAttribute("transform", `rotate(${n2(-(ang - 90))})`);
        if (stOn) { const ph = (t * 1.6) % 1; steam.setAttribute("d", `M0,0 C${n2(-2 + 3 * ph)},${n2(-4 - 6 * ph)} ${n2(2.4 - 2 * ph)},${n2(-8 - 6 * ph)} ${n2(-0.6 + ph)},${n2(-13 - 8 * ph)} M2,-1 C${n2(3.6)},${n2(-5 - 5 * ph)} ${n2(0.8)},${n2(-9 - 6 * ph)} ${n2(2.6)},${n2(-14 - 7 * ph)}`); steam.setAttribute("opacity", n2(0.7 * (1 - ph) * Math.max(0.4, hotRoot || 0.6))); }
        else steam.setAttribute("opacity", 0);
        return true;
      };
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON) H2_MATRIX.WEAPON.laser_blade = { fam: "sword", len: SW_TIP }; // the fight matrix: a sword, one-handed
    // one-handed: in a sword pose the free (left) hand does not take the grip — it comes up in a guard by the chest (a limp_arm after
    // this item in the body list still wins: the crushed arm hangs)
    BODY.machine_shell.lockArm = (K, a, F) => {
      const pr = F && F.prop;
      if (!pr || pr.type !== "laser_blade" || !K.sw) return;
      const i = 1 - (K.sw.hand ?? 1), u = K.up, dn = mul(u, -1), perp = [-u[1], u[0]];
      if (K.view === "side") { const e = add(add(K.sh, mul(dn, 11.2)), mul(perp, 1.6)); K.elbow[i] = e; K.hand[i] = add(add(e, mul(perp, 3.8)), mul(u, 9.6)); return; } // the fist up by the chin, close in
      const sg = i === 0 ? -1 : 1;
      K.elbow[i] = add(add(K.sh, mul(perp, sg * 6.4)), mul(dn, 11.4));
      K.hand[i] = add(add(K.elbow[i], mul(perp, -sg * 3.2)), mul(u, 7.6));
    };
  }
  // ---- H2-SP01 engine pass A END (rig)
  // ---- H2-SP01 engine pass B (white security robots, 2026-11-19) — guide/robots.md "H2-SP01 security robots (engine pass B)".
  // Additive: new names only — BODY security_robot (a whole white robot drawn over the human joint rig, so every pose, cycle, strike,
  // grip and fall works on it), POSE robot_*, CYCLE robot_walk / robot_march / robot_run / robot_low. Nothing drawn before changes.
  const H2_SP01B = {};
  {
    const RC = { fill: "#eef3f6", far: "#d9e1e6", shade: "#cfd8de", seam: "#9aa6ae", light: "#7fd3ff", glow: "#9fe6ff", core: "#e9fbff",
      joint: "#2e3338", visor: "#172027", off: "#36424a", soot: "#25292c", scorch: "#6f5c48", wire: "#2b3136", cut: "#262c30" };
    H2_SP01B.RC = RC;
    const keyAt = H2_SP01.keyAt;
    const pth = (g, attrs) => el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs }, g);
    const nrm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const prp = (u) => [-u[1], u[0]];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // a closed outline through points [x, y, sharp?]: rounded through the points, a sharp corner where flagged (a cut end)
    const smoothPts = (pts) => {
      const n = pts.length; let d = "";
      for (let i = 0; i < n; i++) { const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n]; if (!i) d += `M${P(mid(a, b))}`; d += b[2] ? ` L${P(b)} L${P(mid(b, c))}` : ` Q${P(b)} ${P(mid(b, c))}`; }
      return d + " Z";
    };
    // the torso profile along the spine (s: 0 = hip, 1 = neck): side view front / back offsets, front view half width
    const PROF = { s: [0, 0.12, 0.3, 0.45, 0.62, 0.8, 0.92, 1], F: [3.4, 3.9, 2.9, 3.6, 4.9, 5.2, 4.6, 2.6], K: [4.2, 4.5, 3.1, 3.3, 3.9, 4.2, 4.0, 2.4], H: [5.6, 6.3, 4.6, 5.4, 6.8, 8.0, 8.3, 5.2] };
    const profAt = (k, s) => { const S = PROF.s, V = PROF[k]; if (s <= 0) return V[0]; for (let i = 1; i < S.length; i++) if (s <= S[i]) return lerp(V[i - 1], V[i], (s - S[i - 1]) / (S[i] - S[i - 1])); return V[V.length - 1]; };
    const CUT_S = 0.3; // the waist joint (where the blade cuts it in half)
    H2_SP01B.CUT_S = CUT_S;
    const spine = (J, s) => add(J.hip, mul(J.up, s * L.torso));
    const torsoOutline = (J, s0, s1, side) => {
      const u = J.up, p = prp(u), fr = (s) => (side ? profAt("F", s) : profAt("H", s)), bk = (s) => (side ? profAt("K", s) : profAt("H", s)), n = 8, pts = [];
      for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n); pts.push([...add(spine(J, s), mul(p, fr(s))), (i === 0 && s0 > 0) || (i === n && s1 < 1)]); }
      if (s1 >= 1) pts.push([...add(spine(J, 1), mul(u, 1.7)), false]);
      for (let i = n; i >= 0; i--) { const s = lerp(s0, s1, i / n); pts.push([...add(spine(J, s), mul(p, -bk(s))), (i === n && s1 < 1) || (i === 0 && s0 > 0)]); }
      if (s0 <= 0) pts.push([...add(spine(J, 0), mul(u, -1.9)), false]);
      return smoothPts(pts);
    };
    // the back half of the torso (side view shade)
    const torsoShade = (J, s0, s1) => {
      const u = J.up, p = prp(u), n = 6, pts = [];
      for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n); pts.push([...add(spine(J, s), mul(p, -0.6)), true]); }
      for (let i = n; i >= 0; i--) { const s = lerp(s0, s1, i / n); pts.push([...add(spine(J, s), mul(p, -profAt("K", s) + 0.7)), false]); }
      return smoothPts(pts);
    };
    const blob = (c, rx, ry, ang, r) => { // an irregular soot / scorch blotch (seeded r())
      const pts = [], k = 7; for (let i = 0; i < k; i++) { const a = (i / k) * 2 * Math.PI, j = 0.72 + 0.45 * r(); const x = Math.cos(a) * rx * j, y = Math.sin(a) * ry * j; pts.push([c[0] + x * Math.cos(ang) - y * Math.sin(ang), c[1] + x * Math.sin(ang) + y * Math.cos(ang), false]); }
      return smoothPts(pts);
    };
    const W_UP = 4.9, W_FORE = 4.4, W_THIGH = 6.4, W_SHIN = 5.6;
    // the colour of a cut face: white-hot → orange → dull red → dark metal over ~2.5 s
    const hexL = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = (s) => Math.round(((A >> s) & 255) + (((B >> s) & 255) - ((A >> s) & 255)) * u); return "#" + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, "0")).join(""); };
    const HOT = [[0, "#f4fcff"], [0.25, "#bfefff"], [0.6, "#ffb24a"], [1.4, "#c4502c"], [2.6, "#4a4f54"]];
    const hotCol = (tau) => { if (tau == null) return "#4a4f54"; if (tau <= 0) return HOT[0][1]; for (let i = 1; i < HOT.length; i++) if (tau <= HOT[i][0]) return hexL(HOT[i - 1][1], HOT[i][1], (tau - HOT[i - 1][0]) / (HOT[i][0] - HOT[i - 1][0])); return HOT[HOT.length - 1][1]; };
    H2_SP01B.hotCol = hotCol;
    // ---- one drawn robot body ("slot"): limbs, torso, head — the main body and each piece cut off it get one
    const mkLimb = (g) => { const G = el("g", {}, g); return { g: G, inkA: pth(G, { stroke: INK }), inkB: pth(G, { stroke: INK }), joint: el("circle", { r: 0, fill: RC.joint }, G),
      a: pth(G, { stroke: RC.fill }), b: pth(G, { stroke: RC.fill }), light: pth(G, { stroke: RC.light, "stroke-width": 0.55 }), end: pth(G, { fill: RC.fill, stroke: INK, "stroke-width": 1.05 }),
      endLine: pth(G, { stroke: RC.joint, "stroke-width": 0.6 }), pad: pth(G, { fill: RC.fill, stroke: INK, "stroke-width": 1.05 }), padLine: pth(G, { stroke: RC.seam, "stroke-width": 0.45 }),
      soot: pth(G, { fill: RC.soot, stroke: "none", opacity: 0.5 }), scorch: pth(G, { fill: RC.scorch, stroke: "none", opacity: 0.32 }) }; };
    function mkSlot(parent) {
      const g = el("g", {}, parent), S = { g, legs: [mkLimb(g), mkLimb(g)], arms: [mkLimb(g), mkLimb(g)], ord: null };
      const T = (S.torso = { g: el("g", {}, g) }), tg = T.g;
      T.neck = pth(tg, { stroke: INK, "stroke-width": 5.4 }); T.neckIn = pth(tg, { stroke: RC.joint, "stroke-width": 3.6 });
      T.body = pth(tg, { fill: RC.fill, stroke: INK, "stroke-width": 1.15 }); T.shade = pth(tg, { fill: RC.shade, stroke: "none", opacity: 0.75 });
      T.waist = pth(tg, { stroke: RC.joint, "stroke-width": 1.5 }); T.seam = pth(tg, { stroke: RC.seam, "stroke-width": 0.5 });
      T.light = pth(tg, { stroke: RC.light, "stroke-width": 0.6 }); T.soot = pth(tg, { fill: RC.soot, stroke: "none", opacity: 0.55 }); T.scorch = pth(tg, { fill: RC.scorch, stroke: "none", opacity: 0.32 });
      T.pock = pth(tg, { fill: RC.soot, stroke: RC.soot, "stroke-width": 0.35 }); T.torn = pth(tg, { fill: "#1d2226", stroke: INK, "stroke-width": 0.7 }); T.tornWire = pth(tg, { stroke: RC.light, "stroke-width": 0.5 });
      T.cut = pth(tg, { fill: RC.cut, stroke: INK, "stroke-width": 0.7 }); T.cutRim = pth(tg, { stroke: "#4a4f54", "stroke-width": 1.0 });
      T.wire = pth(tg, { stroke: RC.wire, "stroke-width": 0.75 }); T.wireLit = pth(tg, { stroke: RC.light, "stroke-width": 0.5 });
      const H = (S.head = { g: el("g", {}, g) }), hg = (H.in = el("g", {}, H.g));
      H.helm = pth(hg, { fill: RC.fill, stroke: INK, "stroke-width": 1.15 }); H.shade = pth(hg, { fill: RC.shade, stroke: "none", opacity: 0.7 });
      H.seam = pth(hg, { stroke: RC.seam, "stroke-width": 0.5 }); H.ear = pth(hg, { fill: RC.joint, stroke: INK, "stroke-width": 0.6 }); H.earLight = pth(hg, { fill: RC.light, stroke: "none" });
      H.visor = pth(hg, { fill: RC.visor, stroke: INK, "stroke-width": 0.8 }); H.glow = pth(hg, { stroke: RC.light, "stroke-width": 3.2, opacity: 0.4 });
      H.eye = pth(hg, { stroke: RC.glow, "stroke-width": 1.15 }); H.dot = el("circle", { r: 0, fill: "#ffffff" }, hg); H.flare = pth(hg, { stroke: "#ffffff", "stroke-width": 0.9, opacity: 0 });
      H.soot = pth(hg, { fill: RC.soot, stroke: "none", opacity: 0.55 }); H.pock = pth(hg, { fill: RC.soot, stroke: RC.soot, "stroke-width": 0.35 });
      H.cut = pth(hg, { fill: RC.cut, stroke: INK, "stroke-width": 0.7 }); H.cutRim = pth(hg, { stroke: "#4a4f54", "stroke-width": 1.0 });
      return S;
    }
    const clr = (...es) => es.forEach((e) => e.setAttribute("d", ""));
    function limbOff(Lm) { clr(Lm.inkA, Lm.inkB, Lm.a, Lm.b, Lm.light, Lm.end, Lm.endLine, Lm.pad, Lm.padLine, Lm.soot, Lm.scorch); Lm.joint.setAttribute("r", 0); }
    // a limb: root A → joint B → end C (arm: shoulder pad + mitt; leg: boot), widths wA / wB, fill col
    function drawLimb(Lm, A, B, C, wA, wB, col, kind, toe, dmg, seg0) {
      const d1 = nrm(sub(B, A)), d2 = nrm(sub(C, B));
      let Ce = C;
      if (kind === "leg") Ce = add(C, mul(nrm(sub(B, C)), 2.2)); // the shin runs into the boot
      Lm.inkA.setAttribute("d", `M${P(A)} L${P(B)}`); Lm.inkA.setAttribute("stroke-width", n2(wA + 1.9));
      Lm.inkB.setAttribute("d", `M${P(B)} L${P(Ce)}`); Lm.inkB.setAttribute("stroke-width", n2(wB + 1.9));
      Lm.joint.setAttribute("cx", n2(B[0])); Lm.joint.setAttribute("cy", n2(B[1])); Lm.joint.setAttribute("r", n2(Math.min(wA, wB) / 2 + 0.2));
      Lm.a.setAttribute("d", `M${P(A)} L${P(sub(B, mul(d1, 1.05)))}`); Lm.a.setAttribute("stroke-width", n2(wA)); Lm.a.setAttribute("stroke", col);
      Lm.b.setAttribute("d", `M${P(add(B, mul(d2, 1.05)))} L${P(Ce)}`); Lm.b.setAttribute("stroke-width", n2(wB)); Lm.b.setAttribute("stroke", col);
      const nB = prp(d2), off = mul(nB, -(wB / 2 - 1.15));
      Lm.light.setAttribute("d", `M${P(add(lerpP(B, Ce, 0.3), off))} L${P(add(lerpP(B, Ce, 0.78), off))}`);
      if (kind === "arm") {
        Lm.end.setAttribute("d", ell(C[0], C[1], 2.55, 2.55)); Lm.end.setAttribute("fill", col);
        Lm.endLine.setAttribute("d", `M${P(add(C, mul(prp(d2), 1.3)))} L${P(add(C, mul(d2, 1.4)))}`);
        Lm.pad.setAttribute("d", ell(A[0], A[1], 3.7, 3.7)); Lm.pad.setAttribute("fill", col);
        Lm.padLine.setAttribute("d", `M${P(add(A, mul(prp(d1), -2.4)))} Q${P(add(A, mul(d1, 1.8)))} ${P(add(A, mul(prp(d1), 2.4)))}`);
      } else {
        const d = nrm(sub(toe, C)), n = [d[1], -d[0]], q = (base, a, b) => P(add(add(base, mul(d, a)), mul(n, b)));
        Lm.end.setAttribute("d", `M${q(C, -2.6, -0.9)} L${q(C, -2.8, 4.4)} Q${q(C, -1.2, 5.4)} ${q(C, 1.2, 4.8)} L${q(toe, 1.0, 3.0)} Q${q(toe, 2.4, 2.4)} ${q(toe, 2.2, -0.9)} Z`);
        Lm.end.setAttribute("fill", col);
        Lm.endLine.setAttribute("d", `M${q(C, -2.2, 0.5)} L${q(toe, 1.8, 0.5)}`);
        Lm.pad.setAttribute("d", ""); Lm.padLine.setAttribute("d", "");
      }
      if (dmg && dmg.length) { // soot / scorch blotches seeded along the two segments
        let sd = "", sc = "";
        for (const b of dmg) { const [P0, P1, w] = b.seg ? [B, Ce, wB] : [A, B, wA], c = add(lerpP(P0, P1, b.u), mul(prp(nrm(sub(P1, P0))), b.v * w * 0.35)), ang = Math.atan2(P1[1] - P0[1], P1[0] - P0[0]);
          const pth2 = blob(c, b.rx * w * 0.9, b.ry * w * 0.42, ang, rng(b.seed)); if (b.scorch) sc += pth2 + " "; else sd += pth2 + " "; }
        Lm.soot.setAttribute("d", sd); Lm.scorch.setAttribute("d", sc);
      } else { Lm.soot.setAttribute("d", ""); Lm.scorch.setAttribute("d", ""); }
    }
    // the helmet seen at visor azimuth phi (deg: 90 = profile facing +x, 0 = at the lens, 180 = away): the dark visor band across the
    // front of a rounded white helmet, the eye strip glowing inside it
    const HELM = "M-8.2,-1.2 C-8.2,-8.6 -4.6,-10.2 0.2,-10.2 C5,-10.2 8.6,-8.6 8.6,-1.4 L8.4,4.2 C8.2,8.2 4.6,9.4 0.2,9.4 C-4.4,9.4 -8.0,8.2 -8.2,4.2 Z";
    const HELM_F = "M-8.4,-1.2 C-8.4,-8.6 -4.8,-10.2 0,-10.2 C4.8,-10.2 8.4,-8.6 8.4,-1.2 L8.3,4.2 C8.1,8.2 4.6,9.4 0,9.4 C-4.6,9.4 -8.1,8.2 -8.3,4.2 Z";
    function drawHead(Hd, J, look, show) {
      if (!show) { Hd.g.setAttribute("display", "none"); return; }
      Hd.g.removeAttribute("display");
      Hd.g.setAttribute("transform", `translate(${P(J.head.c)}) rotate(${n2(J.head.ang)})`);
      const view = J.view || "side", side = view === "side";
      Hd.helm.setAttribute("d", side ? HELM : HELM_F);
      let phi = view === "front" ? 0 : view === "back" ? 180 : 90 - (look.turn || 0);
      const R = side ? 8.5 : 8.4, a0 = Math.max(-88, phi - 64), a1 = Math.min(88, phi + 64), vis = a1 > a0 + 4;
      // the lit side: a shade crescent on the back of the helmet (side), the chin (front)
      Hd.shade.setAttribute("d", side ? "M-8.0,0.6 C-8.1,6.6 -5.4,9.1 -0.6,9.3 C-4.0,7.6 -6.2,4.6 -6.4,0.4 Z" : "M-7.6,4.4 C-6.6,8.0 -3.6,9.2 0,9.3 C3.6,9.2 6.6,8.0 7.6,4.4 C4.6,6.6 -4.6,6.6 -7.6,4.4 Z");
      // seams: a panel line over the crown and round the jaw; the ear module (side: one, toward the back of the visor; front / back: two)
      const ex = vis ? R * Math.sin(Math.max(-88, Math.min(88, phi - 112)) * D2R) : 0;
      Hd.seam.setAttribute("d", view === "back" ? "M0,-10 L0,9 M-7.8,-3.6 Q0,-5.2 7.8,-3.6" : side ? "M-7.8,-4.6 Q0.4,-6.6 8.3,-4.8 M-6.8,5.2 Q0.6,7.4 7.6,5.4" : "M-8,-4.4 Q0,-6.4 8,-4.4 M-6.6,6.2 Q0,8.2 6.6,6.2");
      if (side) { const ec = [Math.max(-5.6, Math.min(3.2, ex)), 0.9]; Hd.ear.setAttribute("d", ell(ec[0], ec[1], 2.3, 2.6)); Hd.earLight.setAttribute("d", ell(ec[0], ec[1], 0.7, 0.7)); }
      else { Hd.ear.setAttribute("d", ell(-8.4, 0.9, 1.1, 2.4) + " " + ell(8.4, 0.9, 1.1, 2.4)); Hd.earLight.setAttribute("d", view === "back" ? ell(0, -2, 0.8, 0.8) : ""); }
      const E = look.eye || { on: 1 };
      if (!vis || view === "back") { clr(Hd.visor, Hd.glow, Hd.eye, Hd.flare); Hd.dot.setAttribute("r", 0); return; }
      const x0 = R * Math.sin(a0 * D2R), x1 = R * Math.sin(a1 * D2R), y0 = -3.5, y1 = 1.7, rr = Math.min(1.7, (x1 - x0) / 2);
      Hd.visor.setAttribute("d", `M${n2(x0 + rr)},${y0} L${n2(x1 - rr)},${y0} Q${n2(x1)},${y0} ${n2(x1)},${n2(y0 + rr)} L${n2(x1)},${n2(y1 - rr)} Q${n2(x1)},${y1} ${n2(x1 - rr)},${y1} L${n2(x0 + rr)},${y1} Q${n2(x0)},${y1} ${n2(x0)},${n2(y1 - rr)} L${n2(x0)},${n2(y0 + rr)} Q${n2(x0)},${y0} ${n2(x0 + rr)},${y0} Z`);
      const s0 = x0 + Math.min(1.1, (x1 - x0) * 0.2), s1 = x1 - Math.min(0.9, (x1 - x0) * 0.2), ey = -0.9, on = E.on ?? 1, al = E.alert || 0;
      const sd = s1 > s0 + 0.2 ? `M${n2(s0)},${ey} L${n2(s1)},${ey}` : "";
      Hd.eye.setAttribute("d", sd); Hd.glow.setAttribute("d", on > 0.02 ? sd : "");
      Hd.eye.setAttribute("stroke", on > 0.02 ? hexL(RC.off, al > 0.5 ? "#ffffff" : RC.glow, Math.min(1, on)) : RC.off);
      Hd.eye.setAttribute("stroke-width", n2(1.15 + 0.35 * al));
      Hd.glow.setAttribute("stroke-width", n2(3.2 + 1.4 * al)); Hd.glow.setAttribute("opacity", n2(on * (0.38 + 0.4 * al)));
      Hd.glow.setAttribute("stroke", al > 0.5 ? "#bff2ff" : RC.light);
      if (E.scan != null && on > 0.3 && s1 > s0 + 1) { const x = lerp(s0, s1, 0.5 + 0.5 * Math.sin(E.scan)); Hd.dot.setAttribute("cx", n2(x)); Hd.dot.setAttribute("cy", ey); Hd.dot.setAttribute("r", n2(0.85 * on)); } else Hd.dot.setAttribute("r", 0);
      const fl = E.flare || 0, cx = (s0 + s1) / 2;
      Hd.flare.setAttribute("d", fl > 0.01 ? `M${n2(cx - 4 - 9 * fl)},${ey} L${n2(cx + 4 + 9 * fl)},${ey} M${n2(cx)},${n2(ey - 2.4 * fl)} L${n2(cx)},${n2(ey + 2.4 * fl)}` : "");
      Hd.flare.setAttribute("opacity", n2(Math.min(1, fl)));
    }
    // seeded damage layout for one robot: soot / scorch blotches per limb segment, torso, helmet; bullet pocks; a torn chest panel
    function damageOf(a, seed) {
      const burnt = a.burnt === true ? 1 : +a.burnt || 0, pocks = a.pocks === true ? 6 : +a.pocks || 0;
      if (!burnt && !pocks && !a.torn) return null;
      const r = rng(seed ^ 0x5bd1), D = { limbs: [[], [], [], []], torso: [], head: [], pocks: [], burnt };
      const nb = Math.round(burnt * 4);
      for (let li = 0; li < 4; li++) for (let k = 0; k < nb; k++) D.limbs[li].push({ seg: r() < 0.5 ? 1 : 0, u: 0.25 + 0.5 * r(), v: (r() - 0.5) * 0.8, rx: 1.6 + 2.2 * r(), ry: 1.0 + 0.3 * r(), seed: Math.floor(r() * 1e9), scorch: r() < 0.35 });
      for (let k = 0; k < nb + 1 && burnt; k++) D.torso.push({ s: 0.1 + 0.8 * r(), v: r() * 2 - 1, rx: 2 + 2.6 * r(), ry: 1.4 + 1.8 * r(), ang: r() * 3, seed: Math.floor(r() * 1e9), scorch: r() < 0.3 });
      if (burnt) for (let k = 0; k < 1 + Math.round(burnt); k++) D.head.push({ c: [-5 + 10 * r(), -7 + 9 * r()], rx: 2 + 2.2 * r(), ry: 1.4 + 1.6 * r(), ang: r() * 3, seed: Math.floor(r() * 1e9) });
      for (let k = 0; k < pocks; k++) D.pocks.push({ head: false, s: 0.35 + 0.6 * r(), v: r() * 1.6 - 0.8, c: [-5 + 10 * r(), -6 + 10 * r()], a: r() * 6 });
      D.torn = !!a.torn;
      return D;
    }
    const pockD = (c, a) => `${ell(c[0], c[1], 0.62, 0.62)} M${P(c)} l${n2(1.9 * Math.cos(a))},${n2(1.9 * Math.sin(a))} M${P(c)} l${n2(1.6 * Math.cos(a + 2.2))},${n2(1.6 * Math.sin(a + 2.2))} M${P(c)} l${n2(1.4 * Math.cos(a + 4.1))},${n2(1.4 * Math.sin(a + 4.1))}`;
    // draw a slot: show = { s0, s1 (torso span), legs: [b, b], arms: [b, b], head: b, cutTop?: tau | true, cutBottom?: tau | true,
    //   stumps: { arm: [tau|null, tau|null], neck: tau|null } }; look = { col, eye, turn, dmg }
    function drawBot(S, J, show, look) {
      const view = J.view || "side", side = view === "side", u = J.up, p = prp(u), near = 1;
      const key = side ? "s" : "f";
      if (S.ord !== key) { (side ? [S.legs[0].g, S.arms[0].g, S.torso.g, S.legs[1].g, S.arms[1].g, S.head.g] : [S.legs[0].g, S.legs[1].g, S.torso.g, S.arms[0].g, S.arms[1].g, S.head.g]).forEach((x) => S.g.appendChild(x)); S.ord = key; }
      const dmg = look.dmg, col = look.col || RC.fill;
      for (let i = 0; i < 2; i++) {
        const fc = side && i !== near ? RC.far : col;
        if (show.legs[i]) { const o = side ? [0, 0] : mul(p, i ? 3.1 : -3.1); drawLimb(S.legs[i], add(J.hip, o), add(J.knee[i], o), add(J.foot[i], o), W_THIGH, W_SHIN, fc, "leg", add(J.toe[i], o), dmg && dmg.limbs[2 + i]); }
        else limbOff(S.legs[i]);
        if (show.arms[i]) { const o = side ? [0, 0] : mul(p, i ? 6.5 : -6.5); drawLimb(S.arms[i], add(J.sh, o), add(J.elbow[i], o), add(J.hand[i], o), W_UP, W_FORE, fc, "arm", null, dmg && dmg.limbs[i]); }
        else limbOff(S.arms[i]);
      }
      const T = S.torso, s0 = show.s0 ?? 0, s1 = show.s1 ?? 1;
      if (s1 > s0) {
        T.body.setAttribute("d", torsoOutline(J, s0, s1, side)); T.body.setAttribute("fill", col);
        T.shade.setAttribute("d", side ? torsoShade(J, s0, s1) : "");
        const inS = (s) => s >= s0 - 1e-6 && s <= s1 + 1e-6;
        const w0 = side ? profAt("F", CUT_S) : profAt("H", CUT_S), w1 = side ? profAt("K", CUT_S) : profAt("H", CUT_S), Bw = spine(J, CUT_S);
        T.waist.setAttribute("d", inS(CUT_S) && s0 < CUT_S - 0.01 && s1 > CUT_S + 0.01 ? `M${P(add(Bw, mul(p, w0 - 0.5)))} L${P(add(Bw, mul(p, -w1 + 0.5)))}` : "");
        const L2 = (sa, oa, sb, ob) => (inS(sa) && inS(sb) ? `M${P(add(spine(J, sa), mul(p, oa)))} L${P(add(spine(J, sb), mul(p, ob)))}` : "");
        if (view === "back") { T.seam.setAttribute("d", L2(0.36, 0, 0.95, 0) + " " + L2(0.62, -6.2, 0.62, 6.2)); T.light.setAttribute("d", L2(0.45, 0, 0.85, 0)); }
        else if (side) { T.seam.setAttribute("d", L2(0.4, 1.4, 0.9, 1.0) + " " + L2(0.12, -3.6, 0.12, 3.2)); T.light.setAttribute("d", L2(0.45, -1.6, 0.86, -1.4)); }
        else { T.seam.setAttribute("d", L2(0.36, 0, 0.95, 0) + " " + L2(0.62, -6.0, 0.62, 6.0) + " " + L2(0.12, -5.6, 0.12, 5.6)); T.light.setAttribute("d", L2(0.86, -2.0, 0.7, -5.6) + " " + L2(0.86, 2.0, 0.7, 5.6)); }
        // damage on the torso
        if (dmg) {
          let sd = "", sc = "", pk = "";
          for (const b of dmg.torso) { if (!inS(b.s)) continue; const w = side ? (b.v > 0 ? profAt("F", b.s) : profAt("K", b.s)) : profAt("H", b.s), c = add(spine(J, b.s), mul(p, b.v * w * 0.55)), pth2 = blob(c, b.rx, b.ry, b.ang, rng(b.seed)); if (b.scorch) sc += pth2 + " "; else sd += pth2 + " "; }
          for (const q of dmg.pocks) { if (q.head || !inS(q.s)) continue; const w = side ? profAt("F", q.s) : profAt("H", q.s); pk += pockD(add(spine(J, q.s), mul(p, q.v * w * 0.6)), q.a) + " "; }
          T.soot.setAttribute("d", sd); T.scorch.setAttribute("d", sc); T.pock.setAttribute("d", pk);
          if (dmg.torn && inS(0.62) && view !== "back") {
            const c = add(spine(J, 0.62), mul(p, side ? 2.0 : 0.6)), q = (a, b) => P(add(add(c, mul(u, a)), mul(p, b)));
            T.torn.setAttribute("d", `M${q(3.2, -1.6)} L${q(2.2, 0.4)} L${q(3.0, 2.2)} L${q(0.8, 2.8)} L${q(-1.4, 2.0)} L${q(-2.8, 0.2)} L${q(-1.6, -1.8)} L${q(0.4, -1.2)} Z`);
            T.tornWire.setAttribute("d", `M${q(0.6, 0.4)} Q${q(-1.6, 3.6)} ${q(-3.6, 3.0)} M${q(1.4, -0.4)} Q${q(2.4, 3.4)} ${q(0.2, 4.4)}`);
          } else clr(T.torn, T.tornWire);
        } else clr(T.soot, T.scorch, T.pock, T.torn, T.tornWire);
      } else clr(T.body, T.shade, T.waist, T.seam, T.light, T.soot, T.scorch, T.pock, T.torn, T.tornWire);
      // the neck (graphite) under the helmet
      if (show.head && s1 >= 1) { const nd = `M${P(add(J.neck, mul(u, -0.6)))} L${P(add(J.neck, mul(u, 2.8)))}`; T.neck.setAttribute("d", nd); T.neckIn.setAttribute("d", nd); } else clr(T.neck, T.neckIn);
      // cut faces, stumps, loose wires
      let cd = "", rd = "", wd = "", wl = "", rimTau = null;
      const capAt = (s, tau, dirU) => { // an elliptic cut face across the torso at s
        const wf = side ? profAt("F", s) : profAt("H", s), wb = side ? profAt("K", s) : profAt("H", s), c = add(spine(J, s), mul(p, (wf - wb) / 2)), rx = (wf + wb) / 2 - 0.3, ry = 1.25;
        const pts = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; pts.push([...add(add(c, mul(p, Math.cos(a) * rx)), mul(u, Math.sin(a) * ry)), false]); }
        cd += smoothPts(pts) + " "; rd += smoothPts(pts) + " "; rimTau = tau === true ? null : tau;
        const w0 = add(c, mul(p, rx * 0.35)), w1 = add(c, mul(p, -rx * 0.3));
        wd += `M${P(w0)} q${P(add(mul(u, 3.2 * dirU), mul(p, 1.4)))} ${P(add(mul(u, 4.2 * dirU), mul(p, 2.6)))} `; wl += `M${P(w1)} q${P(add(mul(u, 2.6 * dirU), mul(p, -1.2)))} ${P(add(mul(u, 3.8 * dirU), mul(p, -0.4)))} `;
      };
      if (show.cutTop != null && show.cutTop !== false) capAt(s1, show.cutTop, 1);
      if (show.cutBottom != null && show.cutBottom !== false) capAt(s0, show.cutBottom, -1);
      for (let i = 0; i < 2; i++) { const tau = show.stumps && show.stumps.arm ? show.stumps.arm[i] : null; if (tau == null) continue;
        const o = side ? [0, 0] : mul(p, i ? 6.5 : -6.5), c = add(J.sh, o); cd += ell(c[0], c[1], 2.5, 2.5) + " "; rd += ell(c[0], c[1], 2.5, 2.5) + " "; rimTau = tau === true ? null : tau;
        wd += `M${P(c)} q${P(add(mul(u, -2), mul(p, 2.6)))} ${P(add(mul(u, -4.2), mul(p, 3.6)))} `; wl += `M${P(add(c, mul(p, -0.8)))} q${P(add(mul(u, -2.8), mul(p, 0.6)))} ${P(add(mul(u, -4.8), mul(p, -0.8)))} `; }
      if (show.stumps && show.stumps.neck != null) { const c = add(J.neck, mul(u, 0.8)), pts = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; pts.push([...add(add(c, mul(p, Math.cos(a) * 2.6)), mul(u, Math.sin(a) * 1.1)), false]); }
        cd += smoothPts(pts) + " "; rd += smoothPts(pts) + " "; rimTau = show.stumps.neck === true ? null : show.stumps.neck;
        wd += `M${P(c)} q${P(add(mul(u, 2.4), mul(p, 1.2)))} ${P(add(mul(u, 4.0), mul(p, 2.6)))} `; wl += `M${P(c)} q${P(add(mul(u, 2.8), mul(p, -1.0)))} ${P(add(mul(u, 3.6), mul(p, -2.4)))} `; }
      T.cut.setAttribute("d", cd); T.cutRim.setAttribute("d", rd); T.cutRim.setAttribute("stroke", hotCol(rimTau)); T.wire.setAttribute("d", wd); T.wireLit.setAttribute("d", wl);
      T.wireLit.setAttribute("opacity", rimTau != null && rimTau < 2.5 ? 1 : 0.5);
      // the head
      drawHead(S.head, J, look, show.head);
      const Hd = S.head;
      if (show.head && dmg) { let sd = "", pk = ""; for (const b of dmg.head) sd += blob(b.c, b.rx, b.ry, b.ang, rng(b.seed)) + " "; for (const q of dmg.pocks) if (q.head) pk += pockD(q.c, q.a) + " "; Hd.soot.setAttribute("d", sd); Hd.pock.setAttribute("d", pk); }
      else clr(Hd.soot, Hd.pock);
      if (show.head && show.headCut != null) { const pts = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; pts.push([Math.cos(a) * 3.4, 9.2 + Math.sin(a) * 1.2, false]); } const d = smoothPts(pts); Hd.cut.setAttribute("d", d); Hd.cutRim.setAttribute("d", d); Hd.cutRim.setAttribute("stroke", hotCol(show.headCut === true ? null : show.headCut)); }
      else clr(Hd.cut, Hd.cutRim);
    }
    H2_SP01B.mkSlot = mkSlot; H2_SP01B.drawBot = drawBot;
    // ---- eye strip state at time t: keys "on" | "alert" | "off" | "flicker" | "scan" (a value or [[t, state], …], stepped);
    // `scan: true` adds the sweeping dot while on. A kill switches it: shot through the strip = a white pop then dark; cut / run
    // through = a stutter, then dark; anything else = dark.
    const stepState = (k, t) => { if (!Array.isArray(k)) return [k || "on", -1e9]; let v = "on", tk = -1e9; for (const q of k) if (t >= q[0]) { v = q[1]; tk = q[0]; } return [v, tk]; };
    const flick = (t, sd) => (Math.sin(t * 37.1 + sd) * Math.sin(t * 13.3 + 1.7 * sd) > -0.15 ? 1 : 0.08);
    function eyeAt(a, t, seed) {
      const D = a._death, sd = (seed % 97) / 13;
      if (D && D.kind !== "arm" && t >= D.t) {
        const tau = t - D.t;
        if (D.kind === "eye") return tau < 0.07 ? { on: 1, alert: 1, flare: 1 } : { on: 0 };
        if (D.kind === "chest" || D.kind === "waist" || D.kind === "head") return tau < 0.6 ? { on: 0.85 * flick(t, sd) * (1 - tau / 0.75) } : { on: 0 };
        return { on: tau < 0.05 ? 1 : 0 };
      }
      const [v, tk] = stepState(a.eye, t), scan = a.scan || v === "scan" ? t * (a.scanRate || 2.2) + sd : null;
      if (v === "off") return { on: 0 };
      if (v === "flicker") return { on: flick(t, sd) };
      if (v === "alert") { const k = clamp01((t - tk) / 0.18); return { on: 1, alert: k, flare: t - tk < 0.45 ? Math.max(0, 1 - (t - tk) / 0.45) * k : 0, scan: null }; }
      return { on: 1, scan };
    }
    H2_SP01B.eyeAt = eyeAt;
    // ---- the cut-off pieces: snapshot J0 (figure units at the cut, from stage.js) → world (D.w) → falls → this frame's figure units
    const toW = (w, p) => [w.x + w.f * w.s * p[0], w.y + w.s * p[1]];
    function mapJ(J0, w, fnW, toL) {
      const m = (q) => toL(fnW(toW(w, q))), J = { view: J0.view, hip: m(J0.hip), neck: m(J0.neck), sh: m(J0.sh), knee: J0.knee.map(m), foot: J0.foot.map(m), toe: J0.toe.map(m), elbow: J0.elbow.map(m), hand: J0.hand.map(m) };
      const hc = m(J0.head.c), ha = J0.head.ang * D2R, hx = m(add(J0.head.c, [Math.cos(ha), Math.sin(ha)]));
      J.head = { c: hc, ang: Math.atan2(hx[1] - hc[1], hx[0] - hc[0]) / D2R };
      J.up = nrm(sub(m(add(J0.hip, J0.up)), J.hip));
      return J;
    }
    // the upper half after a waist cut: slides off the cut, topples away from the blade (dir), drops and lands on the floor
    function topFall(D) {
      if (D._top) return D._top;
      const J0 = D.J0, w = D.w, dir = D.dir || 1, pv = toW(w, spine(J0, CUT_S)), th = dir * 92 * D2R;
      const pts = [[pv, 4.6], ...[J0.neck, J0.sh, ...J0.elbow].map((q) => [toW(w, q), 3.4]), ...J0.hand.map((q) => [toW(w, q), 2.6]), [toW(w, J0.head.c), 9.6]];
      const lo = Math.max(...pts.map(([q, r]) => rotP(q, pv, th)[1] + r * w.s));
      return (D._top = { pv, th, dx: dir * 20 * w.s, dy: w.y - 0.4 * w.s - lo });
    }
    function topW(D, tau) {
      const T = topFall(D), w = D.w, dir = D.dir || 1, du = 0.68, u = clamp01(tau / du);
      const th = T.th * Math.pow(smooth(u), 1.3), slide = smooth(clamp01(tau / 0.14)) * 4 * w.s * dir;
      let ox = slide + T.dx * smooth(u), oy = T.dy * u * u, wob = 0;
      if (tau > du) { const b = tau - du; if (b < 0.32) { const k = Math.sin((Math.PI * b) / 0.32) * (1 - b / 0.32); oy -= 2.4 * w.s * k; wob = dir * 3 * k * D2R; } }
      return (q) => add(rotP(q, T.pv, th + wob), [ox, oy]);
    }
    // an arm cut off at the shoulder: thrown a little, turns, drops flat on the floor
    function armFall(E) {
      if (E._fall) return E._fall;
      const J0 = E.J0, w = E.w, i = E.hand, dir = E.dir || 1, A = toW(w, J0.sh), B = toW(w, J0.elbow[i]), C = toW(w, J0.hand[i]), pv = B;
      const a0 = Math.atan2(C[1] - A[1], C[0] - A[0]); let th = dir * 115 * D2R; const a1 = a0 + th, snap = Math.round(a1 / Math.PI) * Math.PI; th += snap - a1;
      const lo = Math.max(...[[A, 3.6], [B, 3], [C, 2.6]].map(([q, r]) => rotP(q, pv, th)[1] + r * w.s));
      return (E._fall = { pv, th, dx: E.land != null ? E.land + dir * 14 * w.s - pv[0] : dir * 16 * w.s, dy: w.y - 0.3 * w.s - lo }); // E.land: where the robot itself ends up (the arm lands clear behind it)
    }
    function armW(E, tau) {
      const T = armFall(E), w = E.w, du = 0.5, u = clamp01(tau / du);
      let oy = T.dy * u * u, wob = 0;
      if (tau > du) { const b = tau - du; if (b < 0.24) { const k = Math.sin((Math.PI * b) / 0.24) * (1 - b / 0.24); oy -= 2 * w.s * k; wob = (E.dir || 1) * 6 * k * D2R; } }
      return (q) => add(rotP(q, T.pv, T.th * smooth(u) + wob), [T.dx * u, oy]);
    }
    // the head cut off: up, over and down in an arc, a bounce, a short roll
    function headW(D, tau) {
      const J0 = D.J0, w = D.w, dir = D.dir || 1, hc = toW(w, J0.head.c), du = 0.58, u = clamp01(tau / du), yR = w.y - 8.6 * w.s;
      const xF = D.neckLand != null ? Math.max(30 * w.s, dir * (D.neckLand + dir * 12 * w.s - hc[0])) : 44 * w.s; // past where its own neck ends up
      let x = dir * xF * u, y = (yR - hc[1]) * u - 19 * w.s * 4 * u * (1 - u), th = dir * 230 * D2R * u;
      if (tau > du) { const b = clamp01((tau - du) / 0.4), e = 1 - (1 - b) * (1 - b); x += dir * 14 * w.s * e; th += dir * 75 * D2R * e; y -= 3 * w.s * Math.sin(Math.PI * clamp01((tau - du) / 0.18)) * (tau - du < 0.18 ? 1 : 0); }
      return (q) => add(rotP(q, hc, th), [x, y]);
    }
    const HIDE = ["body", "halo", "fingers", "armTop", "armTopHand", "head", "underG", "zz"];
    // BODY security_robot { eye?: "on" | "alert" | "off" | "flicker" | "scan" | [[t, state], …], scan?: true, scanRate?, turn?: deg | [[t, deg], …]
    //   (the head turned from its profile toward the lens: 90 = looking straight out of the screen), color?, burnt?: true | 0..1,
    //   pocks?: true | n, torn?: true, missing?: ["arm0", "arm1", "leg0", "leg1", "head", "upper", "lower"] } — a white high-tech security
    //   robot (H2-SP01): thick white rounded limb shells over the joints (graphite joint rings, a pale-blue light line along each forearm /
    //   shin), a white torso with a waist joint, shoulder pads, mitts and boots, a rounded white helmet with a dark visor band and the
    //   pale-blue eye strip. stage.js writes `_death` / `_armsOff` (the cuts: waist, head, arm, eye shot, chest) — see guide/robots.md.
    BODY.security_robot = {
      over: true,
      make: (F, a, g) => ({ g, seed: hash(String((F.spec && F.spec.id) || "robot") + ":" + (a.seed ?? "")), hid: false, main: null, top: null, armS: [null, null], headS: null, dmg: undefined }),
      draw: (o, J, a, st, F) => {
        if (!o.hid && F) { for (const k of HIDE) if (F[k]) F[k].setAttribute("display", "none"); (F.hands || []).forEach((h) => h.setAttribute("display", "none")); o.hid = true; }
        if (!o.main) o.main = mkSlot(o.g);
        if (o.dmg === undefined) o.dmg = damageOf(a, o.seed);
        const t = (st && st.t) || 0, s = ((st && st.s) || 1) * ((F && F.spec.height) || 1), f = st && st.face === -1 ? -1 : 1;
        const toL = (W) => [(W[0] - st.x) / (f * s), (W[1] - st.y) / s];
        const miss = new Set(a.missing || []), D = a._death && t >= a._death.t ? a._death : null, tau = D ? t - D.t : null;
        const look = { col: a.color || RC.fill, eye: eyeAt(a, t, o.seed), turn: keyAt(a.turn, t, 0), dmg: o.dmg };
        const offs = (a._armsOff || []).filter((E) => t >= E.t);
        const show = { s0: miss.has("lower") ? CUT_S : 0, s1: miss.has("upper") ? CUT_S : 1, legs: [!miss.has("leg0") && !miss.has("lower"), !miss.has("leg1") && !miss.has("lower")],
          arms: [!miss.has("arm0") && !miss.has("upper"), !miss.has("arm1") && !miss.has("upper")], head: !miss.has("head") && !miss.has("upper"), stumps: { arm: [null, null], neck: null } };
        if (miss.has("upper")) show.cutTop = true; if (miss.has("lower")) show.cutBottom = true;
        if (miss.has("head") && !miss.has("upper")) show.stumps.neck = true;
        for (const i of [0, 1]) if (miss.has("arm" + i) && !miss.has("upper")) show.stumps.arm[i] = true;
        for (const E of offs) { show.arms[E.hand] = false; show.stumps.arm[E.hand] = t - E.t; }
        if (D && D.kind === "waist") { show.s1 = CUT_S; show.arms = [false, false]; show.head = false; show.cutTop = tau; show.stumps.arm = [null, null]; show.stumps.neck = null; }
        if (D && D.kind === "head") { show.head = false; show.stumps.neck = tau; }
        drawBot(o.main, J, show, look);
        // the upper half (waist cut)
        if (D && D.kind === "waist") {
          if (!o.top) o.top = mkSlot(o.g);
          o.top.g.removeAttribute("display");
          const Jt = mapJ(D.J0, D.w, topW(D, tau), toL), sh2 = { s0: CUT_S, s1: 1, legs: [false, false], arms: [true, true], head: true, cutBottom: tau, stumps: { arm: [null, null], neck: null } };
          for (const E of (a._armsOff || []).filter((E2) => E2.t <= D.t)) { sh2.arms[E.hand] = false; sh2.stumps.arm[E.hand] = t - E.t; }
          drawBot(o.top, Jt, sh2, { ...look, eye: look.eye });
        } else if (o.top) o.top.g.setAttribute("display", "none");
        // a cut-off head
        if (D && D.kind === "head") {
          if (!o.headS) o.headS = mkSlot(o.g);
          o.headS.g.removeAttribute("display");
          drawBot(o.headS, mapJ(D.J0, D.w, headW(D, tau), toL), { s0: 1, s1: 1, legs: [false, false], arms: [false, false], head: true, headCut: tau, stumps: { arm: [null, null], neck: null } }, { ...look, eye: { on: 0 } });
        } else if (o.headS) o.headS.g.setAttribute("display", "none");
        // cut-off arms
        for (const i of [0, 1]) {
          const E = offs.find((q) => q.hand === i);
          if (!E) { if (o.armS[i]) o.armS[i].g.setAttribute("display", "none"); continue; }
          if (!o.armS[i]) o.armS[i] = mkSlot(o.g);
          o.armS[i].g.removeAttribute("display");
          const arms = [false, false], st2 = [null, null]; arms[i] = true; st2[i] = t - E.t; // the severed end glows too
          drawBot(o.armS[i], mapJ(E.J0, E.w, armW(E, t - E.t), toL), { s0: 1, s1: 1, legs: [false, false], arms, head: false, stumps: { arm: st2, neck: null } }, look);
        }
      },
    };
    // ---- poses (facing right; arm 1 = the near / striking arm)
    Object.assign(POSE, {
      robot_stand: () => ({ lean: 0, legs: [{ a: 5, k: 0 }, { a: -5, k: 0 }], arms: [{ a: 4, e: 5 }, { a: -3, e: 7 }] }),
      robot_stand_front: () => ({ view: "front", legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 8, e: -2 }, { a: 8, e: -2 }] }),
      robot_stand_back: () => ({ view: "back", legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 8, e: -2 }, { a: 8, e: -2 }] }),
      robot_ready: () => ({ lean: 8, bob: 3, legs: [{ a: 16, k: 14 }, { a: -14, k: 8 }], arms: [{ a: 46, e: 62 }, { a: 30, e: 72 }] }),
      robot_swing_wind: () => ({ lean: -8, ht: -4, legs: [{ a: 18, k: 10 }, { a: -16, k: 4 }], arms: [{ a: 42, e: 34 }, { a: -150, e: -12 }] }),
      robot_swing: () => ({ lean: 16, ht: 6, legs: [{ a: 30, k: 16 }, { a: -26, k: 0 }], arms: [{ a: -40, e: 12 }, { a: 102, e: 0 }] }),
      robot_punch_wind: () => ({ lean: -4, legs: [{ a: 16, k: 10 }, { a: -16, k: 4 }], arms: [{ a: 62, e: 52 }, { a: -40, e: 112 }] }),
      robot_punch: () => ({ lean: 14, legs: [{ a: 28, k: 14 }, { a: -24, k: 0 }], arms: [{ a: -20, e: 30 }, { a: 88, e: 0 }] }),
      robot_grab: () => ({ lean: 12, legs: [{ a: 20, k: 10 }, { a: -18, k: 4 }], arms: [{ a: 74, e: 16 }, { a: 84, e: 8 }] }),
      robot_tear: () => ({ lean: -12, ht: -6, legs: [{ a: 24, k: 14 }, { a: -12, k: 6 }], arms: [{ a: 50, e: 30 }, { a: -64, e: -46 }] }),
      robot_twist: () => ({ lean: 10, bob: 4, legs: [{ a: 22, k: 20 }, { a: -20, k: 6 }], arms: [{ a: 58, e: 52 }, { a: 40, e: 72 }] }),
      robot_slumped: () => ({ lean: 58, bob: 22, ht: 34, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ a: 8, e: 4 }, { a: 2, e: 6 }] }),
      robot_lie_back: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: 3.5, legs: [{ a: 4, k: 2 }, { a: -4, k: 2 }], arms: [{ a: 18, e: 6 }, { a: -8, e: 6 }] }),
      robot_lie_front: () => ({ lean: 0, rot: 90, pivot: [0, 0], lift: 3.5, ht: -60, legs: [{ a: 4, k: 6 }, { a: -6, k: 10 }], arms: [{ a: 150, e: 10 }, { a: 120, e: 30 }] }),
    });
    // ---- gaits: stiff, upright, mechanical (the stage registers them as gaits robot_walk / march / robot_run / low_run)
    Object.assign(CYCLE, {
      robot_walk(ph) { const th = ph * 2 * Math.PI; return { lean: 2, bob: -0.9 * Math.abs(Math.cos(th)), legs: [0, Math.PI].map((off) => ({ a: 17 * Math.sin(th + off), k: 14 * Math.max(0, Math.sin(th + off + 1.3)) })), arms: [0, Math.PI].map((off) => ({ a: -8 * Math.sin(th + off) + 3, e: 6 })) }; },
      robot_march(ph) { const th = ph * 2 * Math.PI; return { lean: 0, bob: -1.3 * Math.abs(Math.cos(th)), legs: [0, Math.PI].map((off) => ({ a: 22 * Math.sin(th + off), k: 10 * Math.max(0, Math.sin(th + off + 1.3)) })), arms: [0, Math.PI].map((off) => ({ a: -24 * Math.sin(th + off) + 2, e: 3 })) }; },
      robot_run(ph) { const th = ph * 2 * Math.PI; return { lean: 15, bob: -3 * Math.abs(Math.sin(th)) + 1.4, legs: [0, Math.PI].map((off) => ({ a: 36 * Math.sin(th + off) + 6, k: 60 * Math.max(0, Math.sin(th + off + 1.1)) + 8 })), arms: [0, Math.PI].map((off) => ({ a: -38 * Math.sin(th + off) + 8, e: 84 })) }; },
      robot_low(ph) { const th = ph * 2 * Math.PI; return { lean: 36, bob: 13 - 2 * Math.abs(Math.sin(th)), ht: -30, legs: [0, Math.PI].map((off) => ({ a: 30 * Math.sin(th + off) + 24, k: 44 + 36 * Math.max(0, Math.sin(th + off + 1.1)) })), arms: [0, Math.PI].map((off) => ({ a: -62 + 8 * Math.sin(th + off), e: 12 })) }; },
    });
    POSE.robot_low = () => CYCLE.robot_low(0.25); // the fast-and-low crouch held still (a pose, before / after a low_run)
    H2_SP01B.isRobotSpec = (spec) => !!(spec && (spec.body || []).some((b) => b && b.type === "security_robot"));
  }
  // ---- H2-SP01 engine pass B END (rig)
  // ---- H2-SP01 engine pass C (drones, 2026-11-19) — guide/robots.md "H2-SP01 drones and the swarm (engine pass C)". Additive: two NEW
  // sword poses for a blade cut at a drone in the air (no existing pose changes): sword_cut_over (a flat cut over the head, the blade level
  // at ≈ 1.2 figure heights; wind sword_side_wind) and sword_cut_rise (the rising cut overhead, the blade slanting up to ≈ 1.45 figure
  // heights; wind sword_low).
  if (H2_E026SW.SWP) {
    const SWP = H2_E026SW.SWP, LUNGE = H2_E026SW.LUNGE;
    POSE.sword_cut_over = () => SWP({ lean: -6, bob: 4, ht: -12, legs: LUNGE }, [22, -110], -12);
    POSE.sword_cut_rise = () => SWP({ lean: -10, bob: 3, ht: -14, legs: LUNGE }, [24, -104], -50);
  }
  // ---- H2-SP01 engine pass C END (rig)
  // ---- H2-SP01 engine pass E (rig, 2026-11-19) — guide/cast-items.md "H2-SP01 machine items" (pass E keys) + guide/set-pieces.md "H2-SP01 set
  // pieces (engine pass E)". Additive: time keys on Nine's items (an item without them draws exactly as before) + four new props.
  {
    const keyAt = H2_SP01.keyAt;
    const stepAt = (v, t, d) => { if (!Array.isArray(v) || !v.length || !Array.isArray(v[0])) return v ?? d; let r = d; for (const q of v) if (t >= q[0]) r = q[1]; return r; };
    // machine_face: eye?: "blue" | "off" | [[t, "blue" | "off"], …] (stepped), power?: 0..1 | [[t, v], …] (the eye glow dims: shutdown)
    const mf0 = BODY.machine_face;
    BODY.machine_face = {
      ...mf0,
      draw: (o, J, a, st, F) => {
        const t = (st && st.t) || 0, keyed = Array.isArray(a.eye) || a.power != null;
        if (!keyed) return mf0.draw(o, J, a, st, F);
        const eye = Array.isArray(a.eye) ? stepAt(a.eye, t, "blue") : a.eye;
        mf0.draw(o, J, { ...a, eye }, st, F);
        const pw = clamp01(keyAt(a.power, t, 1));
        if (pw < 0.999 && eye !== "off") { o.glow.setAttribute("opacity", n2(Number(o.glow.getAttribute("opacity") || 0) * pw)); o.core.setAttribute("opacity", n2(Number(o.core.getAttribute("opacity") || 0) * pw)); if (pw < 0.05) { o.iris.setAttribute("fill", "#4a5258"); o.iris.setAttribute("stroke", INK); } }
      },
    };
    // machine_shell: power?: 0..1 | [[t, v], …] (the cell's glow through the chest plate dims), darkAt?: [[t, [part names]], …] (the parts that go
    //   dead grey from t on — the Day-0 blast door crushing the laser arm: `darkAt: [[3.2, ["forearm_l"]]]`)
    const ms0 = BODY.machine_shell;
    BODY.machine_shell = {
      ...ms0,
      draw: (o, J, a, st, F) => {
        const t = (st && st.t) || 0;
        if (a.power == null && !a.darkAt) return ms0.draw(o, J, a, st, F);
        const dk = a.darkAt ? [...(a.dark || []), ...stepAt(a.darkAt, t, [])] : a.dark;
        ms0.draw(o, J, { ...a, dark: dk }, st, F);
        const pw = clamp01(keyAt(a.power, t, 1));
        if (pw < 0.999) { o.cellGlow.setAttribute("opacity", n2(Number(o.cellGlow.getAttribute("opacity") || 0) * pw)); o.cell.setAttribute("opacity", n2(Number(o.cell.getAttribute("opacity") || 0) * Math.max(0.15, pw))); o.crackGlow.setAttribute("opacity", n2(0.8 * pw)); }
      },
    };
    // arm_scar `bold` + stitches: [[t, n], …] — the stitches go in one by one (Day 14: Sara sews the torn forearm)
    const as0 = BODY.arm_scar;
    BODY.arm_scar = {
      ...as0,
      make: (F, a, g) => (Array.isArray(a.stitches) ? { ...as0.make(F, { ...a, stitches: Math.max(1, ...a.stitches.map((q) => q[1])) }, g), _keys: a.stitches } : as0.make(F, a, g)),
      draw: (o, J, a, st, F) => {
        if (!o._keys) return as0.draw(o, J, a, st, F);
        const N = Math.max(1, ...o._keys.map((q) => q[1])), n = Math.round(stepAt(o._keys, (st && st.t) || 0, 0));
        o.n = N; as0.draw(o, J, { ...a, stitches: N }, st, F);
        if (o.bold && o.st) { const d = o.st.getAttribute("d") || "", parts = d.split(/(?=M)/).slice(0, n).join(""); o.st.setAttribute("d", parts); o.stb.setAttribute("d", parts); }
      },
    };
    // PROPS (held in the hand, or a free `prop` object):
    // usb_drive — the small black drive (Day 30: the virus's first version copied onto it)
    PROPS.usb_drive = (g) => { el("rect", { x: -0.6, y: -1.6, width: 4.4, height: 1.9, rx: 0.45, fill: "#1d1f22", stroke: INK, "stroke-width": 0.5 }, g); el("rect", { x: 3.8, y: -1.25, width: 1.5, height: 1.2, fill: "#c4cacf", stroke: INK, "stroke-width": 0.35 }, g); el("circle", { cx: 0.2, cy: -0.65, r: 0.28, fill: "#7fd3ff" }, g); };
    // sample_bag — Sara's white insulated cold-sample bag on a strap (o.color, o.strap: false = no strap loop)
    PROPS.sample_bag = (g, o) => { const c = (o && o.color) || "#eef1f2"; if (!o || o.strap !== false) el("path", { d: "M-2.6,0 C-2.6,-7.5 6.6,-7.5 6.6,0", fill: "none", stroke: "#3a3f44", "stroke-width": 1.1 }, g); el("rect", { x: -5.2, y: -0.6, width: 14.4, height: 9.8, rx: 1.8, fill: c, stroke: INK, "stroke-width": 1 }, g); el("path", { d: "M-4.6,1.4 L8.6,1.4", stroke: "#9aa6ae", "stroke-width": 0.6 }, g); el("rect", { x: -4.2, y: 3.4, width: 3.4, height: 2.4, rx: 0.4, fill: "#2f9fd6", stroke: INK, "stroke-width": 0.35 }, g); el("path", { d: "M8.2,1.4 L8.2,3.2", stroke: "#3a3f44", "stroke-width": 0.7 }, g); };
    // suture — the curved needle in the fingers with black thread trailing (Day 14); a rope { color "#111", w 1 } from the hand to the wound
    // makes the long thread
    PROPS.suture = (g) => { el("path", { d: "M-0.4,-0.4 C2.2,-3.4 5.4,-3 6.2,-0.4", fill: "none", stroke: "#c9d1d6", "stroke-width": 0.6, "stroke-linecap": "round" }, g); el("path", { d: "M-0.4,-0.4 C-1.6,2 -0.4,4 -2.2,6.4 C-3,7.6 -2,8.4 -3.4,9.6", fill: "none", stroke: "#111111", "stroke-width": 0.35, "stroke-linecap": "round" }, g); };
    // photo_print — the small photo (Sara in thin silver glasses) Jon lays on his chest; a free prop / held; the readable picture = an insert
    PROPS.photo_print = (g) => { el("rect", { x: -0.6, y: -4.4, width: 6.4, height: 4.6, rx: 0.2, fill: "#f6f3ea", stroke: INK, "stroke-width": 0.4 }, g); el("rect", { x: -0.1, y: -3.9, width: 5.4, height: 3.3, fill: "#7d8a92" }, g); el("circle", { cx: 2.6, cy: -2.6, r: 0.9, fill: "#f0e2d0", stroke: INK, "stroke-width": 0.2 }, g); el("path", { d: "M1.4,-3.3 C1.6,-4.4 3.8,-4.4 3.9,-3 L4.1,-1.4 L3.5,-1.5 L3.4,-2.8 M1.6,-3 L1.5,-1.5 L1.9,-1.6", fill: "#1b1b1b" }, g); el("path", { d: "M1.9,-2.7 h0.7 M2.8,-2.7 h0.7", stroke: "#c3c8cc", "stroke-width": 0.18 }, g); el("path", { d: "M1.2,-0.6 Q2.6,-1.6 4,-0.6", fill: "#5d6b3a" }, g); };
  }
  // ---- H2-SP01 engine pass E END (rig)
  // ---- motion 20 pass: carry START (rig, 2026-11-20) — guide/everyday-acting.md "Carry, lift, set down, support (motion 20)". Additive: NEW
  // poses only (no existing pose changes). The carrier: m20_reach_low (kneeling, bent deep over a body on the floor), m20_reach_mid (over a
  // sitting body), m20_heave (kneeling up, the load on the low shoulder), m20_heave_arms / m20_heave_back (the arm / piggyback heave),
  // cradle_carry (standing, leaning back, one forearm under the back, one under the knees), m20_lower (kneeling, lowering), m20_lay (bent
  // deep over the floor: laying a body down). The carried: cradled (face up across his forearms, head and arms dangling, knees bent over his arm),
  // ride_back_limp (a limp piggyback rider, head on his shoulder). The supported: m20_lean_on (standing weak, weight off one leg).
  {
    const KN20 = () => [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }];
    Object.assign(POSE, {
      m20_reach_low: () => ({ lean: 70, bob: 24, ht: 10, legs: KN20(), arms: [{ ik: [24, -4], elbow: "down" }, { ik: [30, -4], elbow: "down" }] }),
      m20_reach_mid: () => ({ lean: 42, bob: 22, ht: 8, legs: KN20(), arms: [{ ik: [22, -22], elbow: "down" }, { ik: [27, -20], elbow: "down" }] }),
      m20_heave: () => ({ lean: 26, bob: 22, ht: 4, legs: KN20(), arms: [{ ik: [14, -50], elbow: "down" }, { ik: [20, -46], elbow: "down" }] }),
      m20_heave_arms: () => ({ lean: 12, bob: 20, ht: 2, legs: KN20(), arms: [{ ik: [4, -40], elbow: "down" }, { ik: [20, -34], elbow: "down" }] }),
      m20_heave_back: () => ({ lean: 32, bob: 20, ht: 0, legs: KN20(), arms: [{ ik: [-6, -26], elbow: "back" }, { ik: [-4, -24], elbow: "back" }] }),
      cradle_carry: () => ({ lean: -6, ht: -2, legs: [{ a: 7, k: 4 }, { a: -6, k: 3 }], arms: [{ ik: [1, -62], elbow: "down" }, { ik: [19, -52], elbow: "down" }] }),
      m20_lower: () => ({ lean: 30, bob: 22, ht: 6, legs: KN20(), arms: [{ ik: [18, -40], elbow: "down" }, { ik: [22, -36], elbow: "down" }] }),
      m20_lay: () => ({ lean: 66, bob: 24, ht: 10, legs: KN20(), arms: [{ ik: [22, -6], elbow: "down" }, { ik: [28, -6], elbow: "down" }] }),
      cradled: () => ({ rot: -70, pivot: [0, -46], ht: -30, legs: [{ a: 50, k: 120 }, { a: 44, k: 114 }], arms: [{ a: -70, e: 4 }, { a: -58, e: 10 }] }), // face up across his forearms (rider faces AWAY from him): torso forward, head + arms dangling, knees over his near arm
      ride_back_limp: () => ({ lean: 22, ht: 26, legs: [{ a: 72, k: 86 }, { a: 62, k: 90 }], arms: [{ a: 62, e: 58 }, { a: 56, e: 64 }] }),
      m20_lean_on: () => ({ lean: 9, ht: 10, legs: [{ a: 6, k: 10 }, { a: -8, k: 18 }], arms: [{ a: 6, e: 10 }, { a: -4, e: 12 }] }),
    });
  }
  // ---- motion 20 pass: carry END (rig)
  // ---- H2-SP01 engine pass v13 START (rig, 2026-11-20) — guide/robots.md "H2-SP01 v13: mirror shields and the reflected laser" + guide/
  // cast-items.md "H2-SP01 machine items" (v13: warm shell). Additive, OPT-IN: BODY security_robot `shield` (without it the pass-B robot
  // draws exactly as before), BODY machine_shell `warm` / new BODY `shell_warm` (without them nothing changes), new poses laser_aim_l /
  // laser_aim_l_hit / robot_shield_brace (new names only).
  const H2_SP01V = {};
  {
    const RC = H2_SP01B.RC, keyAt = H2_SP01.keyAt, CUT_S = H2_SP01B.CUT_S, hotCol = H2_SP01B.hotCol;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const pth = (g, attrs) => el("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs }, g);
    const nrm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const prp = (u) => [-u[1], u[0]];
    const polyD = (Q) => "M" + Q.map(P).join(" L") + " Z";
    const sid = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const spine = (J, s) => add(J.hip, mul(J.up, s * L.torso));
    // ---- the shield hand held in front of the body whatever the pose / cycle says (a copy of J; drawBot adds the front-view arm offset)
    function lockShield(J, i) {
      const K = { ...J, elbow: [...J.elbow], hand: [...J.hand] }, u = J.up, dn = mul(u, -1), fw = prp(u);
      if ((J.view || "side") === "side") { K.elbow[i] = add(add(J.sh, mul(dn, 11)), mul(fw, 3.6)); K.hand[i] = add(add(K.elbow[i], mul(fw, 6.8)), mul(u, 1.6)); }
      else { const sg = i === 0 ? 1 : -1; K.elbow[i] = add(add(J.sh, mul(fw, sg * 1.2)), mul(dn, 11)); K.hand[i] = add(add(J.sh, mul(fw, sg * 5.4)), mul(dn, 16)); }
      return K;
    }
    // the shield's corners [tl, tr, br, bl] (figure units) for a locked J: side = a tall plank ahead of the body, its polished face turned
    // three-quarters to the lens (a thin graphite edge along its front); front / back = face-on across the body
    function shieldQuad(J, i) {
      const view = J.view || "side", u = nrm(lerpP(J.up, [0, -1], 0.75)), fw = prp(u); // held near upright whatever the lean
      if (view === "side") {
        const b = add(J.hand[i], mul(fw, -3.4)), f = add(b, mul(fw, 12.6));
        return { Q: [add(b, mul(u, 25)), add(f, mul(u, 23.4)), add(f, mul(u, -36.6)), add(b, mul(u, -38))], edge: true, fw };
      }
      const c = add(J.hand[i], mul(fw, i ? 6.5 : -6.5));
      return { Q: [add(add(c, mul(fw, -12.6)), mul(u, 26)), add(add(c, mul(fw, 12.6)), mul(u, 26)), add(add(c, mul(fw, 12.6)), mul(u, -36)), add(add(c, mul(fw, -12.6)), mul(u, -36))], edge: false, fw };
    }
    const bil = (Q, a, b) => { const top = lerpP(Q[0], Q[1], a), bot = lerpP(Q[3], Q[2], a); return lerpP(top, bot, b); };
    // one drawn shield (main or a falling piece): face (mirror gradient), streaks clipped to it, inner bevel, edge, hot cut line
    function mkShield(parent, gid, mirror) {
      const g = el("g", {}, parent), defs = el("defs", {}, g);
      const lg = el("linearGradient", { id: gid + "m", x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
      (mirror ? [[0, "#ffffff"], [0.2, "#e3edf3"], [0.4, "#7f95a3"], [0.49, "#f6fbfe"], [0.64, "#b5c5cf"], [0.84, "#eaf2f6"], [1, "#98acb9"]] : [[0, "#f4f7f9"], [1, "#d9e1e6"]]).forEach(([of, c]) => el("stop", { offset: of, "stop-color": c }, lg));
      const cp = el("clipPath", { id: gid + "c" }, defs), cpP = el("path", {}, cp);
      const S = { g, cpP, mirror };
      S.edge = pth(g, { fill: RC.joint, stroke: INK, "stroke-width": 0.9 });
      S.face = pth(g, { fill: `url(#${gid}m)`, stroke: INK, "stroke-width": 1.15 });
      const inner = el("g", { "clip-path": `url(#${gid}c)` }, g);
      S.low = pth(inner, { fill: "#6f8593", stroke: "none", opacity: mirror ? 0.22 : 0 });
      S.hor = pth(inner, { fill: "#4f6472", stroke: "none", opacity: mirror ? 0.42 : 0 });
      S.st1 = pth(inner, { fill: "#ffffff", stroke: "none", opacity: mirror ? 0.85 : 0.35 });
      S.st2 = pth(inner, { fill: "#ffffff", stroke: "none", opacity: mirror ? 0.75 : 0 });
      S.glint = pth(inner, { fill: "#ffffff", stroke: "none", opacity: 0 });
      S.bevel = pth(g, { stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.9 });
      S.hotG = pth(g, { stroke: "#9fe6ff", "stroke-width": 3.2, opacity: 0 }); S.hot = pth(g, { stroke: "#ffffff", "stroke-width": 1.2, opacity: 0 });
      return S;
    }
    // draw a shield polygon (4 corners = the whole plank; more = a cut piece: `cutEdge` [a, b] = indices of the cut edge)
    function drawShield(S, Q, opt) {
      const d = polyD(Q); S.face.setAttribute("d", d); S.cpP.setAttribute("d", d);
      const B = opt.box || Q; // the whole plank's corners (streak placement stays on the plank when a piece is cut off it)
      S.hor.setAttribute("d", polyD([bil(B, 0, 0.6), bil(B, 1, 0.57), bil(B, 1, 0.62), bil(B, 0, 0.65)]));
      S.low.setAttribute("d", polyD([bil(B, 0, 0.65), bil(B, 1, 0.62), bil(B, 1, 1.05), bil(B, 0, 1.05)]));
      S.st1.setAttribute("d", polyD([bil(B, 0.52, -0.05), bil(B, 0.7, -0.05), bil(B, 0.26, 1.05), bil(B, 0.08, 1.05)]));
      S.st2.setAttribute("d", polyD([bil(B, 0.79, -0.05), bil(B, 0.84, -0.05), bil(B, 0.4, 1.05), bil(B, 0.35, 1.05)]));
      const gl = opt.glint; // a bright sweep across the face (0..1 of its path, < 0 = none)
      if (gl != null && gl >= 0 && S.mirror) { const a = -0.3 + 1.6 * gl; S.glint.setAttribute("d", polyD([bil(B, a, -0.05), bil(B, a + 0.1, -0.05), bil(B, a - 0.42, 1.05), bil(B, a - 0.52, 1.05)])); S.glint.setAttribute("opacity", n2(0.9 * Math.sin(Math.PI * clamp01(gl)))); }
      else S.glint.setAttribute("opacity", 0);
      if (Q.length === 4) { const c = lerpP(lerpP(Q[0], Q[1], 0.5), lerpP(Q[3], Q[2], 0.5), 0.5), k = 0.9; S.bevel.setAttribute("d", polyD(Q.map((q) => lerpP(c, q, k)))); } else S.bevel.setAttribute("d", "");
      if (opt.edge && opt.fw && Q.length === 4) { const e = mul(opt.fw, 1.7); S.edge.setAttribute("d", polyD([Q[1], add(Q[1], e), add(Q[2], e), Q[2]])); } else S.edge.setAttribute("d", "");
      if (opt.cut) { const dd = `M${P(opt.cut[0])} L${P(opt.cut[1])}`, c = hotCol(opt.tau); S.hot.setAttribute("d", dd); S.hotG.setAttribute("d", dd); S.hot.setAttribute("stroke", c); S.hot.setAttribute("opacity", 1); S.hotG.setAttribute("opacity", n2(0.55 * clamp01(1 - opt.tau / 1.2))); }
      else { S.hot.setAttribute("opacity", 0); S.hotG.setAttribute("opacity", 0); }
    }
    // split the plank (figure units) at the waist-cut line of J0: [upper, lower] polygons + the cut edge
    function splitShield(Q, J0, dir) {
      const c = spine(J0, CUT_S), n = J0.up; // the line through c, perpendicular to up
      const sAt = (A, B) => { const da = (A[0] - c[0]) * n[0] + (A[1] - c[1]) * n[1], db = (B[0] - c[0]) * n[0] + (B[1] - c[1]) * n[1]; return clamp(da / ((da - db) || 1e-6), 0.12, 0.88); };
      const sl = sAt(Q[0], Q[3]), sr = sAt(Q[1], Q[2]), tilt = 0.04 * (dir || 1);
      const Lp = lerpP(Q[0], Q[3], clamp(sl - tilt, 0.1, 0.9)), Rp = lerpP(Q[1], Q[2], clamp(sr + tilt, 0.1, 0.9));
      return { up: [Q[0], Q[1], Rp, Lp], lo: [Lp, Rp, Q[2], Q[3]], edge: [Lp, Rp] };
    }
    const toW = (w, p) => [w.x + w.f * w.s * p[0], w.y + w.s * p[1]];
    // a piece in WORLD px falling: `kind` "tip" (drops to the floor and topples over its bottom corner, dir) | "fly" (the cut-off upper
    // part: slides off the cut, turns and drops flat); returns a mapper world → world at tau
    function pieceFall(PW, kind, dir, floorY, tau, s) {
      const ys = PW.map((q) => q[1]), lowY = Math.max(...ys);
      if (kind === "tip") {
        const drop = Math.max(0, floorY - lowY), td = 0.2, du = clamp01(tau / td), oy = drop * du * du;
        const low = PW.filter((q) => q[1] > lowY - 4 * s), piv0 = low.reduce((a, b) => (dir > 0 ? (b[0] > a[0] ? b : a) : (b[0] < a[0] ? b : a)));
        const piv = [piv0[0], piv0[1] + drop], u = clamp01((tau - td - 0.06) / 0.62), b = tau - td - 0.68;
        let th = dir * 88 * D2R * u * u; if (b > 0 && b < 0.3) th -= dir * 7 * D2R * Math.sin((Math.PI * b) / 0.3) * (1 - b / 0.3);
        return (q) => rotP([q[0], q[1] + oy], piv, th);
      }
      const xs = PW.map((q) => q[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, piv = [cx, lowY], du = 0.62, u = clamp01(tau / du), th = dir * 92 * D2R * Math.pow(smooth(u), 1.3);
      const lo = Math.max(...PW.map((q) => rotP(q, piv, dir * 92 * D2R)[1])), dy = floorY - 0.5 * s - lo, slide = smooth(clamp01(tau / 0.14)) * 4 * s * dir;
      let oy = dy * u * u; if (tau > du) { const bb = tau - du; if (bb < 0.3) oy -= 2 * s * Math.sin((Math.PI * bb) / 0.3) * (1 - bb / 0.3); }
      return (q) => add(rotP(q, piv, th), [slide + dir * 16 * s * smooth(u), oy]);
    }
    const sr0 = BODY.security_robot;
    // BODY security_robot `shield`: "mirror" (true) = the tall white shield polished like a mirror (bright sheen, two reflection streaks, a
    //   reflected horizon band, a glint that sweeps across now and then); "white" = a plain matte white shield. `shieldHand` (0: the far
    //   arm, held in front whatever the pose / gait says), `glint` (true: every ~3.4 s | false | [t…] glints at those times). It falls when
    //   the robot dies (topples flat); a blade kill through the waist (cut "waist") cuts the shield in two at the same line — the top piece
    //   slides off and drops, the lower piece topples, both cut edges glow white → orange → dark; an arm cut on the shield hand drops it.
    //   The face centre (figure units) is kept on the item for the stage (`arm_laser` aims at `{ actor, pt: "shield" }`).
    BODY.security_robot = {
      ...sr0,
      draw: (o, J, a, st, F) => {
        if (!a.shield) return sr0.draw(o, J, a, st, F);
        const i = a.shieldHand ?? 0, t = (st && st.t) || 0, K = lockShield(J, i);
        const D = a._death && t >= a._death.t ? a._death : null, offE = (a._armsOff || []).find((E) => E.hand === i && t >= E.t);
        // the cut-off parts fall from the joints at the cut: lock the shield arm there too (once)
        for (const X of [a._death, ...(a._armsOff || [])]) if (X && X.J0 && !X.J0.__sh) { const k = lockShield(X.J0, i); X.J0.elbow = k.elbow; X.J0.hand = k.hand; Object.defineProperty(X.J0, "__sh", { value: true }); }
        sr0.draw(o, K, a, st, F);
        const mirror = a.shield !== "white", gid = "rs" + sid((F && F.id) || o.seed);
        if (!o._sh) o._sh = { main: mkShield(o.g, gid, mirror), pcs: [] };
        const SH = o._sh, view = K.view || "side";
        if (SH.view !== view) { if (view === "back") o.g.insertBefore(SH.main.g, o.main.g); else o.g.appendChild(SH.main.g); SH.view = view; }
        const s = ((st && st.s) || 1) * ((F && F.spec.height) || 1), f = st && st.face === -1 ? -1 : 1;
        const toL = (W) => [(W[0] - st.x) / (f * s), (W[1] - st.y) / s];
        const gl = Array.isArray(a.glint) ? (() => { let v = -1; for (const g0 of a.glint) if (t >= g0 && t < g0 + 0.7) v = (t - g0) / 0.7; return v; })() : a.glint === false ? -1 : (((t + (o.seed % 17) * 0.2) % 3.4) < 0.7 ? ((t + (o.seed % 17) * 0.2) % 3.4) / 0.7 : -1);
        const rel = D ? D : offE ? offE : null; // the moment the shield leaves the hand
        if (!rel) {
          const sq = shieldQuad(K, i);
          SH.main.g.removeAttribute("display"); drawShield(SH.main, sq.Q, { edge: sq.edge, fw: sq.fw, glint: gl });
          const c = bil(sq.Q, 0.5, 0.42); o._shield = { on: true, c, n: sq.fw, view };
          SH.pcs.forEach((p) => p.g.setAttribute("display", "none"));
          return;
        }
        SH.main.g.setAttribute("display", "none"); o._shield = { on: false };
        const tau = t - rel.t, J0 = rel.J0, w = rel.w, dir = rel.dir || 1, sq = shieldQuad(J0, i), QW = sq.Q.map((q) => toW(w, q));
        const cutIt = D && D === rel && D.kind === "waist";
        const parts = cutIt ? (() => { const sp = splitShield(sq.Q, J0, dir); return [{ Q: sp.up.map((q) => toW(w, q)), kind: "fly", cut: [2, 3] }, { Q: sp.lo.map((q) => toW(w, q)), kind: "tip", cut: [0, 1] }]; })() : [{ Q: QW, kind: "tip" }];
        while (SH.pcs.length < parts.length) SH.pcs.push(mkShield(o.g, gid + "p" + SH.pcs.length, mirror));
        SH.pcs.forEach((p, k) => {
          const pc = parts[k]; if (!pc) { p.g.setAttribute("display", "none"); return; }
          if (p.g.removeAttribute) p.g.removeAttribute("display"); if (!p.top) { o.g.appendChild(p.g); p.top = true; }
          const mp = pieceFall(pc.Q, pc.kind, dir, w.y, tau, w.s), QL = pc.Q.map((q) => toL(mp(q)));
          drawShield(p, QL, { cut: pc.cut ? [QL[pc.cut[0]], QL[pc.cut[1]]] : null, tau });
        });
      },
    };
    H2_SP01V.lockShield = lockShield; H2_SP01V.shieldQuad = shieldQuad;
    // ---- warm shell (Day 32: "you push your power up a notch and let the shell run warm"): BODY machine_shell { warm?: true | 0..1 |
    //   [[t, v], …] } or the separate item BODY shell_warm { level?: 0..1 | keys (1), color? ("#ffb27a") } (add it for one shot with
    //   `body_add: [{ "type": "shell_warm" }]`): a soft amber glow round his chest and shoulders, breathing slowly, and the white shell plates
    //   tinted a shade warmer. Subtle by design.
    const hexL = (a2, b2, u) => { const A = parseInt(a2.slice(1), 16), B = parseInt(b2.slice(1), 16), c = (q) => Math.round(((A >> q) & 255) + (((B >> q) & 255) - ((A >> q) & 255)) * u); return "#" + [16, 8, 0].map((q) => c(q).toString(16).padStart(2, "0")).join(""); };
    function warmMake(F, g, color) {
      const id = "wm" + sid((F && F.id) || Math.random()), defs = el("defs", {}, g), rg = el("radialGradient", { id }, defs);
      [[0, 0.85], [0.5, 0.42], [1, 0]].forEach(([of, op]) => el("stop", { offset: of, "stop-color": color || "#ffb070", "stop-opacity": op }, rg));
      const W = { aura: el("ellipse", { fill: `url(#${id})`, opacity: 0 }, null), core: el("ellipse", { fill: `url(#${id})`, opacity: 0 }, null), lifted: false };
      return W;
    }
    function warmDraw(W, J, lvl, t, F) {
      if (F && F.g && !W.lifted) { F.g.insertBefore(W.aura, F.g.firstChild); F.g.insertBefore(W.core, W.aura.nextSibling); W.lifted = true; }
      const c = lerpP(J.neck, J.hip, 0.38), ang = Math.atan2(J.up[1], J.up[0]) / D2R + 90, br = 0.88 + 0.12 * Math.sin(t * 1.4);
      for (const [e, rx, ry, op] of [[W.aura, 24, 44, 0.8], [W.core, 12, 22, 0.7]]) { e.setAttribute("cx", n2(c[0])); e.setAttribute("cy", n2(c[1])); e.setAttribute("rx", n2(rx)); e.setAttribute("ry", n2(ry)); e.setAttribute("transform", `rotate(${n2(ang)},${n2(c[0])},${n2(c[1])})`); e.setAttribute("opacity", n2(op * lvl * br)); }
      const sh = F && (F.acc || []).find((x) => x.a && x.a.type === "machine_shell");
      if (sh && sh.o && sh.o.fill) { sh.o.fill.setAttribute("stroke", hexL(H2_SP01.SH.fill, "#f8e2cd", 0.6 * lvl)); if (sh.o.chestInk) sh.o.chestInk.setAttribute("fill", hexL(H2_SP01.SH.fill, "#f8e2cd", 0.6 * lvl)); }
    }
    const ms1 = BODY.machine_shell;
    BODY.machine_shell = {
      ...ms1,
      make: (F, a, g) => { const o = ms1.make(F, a, g); if (a.warm != null && a.warm !== false) o._warm = warmMake(F, g, a.warmColor); return o; },
      draw: (o, J, a, st, F) => { ms1.draw(o, J, a, st, F); if (!o._warm) return; const t = (st && st.t) || 0; warmDraw(o._warm, J, clamp01(a.warm === true ? 1 : keyAt(a.warm, t, 1)), t, F); },
    };
    BODY.shell_warm = {
      make: (F, a, g) => ({ W: warmMake(F, g, a.color) }),
      draw: (o, J, a, st, F) => { const t = (st && st.t) || 0; warmDraw(o.W, J, clamp01(keyAt(a.level, t, 1)), t, F); },
    };
    // ---- poses: the LEFT-forearm laser raised and aimed (arm 0 straight out at shoulder height, the right fist back by the hip), and the
    // same arm jerked back by the reflected beam (the shoulder turned away, the head ducked); the shield robot's braced step
    Object.assign(POSE, {
      laser_aim_l: () => ({ lean: 6, legs: [{ a: 16, k: 10 }, { a: -16, k: 6 }], arms: [{ a: 88, e: 2 }, { a: 18, e: 64 }] }),
      laser_aim_l_hit: () => ({ lean: -10, ht: -2, legs: [{ a: 20, k: 14 }, { a: -10, k: 8 }], arms: [{ a: 58, e: 44 }, { a: 4, e: 50 }] }),
      robot_shield_brace: () => ({ lean: 10, bob: 3, legs: [{ a: 22, k: 16 }, { a: -18, k: 6 }], arms: [{ a: 40, e: 40 }, { a: 20, e: 70 }] }),
    });
  }
  // ---- H2-E038 engine pass v08 START (rig, 2026-11-20) — guide/cast-items.md "H2-E038 v08 items", guide/fight-matrix.md "The hedge slasher
  // (H2-E038 v08)". Additive only: PROPS.hedge_slasher (new) + H2_MATRIX.WEAPON.hedge_slasher (non-enumerable: the table's listing is
  // unchanged). Nothing drawn before changes.
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    // PROP hedge_slasher { color? (#9a6b3c handle), blade? (#9aa3aa), lying? } — Cass's long-handled hedge slasher (Day 3 on): a plain
    // wooden handle ≈ 1.2 m (both hands on it, the rear hand at the knob end, 7 behind the fist), a steel ferrule, and a broad curved
    // steel blade whose cutting edge runs down the LEADING side (−x, like the axe / golf head) and hooks over at the tip; the edge meets
    // the target at 44–48 past the fist (= the bat frame's striking point: WEAPON hedge_slasher = bat family, len 46 — the wide two-hand
    // swings bat_swing_* / bat_chop*, motion-8 variety, auto at every height). Drawn on the bat-v2 forearm frame (PROPS.bat placement).
    const slasherArt = (g, o) => {
      const wood = o.color || "#9a6b3c", steel = o.blade || "#9aa3aa";
      line(g, "M0,-8.6 L0,38", INK, 2.7); line(g, "M0,-8.6 L0,38", wood, 1.45);
      line(g, "M0.35,-6 L0.35,35", shadeOf(wood, 1.3), 0.35, { opacity: 0.8 });
      ink(g, "M-1.25,-9.6 L1.25,-9.6 L1.25,-7.4 L-1.25,-7.4 Z", shadeOf(wood, 0.75), 0.55); // the knob end
      ink(g, "M-1.25,36.2 L1.25,36.2 L1.3,40.4 L-1.3,40.4 Z", "#6b7076", 0.6); // the ferrule
      // the blade: broad, curving forward, the edge on −x hooking over at the tip
      ink(g, "M-0.9,40 L1.9,40 C3.2,45 3.3,50.5 2,54.6 C0.9,57.8 -2.2,59.4 -5.4,58.6 C-6.6,58.2 -6.4,57.2 -5.2,57 C-3.6,56.6 -2.9,55 -2.9,52.6 C-3.1,48 -2.6,44 -0.9,40 Z", steel, 0.8);
      line(g, "M-2.4,44 C-2.95,48 -2.95,52.6 -3.6,55.6 C-4.2,56.6 -4.8,56.9 -5.4,57.3", "#e9eef1", 0.55); // the bright edge
      line(g, "M0.6,42 C1.4,46 1.5,50 0.8,53", shadeOf(steel, 0.75), 0.4);
    };
    PROPS.hedge_slasher = (g, o) => {
      o = o || {};
      if (o.lying) { el("ellipse", { cx: 22, cy: -0.3, rx: 34, ry: 1.3, fill: "#000", opacity: 0.18 }, g); slasherArt(el("g", { transform: "translate(-6,-1.8) rotate(-90)" }, g), o); return; }
      PROPS.bat(g, { ...o, v2: true }); // the bat v2 placement (g.__place) — its drawing is replaced
      while (g.firstChild) g.removeChild(g.firstChild);
      slasherArt(g, o);
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON && !Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, "hedge_slasher")) Object.defineProperty(H2_MATRIX.WEAPON, "hedge_slasher", { value: { fam: "bat", len: 46 }, enumerable: false, configurable: true, writable: true });
  }
  // ---- H2-E038 engine pass v08 END (rig)
  // ---- H2-E016 engine pass A START (rig, 2026-11-20) — Meridian items: guide/cast-items.md "H2-E016 Meridian items", guide/fight-matrix.md
  // "H2-E016: coupling pin, flanged mace, track bar, gavel", guide/fights-combat.md "Missed blows that ring (H2-E016)". Additive only: new
  // names / new opt-in options (an existing `mace` without `look: "flanged"` draws as before; the two-hand hold only for the new props).
  // One hook outside the block: draw() `if (H2_E016A) J = H2_E016A.pre(F, J, st)` (inert for every other prop).
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const clampE = (v, a, b) => Math.max(a, Math.min(b, v));
    const flanged = (o) => !!(o && (o.look === "flanged" || o.snapped || o.snap != null));
    // ================= TWO-HAND HOLD (side view) =================
    // A prop in TWO is held in both fists: hand 0 lands ON it `g` units from hand 1 along the prop (− = toward its butt), whatever the pose /
    // cycle / blend (the fight matrix's one-hand bar blows become two-hand swings). `len` = how far it reaches past the fist: a long one
    // whose end would go into the floor is turned up about the fist until its end rests on the floor (a bar carried low drags its end
    // forward, never through the ground). Opt out per prop with `two: false`; front / back views and hand 0 holding its own prop: as before.
    const TWO = {
      coupling_pin: { g: -6, len: 20 },
      track_bar: { g: -12, len: 62 },
      mace: { g: -7, len: (o) => (o.snapped ? 40 : 50), on: flanged },
      scaffold_tube: { g: -14, len: 64, on: (o) => !!o.two },
    };
    H2_E016A = {
      TWO,
      pre(F, J, st) {
        const pr = st.prop !== undefined ? st.prop : F.prop;
        const ty = typeof pr === "string" ? pr : pr && pr.type, T = ty && TWO[ty];
        if (!T) return J;
        const o = pr && typeof pr === "object" ? pr : {};
        if ((T.on && !T.on(o)) || J.view !== "side" || (o.hand != null && o.hand !== 1) || o.hand === "mouth") return J;
        const h = J.hand[1], e = J.elbow[1];
        let ang = (J.aim != null ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R) + (o.rot || 0);
        const fy = Math.max(J.foot[0][1], J.foot[1][1]) - 1.2, s = Math.sin(ang * D2R), c = Math.cos(ang * D2R);
        const ln = typeof T.len === "function" ? T.len(o) : T.len;
        if (h[1] + ln * s > fy && h[1] < fy - 2) { const a0 = Math.asin(clampE((fy - h[1]) / ln, -1, 1)) / D2R; ang = c >= 0 ? a0 : 180 - a0; }
        const J2 = { ...J, hand: J.hand.slice(), elbow: J.elbow.slice(), e16: { ang } };
        const p2 = st.prop2 !== undefined ? st.prop2 : F.prop2;
        if (o.two !== false && !p2) {
          const tg = [h[0] + T.g * Math.cos(ang * D2R), h[1] + T.g * Math.sin(ang * D2R)];
          const [e0, h0] = ik(J.sh, tg, L.upper, L.lower, "down"); J2.elbow[0] = e0; J2.hand[0] = h0;
        }
        return J2;
      },
    };
    // a prop drawn on along the forearm (+y = past the fist) that follows the two-hand direction (J.e16) when there is one
    const along = (g) => { g.__place = (J, st, pr) => {
      const o = pr || {}, i = o.hand ?? 1; if (i === "mouth") return false;
      const h = J.hand[i], e = J.elbow[i];
      const ang = J.e16 && i === 1 ? J.e16.ang : (J.aim != null && i === 1 ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R) + (o.rot || 0);
      g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang - 90)}) scale(${n2(o.scale || 1)})`);
      if (g.__live) g.__live(o);
      return true;
    }; };
    // lying flat on a table / the floor (free prop object): the +y axis laid along +x, the drawing's middle over the origin, resting on y 0
    const lay = (g, o, mid, r) => (o && o.lying ? el("g", { transform: `translate(${n2(-mid)},${n2(-(r || 2))}) rotate(-90)` }, g) : g);

    // ================= EXHIBIT FOUR — the coupling pin =================
    // PROP coupling_pin { bagged?: false, tag?: true, lying?, color? (#8e959c), two?: true } — a steel coupling pin ≈ 0.5 m (a thick rod from
    // the fist to a round head 18–20 past it; the thin end with a cross-hole 6–9 behind the fist, where hand 0 grips), steel grey; `tag` = a
    // plain white exhibit tag on a string through the cross-hole (no text); `bagged: true` = inside a clear evidence bag (a white blank
    // label on it). Held: both fists (two-hand hold), a short club = WEAPON coupling_pin (bar family, len 20). `bagged` may change in a shot
    // (a `prop` step with `bagged: false` = the bag ripped off): the drawing keeps both and shows the live one.
    PROPS.coupling_pin = (g, o) => {
      o = o || {};
      const G = lay(g, o, 6, 3.3), steel = o.color || "#8e959c";
      const bagG = el("g", {}, G), pin = el("g", {}, G), bagF = el("g", {}, G);
      // the bag behind and over the pin (translucent)
      ink(bagG, "M-4.8,-11.6 L4.8,-11.6 L5,24 L-5,24 Z", "#eef4f6", 0.55, { "fill-opacity": 0.3, stroke: "#6d7a80" });
      line(pin, "M0,-8.4 L0,15.4", INK, 3.9); line(pin, "M0,-8.4 L0,15.4", steel, 2.5);
      line(pin, "M-0.55,-7.6 L-0.55,14.8", shadeOf(steel, 1.32), 0.45);
      el("ellipse", { cx: 0, cy: -5.7, rx: 0.62, ry: 0.85, fill: "#2a2d30" }, pin); // the cross-hole
      el("circle", { cx: 0, cy: 17.4, r: 3.3, fill: steel, stroke: INK, "stroke-width": 0.85 }, pin); // the round head
      el("path", { d: "M-1.5,16 C-1.1,15.2 -0.2,14.9 0.6,15.1", fill: "none", stroke: shadeOf(steel, 1.35), "stroke-width": 0.55, "stroke-linecap": "round" }, pin);
      line(pin, "M-1.8,14.4 L1.8,14.4", shadeOf(steel, 0.72), 0.55); // the collar under the head
      const tag = el("g", {}, pin);
      line(tag, "M0.3,-5.7 C1.6,-5.2 2.4,-4.2 2.6,-3", "#b7aa8a", 0.4);
      ink(tag, "M1.5,-3.1 L5,-3.6 L5.6,1.1 L2.1,1.6 Z", "#fbfbf7", 0.5);
      el("circle", { cx: 2.1, cy: -2.4, r: 0.32, fill: "#9aa0a4" }, tag);
      // the front of the bag: the white label + a fold line + the bright edge
      ink(bagF, "M-3.6,15.2 L1.8,15.2 L1.8,20.2 L-3.6,20.2 Z", "#ffffff", 0.45, { "fill-opacity": 0.92 });
      line(bagF, "M-4.6,-8.4 L4.6,-8.4", "#ffffff", 0.5, { opacity: 0.8 });
      line(bagF, "M3.8,-10 L4,21", "#ffffff", 0.45, { opacity: 0.65 });
      const live = (c) => { const b = !!c.bagged; bagG.setAttribute("opacity", b ? 1 : 0); bagF.setAttribute("opacity", b ? 1 : 0); tag.setAttribute("opacity", c.tag === false ? 0 : 1); };
      live(o); g.__live = live;
      if (!o.lying) along(g);
    };
    // pose grab_blind: facing the threat, hand 1 reaching back behind him blind (flat on a table top ≈ 0.78 m: [−25, −45]), hand 0 up
    // in front against what comes; the weight back, the head tipped back a little (he does not look). Then `prop` = the pin at ≈ t + 0.3.
    POSE.grab_blind = () => ({ lean: -7, bob: 2, ht: -6, legs: [{ a: 16, k: 8 }, { a: -16, k: 6 }], arms: [{ a: 62, e: 58 }, { ik: [-25, -45], elbow: "down" }] });

    // ================= THE CITY MACE (flanged) =================
    // PROP mace { look: "flanged", snapped?: true, snap?: t, lying?, two?: true } — a metre-long gilded silver mace: a gold staff with
    // silver collars, a knop at the butt 9 behind the fist, a FLANGED head (a ball ringed with radial blades, a small finial) 40–52 past
    // the fist. Held in both fists (two-hand hold, hand 0 7 behind), swung like a long club: WEAPON mace = bar family, len 48. `snapped:
    // true` (or `snap: t` = from t) = the head broken off: the staff ends in a jagged stump at 38 (the head itself = free prop `mace_head`
    // falling: `go: { to, arc, spin }`). Without `look` (and no snapped / snap) the old v04 crowned mace, unchanged.
    const GOLD = "#d9b24a", GOLD_HI = "#f2d67e", SILV = "#c9ced3";
    const maceHead = (G, at) => {
      const H = el("g", { transform: `translate(0,${n2(at)})` }, G);
      // two flanges in profile (left / right), two foreshortened ones in between, the ball core, the finial
      ink(H, "M-1.6,-4.6 L-6.6,-2.6 C-7.4,0 -7.4,3 -6.6,5.6 L-1.6,7.4 Z", GOLD, 0.8);
      ink(H, "M1.6,-4.6 L6.6,-2.6 C7.4,0 7.4,3 6.6,5.6 L1.6,7.4 Z", GOLD, 0.8);
      line(H, "M-6.2,-1.8 C-6.8,0.8 -6.8,3 -6.2,5", GOLD_HI, 0.55); line(H, "M6.2,-1.8 C6.8,0.8 6.8,3 6.2,5", shadeOf(GOLD, 0.8), 0.55);
      el("ellipse", { cx: 0, cy: 1.4, rx: 3.4, ry: 4.4, fill: GOLD, stroke: INK, "stroke-width": 0.8 }, H);
      ink(H, "M-3.6,-3.4 L-3.9,6.2 L-2.2,7 L-2,-4.2 Z", GOLD_HI, 0.6); ink(H, "M3.6,-3.4 L3.9,6.2 L2.2,7 L2,-4.2 Z", shadeOf(GOLD, 0.82), 0.6);
      line(H, "M0,-3 L0,6.4", SILV, 0.7);
      el("circle", { cx: 0, cy: 8.6, r: 1.5, fill: SILV, stroke: INK, "stroke-width": 0.6 }, H); // the finial
      return H;
    };
    const macePrev = PROPS.mace;
    PROPS.mace = (g, o) => {
      if (!flanged(o)) return macePrev(g, o);
      const G = lay(g, o, 20, 7.4);
      el("circle", { cx: 0, cy: -9.2, r: 2.3, fill: GOLD, stroke: INK, "stroke-width": 0.7 }, G); // the knop
      line(G, "M0,-7.6 L0,40.6", INK, 3.5); line(G, "M0,-7.6 L0,40.6", GOLD, 2.1);
      line(G, "M-0.55,-6.8 L-0.55,39.6", GOLD_HI, 0.45);
      [4, 16, 28].forEach((y) => el("ellipse", { cx: 0, cy: y, rx: 2.4, ry: 1.15, fill: SILV, stroke: INK, "stroke-width": 0.55 }, G));
      const head = el("g", {}, G); el("ellipse", { cx: 0, cy: 39.6, rx: 2.5, ry: 1.2, fill: SILV, stroke: INK, "stroke-width": 0.55 }, head); maceHead(head, 44.6);
      const stump = el("g", {}, G); ink(stump, "M-1.7,37.6 L-1.4,40.4 L-0.4,39.2 L0.5,41 L1.2,39.4 L1.7,40.2 L1.7,37.6 Z", GOLD, 0.6);
      let cur = o || {};
      const show = (t) => { const off = !!cur.snapped || (cur.snap != null && (t ?? 0) >= cur.snap); head.setAttribute("opacity", off ? 0 : 1); stump.setAttribute("opacity", off ? 1 : 0); };
      show(0); g.__live = (c) => { cur = c; }; g.__tick = (t) => show(t);
      if (o && o.lying) { g.__tickFree = true; return; }
      along(g);
    };
    // PROP mace_head { lying?, color? } — the flanged head broken off the staff (a jagged stump of staff under it): a free prop that falls
    // (`go: { to, arc, spin }`) and lies (`lying: true`, on its side). Origin = the middle of the head.
    PROPS.mace_head = (g, o) => {
      const G = o && o.lying ? el("g", { transform: "translate(0,-6.2) rotate(-90)" }, g) : el("g", { transform: "translate(0,-1.4)" }, g);
      ink(G, "M-1.5,-7.6 L-1.2,-4.6 L1.3,-4.6 L1.6,-7 L0.6,-6.2 L-0.3,-8 Z", GOLD, 0.6);
      el("ellipse", { cx: 0, cy: -4.4, rx: 2.5, ry: 1.2, fill: SILV, stroke: INK, "stroke-width": 0.55 }, G);
      maceHead(G, 0.6);
    };
    // pose lever_set → lever_heave: the mace (or any long prop in hand 1) used as a LEVER, its far end under a wheel ≈ 72 ahead on the
    // floor: both fists on the butt end, body low; heave = the hips dropped, leaning back, the arms pulling up (pair with `tremble`).
    const lev = (P, a, th) => Object.assign(P, { arms: [{ a: 30, e: 20 }, { a, e: 90 - th - a }], aim: th, grip2: [-7, 0], elbow2: "down" });
    POSE.lever_set = () => lev({ lean: 18, bob: 14, ht: 8, legs: [{ ik: [18, 0] }, { ik: [-18, 0] }] }, 52, 40);
    POSE.lever_heave = () => lev({ lean: 6, bob: 22, ht: -6, legs: [{ ik: [14, 0] }, { ik: [-20, 0] }] }, 50, 34);

    // ================= THE TRACK BAR =================
    // PROP track_bar { color? (#4a4f55), lying?, two?: true } — a long plain dark-steel bar ≈ 1.4 m: the plain round end 16 behind the fist,
    // a chisel end 62 past it. Two fists (hand 0 12 behind), long-bar blows (WEAPON track_bar = bar family, len 62: the motion-14 halligan
    // blows offered except the one-hand `hal_hook`; a head on the floor = `tbar_ground`). Carried low its chisel end drags along the floor.
    PROPS.track_bar = (g, o) => {
      o = o || {};
      const G = lay(g, o, 23, 1.7), c = o.color || "#4a4f55";
      line(G, "M0,-16 L0,57", INK, 3.6); line(G, "M0,-16 L0,57", c, 2.2);
      line(G, "M-0.6,-15 L-0.6,56", shadeOf(c, 1.55), 0.45);
      ink(G, "M-1.8,56.4 L1.8,56.4 L1.1,62.6 L-1.1,62.6 Z", shadeOf(c, 0.9), 0.7); // the chisel end
      line(G, "M-1.05,62.3 L1.05,62.3", "#b7bec4", 0.5);
      if (!o.lying) along(g);
    };
    // the bar's own poses (aim = its angle = the forearm, so the matrix / reach-check tip is the drawn end; hand 0 by grip2 14 behind)
    const tb = (P, a, th, tip) => Object.assign(P, { arms: [{ a: 20, e: 40 }, { a, e: 90 - th - a }], aim: th, grip2: [-12, 0], elbow2: "down", ...(tip ? { reachTip: tip } : {}) });
    const TBP = {
      // banging the chisel end on a rail ahead (≈ 70 out, rail head −10) to call the yard: raised high, brought down hard
      bar_bang_rail_wind: () => tb({ lean: -4, bob: 3, ht: -6, legs: [{ ik: [20, 0] }, { ik: [-20, 0] }] }, 140, -66),
      bar_bang_rail: () => tb({ lean: 20, bob: 12, ht: 8, legs: [{ ik: [24, 0] }, { ik: [-22, 0] }] }, 58, 28, 62),
      // knocking a wheel chock out: the bar back low, swung forward along the floor (end ≈ 90 ahead at −8)
      bar_knock_wind: () => tb({ lean: 10, bob: 8, ht: 4, legs: [{ ik: [22, 0] }, { ik: [-20, 0] }] }, -40, 160),
      bar_knock: () => tb({ lean: 32, bob: 18, ht: 10, legs: [{ ik: [28, 0] }, { ik: [-22, 0] }] }, 45, 25, 62),
      // a head on the floor: the chisel end rammed down onto it (≈ 75 ahead)
      tbar_ground_wind: () => tb({ lean: -2, bob: 4, ht: -4, legs: [{ ik: [18, 0] }, { ik: [-20, 0] }] }, 130, -60),
      tbar_ground: () => Object.assign(tb({ lean: 26, bob: 14, ht: 10, legs: [{ ik: [26, 0] }, { ik: [-22, 0] }] }, 60, 30, 62), { ground: true }),
    };
    for (const k in TBP) { if (POSE[k]) throw new Error("H2 rig: E016 pose name taken: " + k); POSE[k] = TBP[k]; }
    // CYCLE bar_bang_rail { rate? (1.1 bangs/s) } — repeated bangs on the rail (contact at phase 0.5 of each bang)
    const mixA = (A, B, u) => {
      const Lr = (a, b) => a + (b - a) * u, n = (k) => Lr(A[k] || 0, B[k] || 0);
      const arm = (x, y) => (x.ik || y.ik ? (u < 0.5 ? x : y) : { a: Lr(x.a, y.a), e: Lr(x.e || 0, y.e || 0) });
      const out = { lean: n("lean"), bob: n("bob"), ht: n("ht"), legs: A.legs, arms: [arm(A.arms[0], B.arms[0]), arm(A.arms[1], B.arms[1])] };
      if (A.aim != null || B.aim != null) { out.aim = Lr(A.aim ?? B.aim, B.aim ?? A.aim); if (A.grip2) out.grip2 = A.grip2; if (A.elbow2) out.elbow2 = A.elbow2; }
      if (A.reachTip != null || B.reachTip != null) out.reachTip = B.reachTip ?? A.reachTip;
      return out;
    };
    // a strike loop: rest (contact) at 0 → raised at `up` → down hard at 0.5 (ease-in) → held at the contact to 1
    const bangLoop = (C, U, up) => (ph) => { const u = ((ph % 1) + 1) % 1; if (u < up) return mixA(C(), U(), smooth(u / up)); if (u < 0.5) { const k = (u - up) / (0.5 - up); return mixA(U(), C(), k * k); } return mixA(C(), C(), 0); };
    CYCLE.bar_bang_rail = bangLoop(POSE.bar_bang_rail, POSE.bar_bang_rail_wind, 0.3);

    // ================= THE GAVEL =================
    // POSE gavel_ready (behind the bench, the gavel's head resting on the block ≈ [20, −48]) · gavel_raise (raised high) · CYCLE
    // gavel_bang { rate? (1.6 blows/s) } — brought down hard on the block, again and again (contact at phase 0.5: t0 + (k + 0.5) / rate).
    // The gavel itself = the existing `gavel` prop (handle across the fist, head ≈ 11 past it); as a weapon WEAPON gavel = bar family, len 12.
    POSE.gavel_ready = () => ({ lean: 6, bob: 2, ht: 8, legs: [{ a: 8, k: 3 }, { a: -8, k: 2 }], arms: [{ a: 26, e: 52 }, { a: 40, e: -40 }] });
    POSE.gavel_raise = () => ({ lean: -2, bob: 1, ht: 2, legs: [{ a: 8, k: 3 }, { a: -8, k: 2 }], arms: [{ a: 26, e: 52 }, { a: 102, e: 12 }] });
    CYCLE.gavel_bang = bangLoop(POSE.gavel_ready, POSE.gavel_raise, 0.3);
    // PROP gavel_block { color? (#6e4426), bang?: { at, rate? (1.6), until?, contact? (0.5), ring?: true } } — the round wooden sound block
    // (a low drum, origin = the middle of its foot). Free prop object on the bench: with `bang` a small crack burst + a ring line flies
    // up off it at every blow of a gavel_bang cycle started at `at` with the same `rate` (the visual "sound", opt-in).
    PROPS.gavel_block = (g, o) => {
      o = o || {};
      const c = o.color || "#6e4426";
      ink(g, "M-6.4,-3 L6.4,-3 L6.4,0 C6.4,1 -6.4,1 -6.4,0 Z", c, 0.8);
      el("ellipse", { cx: 0, cy: -3, rx: 6.4, ry: 1.3, fill: shadeOf(c, 1.3), stroke: INK, "stroke-width": 0.75 }, g);
      line(g, "M-5,-1.4 L5,-1.4", shadeOf(c, 0.8), 0.45);
      const B = o.bang; if (!B) return;
      const R = el("g", {}, g), rays = [-150, -120, -95, -70, -40].map(() => el("path", { fill: "none", stroke: "#fff3c8", "stroke-width": 1.25, "stroke-linecap": "round" }, R));
      const raysI = rays.map((r) => el("path", { fill: "none", stroke: INK, "stroke-width": 0.35, "stroke-linecap": "round" }, R));
      const arc = el("path", { fill: "none", stroke: "#fff3c8", "stroke-width": 1.0, "stroke-linecap": "round" }, R);
      const AN = [-150, -120, -95, -70, -40], rate = B.rate || 1.6, ph = B.contact ?? 0.5, t0 = B.at || 0;
      g.__tickFree = true;
      g.__tick = (t) => {
        let u = -1;
        if (B.ring !== false && t >= t0 && (B.until == null || t <= B.until + 0.3)) { const k = Math.floor((t - t0) * rate - ph); const tc = t0 + (k + ph) / rate; if (k >= 0 && (B.until == null || tc <= B.until)) u = (t - tc) / 0.28; }
        const on = u >= 0 && u <= 1;
        R.setAttribute("opacity", on ? n2(1 - u * 0.85) : 0); if (!on) return;
        AN.forEach((a, i) => { const ca = Math.cos(a * D2R), sa = Math.sin(a * D2R), r0 = 4.5 + 7 * u, r1 = r0 + 3.4 - 1.2 * u, cy = -3.6; const d = `M${n2(ca * r0)},${n2(cy + sa * r0 * 0.8)} L${n2(ca * r1)},${n2(cy + sa * r1 * 0.8)}`; rays[i].setAttribute("d", d); raysI[i].setAttribute("d", d); });
        const rx = 5 + 13 * u, ry = 1.6 + 3.2 * u; arc.setAttribute("d", `M${n2(-rx)},-3.6 A${n2(rx)},${n2(ry)} 0 0,1 ${n2(rx)},-3.6`);
      };
      g.__tick(0);
    };

    // ================= TESS: gas torch, tool bag =================
    // PROP gas_torch { flame?: false, glow?: true (with the flame), color? (#2f6fd0) } — Tess's small blue gas canister torch (≈ 0.25 m) for
    // soldering copper, on along the forearm: the blue canister in the fist, a brass valve + nozzle 5–11 past it; `flame: true` = a short
    // blue-white cone that flickers (11–18), with a small cold glow round the nozzle and the hand (at night it lights the hand).
    PROPS.gas_torch = (g, o) => {
      o = o || {};
      const glow = el("g", {}, g);
      ink(g, "M-2.5,-6.4 C-2.5,-7.6 2.5,-7.6 2.5,-6.4 L2.5,2.6 L-2.5,2.6 Z", o.color || "#2f6fd0", 0.8);
      line(g, "M-1.5,-5.6 L-1.5,1.8", "#6c9be8", 0.5);
      ink(g, "M-1.6,2.6 L1.6,2.6 L1.3,4.8 L-1.3,4.8 Z", "#b88a2c", 0.6); // the valve
      ink(g, "M1.3,3.4 L3.6,3.8 L3.6,4.6 L1.3,4.4 Z", "#2a2c2f", 0.45); // the knob
      line(g, "M0,4.6 L0,10.8", INK, 1.7); line(g, "M0,4.6 L0,10.8", "#c9a24a", 0.9); // the brass nozzle
      if (!o.flame) return;
      if (o.glow !== false) { el("circle", { cx: 0, cy: 11, r: 15, fill: "#a9d4ff", opacity: 0.08 }, glow); el("circle", { cx: 0, cy: 10, r: 8.6, fill: "#bfe0ff", opacity: 0.2 }, glow); }
      const f1 = el("path", { fill: "#4f93f0", stroke: "#2a5bd8", "stroke-width": 0.35, opacity: 0.92 }, g), f2 = el("path", { fill: "#eaf6ff" }, g);
      const set = (t) => { const k = 1 + 0.16 * Math.sin((t || 0) * 29) + 0.09 * Math.sin((t || 0) * 47 + 1); f1.setAttribute("d", `M-1.3,11 C-1.5,${n2(13 + 1.5 * k)} -0.6,${n2(15.2 + 2 * k)} 0,${n2(16.4 + 2.2 * k)} C0.6,${n2(15.2 + 2 * k)} 1.5,${n2(13 + 1.5 * k)} 1.3,11 Z`); f2.setAttribute("d", `M-0.55,11 C-0.6,${n2(12.2 + 0.7 * k)} -0.2,${n2(13.2 + k)} 0,${n2(13.8 + k)} C0.2,${n2(13.2 + k)} 0.6,${n2(12.2 + 0.7 * k)} 0.55,11 Z`); };
      set(0); g.__tick = set; g.__tickFree = true;
    };
    // pose torch_light (the torch held out at a shelf at chest height, ≈ 28 ahead), torch_light_low (waist height, ≈ 26 ahead, bent a little)
    POSE.torch_light = () => ({ lean: 8, bob: 2, ht: 6, legs: [{ a: 14, k: 6 }, { a: -10, k: 3 }], arms: [{ a: 30, e: 50 }, { a: 72, e: 18 }] });
    POSE.torch_light_low = () => ({ lean: 16, bob: 6, ht: 10, legs: [{ a: 18, k: 12 }, { a: -12, k: 4 }], arms: [{ a: 24, e: 50 }, { a: 50, e: 38 }] });
    // PROP tool_bag { color? (#8f8460) } — Tess's canvas tool bag hanging from the hand (two webbing handles), a G-clamp jaw and a spanner
    // sticking out of the top. Upright, swings when carried.
    PROPS.tool_bag = (g, o) => {
      const c = (o && o.color) || "#8f8460";
      line(g, "M-3.6,4.4 C-3.4,-0.6 3.4,-0.6 3.6,4.4", INK, 1.5); line(g, "M-3.6,4.4 C-3.4,-0.6 3.4,-0.6 3.6,4.4", "#3d3a2c", 0.8);
      line(g, "M-1.2,3.8 L-1.8,-2.6", INK, 1.5); line(g, "M-1.2,3.8 L-1.8,-2.6", "#9aa1a7", 0.8); // spanner shaft
      ink(g, "M-3.4,-2.6 L-0.4,-3.2 L-0.2,-1.8 L-1.2,-1.4 L-1.4,-2.2 L-2.6,-1.8 Z", "#9aa1a7", 0.5);
      ink(g, "M2,4 L2.2,0.8 L5.2,0.8 L5.2,2.2 L3.4,2.2 L3.4,4 Z", "#c43a2c", 0.5); // the clamp jaw (red)
      ink(g, "M-6.6,3.8 L6.6,3.8 L7.2,12 C7.2,12.8 -7.2,12.8 -7.2,12 Z", c, 0.85);
      line(g, "M-6.5,6.6 L6.6,6.6", shadeOf(c, 0.78), 0.55);
    };

    // ================= SMALL PROPS =================
    // PROP verdict { open?: false } — the folded white jury form (closed: a small folded sheet; open: unfolded, ruled grey lines, no
    // words — the words go in an insert); upright. Read in both hands: pose read_verdict.
    PROPS.verdict = (g, o) => {
      if (o && o.open) {
        ink(g, "M-4.6,-11 L4.6,-11 L4.6,0.6 L-4.6,0.6 Z", "#fbfbf6", 0.7);
        line(g, "M-4.6,-5.2 L4.6,-5.2", "#d6d4cb", 0.4);
        [-9.4, -8, -6.6, -3.6, -2.2, -0.8].forEach((y, i) => line(g, `M-3.4,${y} L${i % 3 === 2 ? 0.8 : 3.4},${y}`, "#8d939a", 0.38));
        return;
      }
      ink(g, "M-2.2,-5.6 L2.4,-5.6 L2.4,0.6 L-2.2,0.6 Z", "#fbfbf6", 0.65);
      line(g, "M-2.2,-2.6 L2.4,-2.6", "#cfccc2", 0.4);
    };
    PROP_UPRIGHT.add("verdict");
    POSE.read_verdict = () => ({ lean: 4, bob: 1, ht: 14, legs: [{ a: 8, k: 3 }, { a: -7, k: 2 }], arms: [{ ik: [14, -62], elbow: "down" }, { ik: [17, -63], elbow: "down" }] });
    // PROP glasses_held { color? (#6b3e1e) } — the clerk's round tortoiseshell glasses clutched in a fist (two round lenses, an arm out)
    PROPS.glasses_held = (g, o) => {
      const c = (o && o.color) || "#6b3e1e";
      line(g, "M1.6,-1.2 L6.6,-3.4", INK, 1.2); line(g, "M1.6,-1.2 L6.6,-3.4", c, 0.6);
      [[-1.8, -2.4], [1.6, -2.6]].forEach(([x, y]) => { el("circle", { cx: x, cy: y, r: 1.75, fill: "#e4eef2", "fill-opacity": 0.55, stroke: INK, "stroke-width": 1.1 }, g); el("circle", { cx: x, cy: y, r: 1.75, fill: "none", stroke: c, "stroke-width": 0.55, "stroke-dasharray": "0.9 0.6" }, g); });
      line(g, "M-0.1,-2.6 L-0.2,-2.6", c, 0.6);
    };
    PROP_UPRIGHT.add("glasses_held");
    // PROP scaffold_tube { lying?, two?: false } — a long plain silver scaffold tube (≈ 1.5 m: 20 behind the fist, 66 past it), open dark
    // ends; `two: true` = held in both fists like the track bar. PROP clamp — a steel scaffold coupler (two half-rings + a T-bolt), small.
    PROPS.scaffold_tube = (g, o) => {
      o = o || {};
      const G = lay(g, o, 23, 2);
      line(G, "M0,-20 L0,66", INK, 3.9); line(G, "M0,-20 L0,66", "#c9ced3", 2.5); line(G, "M-0.7,-19 L-0.7,65", "#f1f4f6", 0.55);
      el("ellipse", { cx: 0, cy: 66, rx: 1.3, ry: 0.55, fill: "#3a3f44", stroke: INK, "stroke-width": 0.4 }, G);
      if (!o.lying) along(g);
    };
    PROPS.clamp = (g) => {
      el("circle", { cx: -1.7, cy: -2.6, r: 2.1, fill: "none", stroke: INK, "stroke-width": 1.6 }, g); el("circle", { cx: -1.7, cy: -2.6, r: 2.1, fill: "none", stroke: "#a3aab0", "stroke-width": 0.8 }, g);
      el("circle", { cx: 2.2, cy: -2.6, r: 2.1, fill: "none", stroke: INK, "stroke-width": 1.6 }, g); el("circle", { cx: 2.2, cy: -2.6, r: 2.1, fill: "none", stroke: "#a3aab0", "stroke-width": 0.8 }, g);
      ink(g, "M0.1,-5.6 L0.5,-5.6 L0.5,-0.4 L1.6,-0.4 L1.6,0.4 L-1,0.4 L-1,-0.4 L0.1,-0.4 Z", "#7c848b", 0.45);
    };
    PROP_UPRIGHT.add("clamp");
    // PROP handbag { color? (#8a5a3a), open?: false, lying? } — Harriet's handbag (a structured leather bag, a top handle, a flap; `open` =
    // the flap up, the dark mouth). Hangs upright, swings. PROP biscuit_tin { color? (#2f5d8a), open? } (a round tin with a gold band),
    // PROP mints (a small paper roll), PROP tissues (a small white packet) — what she empties onto the stones (free prop objects).
    PROPS.handbag = (g, o) => {
      o = o || {};
      const c = o.color || "#8a5a3a";
      const G = o.lying ? el("g", { transform: "translate(0,-6.6) rotate(-90)" }, g) : g;
      line(G, "M-3.6,4 C-3.6,-1.4 3.6,-1.4 3.6,4", INK, 1.6); line(G, "M-3.6,4 C-3.6,-1.4 3.6,-1.4 3.6,4", shadeOf(c, 0.8), 0.8);
      ink(G, "M-6.4,4 L6.4,4 L7.2,12.4 C7.2,13.2 -7.2,13.2 -7.2,12.4 Z", c, 0.85);
      if (o.open) { el("path", { d: "M-6,4.4 L6,4.4 L5.6,6 L-5.6,6 Z", fill: "#1d1512" }, G); ink(G, "M-6.4,4 L6.4,4 L6.8,-0.8 L-6.8,-0.8 Z", shadeOf(c, 0.85), 0.7); }
      else ink(G, "M-6.4,4 L6.4,4 L6.6,7.6 L-6.6,7.6 Z", shadeOf(c, 0.85), 0.7);
    };
    PROP_UPRIGHT.add("handbag"); PROP_HANG.add("handbag"); PROP_UPRIGHT.add("tool_bag"); PROP_HANG.add("tool_bag");
    PROPS.biscuit_tin = (g, o) => {
      o = o || {};
      const c = o.color || "#2f5d8a";
      ink(g, "M-5.4,-4 L5.4,-4 L5.4,0 C5.4,1 -5.4,1 -5.4,0 Z", c, 0.8);
      line(g, "M-5.4,-2 L5.4,-2", "#d9b24a", 0.9);
      if (o.open) { el("ellipse", { cx: 0, cy: -4, rx: 5.4, ry: 1.4, fill: "#2a1d14", stroke: INK, "stroke-width": 0.7 }, g); ink(g, "M6,-1 C8.4,-3.4 9.4,-6.4 8.6,-8.4 L7.4,-8.2 C8,-6.4 7,-3.6 5.2,-1.6 Z", shadeOf(c, 1.2), 0.6); }
      else el("ellipse", { cx: 0, cy: -4, rx: 5.6, ry: 1.4, fill: shadeOf(c, 1.25), stroke: INK, "stroke-width": 0.75 }, g);
    };
    PROPS.mints = (g) => { ink(g, "M-2.4,-1.2 L2.4,-1.2 L2.4,0 L-2.4,0 Z", "#e9f4ee", 0.55); line(g, "M-1.2,-1.2 L-1.2,0 M1.2,-1.2 L1.2,0", "#3c9a6a", 0.5); };
    PROPS.tissues = (g) => { ink(g, "M-2.6,-1.6 L2.6,-1.6 L2.6,0 L-2.6,0 Z", "#fbfbf8", 0.55); line(g, "M-1.2,-1.6 L1.2,-1.6", "#c9c6bd", 0.45); };
    ["biscuit_tin", "mints", "tissues"].forEach((k) => PROP_UPRIGHT.add(k));

    // ================= WHISTLE, HANDS TIED, TAPS, COLLAR DRAG =================
    // PROP whistle { color? (#c9a63a) } — the station master's brass whistle held to the lips (upright, the mouthpiece toward the face);
    // a `cord_whistle` body item runs its cord up to the hand and stops drawing its hanging whistle while a `whistle` is in hand.
    // POSE blow_whistle (hand 1 at the mouth, the head tipped back a little, the free arm out).
    PROPS.whistle = (g, o) => {
      const c = (o && o.color) || "#c9a63a";
      ink(g, "M-3.4,-1.2 L0.6,-1.4 C2.6,-1.6 3.4,-0.2 3,1.2 C2.6,2.4 1,2.6 0,1.6 L-3.4,0.6 Z", c, 0.7);
      el("circle", { cx: 1.6, cy: 0.4, r: 0.55, fill: "#3a2a10" }, g);
    };
    PROP_UPRIGHT.add("whistle");
    POSE.blow_whistle = () => ({ lean: -2, bob: 0, ht: -8, legs: [{ a: 10, k: 3 }, { a: -10, k: 2 }], arms: [{ a: 40, e: 10 }, { ik: [10, -80], elbow: "down" }] });
    { const cw = BODY.cord_whistle, d0 = cw.draw;
      cw.draw = (o, J, a, st, F) => {
        const held = F && F.prop && F.prop.type === "whistle" && (F.prop.hand ?? 1) === 1 && J.view !== "back";
        if (!held) return d0(o, J, a, st, F);
        const n = J.neck, h = J.hand[1];
        o.cord.setAttribute("d", `M${P(add(n, [-3.8, 0.6]))} Q${P(add(J.sh, [3, 8]))} ${P(h)} M${P(add(n, [3.8, 0.6]))} Q${P(add(J.sh, [4, 7]))} ${P(h)}`);
        o.w.setAttribute("opacity", 0); if (o.ring) o.ring.setAttribute("opacity", 0);
      }; }
    // PROP wrist_rope { color? (#b9a27a), cut?: false } — a rope loop round both wrists (drawn at hand 1: pose hands_tied puts the hands
    // together), a short tail hanging; `cut: true` = the two cut ends (free prop on the floor after the boss cuts it).
    PROPS.wrist_rope = (g, o) => {
      o = o || {};
      const c = o.color || "#b9a27a";
      if (o.cut) { line(g, "M-4,0 C-2,-1.6 0,0.6 2,-0.6", INK, 1.5); line(g, "M-4,0 C-2,-1.6 0,0.6 2,-0.6", c, 0.8); line(g, "M3,0.4 C4.4,-0.8 5.6,0.6 7,-0.2", INK, 1.5); line(g, "M3,0.4 C4.4,-0.8 5.6,0.6 7,-0.2", c, 0.8); return; }
      [[-1.2, 0.2], [0.8, -0.4]].forEach(([x, y]) => { el("ellipse", { cx: x, cy: y, rx: 2.6, ry: 1.4, fill: "none", stroke: INK, "stroke-width": 1.5 }, g); el("ellipse", { cx: x, cy: y, rx: 2.6, ry: 1.4, fill: "none", stroke: c, "stroke-width": 0.75 }, g); });
      line(g, "M0.4,1.2 C0.8,3.4 0,5.4 0.6,7.2", INK, 1.3); line(g, "M0.4,1.2 C0.8,3.4 0,5.4 0.6,7.2", c, 0.65);
    };
    PROP_UPRIGHT.add("wrist_rope");
    // POSE hands_tied (wrists together in front at the waist, shoulders hunched) · untie (the boss: bent a little, both hands at the
    // other's wrists ≈ 24 ahead at −52 — a knife in hand 1 saws: give it `combat_knife`; then the tied one's prop → null + a free
    // `wrist_rope { cut: true }` falling)
    POSE.hands_tied = () => ({ lean: 6, bob: 1, ht: 12, legs: [{ a: 7, k: 2 }, { a: -6, k: 2 }], arms: [{ ik: [11, -50], elbow: "down" }, { ik: [12, -51], elbow: "down" }] });
    POSE.untie = () => ({ lean: 14, bob: 4, ht: 14, legs: [{ a: 14, k: 8 }, { a: -10, k: 3 }], arms: [{ ik: [24, -53], elbow: "down" }, { ik: [27, -55], elbow: "down" }] });
    // POSE tap_glass (knuckles against a window at face height ≈ 22 ahead) + CYCLE tap_glass { rate? (0.8) } (two quick knuckle taps, then a
    // still beat: one double tap per cycle); POSE tap_hand (two fingers on the back of another's hand at the waist, ≈ 22 ahead) + CYCLE tap_hand
    POSE.tap_glass = () => ({ lean: 2, bob: 0, ht: 0, legs: [{ a: 8, k: 3 }, { a: -7, k: 2 }], arms: [{ a: 6, e: 8 }, { a: 70, e: 80 }] });
    POSE.tap_hand = () => ({ lean: 10, bob: 2, ht: 14, legs: [{ a: 9, k: 3 }, { a: -8, k: 2 }], arms: [{ a: 8, e: 10 }, { a: 42, e: 30 }] });
    const taps = (base, k) => (ph) => {
      const u = ((ph % 1) + 1) % 1, P = base(), bump = (c) => Math.max(0, 1 - Math.abs(u - c) / 0.08);
      const d = Math.max(bump(0.1), bump(0.3)); P.arms = [P.arms[0], { a: P.arms[1].a + k[0] * d, e: P.arms[1].e + k[1] * d }]; return P;
    };
    CYCLE.tap_glass = taps(POSE.tap_glass, [7, -3]);
    CYCLE.tap_hand = taps(POSE.tap_hand, [-3, 9]);
    // POSE collar_drag (hand 1 down at a collar ≈ 22 ahead at −40, leaning far back, walking backward: the free arm out) · collar_dragged
    // (sat on the floor, legs out in front, heels scraping, both hands up at the collar). For a real drag use the step `drag { target,
    // at: "collar", alive: true, to }` (close-quarters.md) — these two are for hand-built shots.
    POSE.collar_drag = () => ({ lean: -22, bob: 10, ht: -8, legs: [{ a: 28, k: 30 }, { a: -14, k: 22 }], arms: [{ a: -40, e: 30 }, { ik: [22, -40], elbow: "down" }] });
    POSE.collar_dragged = () => ({ lean: -32, bob: 40, ht: -6, legs: [{ ik: [44, -1] }, { ik: [40, 0] }], arms: [{ ik: [-10, -30], elbow: "down" }, { ik: [-8, -31], elbow: "down" }] });

    // ================= ON THE BACK: a club swung up from the floor =================
    // POSE supine_swing_wind → supine_swing (ground-fights.md "Down" frame: on his back, the upper body propped): a baton / bar / bat in
    // hand 1 cocked back over his head along the floor, then swung up into the head of the one bending over his legs. fight-gen
    // `stab_up` with a bar / bat-family weapon in hand 1 writes it (tool = the weapon's len); twice = the second one kills.
    { const SUP16 = { rot: -90, pivot: [0, 0], lift: -2 };
      POSE.supine_swing_wind = () => ({ ...SUP16, lean: 24, ht: 12, legs: [{ a: 62, k: 84 }, { a: 50, k: 70 }], arms: [{ a: 60, e: 50 }, { a: 168, e: 24 }] });
      POSE.supine_swing = () => ({ ...SUP16, lean: 32, ht: 6, legs: [{ a: 62, k: 84 }, { a: 50, k: 70 }], arms: [{ a: 40, e: 60 }, { a: 40, e: -4 }] }); }
    // ================= HEADPHONES =================
    // BODY headphones { color? (#f2f2f2) } — white over-ear headphones hanging round the NECK (the band behind the neck, the two big cups
    // resting on the collarbones). Side: the near cup in front of the neck, the far cup's edge behind; front: both cups; back: the band.
    BODY.headphones = {
      make: (F, a, g) => {
        const c = a.color || "#f2f2f2";
        return { far: el("path", { fill: shadeOf(c, 0.85), stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g),
          bi: el("path", { fill: "none", stroke: INK, "stroke-width": 3.3, "stroke-linecap": "round" }, g), bc: el("path", { fill: "none", stroke: c, "stroke-width": 1.8, "stroke-linecap": "round" }, g),
          cups: [0, 1].map(() => el("path", { fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g)),
          pads: [0, 1].map(() => el("path", { fill: "none", stroke: shadeOf(c, 0.7), "stroke-width": 0.6, "stroke-linecap": "round" }, g)) };
      },
      draw: (o, J) => {
        const n = J.neck, side = J.view === "side", back = J.view === "back";
        const cup = (c, rx, ry) => `M${n2(c[0] - rx)},${n2(c[1])} C${n2(c[0] - rx)},${n2(c[1] - ry * 1.3)} ${n2(c[0] + rx)},${n2(c[1] - ry * 1.3)} ${n2(c[0] + rx)},${n2(c[1])} C${n2(c[0] + rx)},${n2(c[1] + ry * 1.3)} ${n2(c[0] - rx)},${n2(c[1] + ry * 1.3)} ${n2(c[0] - rx)},${n2(c[1])} Z`;
        if (side) { // the near cup on the collarbone in front of the neck, the band up behind the neck, the far cup's rim behind
          const C = add(n, [3.8, 7]), F0 = add(n, [-3.4, 6.4]);
          o.far.setAttribute("d", cup(F0, 1.5, 2.8)); o.far.setAttribute("opacity", 1);
          const d = `M${P(add(F0, [0, -3]))} C${P(add(n, [-4.6, -2.4]))} ${P(add(n, [1.6, -3.4]))} ${P(add(C, [0, -3.4]))}`;
          o.bi.setAttribute("d", d); o.bc.setAttribute("d", d);
          o.cups[0].setAttribute("d", cup(C, 2.8, 3.4)); o.cups[0].setAttribute("opacity", 1); o.cups[1].setAttribute("opacity", 0);
          o.pads[0].setAttribute("d", `M${P(add(C, [-1.2, -2.6]))} C${P(add(C, [-2.6, -1]))} ${P(add(C, [-2.6, 1]))} ${P(add(C, [-1.2, 2.6]))}`); o.pads[1].setAttribute("d", "");
          return;
        }
        o.far.setAttribute("opacity", 0);
        const Lc = add(n, [-5.4, back ? 4.4 : 7.2]), Rc = add(n, [5.4, back ? 4.4 : 7.2]);
        const d = back ? `M${P(add(Lc, [0, -2.4]))} C${P(add(n, [-4, -2.4]))} ${P(add(n, [4, -2.4]))} ${P(add(Rc, [0, -2.4]))}`
          : `M${P(add(Lc, [0.6, -3]))} L${P(add(n, [-3, 1.2]))} M${P(add(Rc, [-0.6, -3]))} L${P(add(n, [3, 1.2]))}`;
        o.bi.setAttribute("d", d); o.bc.setAttribute("d", d);
        [Lc, Rc].forEach((c, i) => { o.cups[i].setAttribute("opacity", 1); o.cups[i].setAttribute("d", back ? cup(add(c, [i ? 1.2 : -1.2, 0]), 1.7, 3) : cup(c, 2.8, 3.3)); o.pads[i].setAttribute("d", back ? "" : `M${P(add(c, [i ? -1.3 : 1.3, -2.4]))} C${P(add(c, [i ? -2.6 : 2.6, -1]))} ${P(add(c, [i ? -2.6 : 2.6, 1]))} ${P(add(c, [i ? -1.3 : 1.3, 2.4]))}`); });
      },
      over: true,
    };

    // ================= FIGHT MATRIX =================
    // WEAPON entries (non-enumerable: the table's listing is unchanged): coupling_pin bar 20, mace bar 48, track_bar bar 62, gavel bar 12,
    // scaffold_tube bar 64. A bar of len ≥ 55 (track bar, scaffold tube) takes no one-hand `hal_hook` (motion 14) and its floor blow is
    // `tbar_ground` (the end rammed down) instead of `bar_ground_chop` (a hand-axe chop that would bury a long bar in the floor).
    if (H2_MATRIX && H2_MATRIX.WEAPON) {
      const M = H2_MATRIX, def = (k, v) => { if (!Object.getOwnPropertyDescriptor(M.WEAPON, k)) Object.defineProperty(M.WEAPON, k, { value: v, enumerable: false, configurable: true, writable: true }); };
      def("coupling_pin", { fam: "bar", len: 20 }); def("mace", { fam: "bar", len: 48 }); def("track_bar", { fam: "bar", len: 62 }); def("gavel", { fam: "bar", len: 12 }); def("scaffold_tube", { fam: "bar", len: 64 });
      const LONG16 = 55, cand0 = M.candidates, pick0 = M.pickBlow;
      M.candidates = (fam, headY, tol, len, o) => { const Lc = cand0(fam, headY, tol, len, o); return fam === "bar" && len != null && len >= LONG16 ? Lc.filter((c) => c.pose !== "hal_hook") : Lc; };
      M.pickBlow = (type, headY, o = {}) => {
        const W = type ? M.WEAPON[type] : null;
        if (W && W.fam === "bar" && W.len >= LONG16 && o.lying) { const sp = M.strikePoint("tbar_ground", "bar", W.len); return { pose: "tbar_ground", wind: "tbar_ground_wind", sp, tool: W.len, fam: "bar", ground: true, off: Math.abs(sp[1] - headY) }; }
        return pick0(type, headY, o);
      };
      M.E016 = { LONG16 };
    }
  }
  // ---- H2-E016 engine pass A END (rig)
  // ---- H2-E016 engine pass B START (rig, 2026-11-20) — Meridian set-piece poses: guide/set-pieces.md "H2-E016 Meridian set pieces".
  // Additive only: new POSE names; no existing pose, prop or draw path changes.
  {
    // key_turn: at a door, the near hand forward at lock height (≈ 0.95 m) turning a key, the far hand flat on the leaf at chest height
    POSE.key_turn = () => ({ lean: 6, ht: 6, legs: [{ a: 10, k: 4 }, { a: -8, k: 2 }], arms: [{ ik: [25, -76], elbow: "down" }, { ik: [24, -55], elbow: "down" }] });
    // slam_shut: both palms driving a leaf shut at chest height, body thrown into it, the back leg braced
    POSE.slam_shut = () => ({ lean: 22, bob: 6, ht: 4, legs: [{ ik: [22, 0] }, { ik: [-30, 0] }], arms: [{ ik: [33, -80], elbow: "down" }, { ik: [35, -72], elbow: "down" }] });
    // pump_kneel: on both knees on a handcar deck, both hands on the pump handle at chest height (the trolley's `kneel` seats move the arms)
    POSE.pump_kneel = () => ({ lean: 14, bob: 24, legs: [{ ik: [16, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }], arms: [{ ik: [20, -62], elbow: "down" }, { ik: [22, -60], elbow: "down" }] });
    // trapped_foot: sitting where she fell, the near leg straight out (the foot under a wheel), propped back on hand 0, hand 1 at the knee
    POSE.trapped_foot = () => ({ lean: -16, bob: 41, ht: -10, legs: [{ ik: [46, -1] }, { ik: [24, -2], bend: "up" }], arms: [{ ik: [-18, -2], elbow: "down" }, { ik: [30, -20], elbow: "down" }] });
    // tear_pull: a hand has his near sleeve — he leans back away from it, the held arm straight out in front, the free arm flung back
    POSE.tear_pull = () => ({ lean: -16, bob: 4, ht: -8, legs: [{ ik: [18, 0] }, { ik: [-24, 0] }], arms: [{ a: -42, e: 24 }, { ik: [36, -66], elbow: "down" }] });
    // fumble_catch: the held thing slipping — bent forward, both hands low in front snatching it back
    POSE.fumble_catch = () => ({ lean: 16, bob: 8, ht: 10, legs: [{ a: 16, k: 14 }, { a: -14, k: 10 }], arms: [{ ik: [24, -40], elbow: "down" }, { ik: [21, -46], elbow: "down" }] });
    // squeeze: side-on through a narrow gap — head tucked, shoulders in, the lead hand low ahead, the other tight to the chest
    POSE.squeeze = () => ({ lean: 8, bob: 10, ht: 12, legs: [{ a: 16, k: 20 }, { a: -14, k: 16 }], arms: [{ ik: [5, -62], elbow: "down" }, { ik: [28, -48], elbow: "down" }] });
    // climb_sill: one knee up on a sill / rail at hip height, both hands on its top, about to swing over (then a `board` / `go` jump)
    POSE.climb_sill = () => ({ lean: 18, bob: 2, ht: 4, legs: [{ ik: [20, -44], bend: "up" }, { ik: [-6, 0] }], arms: [{ ik: [26, -52], elbow: "down" }, { ik: [30, -50], elbow: "down" }] });
    // reach_rung: a dead one clawing up at a ladder's bottom rung / a platform edge above its head (both hands up, one higher)
    POSE.reach_rung = () => ({ lean: 6, ht: -28, legs: [{ a: 10, k: 6 }, { a: -8, k: 2 }], arms: [{ a: 162, e: -24 }, { a: 146, e: -34 }] });
  }
  // ---- H2-E016 engine pass B END (rig)