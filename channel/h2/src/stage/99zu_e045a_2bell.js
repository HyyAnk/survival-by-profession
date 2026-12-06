  // ================================================================ H2-E045 ENGINE PASS A · 2. the church bell, the free rope, the wicket peep (stage, 2026-12-05)
  // guide/set-pieces.md "H2-E045 pass A — church bell, rope, wicket peep". No motion level: new object types / step keys only.
  //   OBJ `church_bell { id, x, y (the axle of the headstock = the pivot), size? (px across the mouth; default 0.6 of a figure at y), face? (1:
  //     the wheel + rope on the right | -1), swing: [[t0, t1]…], rate? (strokes/s, 0.5), amp? (deg, 150 = full circle ringing | 40 = a chime),
  //     falter?: [[t0, t1]] (the swing dips to 45 % and loses its beat), stop?: t (the last stroke: the swing dies out over ≈ 2 s, then hangs
  //     dead), frame?: true (the oak frame), wheel?: true, rope?: { y (the sally's rest height, px), x? (the rope's fall line; default the wheel
  //     rim), len? (px of tail below the sally, 60) } | false, rings?: true (sound rings at each stroke), color? (bronze "#b07d3a"),
  //     cover?: [[x, y]…] + coverColor? (a flat patch over the painted still bell) | "<twin>" | { plate, poly? } (pass D: the plate twin
  //     without the bell), art?: { poly, plate?, rope? } (pass D: the painted bell itself swings) }` — the bell swings with momentum
  //     (builds up over the first strokes, decays after the end), the clapper lags and strikes at each swing end (rings + foley
  //     `e45-bell-toll`), the wheel turns with it, the rope rides up and down by the wheel's turn.
  //   step `bell_pull: "<bell id>" | { obj, until?, hand? }` — the ringer hauls the rope: cycle bell_pull45 in step with the bell (hands on the
  //     sally, pulled to the hip, the rope riding back up, rising on the toes); `until` (default the bell's end / stop + 1 s).
  //   OBJ `rope_free { x, y (top), len (px), swing?: [[t, deg]…] (amplitude keys), period? (2.4 s), stop?: { at, by?: "<actor>", hand? (1) },
  //     wrist?: { actor, hand? (1), at? (0) } (the rope's end round that wrist: drawn to the hand with a loop), sally?: true | false, color? }`
  //     — a hanging bell rope swinging after the bell stopped; a hand stops it (`by`: the actor's hand reaches the rope's end), or it ends round
  //     a wrist (still).
  //   OBJ `peep_view { box: [x0, y0, x1, y1] (the opening in stage px), shape?: "grille" | "slot" | "rect", bars?: { n (5), dir: "v" | "h" |
  //     "grid", w (px, 12) } | false, rim? ("#4b3b26" the bronze door), open?: [[t, 0..1]] (a shutter slides down over it; 1 = open), sway?
  //     (px, 4), at?, until? }` — the POV through the small grille in the wicket: the door fills the frame round the opening (always drawn in
  //     front of everything), iron bars across it, the visitors seen through.
  {
    const hidB = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const fB = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const fB3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const PB = (p) => `${fB(p[0])},${fB(p[1])}`;
    const smB = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const inW = (L, t) => Array.isArray(L) && L.some((w) => Array.isArray(w) && t >= w[0] && t < (w[1] ?? 1e9));
    const kvB = (v, t, d) => { if (typeof v === "number") return v; if (!Array.isArray(v) || !v.length || !Array.isArray(v[0])) return d; if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t < v[i][0]) { const a = v[i - 1], b = v[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } return v[v.length - 1][1]; };
    const INKB = H.INK || "#111";
    const PA = (g, a) => el("path", Object.assign({ "stroke-linecap": "round", "stroke-linejoin": "round" }, a || {}), g);
    const hsOf = (A, st) => (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1);
    const ik2 = (A, T, l1, l2) => {
      const dx = T[0] - A[0], dy = T[1] - A[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
      const base = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
      const c1 = [A[0] + l1 * Math.cos(base + al), A[1] + l1 * Math.sin(base + al)], c2 = [A[0] + l1 * Math.cos(base - al), A[1] + l1 * Math.sin(base - al)];
      const mid = c1[1] > c2[1] ? c1 : c2, end = dist > l1 + l2 ? [A[0] + (dx / dist) * (l1 + l2 - 0.01), A[1] + (dy / dist) * (l1 + l2 - 0.01)] : T;
      return [mid, end];
    };
    const L2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const armTo = (J, O, i, T, w) => { if (!(w > 0)) return; const l1 = Math.hypot(J.elbow[i][0] - J.sh[0], J.elbow[i][1] - J.sh[1]) || 15, l2 = Math.hypot(J.hand[i][0] - J.elbow[i][0], J.hand[i][1] - J.elbow[i][1]) || 14; const [e, h] = ik2(J.sh, L2(J.hand[i], T, w), l1, l2); O.elbow[i] = e; O.hand[i] = h; };
    for (const k of ["church_bell", "rope_free", "peep_view"]) if (OBJ[k]) throw new Error("H2 stage: E045A object name taken: " + k);

    // ---------------------------------------------------------------- the bell's swing (a pure function of t)
    const BELL_W = 64; // the mouth width in bell units
    function bellCfg(o) {
      if (o._bc45) return o._bc45;
      const sw = (o.swing || []).filter((w) => Array.isArray(w)).map((w) => [w[0], w[1] ?? 1e9]).sort((a, b) => a[0] - b[0]);
      const rate = o.rate ?? 0.5, amp = o.amp ?? 150;
      const ends = sw.map((w) => (o.stop != null && o.stop >= w[0] && o.stop < w[1] ? o.stop : w[1]));
      return hidB(o, "_bc45", { sw, ends, rate, amp });
    }
    // the angle (deg) and the envelope at t: phase runs from the window's start; the envelope builds over ≈ 2.4 strokes and decays after the end
    function bellAt(o, t) {
      const C = bellCfg(o); let k = -1; for (let i = 0; i < C.sw.length; i++) if (t >= C.sw[i][0]) k = i;
      if (k < 0) return { ang: 0, env: 0, ph: 0, ringing: false };
      const t0 = C.sw[k][0], tE = C.ends[k], up = 2.4 / C.rate, a = t - t0;
      let env = C.amp * (1 - Math.exp(-Math.min(a, tE - t0) / up));
      let fal = 0; for (const w of o.falter || []) if (Array.isArray(w)) { const f = smB((t - w[0]) / 0.6) * (1 - smB((t - (w[1] ?? 1e9)) / 0.8)); fal = Math.max(fal, f); }
      env *= 1 - 0.55 * fal;
      const ringing = t < tE;
      if (!ringing) env *= Math.exp(-(t - tE) / 1.1);
      const ph = Math.PI * C.rate * a + fal * 0.6 * Math.sin(a * 1.7);
      return { ang: env * Math.sin(ph), env, ph, ringing, t0, tE };
    }
    // the strokes (shot times): each swing end while the swing is still big — the clapper's hit
    function bellStrokes(o) {
      if (o._bs45) return o._bs45;
      const C = bellCfg(o), out = [];
      C.sw.forEach((w, i) => { const tE = C.ends[i]; for (let n = 0; n < 400; n++) { const ts = w[0] + (n + 0.5) / C.rate; if (ts > tE + 2.5 || ts > 1e8) break; const b = bellAt(o, ts); if (b.env >= Math.min(C.amp * 0.45, 60)) out.push(ts); } });
      return hidB(o, "_bs45", out);
    }
    const bellScale = (o, S) => (o.size ? o.size / BELL_W : (0.6 * 100 * scaleAt(S.plate, o.y + 200, o.x)) / BELL_W);
    const WHEEL_R = 56;
    // the sally (the rope's grip) in stage px at t: the rope falls from the wheel's rim; the wheel's turn feeds it up / down
    function sallyAt(o, t, S) {
      const R = o.rope === false ? null : o.rope || {}; if (!R) return null;
      const k = bellScale(o, S), f = o.face === -1 ? -1 : 1, b = bellAt(o, t), x = R.x ?? o.x + f * WHEEL_R * k, y0 = R.y ?? o.y + 220 * k;
      const feed = (b.ang * D2R) * WHEEL_R * k * f; // the rope wound on / off the rim
      return { x, y: y0 + feed * 0.55, top: [x, o.y], dn: clamp(0.5 + (b.ang / Math.max(40, bellCfg(o).amp)) * 0.5 * f, 0, 1) };
    }
    // H2-E045 pass E: the cover twin and the swinging painted bell are plate pieces in the SVG, above the shot's tint layer — they take
    // the tint like a cut-out occluder (S.fgTint), or they read as a paler smear / strip round the bell under a sunset tint (look2 28:08)
    function tint45(S, parent) { const T = S && S.shot && S.shot.stage && S.shot.stage.tint; if (!T || !S.fgTint) return; const r = el("rect", { x: -60, y: -60, width: 2040, height: 1200, fill: T.color || "#06142a", opacity: T.alpha ?? 0.35 }, parent); S.fgTint.push(r); }
    OBJ.church_bell = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, c = o.color || "#b07d3a";
        if (Array.isArray(o.cover) && o.cover.length > 2) E.cover = PA(E.G, { d: "M" + o.cover.map(PB).join("L") + "Z", fill: o.coverColor || "#2a2420", stroke: "none" });
        // E045 pass D: `cover: "<twin>" | { plate, poly? }` — the plate twin painted without the bell (back layer, under everything), like
        // suspension_bridge's cover; `art: { poly, plate? }` — the PAINTED bell (cut from the plate by its outline) swings about (x, y)
        // instead of the code-drawn one (the painting's own shape, light and colour: no double bell next to a code bell)
        const S0 = o._stage, uid = String(id).replace(/[^a-zA-Z0-9_-]/g, "") + "cb45";
        if (o.cover && !Array.isArray(o.cover) && S0 && S0.back) {
          const C = typeof o.cover === "string" ? { plate: o.cover } : o.cover, cg = el("g", {}, null);
          if (C.poly && C.poly.length > 2) { const d = el("defs", {}, cg), cp = el("clipPath", { id: uid + "cv" }, d); el("path", { d: polyD(C.poly) }, cp); cg.setAttribute("clip-path", `url(#${uid}cv)`); }
          plateImage(S0, cg, {}, C.plate); S0.back.insertBefore(cg, S0.back.firstChild); E.cov = cg; tint45(S0, cg);
        }
        if (o.art && Array.isArray(o.art.poly) && o.art.poly.length > 2 && S0) {
          E.art = el("g", {}, null); const d = el("defs", {}, E.art), cp = el("clipPath", { id: uid + "ar" }, d); el("path", { d: polyD(o.art.poly) }, cp);
          const ag = el("g", { "clip-path": `url(#${uid}ar)` }, E.art); plateImage(S0, ag, {}, o.art.plate || undefined); tint45(S0, ag);
        }
        E.fr = el("g", {}, E.G);
        E.wh = el("g", {}, E.G); // the wheel (turns)
        E.bl = el("g", {}, E.G); // the bell + headstock (turns)
        if (E.art) { E.G.insertBefore(E.art, E.bl); E.bl.setAttribute("opacity", 0); } // the painted bell swings, the code one stays hidden
        E.rope = PA(E.G, { fill: "none", stroke: INKB }); E.ropeC = PA(E.G, { fill: "none", stroke: "#d9c9a4" });
        // H2-E045 pass F: `rope.fade: { y, len? (36) }` (stage px) — the rope comes out of a dark vault / ceiling hole at y: hidden above it, fading in
        // over `len` px (look3 45:26: the bridge chapel's rope stopped dead at the arch apex and read as ending in mid-air)
        { const Rf = o.rope && o.rope.fade; if (Rf && Number.isFinite(+Rf.y)) { const fy = +Rf.y, fl = Math.max(4, +Rf.len || 36), md = el("defs", {}, E.G), gr = el("linearGradient", { id: uid + "rf", gradientUnits: "userSpaceOnUse", x1: 0, y1: fy, x2: 0, y2: fy + fl }, md);
          el("stop", { offset: 0, "stop-color": "#000" }, gr); el("stop", { offset: 0.35, "stop-color": "#555" }, gr); el("stop", { offset: 1, "stop-color": "#fff" }, gr);
          const mk = el("mask", { id: uid + "rm", maskUnits: "userSpaceOnUse", maskContentUnits: "userSpaceOnUse", x: -4000, y: -4000, width: 10000, height: 10000 }, md); el("rect", { x: -4000, y: -4000, width: 10000, height: 10000, fill: `url(#${uid}rf)` }, mk);
          E.rope.setAttribute("mask", `url(#${uid}rm)`); E.ropeC.setAttribute("mask", `url(#${uid}rm)`); } }
        E.sal = PA(E.G, { fill: "none", stroke: INKB }); E.salC = PA(E.G, { fill: "none", stroke: "#a3322a" });
        E.R = el("g", {}, E.G);
        E.rings = [0, 1, 2].map(() => PA(E.R, { fill: "none", stroke: "#fff3c4" }));
        if (o.frame !== false) { // the oak frame: a beam each side of the axle on two posts
          const fc = "#5a3a22";
          PA(E.fr, { d: "M-74,-6 L74,-6 L74,6 L-74,6 Z M-70,6 L-62,6 L-58,140 L-74,140 Z M62,6 L70,6 L74,140 L58,140 Z M-74,118 L74,118 L74,126 L-74,126 Z", fill: fc, stroke: INKB, "stroke-width": 2.2 });
          PA(E.fr, { d: "M-70,0 L70,0", fill: "none", stroke: "#7b5636", "stroke-width": 1.4 });
        }
        if (o.wheel !== false) {
          PA(E.wh, { d: `M${-WHEEL_R},0 a${WHEEL_R},${WHEEL_R} 0 1,0 ${2 * WHEEL_R},0 a${WHEEL_R},${WHEEL_R} 0 1,0 ${-2 * WHEEL_R},0 Z`, fill: "none", stroke: INKB, "stroke-width": 6 });
          PA(E.wh, { d: `M${-WHEEL_R},0 a${WHEEL_R},${WHEEL_R} 0 1,0 ${2 * WHEEL_R},0 a${WHEEL_R},${WHEEL_R} 0 1,0 ${-2 * WHEEL_R},0 Z`, fill: "none", stroke: "#7b5636", "stroke-width": 3.2 });
          let sp = ""; for (let i = 0; i < 6; i++) { const a = i * 30 * D2R; sp += `M${fB(Math.cos(a) * -WHEEL_R)},${fB(Math.sin(a) * -WHEEL_R)} L${fB(Math.cos(a) * WHEEL_R)},${fB(Math.sin(a) * WHEEL_R)} `; }
          PA(E.wh, { d: sp, fill: "none", stroke: INKB, "stroke-width": 3.2 }); PA(E.wh, { d: sp, fill: "none", stroke: "#7b5636", "stroke-width": 1.6 });
        }
        PA(E.bl, { d: "M-30,-9 L30,-9 L30,7 L-30,7 Z", fill: "#3a2a1c", stroke: INKB, "stroke-width": 2 }); // the headstock
        PA(E.bl, { d: "M-10,7 L10,7 L10,13 L-10,13 Z", fill: "#7a5524", stroke: INKB, "stroke-width": 1.4 }); // the crown
        PA(E.bl, { d: "M-14,13 C-22,14 -22,28 -21,40 C-21,54 -26,64 -32,72 C-33,75 -33,78 -30,79 L30,79 C33,78 33,75 32,72 C26,64 21,54 21,40 C22,28 22,14 14,13 Z", fill: c, stroke: INKB, "stroke-width": 2.6 });
        PA(E.bl, { d: "M-31,73 L31,73", fill: "none", stroke: "#7a5524", "stroke-width": 2.4 }); // the sound bow
        PA(E.bl, { d: "M-12,20 C-16,32 -15,48 -20,62", fill: "none", stroke: "#f2cf86", "stroke-width": 2.4, opacity: 0.85 });
        E.clap = el("g", {}, E.bl);
        PA(E.clap, { d: "M0,14 L0,70", fill: "none", stroke: "#3a2f24", "stroke-width": 2.2 });
        el("circle", { cx: 0, cy: 72, r: 4.6, fill: "#3a2f24", stroke: INKB, "stroke-width": 1.2 }, E.clap);
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        E.G.setAttribute("opacity", on ? 1 : 0); if (E.cov) E.cov.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const k = bellScale(o, S), f = o.face === -1 ? -1 : 1, b = bellAt(o, t), base = `translate(${PB([o.x, o.y])}) scale(${fB3(k * f)},${fB3(k)})`;
        E.fr.setAttribute("transform", base);
        E.wh.setAttribute("transform", `${base} rotate(${fB(b.ang)})`);
        E.bl.setAttribute("transform", `${base} rotate(${fB(b.ang)})`);
        // the clapper lags the bell: it swings less, and at each swing end it meets the lip
        const lag = b.env * Math.sin(b.ph - 0.35) * 0.82;
        E.clap.setAttribute("transform", `rotate(${fB(lag - b.ang)},0,14)`);
        if (E.art) E.art.setAttribute("transform", `rotate(${fB(b.ang * f)},${PB([o.x, o.y])})`);
        // the rope
        const sp = sallyAt(o, t, S);
        if (sp) {
          let hand = null; const pl = E._puller;
          if (pl && pl.A && pl.A.handPx && t >= pl.t0 && t < pl.t1 && !(pl.A.cur && pl.A.cur.hidden)) hand = pl.A.handPx[1];
          const sx = hand ? hand[0] : sp.x, sy = hand ? hand[1] : sp.y, R = o.rope || {}, tail = (R.len ?? 60) * Math.max(0.6, k);
          // E045 pass D: no wheel = the rope is tied to the clapper (it swings with the bell); `art.rope` = the painted rope's top
          let top = sp.top;
          if (o.wheel === false) { const th = b.ang * f * D2R; if (o.art && Array.isArray(o.art.rope)) { const dx = o.art.rope[0] - o.x, dy = o.art.rope[1] - o.y; top = [o.x + dx * Math.cos(th) - dy * Math.sin(th), o.y + dx * Math.sin(th) + dy * Math.cos(th)]; } else top = [o.x - Math.sin(b.ang * D2R) * 72 * k * f, o.y + Math.cos(b.ang * D2R) * 72 * k]; }
          const dRope = `M${PB(top)} L${PB([sx, sy])} L${PB([sx + Math.sin(t * 1.3) * 2, sy + tail])}`;
          const lw = Math.max(1.2, Math.min(R.w ?? 6, 2.2 * k)); // E045 pass D: a rope stays a rope on a big bell (never a 14 px pole)
          if (R.color && !E._rc) { E.ropeC.setAttribute("stroke", R.color); E._rc = 1; }
          E.rope.setAttribute("d", dRope); E.rope.setAttribute("stroke-width", fB(lw + 1.6)); E.ropeC.setAttribute("d", dRope); E.ropeC.setAttribute("stroke-width", fB(lw));
          const ds = `M${PB([sx, sy - 9 * Math.max(0.6, k)])} L${PB([sx, sy + 9 * Math.max(0.6, k)])}`;
          E.sal.setAttribute("d", ds); E.sal.setAttribute("stroke-width", fB(lw * 2.4 + 1.6)); E.salC.setAttribute("d", ds); E.salC.setAttribute("stroke-width", fB(lw * 2.4));
        }
        // the sound rings at each stroke
        const st = bellStrokes(o), last = st.filter((s) => s <= t).pop(), a = last != null ? t - last : 9;
        const mR = E.art ? Math.max(...o.art.poly.map((p) => p[1])) - o.y - 8 : 70 * k; // the painted bell's own mouth
        const mouth = [o.x + Math.sin(-b.ang * D2R) * mR * f, o.y + Math.cos(b.ang * D2R) * mR];
        E.rings.forEach((e, i) => {
          const u = (a - i * 0.12) / 0.9; if (o.rings === false || u < 0 || u > 1) { e.setAttribute("opacity", 0); return; }
          const r = (30 + 70 * u) * k; e.setAttribute("opacity", fB3(0.7 * (1 - u)));
          e.setAttribute("d", `M${fB(mouth[0] - r)},${fB(mouth[1])} a${fB(r)},${fB(r * 0.55)} 0 1,0 ${fB(2 * r)},0 a${fB(r)},${fB(r * 0.55)} 0 1,0 ${fB(-2 * r)},0`); e.setAttribute("stroke-width", fB(Math.max(1, 2.4 * k)));
        });
      },
    };
    OBJ.church_bell.strokes = bellStrokes;
    OBJ.church_bell.sallyAt = sallyAt;

    // ---------------------------------------------------------------- the free rope (pendulum)
    function ropeEnd(o, t, S) {
      const per = o.period ?? 2.4, st = o.stop || null;
      let amp = kvB(o.swing, t, 0);
      if (st && t >= st.at) amp = kvB(o.swing, st.at, 0) * Math.exp(-(t - st.at) / 0.18);
      const a = amp * Math.sin((2 * Math.PI * t) / per) * D2R;
      return [o.x + Math.sin(a) * o.len, o.y + Math.cos(a) * o.len];
    }
    OBJ.rope_free = {
      make(g, o) {
        const E = { G: el("g", {}, g) };
        E.i = PA(E.G, { fill: "none", stroke: INKB }); E.c = PA(E.G, { fill: "none", stroke: o.color || "#d9c9a4" });
        E.si = PA(E.G, { fill: "none", stroke: INKB }); E.sc = PA(E.G, { fill: "none", stroke: "#a3322a" });
        E.loop = PA(E.G, { fill: "none", stroke: o.color || "#d9c9a4" });
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !S) return;
        const k = scaleAt(S.plate, o.y + (o.len || 200), o.x), lw = Math.max(1.1, 2 * k);
        let end = ropeEnd(o, t, S), loop = null;
        const W = o.wrist; if (W && W.actor && t >= (W.at ?? 0)) { const B = S.actors[W.actor]; if (B && B.handPx && B.cur && !B.cur.hidden) { end = B.handPx[W.hand === 0 ? 0 : 1]; loop = end; } }
        const mid = L2([o.x, o.y], end, 0.5), sag = loop ? 0.06 * Math.hypot(end[0] - o.x, end[1] - o.y) : 0;
        const d = `M${PB([o.x, o.y])} Q${PB([mid[0] + sag, mid[1]])} ${PB(end)}`;
        E.i.setAttribute("d", d); E.i.setAttribute("stroke-width", fB(lw + 1.5)); E.c.setAttribute("d", d); E.c.setAttribute("stroke-width", fB(lw));
        if (o.sally !== false && !loop) { const dir = [end[0] - o.x, end[1] - o.y], L = Math.hypot(dir[0], dir[1]) || 1, a0 = L2([o.x, o.y], end, 1 - (16 * k) / L), ds = `M${PB(a0)} L${PB(end)}`; E.si.setAttribute("d", ds); E.si.setAttribute("stroke-width", fB(lw * 2.4 + 1.5)); E.sc.setAttribute("d", ds); E.sc.setAttribute("stroke-width", fB(lw * 2.4)); }
        else { E.si.setAttribute("d", ""); E.sc.setAttribute("d", ""); }
        if (loop) { const r = 2.6 * k; E.loop.setAttribute("d", `M${fB(loop[0] - r)},${fB(loop[1])} a${fB(r)},${fB(r * 0.7)} 0 1,0 ${fB(2 * r)},0 a${fB(r)},${fB(r * 0.7)} 0 1,0 ${fB(-2 * r)},0 M${PB(loop)} l${fB(-3 * k)},${fB(10 * k)}`); E.loop.setAttribute("stroke-width", fB(lw)); }
        else E.loop.setAttribute("d", "");
        o._z = end[1] + 1;
      },
    };
    OBJ.rope_free.endAt = ropeEnd;

    // ---------------------------------------------------------------- the wicket peep (POV mask, front of everything)
    OBJ.peep_view = {
      make(g, o) {
        const E = { G: el("g", {}, g) }, rim = o.rim || "#4b3b26";
        E.door = PA(E.G, { fill: rim, "fill-rule": "evenodd", stroke: "none" });
        E.bev = PA(E.G, { fill: "none", stroke: "#7a6342" }); E.bevD = PA(E.G, { fill: "none", stroke: "#22190f" });
        E.bars = PA(E.G, { fill: "#1d1d1f", stroke: INKB }); E.barH = PA(E.G, { fill: "none", stroke: "#5b5e63" });
        E.sh = PA(E.G, { fill: rim, stroke: INKB });
        E.riv = PA(E.G, { fill: "#6d5a3c", stroke: "#22190f" }); // rivets round the opening (the bronze door's frame)
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !Array.isArray(o.box)) return;
        const sw = o.sway ?? 4, dx = Math.sin(t * 0.9) * sw, dy = Math.cos(t * 0.7) * sw * 0.6, [x0, y0, x1, y1] = o.box.map((v, i) => v + (i % 2 ? dy : dx)), shp = o.shape || "grille";
        const r = shp === "slot" ? Math.min(6, (y1 - y0) * 0.2) : 10;
        const hole = `M${fB(x0 + r)},${fB(y0)} L${fB(x1 - r)},${fB(y0)} Q${fB(x1)},${fB(y0)} ${fB(x1)},${fB(y0 + r)} L${fB(x1)},${fB(y1 - r)} Q${fB(x1)},${fB(y1)} ${fB(x1 - r)},${fB(y1)} L${fB(x0 + r)},${fB(y1)} Q${fB(x0)},${fB(y1)} ${fB(x0)},${fB(y1 - r)} L${fB(x0)},${fB(y0 + r)} Q${fB(x0)},${fB(y0)} ${fB(x0 + r)},${fB(y0)} Z`;
        E.door.setAttribute("d", `M-4000,-4000 L6000,-4000 L6000,5000 L-4000,5000 Z ${hole}`);
        const bw = Math.max(4, Math.min(x1 - x0, y1 - y0) * 0.05);
        E.bev.setAttribute("d", hole); E.bev.setAttribute("stroke-width", fB(bw)); E.bevD.setAttribute("d", `M${fB(x0)},${fB(y1 - r)} L${fB(x0)},${fB(y0 + r)} Q${fB(x0)},${fB(y0)} ${fB(x0 + r)},${fB(y0)} L${fB(x1 - r)},${fB(y0)}`); E.bevD.setAttribute("stroke-width", fB(bw * 0.6));
        const B = o.bars === false || shp === "rect" && !o.bars ? null : o.bars || {}, n = B ? B.n ?? 5 : 0, w = B ? B.w ?? 12 : 0, dir = B ? B.dir || "v" : "v";
        let d = "", hl = "";
        if (n > 0) {
          if (dir === "v" || dir === "grid") for (let i = 1; i <= n; i++) { const x = lerp(x0, x1, i / (n + 1)); d += `M${fB(x - w / 2)},${fB(y0 - 2)} L${fB(x + w / 2)},${fB(y0 - 2)} L${fB(x + w / 2)},${fB(y1 + 2)} L${fB(x - w / 2)},${fB(y1 + 2)} Z `; hl += `M${fB(x - w * 0.2)},${fB(y0)} L${fB(x - w * 0.2)},${fB(y1)} `; }
          if (dir === "h" || dir === "grid") { const m = dir === "grid" ? Math.max(1, Math.round(n * (y1 - y0) / Math.max(1, x1 - x0))) : n; for (let i = 1; i <= m; i++) { const y = lerp(y0, y1, i / (m + 1)); d += `M${fB(x0 - 2)},${fB(y - w / 2)} L${fB(x1 + 2)},${fB(y - w / 2)} L${fB(x1 + 2)},${fB(y + w / 2)} L${fB(x0 - 2)},${fB(y + w / 2)} Z `; hl += `M${fB(x0)},${fB(y - w * 0.2)} L${fB(x1)},${fB(y - w * 0.2)} `; } }
        }
        E.bars.setAttribute("d", d); E.bars.setAttribute("stroke-width", fB(Math.max(1, w * 0.18))); E.barH.setAttribute("d", hl); E.barH.setAttribute("stroke-width", fB(Math.max(0.8, w * 0.18)));
        { const m = bw * 3.2, rr = Math.max(2.5, bw * 0.55), pts = []; for (let i = 0; i <= 6; i++) { const x = lerp(x0 - m, x1 + m, i / 6); pts.push([x, y0 - m], [x, y1 + m]); } for (let i = 1; i < 4; i++) { const y = lerp(y0 - m, y1 + m, i / 4); pts.push([x0 - m, y], [x1 + m, y]); } E.riv.setAttribute("d", pts.map((p) => `M${fB(p[0] - rr)},${fB(p[1])}a${fB(rr)},${fB(rr)} 0 1,0 ${fB(2 * rr)},0a${fB(rr)},${fB(rr)} 0 1,0 ${fB(-2 * rr)},0`).join("")); E.riv.setAttribute("stroke-width", fB(Math.max(0.8, rr * 0.3))); }
        const op = clamp(kvB(o.open, t, 1), 0, 1);
        if (op >= 0.999) E.sh.setAttribute("d", ""); else { const ys = lerp(y1, y0, op); E.sh.setAttribute("d", `M${fB(x0 - 3)},${fB(y0 - 3)} L${fB(x1 + 3)},${fB(y0 - 3)} L${fB(x1 + 3)},${fB(ys)} L${fB(x0 - 3)},${fB(ys)} Z`); E.sh.setAttribute("stroke-width", 2); }
      },
    };

    // ================================================================ mount: bell pullers, rope catchers, the peep in front
    function preBell(S) {
      for (const A of S.list || []) {
        if (!A || !Array.isArray(A.do) || !A.do.some((q) => q && q.bell_pull)) continue;
        A.do = A.do.map((q) => {
          if (!q || !q.bell_pull) return q;
          const C = typeof q.bell_pull === "string" ? { obj: q.bell_pull } : q.bell_pull, { bell_pull, ...rest } = q, t = q.t ?? 0;
          if (rest.pose === undefined) { rest.pose = "stand"; rest.blend = rest.blend ?? 0.25; }
          hidB(A, "_bp45", [...(A._bp45 || []), { t0: t, until: C.until ?? null, id: C.obj }]);
          return rest;
        });
      }
    }
    function postBell(S) {
      for (const A of S.list || []) for (const R of A._bp45 || []) {
        const ob = S.objs.find((x) => x.o.type === "church_bell" && x.o.id === R.id); if (!ob) continue;
        const C = bellCfg(ob.o), lastEnd = C.ends.length ? Math.max(...C.ends.filter((v) => v < 1e8)) : null;
        R.o = ob.o; R.t1 = R.until ?? (lastEnd != null ? lastEnd + 1 : 1e9);
        ob.E._puller = { A, t0: R.t0, t1: R.t1 };
      }
      for (const ob of S.objs) {
        if (ob.o.type === "peep_view" && S.front && ob.g.parentNode !== S.front) S.front.appendChild(ob.g); // the POV mask: in front of everything
        if (ob.o.type === "rope_free" && ob.o.stop && ob.o.stop.by && S.actors[ob.o.stop.by]) hidB(S.actors[ob.o.stop.by], "_rc45", { o: ob.o, at: ob.o.stop.at, hand: ob.o.stop.hand === 0 ? 0 : 1 });
      }
    }
    HOOKS.onJoints("e045a_bell", (A, st, t, depth, J) => {
      if (!A || !st || !J || !J.hand || !CUR || (!A._bp45 && !A._rc45)) return J;
      try {
        const hs = hsOf(A, st), f = st.face || 1, toL = (p) => [(p[0] - st.x) / (f * hs), (p[1] - st.y) / hs];
        if (A._bp45) {
          const R = A._bp45.find((r) => r.o && t >= r.t0 && t < r.t1);
          if (R) {
            const sp = sallyAt(R.o, t, CUR); if (!sp) return J;
            const P0 = H.joints(CYCLE.bell_pull45(sp.dn * 0.5)); // the body by where the rope is (0 = up, 0.5 = down)
            const w = smB((t - R.t0) / 0.3) * (1 - smB((t - R.t1 + 0.3) / 0.3));
            const X = { ...J, hip: L2(J.hip, P0.hip, w), neck: L2(J.neck, P0.neck, w), sh: L2(J.sh, P0.sh, w), knee: J.knee.map((p, i) => L2(p, P0.knee[i], w)), foot: J.foot.map((p, i) => L2(p, P0.foot[i], w)), toe: (J.toe || []).map((p, i) => L2(p, (P0.toe || [])[i] || p, w)), elbow: J.elbow.map((p, i) => L2(p, P0.elbow[i], w)), hand: J.hand.map((p, i) => L2(p, P0.hand[i], w)), head: { ...J.head, c: L2(J.head.c, P0.head.c, w) } };
            const s = toL([sp.x, sp.y]);
            armTo(X, X, 1, [s[0], s[1] - 3], w); armTo(X, X, 0, [s[0] - 0.5, s[1] + 4], w);
            return X;
          }
        }
        if (A._rc45) { // a hand catches the swinging rope and holds it still
          const R = A._rc45, u = t - R.at;
          if (u > -0.35 && u < 1.2) {
            const w = smB((u + 0.35) / 0.3) * (1 - smB((u - 0.9) / 0.3)), e = ropeEnd(R.o, Math.min(t, R.at + 0.05), CUR), X = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
            armTo(J, X, R.hand, toL(e), w); return X;
          }
        }
      } catch (e) { /* keep the frame */ }
      return J;
    });
    HOOKS.onMount("e045a_bell", { pre: (S) => { try { preBell(S); } catch (e) { /* keep safe */ } }, post: (S) => { try { postBell(S); } catch (e) { /* keep safe */ } } });
    const E45 = (window.H2Stage.__E45A = window.H2Stage.__E45A || { fns: [] });
    E45.fns.push((S) => {
      const out = [];
      for (const ob of S.objs || []) if (ob.o.type === "church_bell" && ob.o.sound !== false) for (const ts of bellStrokes(ob.o)) out.push({ T: ts, g: "e45-bell-toll", vol: 0.85, why: "bell stroke", x: ob.o.x });
      return out;
    });
  }
