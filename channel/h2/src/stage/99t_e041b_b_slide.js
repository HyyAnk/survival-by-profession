  // ---- H2-E041 engine pass B, piece B (2026-12-01): evacuation slides — guide/aircraft.md "H2-E041 items (pass B)" (OBJ `evac_slide`).
  // New names only (no motion level; the boarding pass's small `bd_slide` is unchanged): OBJ `evac_slide` (a big yellow inflatable slide from a
  // door 5 – 8 m up: it bangs out and swells to the ground, people stream down it one after another and run off, it goes SOFT and hangs down
  // the hull like a ramp the dead claw up — some sliding back —, and the release handle drops it away with the dead on it), the steps
  // `slide_down` / `slide_climb` / `slide_fall` for named actors on it. Needs the jet module (99t_e041b_a_jet.js: H2Stage.E041B).
  {
    const X = window.H2Stage && window.H2Stage.E041B; if (!X) throw new Error("e041b slide: the jet module must load first");
    const kv = X.kv, hid = X.hid, sm = X.sm, hsh = X.hsh, circ = X.circ;
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0);
    const SINK = "#141414";

    // ================================================================ geometry
    function relT(o) { return typeof o.release === "object" && o.release ? o.release.at : o.release; }
    function depOf(o) { const d = o.deploy; if (d == null) return null; return typeof d === "object" ? { at: d.at ?? 0, dur: d.dur ?? 1.6 } : { at: d, dur: 1.6 }; }
    function slideGeo(o, t, S) {
      const top0 = o.top || (o.jet && X.point(S, o.jet, o.door || "upper_rear", t)) || [960, 400];
      const top = [top0[0], top0[1]], ppm = o.ppm ?? (o.jet && X.findJet(S, o.jet) ? X.jetAt(X.findJet(S, o.jet), t, S).ppm : ((scaleAt(S.plate, (o.foot || top)[1], (o.foot || top)[0], o.ground) * 100) / 1.8) * (o.scale || 1));
      const dir = o.foot ? Math.sign(o.foot[0] - top[0]) || 1 : o.dir ?? 1, H = o.foot ? o.foot[1] - top[1] : (o.h ?? 8) * ppm, foot0 = o.foot || [top[0] + dir * H * 1.45, top[1] + H];
      const k = clamp(kv(o.soft, t, 0), 0, 1), run = Math.abs(foot0[0] - top[0]);
      // soft: the foot creeps in toward the hull, the middle drops — it hangs down the hull and lies along the ground
      const foot = [lerp(foot0[0], top[0] + dir * run * 0.62, k * 0.8), foot0[1]];
      const mid = [(top[0] + foot[0]) / 2, (top[1] + foot[1]) / 2], len0 = Math.hypot(foot[0] - top[0], foot[1] - top[1]) || 1, nx = -(foot[1] - top[1]) / len0 * dir, ny = (foot[0] - top[0]) / len0 * dir;
      const firm = [mid[0] - nx * len0 * 0.035 * dir, mid[1] - Math.abs(ny) * len0 * 0.035], softC = [top[0] + dir * run * 0.1, foot[1] - H * 0.16];
      let ctl = [lerp(firm[0], softC[0], k), lerp(firm[1], softC[1], k)];
      // the release: the top lets go and the whole thing drops away down the hull
      const rt = relT(o); let rel = 0, tp = top;
      if (rt != null && t >= rt) { const q = t - rt, fall = Math.min(H * 0.97, 0.5 * 9.8 * ppm * q * q * 0.9); rel = fall / (H * 0.97); tp = [top[0] + dir * run * 0.1 * rel, top[1] + fall]; ctl = [lerp(ctl[0], top[0] + dir * run * 0.22, rel), lerp(ctl[1], foot[1] - H * 0.04 * (1 - rel), rel)]; }
      // the deploy: it shoots out of the door and swells (the lane's length, then its fatness)
      const D = depOf(o); let grow = 1, fat = 1, bang = -1;
      if (D) { const q = t - D.at; bang = q; if (q < 0) { grow = 0; fat = 0; } else { const u = clamp(q / (D.dur * 0.55), 0, 1); grow = 1 - (1 - u) * (1 - u); fat = 0.35 + 0.65 * sm(q / D.dur) + 0.06 * Math.exp(-Math.max(0, q - D.dur) * 5) * Math.sin(q * 22); } }
      const at = (u) => { const a = 1 - u; return [a * a * tp[0] + 2 * a * u * ctl[0] + u * u * foot[0], a * a * tp[1] + 2 * a * u * ctl[1] + u * u * foot[1]]; };
      const tan = (u) => { const dx = 2 * (1 - u) * (ctl[0] - tp[0]) + 2 * u * (foot[0] - ctl[0]), dy = 2 * (1 - u) * (ctl[1] - tp[1]) + 2 * u * (foot[1] - ctl[1]), L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
      // H2-E041 fix (2026-12-03, 27:28 / 37:5x "heads only"): whoever is ON the slide rides the near tube's centre line, not the lane's
      // surface line — the near tube is drawn in front of them and used to cover the whole seated body up to the neck. The lift eases back
      // to the surface over the last 12 % so the rider lands on the foot point.
      const lift = 0.42 * ppm * Math.max(0.35, fat) * (1 - 0.55 * k) * 0.8;
      const ride = (u) => { const p = at(u), tg = tan(u), e = u > 0.88 ? 1 - sm(clamp((u - 0.88) / 0.12, 0, 1)) : 1; return [p[0] + tg[1] * dir * lift * e, p[1] - tg[0] * dir * lift * e]; };
      return { top: tp, top0: top, foot, ctl, at, tan, ride, lift, ppm, dir, H, k, rel, grow, fat, bang, len: len0, D };
    }
    X.slideGeo = slideGeo;
    const findSlide = (S, id) => { const ob = (S.objs || []).find((q) => q.o && q.o.type === "evac_slide" && (id == null || q.o.id === id)); return ob ? ob.o : null; };
    const angAt = (G, u) => { const tg = G.tan(clamp(u, 0.02, 0.98)); return Math.atan2(tg[1], tg[0] * G.dir) / D2R; }; // slope (deg, + = going down in the travel direction)

    // ================================================================ the anonymous people / dead on it
    // stream: { at, n, gap? (0.9 s), to?: [x, y] (they run there), spread? (px 90), run? ("run"), seed?, kind? ("human"), stay?: true (they stop
    //   at `to` instead of running out of frame), carry?: [i…] (those slide with arms wrapped round a child on the lap) }
    // climbers: { at, n, gap? (0.7), from?: [x, y] | area?: [x0, y0, x1, y1] (where they come from), reach? (0.12: how near the sill the best get,
    //   0 = the sill), slip? (0.4: the share that slides back and starts again), over?: true (the ones at the top put their hands over the sill),
    //   knock?: [t…] (each: the highest one is knocked back down and lies still at the foot), mix?, seed? }
    function specOf(S, kind, seed, mix) { const cast = data().cast, world = data().world; if (kind === "zombie") { const pool = (world.crowd_mix && world.crowd_mix[mix || "street"]) || Object.keys(world.variants || {}); return resolve(cast, pool[seed % pool.length], world, 4100 + seed); } return { ...generic(cast, 700 + seed), id: "ev" + seed }; }
    function climbPlan(o, S) {
      if (o._cl41 && o._cl41.S === S) return o._cl41.L; const C = o.climbers; if (!C) return []; const n = C.n ?? 6, G = slideGeo(o, 0, S), L = [];
      for (let i = 0; i < n; i++) { const r = hsh(i * 3.7 + (C.seed ?? 1)), r2 = hsh(i * 5.3 + (C.seed ?? 1) + 2), r3b = hsh(i * 7.9 + 4);
        const from = C.area ? [lerp(C.area[0], C.area[2], r), lerp(C.area[1], C.area[3], r2)] : C.from ? [C.from[0] + (r - 0.5) * 160, C.from[1] + (r2 - 0.5) * 30] : [G.foot[0] + G.dir * (120 + 300 * r), G.foot[1] + (r2 - 0.5) * 40];
        const walk = Math.hypot(from[0] - G.foot[0], from[1] - G.foot[1]) / (1.2 * G.ppm), t0 = (C.at ?? 0) + i * (C.gap ?? 0.7) * (0.7 + 0.6 * r3b);
        const reach = clamp((C.reach ?? 0.12) + (i === 0 ? 0 : 0.1 + 0.55 * r * (i / n)), 0, 0.92), slips = r2 < (C.slip ?? 0.4) ? [0.35 + 0.4 * r3b] : [];
        L.push({ i, from, t0, walk: Math.max(0.2, walk), reach, slips, rate: 0.11 + 0.07 * r3b, seed: 31 + i * 7 + (C.seed ?? 1) }); }
      // knocks: each takes the highest climber at that time
      const knocked = new Map(); for (const kt of (C.knock || []).slice().sort((a, b) => a - b)) { let best = null, bu = 2; for (const c of L) { if (knocked.has(c.i)) continue; const st = climbAt(c, kt, null); if (st && st.on && st.u < bu) { bu = st.u; best = c; } } if (best) { knocked.set(best.i, kt); best.knock = kt; best.knockU = bu; } }
      hid(o, "_cl41", { S, L }); return L;
    }
    // where a climber is at t: { on (on the slide), u (1 foot … 0 sill), ph, slipping, done }
    function climbAt(c, t, rt) {
      const ta = c.t0 + c.walk; if (t < c.t0) return { wait: true }; if (t < ta) return { walk: (t - c.t0) / c.walk };
      let u = 1, q = t - ta, slipping = false, tt = 0; const segs = [...c.slips.map((s) => ({ to: s, slip: true })), { to: c.reach }];
      for (const sg of segs) { const up = (u - sg.to) / c.rate; if (q <= up) { u -= q * c.rate; return fin(u, false); } q -= up; u = sg.to; if (sg.slip) { const dn = 0.55 + (1 - u) * 0.5; if (q <= dn) { const e = q / dn; return fin(lerp(u, 1, e * e), true); } q -= dn + 0.5; if (q < 0) return fin(1, false, true); u = 1; } }
      return fin(c.reach, false, false, true);
      function fin(uu, sl, rest, top) { return { on: true, u: uu, ph: t * 1.5 + c.i * 0.37, slipping: !!sl, rest: !!rest, top: !!top }; }
    }

    // ================================================================ OBJ evac_slide
    // { type: "evac_slide", id, layer: "actors", top: [x, y] (the door sill) | jet: "<bigjet id>" + door: "upper_rear" | "upper_front" | "lower_rear"
    //   | "lower_front" | [x m, h m], foot: [x, y] (where it meets the ground; default 1.45 × the height out, `dir`), ppm? | ground?, w? (m 1.6: the
    //   lane's thickness seen from the side), deploy?: t | { at, dur? (1.6; the script's "six seconds" = 6) } (packed in the door before; a bang, it
    //   shoots out and swells), soft?: 0..1 | [[t, 0..1]] (sagging: hangs down the hull, wrinkled), release?: t (drops away down the hull; what is
    //   on it falls with it), stream? / climbers? (above), color? ("#f2c230"), behind?: true (the far side's slide: drawn behind the hull) }
    OBJ.evac_slide = {
      make(g, o, id) {
        const E = { g, uid: String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "es" }, S = o._stage;
        E.back = null; E.sh = el("path", { fill: "#000", opacity: 0.16 }, g);
        E.under = el("path", { fill: "#b98e12", stroke: SINK, "stroke-linejoin": "round" }, g);
        E.lane = el("path", { fill: o.color || "#f2c230", stroke: SINK, "stroke-linejoin": "round" }, g);
        E.ribs = el("path", { fill: "none", stroke: "#b98e12", "stroke-linecap": "round" }, g);
        E.farO = el("path", { fill: "none", stroke: SINK, "stroke-linecap": "round" }, null); E.far = el("path", { fill: "none", stroke: "#d9aa1e", "stroke-linecap": "round" }, null); g.insertBefore(E.far, E.under); g.insertBefore(E.farO, E.far);
        E.nearG = el("g", {}, null); E.nearO = el("path", { fill: "none", stroke: SINK, "stroke-linecap": "round" }, E.nearG); E.near = el("path", { fill: "none", stroke: o.tube || "#f7d44a", "stroke-linecap": "round" }, E.nearG); E.nearH = el("path", { fill: "none", stroke: "#fdf0b0", "stroke-linecap": "round", opacity: 0.8 }, E.nearG);
        E.girt = el("path", { fill: "#8d9195", stroke: SINK, "stroke-linejoin": "round" }, g);
        E.puff = Array.from({ length: 9 }, () => el("circle", { fill: "#f4efe0", opacity: 0 }, g));
        E.layers = [{ g: E.nearG, z: 0 }]; E.fig = [];
        const mk = (kind, seed, mix) => { const fg = el("g", {}, null), F = figure(fg, specOf(S, kind, seed, mix), { tag: `:${E.uid}:${kind}${seed}` }); const L = { g: fg, z: 0 }; E.layers.push(L); return { F, L, fg }; };
        if (o.stream) { const n = o.stream.n ?? 12; E.st = Array.from({ length: n }, (_, i) => { const q = mk(o.stream.kind || "human", (o.stream.seed ?? 3) * 13 + i * 5, o.stream.mix); q.kid = (o.stream.carry || []).includes(i) ? mk("human", 400 + i, null) : null; if (q.kid) q.kid.F.spec = { ...q.kid.F.spec }; return q; }); }
        if (o.climbers) { const n = o.climbers.n ?? 6; E.cl = Array.from({ length: n }, (_, i) => mk("zombie", 31 + i * 7 + (o.climbers.seed ?? 1), o.climbers.mix)); }
        return E;
      },
      draw(E, o, t, on, S) {
        const G = slideGeo(o, t, S), vis = on && G.grow > 0.001; E.g.setAttribute("opacity", vis ? 1 : 0); E.nearG.setAttribute("opacity", vis ? 1 : 0);
        const ms = (G.ppm * 1.8) / 100, zs = o.behind ? G.foot[1] - 400 : o.z ?? G.foot[1] + 2; o._z = zs; E.layers[0].z = zs + 3;
        if (vis) {
          const w = (o.w ?? 1.0) * G.ppm * G.fat * (1 - 0.45 * G.k) * (1 - 0.6 * G.rel), n = 18, up = [], lo = [], cen = [], tb = [];
          const tube = 0.42 * G.ppm * G.fat * (1 - 0.55 * G.k);
          for (let i = 0; i <= n; i++) { const u = (i / n) * G.grow, p = G.at(u), tg = G.tan(u), nrm = [tg[1] * G.dir, -tg[0] * G.dir], wr = G.k > 0.05 ? Math.sin(i * 2.3 + 1) * w * 0.2 * G.k : 0, sag = G.rel > 0 ? Math.sin(i * 1.9) * w * 0.3 * G.rel : 0, cl = (y) => Math.min(y, G.foot[1] + 2);
            cen.push(p); up.push([p[0] + nrm[0] * wr, cl(p[1] + nrm[1] * wr + sag)]); lo.push([p[0] - nrm[0] * w, cl(p[1] - nrm[1] * w + sag)]); tb.push([p[0] + nrm[0] * (tube * 0.75 + wr), cl(p[1] + nrm[1] * (tube * 0.75 + wr) + sag)]); }
          const end = cen[n], tgE = G.tan(G.grow), toe = [end[0] + tgE[0] * w * 0.9, Math.min(end[1] + tgE[1] * w * 0.3, G.foot[1])];
          const pd = (a) => a.map((p, i) => `${i ? "L" : "M"}${r1(p[0])},${r1(p[1])}`).join(" ");
          E.lane.setAttribute("d", pd(up) + ` L${r1(toe[0])},${r1(toe[1])} ` + lo.slice().reverse().map((p) => `L${r1(p[0])},${r1(p[1])}`).join(" ") + " Z");
          E.under.setAttribute("d", "");
          let rb = ""; for (let i = 2; i < n; i += 2) { const a = up[i], b = lo[i], z = G.k > 0.05 ? w * 0.3 * G.k * (i % 4 ? 1 : -1) : 0; rb += `M${r1(a[0])},${r1(a[1])} Q${r1((a[0] + b[0]) / 2 + z)},${r1((a[1] + b[1]) / 2)} ${r1(b[0])},${r1(b[1])} `; }
          E.ribs.setAttribute("d", rb);
          const sw = Math.max(1.2, 0.07 * G.ppm), tp = pd(tb) + ` L${r1(toe[0])},${r1(toe[1] - tube * 0.4)}`, fp = pd(tb.map((p) => [p[0] - G.dir * tube * 0.5, p[1] - tube * 0.55]));
          for (const e of [E.lane, E.girt]) e.setAttribute("stroke-width", r1(sw)); E.ribs.setAttribute("stroke-width", r1(Math.max(1, w * 0.07)));
          E.near.setAttribute("d", tp); E.nearO.setAttribute("d", tp); E.nearH.setAttribute("d", pd(tb.map((p) => [p[0], p[1] - tube * 0.22])));
          E.near.setAttribute("stroke-width", r1(tube)); E.nearO.setAttribute("stroke-width", r1(tube + 2 * sw)); E.nearH.setAttribute("stroke-width", r1(Math.max(1, tube * 0.2)));
          E.far.setAttribute("d", fp); E.farO.setAttribute("d", fp); E.far.setAttribute("stroke-width", r1(tube)); E.farO.setAttribute("stroke-width", r1(tube + 2 * sw));
          E.lane.setAttribute("fill", G.k > 0.5 ? "#d2a526" : o.color || "#e9b92c"); E.near.setAttribute("stroke", G.k > 0.5 ? "#e0b534" : o.tube || "#f7d44a"); E.nearH.setAttribute("opacity", r3(0.8 * (1 - G.k)));
          const gw = (o.w ?? 1.6) * G.ppm * 0.62; E.girt.setAttribute("d", G.rel > 0 ? "" : `M${r1(G.top0[0] - gw * 0.12 * G.dir)},${r1(G.top0[1] - gw * 0.5)} l${r1(gw * 0.3 * G.dir)},0 l0,${r1(gw)} l${r1(-gw * 0.3 * G.dir)},0 Z`);
          // H2-E041 fix (2026-12-03, 37:57 "grey semi-transparent rectangle"): the ground shadow was a hard band along the foot line from
          // under the DOOR to the toe — the ground under the door lies further back (higher on screen), so the band floated over the
          // foreground as a grey box. Now a flat ellipse only where the lane comes down within 0.7 m of the ground (none mid-deploy).
          let i0 = cen.findIndex((p) => p[1] >= G.foot[1] - 0.7 * G.ppm);
          if (i0 < 0) E.sh.setAttribute("d", "");
          else { const xa = cen[i0][0], xb = toe[0] + G.dir * w * 0.3, rx = Math.max(Math.abs(xb - xa) / 2, 0.4 * G.ppm), ry = 0.16 * G.ppm, cx = (xa + xb) / 2, cy = G.foot[1] + 0.05 * G.ppm;
            E.sh.setAttribute("d", `M${r1(cx - rx)},${r1(cy)} a${r1(rx)},${r1(ry)} 0 1,0 ${r1(2 * rx)},0 a${r1(rx)},${r1(ry)} 0 1,0 ${r1(-2 * rx)},0 Z`); }
          E.sh.setAttribute("opacity", r3(0.14 * G.fat * (1 - G.rel)));
        }
        // the bang at the door
        E.puff.forEach((c, i) => { const q = G.bang; if (!on || q < 0 || q > 0.6) { c.setAttribute("opacity", 0); return; } const u = q / 0.6, a = (i / 9) * 6.283, r = (0.5 + 2.2 * u) * G.ppm; c.setAttribute("cx", r1(G.top0[0] + Math.cos(a) * r + G.dir * u * G.ppm)); c.setAttribute("cy", r1(G.top0[1] + Math.sin(a) * r * 0.7)); c.setAttribute("r", r1((0.3 + 0.9 * u) * G.ppm)); c.setAttribute("opacity", r3(0.8 * (1 - u))); });
        // ---- the stream of people
        const rt = relT(o);
        (E.st || []).forEach((P, i) => {
          const St = o.stream, t0 = (St.at ?? 0) + i * (St.gap ?? 0.9) * (0.85 + 0.3 * hsh(i * 1.9 + 3)), q = t - t0, Ts = St.dur ?? clamp(G.len / (9.5 * G.ppm), 0.9, 2.2), hop = 0.28;
          let show = on && q >= -0.25, x, y, pose, face = G.dir, s = ms, z = zs + 1 + i * 0.01, alpha = 1, kid = null;
          if (!show) { P.fg.setAttribute("opacity", 0); if (P.kid) P.kid.fg.setAttribute("opacity", 0); return; }
          const carry = !!P.kid;
          if (q < 0) { x = G.top0[0] - G.dir * 0.2 * G.ppm; y = G.top0[1]; pose = { ...POSE.stand(), arms: POSE.evac_jump().arms }; alpha = clamp((q + 0.25) / 0.12, 0, 1); z = zs - 0.5; }
          else if (q < hop) { const u = q / hop, p = G.ride(0.1 * u); x = p[0]; y = p[1] - Math.sin(u * Math.PI) * 0.7 * G.ppm; pose = POSE.evac_jump(); }
          else if (q < hop + Ts) { const e = (q - hop) / Ts, u = 0.1 + 0.9 * Math.pow(e, 1.5), p = G.ride(u); x = p[0]; y = p[1]; pose = { ...(carry ? POSE.evac_carry() : POSE.evac_slide()), rot: angAt(G, u), pivot: [0, 0] }; kid = { x, y, rot: pose.rot }; }
          else { const q2 = q - hop - Ts, to = St.to || [G.foot[0] + G.dir * 1400, G.foot[1]], tx = to[0] + (hsh(i * 2.7) - 0.5) * (St.spread ?? 90), ty = to[1] + (hsh(i * 4.1) - 0.5) * (St.spread ?? 90) * 0.35, gait = St.run || "run", sp = (gait === "walk" ? 1.4 : 5.4) * G.ppm * (0.85 + 0.3 * hsh(i * 6.1));
            const d = Math.hypot(tx - G.foot[0], ty - G.foot[1]) || 1, up = 0.3, tr = Math.max(0, q2 - up), run = Math.min(1, (tr * sp) / d); x = lerp(G.foot[0], tx, run); y = lerp(G.foot[1], ty, run); face = Math.sign(tx - G.foot[0]) || G.dir; s = scaleAt(S.plate, y, x, o.ground) * (o.scale || 1) * (o.ppm ? ms / scaleAt(S.plate, G.foot[1], G.foot[0], o.ground) : 1);
            if (q2 < up) pose = q2 < up * 0.5 ? POSE.evac_slide() : POSE.crouch(); else if (run < 1) pose = CYCLE[(GAIT[gait] || GAIT.run).cyc]((d * run) / strideAt(gait, s) + i * 0.3); else { pose = POSE.stand(); if (!St.stay) alpha = 0; }
            z = y; if (carry) kid = { x: x + face * 6 * s, y: y - 34 * s, rot: 0, held: true }; }
          P.fg.setAttribute("opacity", r3(alpha)); P.L.z = z;
          draw(P.F, { x, y, s, face, pose, expr: "scared", t: t + i, noShadow: q < hop + Ts });
          if (P.kid) { if (!kid) { P.kid.fg.setAttribute("opacity", 0); } else { P.kid.fg.setAttribute("opacity", r3(alpha)); P.kid.L.z = z + 0.02; const ks = s * 0.62, rr = (kid.rot || 0) * D2R, ox = kid.held ? 0 : 12 * s, oy = kid.held ? 0 : -9 * s; draw(P.kid.F, { x: kid.x + (ox * Math.cos(rr) - oy * Math.sin(rr)) * face, y: kid.y + ox * Math.sin(rr) + oy * Math.cos(rr), s: ks, face, pose: { ...POSE.evac_lap(), rot: kid.rot || 0, pivot: [0, 0] }, expr: "scared", t, noShadow: true }); } }
        });
        // ---- the dead clawing up it
        const CL = E.cl ? climbPlan(o, S) : [];
        (E.cl || []).forEach((P, i) => {
          const c = CL[i], st = c ? climbAt(c, t, rt) : null; if (!on || !st || st.wait) { P.fg.setAttribute("opacity", 0); return; } P.fg.setAttribute("opacity", 1);
          let x, y, pose, face = -G.dir, s = ms, z = zs + 1.5 + i * 0.01, shut = null;
          if (st.walk != null) { x = lerp(c.from[0], G.foot[0], st.walk); y = lerp(c.from[1], G.foot[1], st.walk); s = scaleAt(S.plate, y, x, o.ground) * (o.scale || 1) * (o.ppm ? ms / scaleAt(S.plate, G.foot[1], G.foot[0], o.ground) : 1); pose = CYCLE.shamble((Math.hypot(x - c.from[0], y - c.from[1])) / strideAt("shamble", s) + i * 0.4); face = Math.sign(G.foot[0] - c.from[0]) || -G.dir; z = y; }
          else {
            let u = st.u, limp = st.slipping, dead = false;
            if (c.knock != null && t >= c.knock) { const q = t - c.knock, dn = 0.5 + (1 - c.knockU) * 0.7, e = clamp(q / dn, 0, 1); u = lerp(c.knockU, 1, e * e); limp = true; dead = true; if (e >= 1) { const p = G.at(1); x = p[0] + G.dir * (0.5 + hsh(i) * 1.2) * G.ppm; y = G.foot[1]; pose = POSE.lie_back(); face = G.dir; shut = SHUT; z = y; } }
            if (rt != null && t >= rt && !pose) { const q = t - rt, p0 = slideGeo(o, rt, S).ride(u), fall = Math.min(G.foot[1] - p0[1], 0.5 * 9.8 * G.ppm * q * q); x = p0[0] + G.dir * 0.4 * G.ppm * Math.min(1, q); y = p0[1] + fall; dead = fall >= G.foot[1] - p0[1] - 0.5; pose = dead ? POSE.lie_side() : { ...POSE.evac_limp(), rot: -40 + q * 160, pivot: [0, -40] }; face = G.dir; if (dead) { shut = SHUT; y = G.foot[1]; z = y + 3; } }
            if (!pose) { const p = G.ride(u), ang = angAt(G, u); x = p[0]; y = p[1];
              if (limp) { pose = { ...POSE.evac_limp(), rot: ang, pivot: [0, 0] }; face = G.dir; if (dead) shut = SHUT; }
              else if (st.top && o.climbers.over !== false && u < 0.2) { pose = { ...POSE.z_reach_up(), rot: -ang * 0.5, pivot: [0, 0] }; }
              else pose = { ...CYCLE.z_claw_up(st.rest ? 0.2 : st.ph), rot: -ang, pivot: [0, 0] }; }
          }
          P.L.z = z; draw(P.F, { x, y, s, face, pose, expr: "zombie", exprOver: shut, t: t + i * 0.7, noShadow: st.walk == null && !shut });
        });
      },
    };
    const SHUT = { eyes: "closed", mouth: "none", noBlink: true };

    // ================================================================ steps for named actors
    // { t, slide_down: { slide: "<id>", dur? (from the length), to?: [x, y] (runs on there), gait? ("run"), carry?: true (arms round someone on
    //   the lap: pose evac_carry), with?: "<carrier key>" (the one held: rides the carrier's lap), pose?, show?: false } } — shown at the sill at
    //   t (hidden before unless he already stands there), hops out, slides feet first (arms crossed) at the size of the slide's foot, is up at the
    //   bottom and runs on. { t, slide_climb: { slide, from? (1 = the foot), to? (0.06), dur? (4.5), slip?: [u…] } } — the dead claw up it.
    //   { t, slide_fall: { slide, dur? } } — knocked back from where it is: slides down loose and lies at the foot (pair with the blow's `hit`).
    function slideSteps(S) {
      const st = S.shot.stage || {};
      for (const A of S.list || []) {
        if (!A.do) continue; if (A.do.some((q) => q && q._e41s)) A.do = A.do.filter((q) => !(q && q._e41s));
        const mine = A.do.filter((q) => q && (q.slide_down || q.slide_climb || q.slide_fall) && typeof q.t === "number"); if (!mine.length) continue;
        const out = []; let uNow = 1;
        for (const q of mine) {
          const c = q.slide_down || q.slide_climb || q.slide_fall, o = findSlide(S, c.slide); if (!o) { (S._e41warn || hid(S, "_e41warn", [])).push(`${A.key || "?"}: no evac_slide "${c.slide}"`); continue; }
          const T = q.t, G = slideGeo(o, T + 0.01, S), gid = `sl41:${o.id || "s"}`, px = G.ppm * 1.8;
          if (!(st.grounds || []).some((g) => g.id === gid)) { st.grounds = (st.grounds || []).concat([{ id: gid, only: true, ground: [[0, px], [2000, px]] }]); STAGE_GROUNDS = st.grounds; }
          const zF = (o.z ?? G.foot[1] + 2) + 2, N = 4, seg = (u0, u1, dur, poseFn, ease) => { for (let k = 0; k < N; k++) { const a = lerp(u0, u1, k / N), b = lerp(u0, u1, (k + 1) / N), e0 = ease ? Math.pow(k / N, 1 / ease) : k / N, e1 = ease ? Math.pow((k + 1) / N, 1 / ease) : (k + 1) / N, p = G.ride(b), ang = angAt(G, (a + b) / 2); out.push({ t: +(seg.t + dur * e0).toFixed(3), go: { to: [r1(p[0]), r1(p[1])], dur: +(dur * (e1 - e0)).toFixed(3), pose: poseFn(ang), ground: gid, ease: "none", face: seg.face } }); } seg.t += dur; };
          if (q.slide_down) {
            const Ts = c.dur ?? clamp(G.len / (9.5 * G.ppm), 0.9, 2.2), base = c.with ? POSE.evac_lap() : c.pose ? poseOf(c.pose) : c.carry ? POSE.evac_carry() : POSE.evac_slide(), lap = c.with ? [12, -9] : [0, 0];
            const p0 = G.ride(0.02); if (c.show !== false) out.push({ t: T - 0.02, show: true });
            out.push({ t: T - 0.01, go: { to: [r1(p0[0]), r1(p0[1])], dur: 0.001, ground: gid } }, { t: T, ground: gid }, { t: T, z: zF + (c.with ? 0.5 : 0) }, { t: T, pose: c.with ? "evac_lap" : "evac_jump", blend: 0.1 }, { t: T, face: G.dir });
            seg.t = T + 0.02; seg.face = G.dir; seg(0.02, 0.1, 0.26, () => (c.with ? "evac_lap" : "evac_jump"));
            seg(0.1, 1, Ts, (ang) => ({ ...base, rot: ang, pivot: lap }), 1.5);
            const tE = seg.t; out.push({ t: tE, ground: null }, { t: tE + 0.01, pose: c.with ? "evac_lap" : "crouch", blend: 0.18 });
            if (!c.with) { out.push({ t: tE + 0.3, pose: "stand", blend: 0.2 }); if (c.to) out.push({ t: tE + 0.32, go: { to: c.to, gait: c.gait || "run" } }, { t: tE + 0.33, z: null }); }
            uNow = 1;
          } else if (q.slide_climb) {
            const u0 = c.from ?? 1, u1 = c.to ?? 0.06, dur = c.dur ?? 4.5, stops = [...(c.slip || []).filter((u) => u < u0 && u > u1), u1], per = dur / (stops.length + (c.slip || []).length * 0.4);
            const pS = G.ride(u0); out.push({ t: T - 0.01, go: { to: [r1(pS[0]), r1(pS[1])], dur: 0.001, ground: gid } }, { t: T, ground: gid }, { t: T, z: zF + 1 }, { t: T, face: -G.dir });
            seg.t = T; seg.face = -G.dir; let cur = u0;
            stops.forEach((u, k) => { const M = 8; for (let j = 0; j < M; j++) { const a = lerp(cur, u, j / M), b = lerp(cur, u, (j + 1) / M), p = G.ride(b), ang = angAt(G, (a + b) / 2), d = per / M; out.push({ t: +seg.t.toFixed(3), go: { to: [r1(p[0]), r1(p[1])], dur: +d.toFixed(3), pose: { ...CYCLE.z_claw_up(j * 0.25 + 0.1), rot: -ang, pivot: [0, 0] }, ground: gid, ease: "none", face: -G.dir } }); seg.t += d; } cur = u; if (k < stops.length - 1) { seg.face = -G.dir; seg(u, 1, per * 0.4, (ang) => ({ ...POSE.evac_limp(), rot: ang, pivot: [0, 0] }), 2); cur = 1; } });
            out.push({ t: +seg.t.toFixed(3), pose: "z_reach_up", blend: 0.25 }); uNow = u1;
          } else {
            const u0 = c.from ?? uNow, dn = c.dur ?? 0.5 + (1 - u0) * 0.7; seg.t = T; seg.face = G.dir; out.push({ t: T, face: G.dir });
            seg(u0, 1, dn, (ang) => ({ ...POSE.evac_limp(), rot: ang, pivot: [0, 0] }), 2);
            out.push({ t: seg.t, ground: null }, { t: seg.t + 0.01, pose: "lie_back", blend: 0.15 }, { t: seg.t + 0.02, expr: "eyes_closed" }); uNow = 1;
          }
        }
        // a release drops whoever is still climbing
        for (const o2 of (S.objs || []).map((x) => x.o).filter((x) => x && x.type === "evac_slide" && relT(x) != null)) { const rt = relT(o2), cl = mine.filter((q) => q.slide_climb && q.slide_climb.slide === o2.id && q.t <= rt), fell = mine.some((q) => q.slide_fall && q.slide_fall.slide === o2.id && q.t <= rt); if (!cl.length || fell) continue; const G = slideGeo(o2, rt, S); for (let k = out.length - 1; k >= 0; k--) if (out[k].t >= rt) out.splice(k, 1); const P0 = posBefore(A, rt), land = [r1((P0 ? P0[0] : G.top[0]) + G.dir * 0.5 * G.ppm), r1(G.foot[1])], hgt = Math.max(1, land[1] - (P0 ? P0[1] : G.top[1])), dur = Math.sqrt((2 * hgt) / (9.8 * G.ppm)); out.push({ t: rt, go: { to: land, dur: +dur.toFixed(3), pose: "pulled_down", ease: "in" } }, { t: rt + dur, ground: null }, { t: rt + dur + 0.01, pose: "lie_back", blend: 0.12 }, { t: rt + dur + 0.02, expr: "eyes_closed" }); }
        for (const s of out) hid(s, "_e41s", true);
        A.do.push(...out); A.do.sort((a, b) => a.t - b.t);
      }
    }
    HOOKS.onMount("e041b_slide", { pre: slideSteps });

    // foley
    X._ev.push((S) => { const out = []; for (const ob of S.objs || []) { const o = ob.o; if (!o || o.type !== "evac_slide") continue; const id = o.id || "sl", G = slideGeo(o, 0, S), D = depOf(o), rt = relT(o);
      if (D) out.push({ T: D.at, g: "bd-slide", vol: 0.95, why: "slide bangs out", key: id + "dep", x: G.top0[0] });
      if (rt != null) out.push({ T: rt, g: "slide-release", vol: 0.9, why: "slide released, drops away", key: id + "rel", x: G.top0[0] });
      if (o.stream) { const St = o.stream, n = St.n ?? 12; for (let i = 0; i < n; i += Math.max(1, Math.round(0.9 / (St.gap ?? 0.9)))) out.push({ T: (St.at ?? 0) + i * (St.gap ?? 0.9) + 0.3, g: "bd-slide-down", vol: 0.5, why: "down the slide", key: id + "st" + i, x: G.foot[0] }); }
      if (o.climbers) { const C = o.climbers; for (let k = 0; k < Math.min(8, (C.n ?? 6)); k += 2) out.push({ T: (C.at ?? 0) + 1.2 + k * 1.1, g: "slide-claw", vol: 0.5, why: "the dead claw up the soft slide", key: id + "cl" + k, x: G.foot[0] }); for (const kt of C.knock || []) out.push({ T: kt + 0.1, g: "bd-slide-down", vol: 0.55, why: "knocked back down the slide", key: id + "kn" + kt, x: G.foot[0] }); } }
      for (const A of S.list || []) for (const q of A.do || []) { if (!q || q._e41s) continue; if (q.slide_down) out.push({ T: q.t + 0.3, g: "bd-slide-down", vol: 0.6, why: "down the slide", key: (A.key || "a") + "sd" + q.t, actor: A.key }); if (q.slide_fall) out.push({ T: q.t + 0.1, g: "bd-slide-down", vol: 0.6, why: "falls back down the slide", key: (A.key || "a") + "sf" + q.t, actor: A.key }); }
      return out; });
  }
