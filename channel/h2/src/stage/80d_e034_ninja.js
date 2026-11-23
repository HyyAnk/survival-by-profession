  // ---- H2-E034 engine pass B1 (ninja stage items, 2026-11-12)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E034 engine pass B1" (blades: baseballs.md "Blades that stay in"). Additive: only new
  // fields / names act. Items: (1) blades that stay in — thrown kunai / shuriken stick in the body part they hit and ride it, `end:
  // "stick"` (in a wall / door), `end: "skid"` (sparks, spins away, lies), strike `leave: true`, step `pull`, actor / crowd `blades`;
  // ball `lie: true` (comes to rest lying flat). (2) `scratches` `glyph` / `strokes` — a mark cut into paint / stone / steel. (4) step
  // `ride_line` (hook slide / hand over hand along a `rope`), rope `loads`. (5) ladder `fall` + `go.arc`, step `cross_ladder`. (6) OBJ
  // dust_puffs. (7) step `fall_through` + OBJ glass_hole. (8) gait edge_walk. (9) OBJ tripwire + step `step_over`. (10) step
  // `slip_off`. (11) OBJ parachute + VEH bizjet. Mount: chained on H2_E025.mount after the E031 throws.
  {
    const fb1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), fb2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), fb3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const HIDb = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const nv2 = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const sgnb = (v) => (v < 0 ? -1 : 1);
    const MPUb = 0.018; // metres per rig unit
    const BLADES = new Set(["kunai", "shuriken"]);
    const HEADP = new Set(["head", "temple", "face", "jaw", "neck"]);
    const propOb = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    function propAtB(A, T, key) { let p = A[key] || null; for (const s of A.do || []) { if (s.t > T) break; if (s[key] !== undefined) p = s[key]; } return propOb(p); }
    function actorAtB(A, T) {
      const ta = aClock(A, T), st = actorState(A, ta, CUR ? CUR.plate : null), J = actorJoints(A, st, ta, 1), hs = (st.rideS || st.sNow || (A.s || scaleAt(CUR ? CUR.plate : null, st.y)) || 1) * (A.spec.height || 1), f = st.face || 1;
      return { st, J, hs, f, P: (q) => [st.x + f * q[0] * hs, st.y + q[1] * hs] };
    }
    const withCur = (S, fn) => { const prev = CUR; CUR = S; try { return fn(); } finally { CUR = prev; } };
    const segAngB = (J, part) => (HEADP.has(part) ? J.head.ang : Math.atan2(J.up[1], J.up[0]) / D2R);
    const segBaseB = (part) => (HEADP.has(part) ? 0 : -90);

    // ================================================================ (1) BLADES THAT STAY IN
    // a blade drawn in figure units: kunai tip at (0, 12.6) (grip toward −y); shuriken centred. Placed by its OUT direction d (unit,
    // figure frame: from the wound out of the body) and the surface point S.
    const KTIP = 12.6;
    function bladeEls(g, e) {
      const G = el("g", { opacity: 0 }, g), I = el("g", {}, G), a = { ...(e.args || {}) };
      for (const k of ["hand", "rot", "scale", "lying", "centered", "type"]) delete a[k];
      if (H.PROPS[e.type]) H.PROPS[e.type](I, a); else el("circle", { r: 2, fill: "#9aa0a6", stroke: INK, "stroke-width": 0.5 }, I);
      return { G, I };
    }
    // place one blade group: S = surface point, d = out direction, k = scale (figure units → the group's units), bury = units inside
    function placeBlade(B, type, args, Sp, d, k, bury) {
      if (type === "shuriken") {
        const n = args && +args.points === 8 ? 8 : 4, Ro = (n === 8 ? 3.2 : 3.6) * ((args && args.size) || 1) * k, C = [Sp[0] + d[0] * Ro * (1 - bury), Sp[1] + d[1] * Ro * (1 - bury)];
        const ang = Math.atan2(-d[1], -d[0]) / D2R - (n === 8 ? -90 : -45);
        B.G.setAttribute("transform", `translate(${fb2(C[0])},${fb2(C[1])}) rotate(${fb1(ang)}) scale(${fb3(k)})`);
      } else {
        const Tp = [Sp[0] - d[0] * bury * k, Sp[1] - d[1] * bury * k], th = Math.atan2(d[0], -d[1]) / D2R;
        B.G.setAttribute("transform", `translate(${fb2(Tp[0])},${fb2(Tp[1])}) rotate(${fb1(th)}) scale(${fb3(k)}) translate(0,${-KTIP})`);
      }
      B.G.setAttribute("opacity", 1);
    }
    const buryOf = (e) => e.depth ?? (e.type === "shuriken" ? 0.45 : HEADP.has(e.part) ? 5 : 4);
    function relOf(e) {
      return withCur(e.S, () => {
        let out = null, Z = null;
        if (e.obj) { // thrown: back along the flight at the hit
          const Q = H2_E031B.ballPath(e.obj, e.S), a = H2_E031B.pathAt(Q, 0.97), b = H2_E031B.pathAt(Q, 1);
          Z = actorAtB(e.B, Q.T1 - 0.004); out = nv2([a[0] - b[0], a[1] - b[1]]);
        } else if (e.melee) { // a blade left in by a blow: toward the attacker's elbow at the contact
          Z = actorAtB(e.B, e.from - 0.004); const Za = actorAtB(e.melee.A, e.from - 0.004), el2 = Za.P(Za.J.elbow[e.melee.hand] || Za.J.hand[e.melee.hand]), hp = Z.P(HEADP.has(e.part) ? Z.J.head.c : bodyPt(Z.J, e.part));
          out = nv2([el2[0] - hp[0], el2[1] - hp[1] - 0.001]);
        }
        if (!out || !Z) return 0;
        const of = [out[0] * Z.f, out[1]];
        return Math.atan2(of[1], of[0]) / D2R - segAngB(Z.J, e.part);
      });
    }
    const STB = {
      make: (F, a, g) => ({ g, els: [] }),
      draw: (oo, J, a, st) => {
        const t = st && st.t != null ? st.t : 0;
        a.list.forEach((e, i) => {
          const B = oo.els[i] || (oo.els[i] = bladeEls(oo.g, e));
          if (t < (e.from ?? -1e9) || (e.until != null && t >= e.until)) { B.G.setAttribute("opacity", 0); return; }
          let ang;
          if (e.obj || e.melee) { if (e.rel == null) e.rel = relOf(e); ang = segAngB(J, e.part) + e.rel; }
          else ang = e.world ? (e.angle ?? 180) : (e.angle ?? 180) + segAngB(J, e.part) - segBaseB(e.part);
          const tau = t - (e.from ?? -1e9);
          if ((e.obj || e.melee) && tau < 0.5) ang += 6 * Math.exp(-9 * tau) * Math.sin(tau * 55); // the short quiver as it bites
          const d = [Math.cos(ang * D2R), Math.sin(ang * D2R)], head = HEADP.has(e.part);
          let Sp = head ? [J.head.c[0] + d[0] * 9.4, J.head.c[1] + d[1] * 9.4] : (() => { const q = bodyPt(J, e.part); return [q[0] + d[0] * 1.2, q[1] + d[1] * 1.2]; })();
          if (e.until != null && t > e.until - 0.14) { const u = clamp((t - (e.until - 0.14)) / 0.14, 0, 1); Sp = [Sp[0] + d[0] * 7 * u, Sp[1] + d[1] * 7 * u]; } // pulled free
          placeBlade(B, e.type, e.args, Sp, d, e.scale ?? (e.type === "shuriken" ? 1.25 : 1), buryOf(e));
        });
      },
    };
    function bladesOn(F) {
      let x = F.acc.find((q) => q.def === STB);
      if (!x) { const gg = el("g", {}, F.g); const a = { type: "stuck_blades", list: [] }; x = { a, def: STB, o: STB.make(F, a, gg), g: gg }; F.acc.push(x); }
      return x.a.list;
    }
    // ---- the thrown blade after its end (ball wrapper): stuck in a body (drawn by the body), `stick` (in a wall), `skid` (deflected)
    // and the generic `lie: true` (a ball / prop that comes to rest lying flat)
    function sparkD(P, dir, u, k, n, seed) {
      const r = rng(hash("b1sp" + seed)); let d = "";
      for (let i = 0; i < n; i++) { const a = Math.atan2(dir[1], dir[0]) + (r() - 0.5) * 2.2, L = (5 + r() * 10) * k, r0 = L * (0.2 + 0.9 * u), r1 = r0 + L * (1 - u) * 0.8, sag = 6 * k * u * u;
        d += `M${fb1(P[0] + Math.cos(a) * r0)},${fb1(P[1] + Math.sin(a) * r0 + sag * 0.4)} L${fb1(P[0] + Math.cos(a) * r1)},${fb1(P[1] + Math.sin(a) * r1 + sag)} `; }
      return d;
    }
    function ballAfter(E, o, t, on, S) {
      const B = E.b1 || (E.b1 = {});
      const hideMine = () => { for (const k of ["stuck", "fly", "lie", "sp"]) if (B[k]) B[k].setAttribute("opacity", 0); };
      if (!on) return hideMine();
      const Q = H2_E031B.ballPath(o, S), mode = o._b1, s2 = t - Q.T1, k = Q.k1 * (o.size || 1), pr = o.prop || "baseball";
      const args = { ...(o.propArgs || {}) }; delete args.hand; delete args.rot; delete args.scale; delete args.centered; delete args.lying;
      const host = E.ground && E.ground !== E.g ? E.ground : E.g;
      if (s2 < 0) return hideMine();
      const flyEl = E.pg || (E.sph && E.sph.g);
      if (mode === "body" || mode === "stick" || mode === "skid") { if (flyEl) flyEl.setAttribute("opacity", 0); if (E.shadow) E.shadow.setAttribute("opacity", 0); }
      const a = H2_E031B.pathAt(Q, 0.97), b = H2_E031B.pathAt(Q, 1), vin = nv2([b[0] - a[0], b[1] - a[1]]);
      if (mode === "stick") {
        if (!B.stuck) { B.stuck = el("g", {}, host); B.stuckE = bladeEls(B.stuck, { type: pr, args }); }
        const wob = s2 < 0.5 ? 7 * Math.exp(-9 * s2) * Math.sin(s2 * 58) : 0, ang = Math.atan2(-vin[1], -vin[0]) + wob * D2R, d = [Math.cos(ang), Math.sin(ang)];
        placeBlade(B.stuckE, pr, args, Q.P1, d, k * (pr === "shuriken" ? 1.25 : 1), o.depth ?? (pr === "shuriken" ? 0.4 : 5.2));
        B.stuck.setAttribute("opacity", 1);
        if (E.gz) E.gz._z = o.z ?? (o.floor ?? Q.P1[1] + 60);
      }
      if (mode === "skid") {
        const R = o.skid || {}, dir = R.dir ?? sgnb(vin[0]), pxm = k / MPUb, floor = o.floor ?? (Array.isArray(o.rest) ? o.rest[1] : Q.P1[1] + 1.6 * pxm);
        const rest = Array.isArray(o.rest) ? o.rest : [Q.P1[0] + dir * (R.dist ?? 1.4) * pxm, floor], Tf = R.dur ?? 0.55, h = (R.up ?? 0.4) * pxm, slide = R.slide ?? 0.22;
        if (!B.fly) { B.fly = el("g", {}, E.g); const I = el("g", {}, B.fly); if (H.PROPS[pr]) H.PROPS[pr](I, { ...args, centered: true }); }
        if (!B.lie) { B.lie = el("g", {}, host); const I = el("g", {}, B.lie); if (H.PROPS[pr]) H.PROPS[pr](I, { ...args, lying: true }); }
        if (!B.sp) { B.sp = el("g", {}, E.g); B.spl = el("path", { fill: "none", stroke: "#ffd27a", "stroke-linecap": "round" }, B.sp); B.spc = el("path", { fill: "none", stroke: "#fff6d8", "stroke-linecap": "round" }, B.sp); }
        if (s2 < Tf) {
          const u = s2 / Tf, x = lerp(Q.P1[0], rest[0] - dir * slide * pxm * 0.5, u), y = lerp(Q.P1[1], rest[1] - 1.2 * k, u * u) - 4 * h * u * (1 - u);
          B.fly.setAttribute("transform", `translate(${fb1(x)},${fb1(y)}) rotate(${fb1(dir * (1300 * s2 - 600 * s2 * s2))}) scale(${fb3(k)})`); B.fly.setAttribute("opacity", 1); B.lie.setAttribute("opacity", 0);
        } else {
          const u = clamp((s2 - Tf) / 0.22, 0, 1), x = lerp(rest[0] - dir * slide * pxm * 0.5, rest[0], 1 - (1 - u) * (1 - u));
          B.fly.setAttribute("opacity", 0);
          B.lie.setAttribute("transform", `translate(${fb1(x)},${fb1(rest[1])}) scale(${fb3(dir * k)},${fb3(k)}) rotate(${fb1(R.rot ?? -8)})`); B.lie.setAttribute("opacity", 1);
          if (E.gz) E.gz._z = o.z ?? rest[1] + 1;
        }
        if (s2 < 0.32) { const u = s2 / 0.32, back = [-vin[0], -vin[1] - 0.6]; B.spl.setAttribute("d", sparkD(Q.P1, nv2(back), u, Math.max(0.8, k / 2.2), 10, String(o.t))); B.spl.setAttribute("stroke-width", fb2(Math.max(1.2, 0.5 * k))); B.spc.setAttribute("d", s2 < 0.07 ? `M${fb1(Q.P1[0] - 9 * k)},${fb1(Q.P1[1])} L${fb1(Q.P1[0] + 9 * k)},${fb1(Q.P1[1])} M${fb1(Q.P1[0])},${fb1(Q.P1[1] - 9 * k)} L${fb1(Q.P1[0])},${fb1(Q.P1[1] + 9 * k)}` : ""); B.spc.setAttribute("stroke-width", fb2(Math.max(1.4, 0.7 * k))); B.sp.setAttribute("opacity", fb3(1 - u * u)); }
        else B.sp.setAttribute("opacity", 0);
      }
      if (o.lie && mode !== "skid" && o._ap && o._ap.P) { // generic: once it has come to rest, it lies flat
        const P = o._ap.P, last = P.s[P.s.length - 1];
        if (!B.lie) { B.lie = el("g", { opacity: 0 }, host); const I = el("g", {}, B.lie); if (H.PROPS[pr]) H.PROPS[pr](I, { ...args, lying: true }); }
        if (s2 > P.dur + 0.02) { if (flyEl) flyEl.setAttribute("opacity", 0); const dir = sgnb(last[0] - Q.P1[0]); B.lie.setAttribute("transform", `translate(${fb1(last[0])},${fb1(last[1] + Q.R0 * Q.k1)}) scale(${fb3(dir * k)},${fb3(k)})`); B.lie.setAttribute("opacity", 1); }
        else B.lie.setAttribute("opacity", 0);
      }
    }
    if (OBJ.ball && H2_E031B) { const d0 = OBJ.ball.draw; OBJ.ball.draw = (E, o, t, on, S) => { d0(E, o, t, on, S); if (o._b1 || o.lie) ballAfter(E, o, t, on, S); }; } // OBJ.baseball is the same object

    // ================================================================ (2) THE MARK — scratches `glyph` / `strokes`
    // scratches { glyph: "circle_line" | strokes: [[[u, v], …], …] (−1..1 × r), x, y (centre), r? (px, 22), angle? (deg of the line,
    //   −24), surface?: "paint" | "stone" | "steel", w? (px groove width), color? / dark? (scratch / lip colours by surface), fresh?: true
    //   (pale dust round it), cut?: [t0, t1] (scratched in stroke by stroke), at? + fadeIn? (s: a slow fade-up), alpha?, rough? (0.035),
    //   seed? } — a small circle cut by one straight line (the school's mark), or any strokes, cut into the surface. Back layer (plate).
    const SURF = { paint: ["#ebe5d6", "#2d2925"], stone: ["#ece4d2", "#2f2a25"], steel: ["#e9eff3", "#22262b"] };
    function markStrokes(o) {
      const r = o.r ?? 22, R = rng(hash("b1mk" + (o.seed ?? 3))), rough = o.rough ?? 0.035, x = o.x ?? 960, y = o.y ?? 540;
      let S0 = o.strokes;
      if (!S0) { const n = 30, circ = []; for (let i = 0; i <= n; i++) { const a = -2.2 + (i / n) * (2 * Math.PI - 0.16); circ.push([Math.cos(a) * (1 + (R() - 0.5) * rough * 2), Math.sin(a) * (1 + (R() - 0.5) * rough * 2)]); } const la = (o.angle ?? -24) * D2R, L = 1.42; S0 = [circ, [[-Math.cos(la) * L, -Math.sin(la) * L], [Math.cos(la) * L + (R() - 0.5) * rough, Math.sin(la) * L + (R() - 0.5) * rough]]]; }
      return S0.map((s) => s.map(([u, v]) => [x + u * r, y + v * r]));
    }
    const polyLenB = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
    function makeMark(g, o) {
      const E = { _mark: true, G: el("g", {}, g) }, sf = SURF[o.surface || "paint"] || SURF.paint, r = o.r ?? 22, w = o.w ?? Math.max(1.6, r * 0.11);
      E.st = markStrokes(o); E.len = E.st.map(polyLenB);
      if (o.fresh) { const R = rng(hash("b1mkd" + (o.seed ?? 3))); E.halo = el("circle", { cx: o.x, cy: o.y, r: r * 1.25, fill: sf[0], opacity: 0.07 }, E.G); let d = ""; for (let i = 0; i < 26; i++) { const a = R() * 6.283, rr = r * (0.75 + R() * 0.75); d += `M${fb1(o.x + Math.cos(a) * rr)},${fb1(o.y + Math.sin(a) * rr * 0.9 + r * 0.12)} a${fb2(0.5 + R() * 0.9)},${fb2(0.5 + R() * 0.9)} 0 1,0 0.1,0 Z `; } E.dust = el("path", { d, fill: sf[0], opacity: 0.75 }, E.G); }
      const D = (p) => p.map((q, i) => `${i ? "L" : "M"}${fb1(q[0])},${fb1(q[1])}`).join(" ");
      E.S = E.st.map((p) => ({ lip: el("path", { d: D(p), fill: "none", stroke: o.dark || sf[1], "stroke-width": fb2(w * 1.25), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.85, transform: `translate(${fb2(-w * 0.32)},${fb2(-w * 0.32)})` }, E.G), cut: el("path", { d: D(p), fill: "none", stroke: o.color || sf[0], "stroke-width": fb2(w), "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G), hi: el("path", { d: D(p), fill: "none", stroke: "#ffffff", "stroke-width": fb2(w * 0.3), "stroke-linecap": "round", opacity: (o.surface === "steel" ? 0.7 : 0.25), transform: `translate(${fb2(w * 0.2)},${fb2(w * 0.2)})` }, E.G) }));
      E.tip = el("circle", { r: w * 0.9, fill: "#fffbe8", opacity: 0 }, E.G);
      return E;
    }
    function drawMark(E, o, t, on) {
      const a0 = o.at, fi = o.fadeIn ?? 0, vis = !on ? 0 : a0 != null && t < a0 ? 0 : fi > 0 && a0 != null ? smooth(clamp((t - a0) / fi, 0, 1)) : 1;
      E.G.setAttribute("opacity", fb3(vis * (o.alpha ?? 1))); if (!vis) return;
      const C = o.cut, tot = E.len.reduce((a, b) => a + b, 0) || 1;
      let done = C ? clamp((t - C[0]) / Math.max(0.05, C[1] - C[0]), 0, 1) * tot : tot, tipAt = null;
      E.S.forEach((P, i) => {
        const L = E.len[i], show = clamp(done, 0, L); done -= L;
        for (const p of [P.lip, P.cut, P.hi]) { p.setAttribute("stroke-dasharray", `${fb1(L + 2)} ${fb1(L + 2)}`); p.setAttribute("stroke-dashoffset", fb1(L + 2 - show)); }
        if (C && show > 0 && show < L) { let d = show; const p = E.st[i]; for (let j = 1; j < p.length; j++) { const l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); if (d <= l) { const u = l ? d / l : 0; tipAt = [lerp(p[j - 1][0], p[j][0], u), lerp(p[j - 1][1], p[j][1], u)]; break; } d -= l; } }
      });
      if (tipAt) { E.tip.setAttribute("cx", fb1(tipAt[0])); E.tip.setAttribute("cy", fb1(tipAt[1])); E.tip.setAttribute("opacity", 0.9); } else E.tip.setAttribute("opacity", 0);
      if (E.dust) { const k = C ? clamp((t - C[0]) / Math.max(0.05, C[1] - C[0]), 0, 1) : 1; E.dust.setAttribute("opacity", fb3(0.75 * k)); E.halo.setAttribute("opacity", fb3(0.07 * k)); }
    }
    if (OBJ.scratches) { const s0 = OBJ.scratches; OBJ.scratches = { make: (g, o) => (o.glyph || o.strokes ? makeMark(g, o) : s0.make(g, o)), draw: (E, o, t, on, S) => (E && E._mark ? drawMark(E, o, t, on) : s0.draw(E, o, t, on, S)) }; }

    // ================================================================ (4) LINES: rope `loads` + step `ride_line`
    // rope { …, id, loads?: [{ prop? ("sack"), from: t0, to: t1, rev?: true (travels from `to` toward `from` = hauled up to the cradle),
    //   scale? (3), dy? (px it hangs below the line, 10), keep?: true (stays at its end after t1; default it is taken off) }] } — several
    //   loads one after another on one line (sacks hauled up one at a time). Static ropes (array ends).
    function ropeGeo(o, t) {
      const A0 = Array.isArray(o.from) ? o.from : [0, 0], B = Array.isArray(o.to) ? o.to : A0, len = Math.hypot(B[0] - A0[0], B[1] - A0[1]);
      const sw = o.sway ? Math.sin((t / (o.sway.period || 2.2)) * 6.283) * (o.sway.amp || 14) : 0, sag = o.sag ?? len * 0.12;
      const mid = [(A0[0] + B[0]) / 2 + sw * 0.5, (A0[1] + B[1]) / 2 + sag + sw];
      return { A0, B, mid, at: (u) => [(1 - u) * (1 - u) * A0[0] + 2 * (1 - u) * u * mid[0] + u * u * B[0], (1 - u) * (1 - u) * A0[1] + 2 * (1 - u) * u * mid[1] + u * u * B[1]] };
    }
    if (OBJ.rope) {
      const r0 = OBJ.rope;
      OBJ.rope = {
        make: (g, o, id) => { const E = r0.make(g, o, id); if (Array.isArray(o.loads)) E._b1L = o.loads.map((Ld) => { const G = el("g", { opacity: 0 }, g), hook = el("path", { fill: "none", stroke: "#55595e", "stroke-width": 2.2, "stroke-linecap": "round" }, G), I = el("g", {}, G); const pp = Ld.prop || "sack"; if (H.PROPS[pp]) H.PROPS[pp](I, Ld.args || {}); return { G, hook, I }; }); return E; },
        draw: (E, o, t, on, S) => {
          r0.draw(E, o, t, on, S);
          if (!E._b1L) return;
          const Gm = ropeGeo(o, t);
          o.loads.forEach((Ld, i) => {
            const L = E._b1L[i], t0 = Ld.from ?? 0, t1 = Ld.to ?? t0 + 2, vis = on && t >= t0 && (t <= t1 || Ld.keep);
            if (!vis) { L.G.setAttribute("opacity", 0); return; }
            let u = smooth(clamp((t - t0) / Math.max(0.05, t1 - t0), 0, 1)); if (Ld.rev) u = 1 - u;
            const p = Gm.at(u), dy = Ld.dy ?? 10, sc = Ld.scale || 3, swing = (Ld.swing ?? 7) * Math.sin(t * 4.1 + i);
            L.hook.setAttribute("d", `M${fb1(p[0])},${fb1(p[1])} L${fb1(p[0] + Math.sin(swing * D2R) * dy)},${fb1(p[1] + dy)}`);
            L.I.setAttribute("transform", `translate(${fb1(p[0] + Math.sin(swing * D2R) * dy)},${fb1(p[1] + dy)}) rotate(${fb1(swing)}) scale(${fb2(sc)})`);
            L.G.setAttribute("opacity", 1);
          });
        },
      };
    }
    // step ride_line { rope: "<rope id>", from? (0..1 along the rope from its `from` end, 0), to? (1), dur? | speed? (px/s), style?: "hook"
    //   (hanging from the slide_hook, legs tucked — default) | "hands" (hand over hand, legs swinging) | "apron" (pose apron_slide), ease?
    //   ("in" for the hook: it speeds up; "none" for hands), hook?: false (no slide_hook prop put in the hands), n? (segments, 12) } — the
    //   actor (offWalk, fixed `s`; its y = the LINE) travels along the rope's curve (sag included), in the right pose / cycle.
    function rideLine(S, A, s) {
      const R = s.ride_line, ob = S.objs.find((q) => q.o.type === "rope" && q.o.id === R.rope); if (!ob) return [];
      const G = ropeGeo(ob.o, s.t), u0 = R.from ?? 0, u1 = R.to ?? 1, sty = R.style || "hook", n = Math.max(2, R.n ?? 12);
      const hangPose = sty !== "hook" && sty !== "hands" && POSE[sty] ? sty : "hook_slide";
      const pts = []; for (let i = 0; i <= 40; i++) pts.push(G.at(lerp(u0, u1, i / 40)));
      const len = polyLenB(pts), hs = (A.s || scaleAt(S.plate, pts[0][1])) * (A.spec.height || 1);
      const dur = R.dur ?? len / (R.speed ?? (sty === "hands" ? 34 * hs / 1.8 : 260 * hs / 1.8));
      const ez = EASE[R.ease || (sty === "hands" ? "none" : "in")] || EASE.none, out = [];
      if (sty === "hook" && R.hook !== false) { const p = propAtB(A, s.t, "prop"); if (!p || p.type !== "slide_hook") out.push({ t: s.t, prop: { type: "slide_hook" } }); }
      const at = (f) => { const d = f * len; let acc = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + l >= d || i === pts.length - 1) { const u = l ? clamp((d - acc) / l, 0, 1) : 1; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } acc += l; } return pts[pts.length - 1]; };
      const dirX = sgnb(pts[pts.length - 1][0] - pts[0][0]);
      for (let i = 1; i <= n; i++) {
        const ta = s.t + dur * (i - 1) / n, tb = s.t + dur * i / n, pa = at(ez((i - 1) / n)), pb = at(ez(i / n)), g = { to: pb, dur: tb - ta, ease: "none", face: dirX };
        if (sty === "hands") { const sl = Math.atan2(-(pb[1] - pa[1]), Math.abs(pb[0] - pa[0]) || 1) / D2R; g.cycle = "hand_over_hand"; g.cx = sl; g.rate = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) / Math.max(0.01, tb - ta) / (16 * hs); }
        else g.pose = hangPose; // style "hook" = hook_slide (NOT the rig pose `hook`); any other style = that hanging pose (apron_slide …)
        out.push({ t: ta, go: g });
      }
      if (sty !== "hands") out.push({ t: s.t, pose: hangPose, blend: 0.2 });
      if (sty === "hands") out.push({ t: s.t + dur, pose: "hang_line", blend: 0.3 });
      return out;
    }

    // ================================================================ (5) LADDER: `go.arc`, `fall` + step cross_ladder
    // ladder { …, go: { …, arc? (px: the moving end lifts on an arc — laid / thrown across a gap) }, fall?: { at, end?: "to" | "from" (the
    //   end kicked off its support: it drops first, 'to' default), dur? (1.1), floor?: y (it lands there, clatters and lies; default: it
    //   falls out of the picture), drop? (px it falls before it is gone, 900) } }
    function ladderEnds(o, t) {
      let A = o.from, B = o.to;
      if (o.go) { const u = EASE[o.go.ease || "inOut"](seg(t, o.go.at || 0, (o.go.at || 0) + (o.go.dur || 1))), lift = o.go.arc ? Math.sin(u * Math.PI) * o.go.arc : 0; if (o.go.from) A = [lerp(A[0], o.go.from[0], u), lerp(A[1], o.go.from[1], u) - (o.go.to ? 0 : lift)]; if (o.go.to) B = [lerp(B[0], o.go.to[0], u), lerp(B[1], o.go.to[1], u) - lift]; }
      return [A, B];
    }
    function ladderFall(o, t, S) {
      const F = o.fall, at = F.at ?? 0, [A1, B1] = ladderEnds(o, at), kickTo = F.end !== "from", K0 = kickTo ? B1 : A1, O0 = kickTo ? A1 : B1;
      const L = Math.hypot(K0[0] - O0[0], K0[1] - O0[1]) || 1, th0 = Math.atan2(K0[1] - O0[1], K0[0] - O0[0]), dur = F.dur ?? 1.1, tau = t - at, s0 = o.s || scaleAt(S.plate, Math.max(A1[1], B1[1]));
      const thDown = Math.PI / 2 * (Math.cos(th0) >= 0 ? 1 : 1), side = Math.cos(th0) >= 0 ? 1 : -1, tA = dur * 0.32, g = 545 * s0;
      const swing = (u) => th0 + (side > 0 ? 1 : -1) * Math.min(Math.abs(thDown - th0) * 0.9, 1.25) * u * u * (side > 0 ? Math.sign(thDown - th0) || 1 : -(Math.sign(thDown - th0) || 1)) * (side > 0 ? 1 : -1);
      const ends = (O, th) => { const K = [O[0] + Math.cos(th) * L, O[1] + Math.sin(th) * L]; return kickTo ? [O, K] : [K, O]; };
      if (tau < 0) return { ends: [A1, B1], s: s0, alpha: 1 };
      if (tau < tA) return { ends: ends(O0, swing(tau / tA)), s: s0, alpha: 1 };
      const thA = swing(1), C0 = [O0[0] + Math.cos(thA) * L / 2, O0[1] + Math.sin(thA) * L / 2], q = tau - tA, w = (side > 0 ? 1 : -1) * 1.6, vx = Math.cos(thA + Math.PI / 2) * 40;
      let C = [C0[0] + vx * q, C0[1] + 0.5 * g * q * q], th = thA + w * q;
      const half = (tt) => [Math.cos(tt) * L / 2, Math.sin(tt) * L / 2];
      if (F.floor != null) {
        // the moment the lowest end reaches the floor: then it clatters (a small bounce) and settles flat on the floor
        let qL = null; for (let qq = 0; qq < 4; qq += 0.01) { const Cy = C0[1] + 0.5 * g * qq * qq, h2 = half(thA + w * qq); if (Cy + Math.abs(h2[1]) >= F.floor) { qL = qq; break; } }
        if (qL != null && q >= qL) {
          const CL = [C0[0] + vx * qL, C0[1] + 0.5 * g * qL * qL], thL = thA + w * qL, u = clamp((q - qL) / 0.35, 0, 1), flat = Math.cos(thL) >= 0 ? 0 : Math.PI;
          const thN = lerp(thL, flat + (thL - flat > Math.PI ? 2 * Math.PI : 0), smooth(u)), bounce = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 10 * s0 * (1 - u), h3 = half(thN);
          const cy = lerp(CL[1], F.floor - Math.abs(h3[1]), smooth(u)) - bounce;
          return { ends: [[CL[0] - h3[0], cy - h3[1]], [CL[0] + h3[0], cy + h3[1]]], s: s0, alpha: 1, landed: q - qL };
        }
      }
      const h2 = half(th), alpha = F.floor == null && C[1] - C0[1] > (F.drop ?? 900) ? 0 : 1;
      return { ends: [[C[0] - h2[0], C[1] - h2[1]], [C[0] + h2[0], C[1] + h2[1]]], s: s0, alpha };
    }
    if (OBJ.ladder) {
      const l0 = OBJ.ladder;
      OBJ.ladder = {
        make: l0.make,
        draw: (E, o, t, on, S) => {
          if (!o.fall && !(o.go && o.go.arc)) return l0.draw(E, o, t, on, S);
          let ends, s = o.s, alpha = 1;
          if (o.fall) { const R = ladderFall(o, t, S); ends = R.ends; s = R.s; alpha = R.alpha; } else ends = ladderEnds(o, t);
          const o2 = { ...o, from: ends[0], to: ends[1], go: undefined, s: s || o.s };
          l0.draw(E, o2, t, on && alpha > 0, S); o._z = o.z ?? o2._z;
        },
      };
    }
    // step cross_ladder { ladder: "<ladder id>", from? (0.04), to? (0.96), dur?, gait? ("crawl"), tilt?: false } — crawling (or walking)
    // along a ladder / plank laid across a gap: the actor (offWalk, fixed `s`; its y = the ladder's line) goes from one end to the
    // other, the body tipped to the ladder's slope. Uses the ladder's ends after its `go`.
    function crossLadder(S, A, s) {
      const R = s.cross_ladder, ob = S.objs.find((q) => q.o.type === "ladder" && q.o.id === R.ladder); if (!ob) return [];
      const [L0, L1] = ladderEnds(ob.o, s.t), a = R.from ?? 0.04, b = R.to ?? 0.96, P0 = [lerp(L0[0], L1[0], a), lerp(L0[1], L1[1], a)], P1 = [lerp(L0[0], L1[0], b), lerp(L0[1], L1[1], b)];
      const gait = R.gait || "crawl", dist = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), dur = R.dur ?? Math.max(0.6, dist / (SPEED[gait] || 45)), slope = Math.atan2(P1[1] - P0[1], Math.abs(P1[0] - P0[0]) || 1) / D2R;
      const out = [{ t: s.t, go: { to: P1, gait, dur, ease: "none" } }];
      if (R.tilt !== false && Math.abs(slope) > 2) { out.push({ t: s.t - 0.05, tip: { to: slope, dur: 0.3 } }); out.push({ t: s.t + dur, tip: { to: 0, dur: 0.3 } }); }
      return out;
    }

    // ================================================================ (6) OBJ dust_puffs — dust rising from a floor line
    // { type: "dust_puffs", x0, x1, y (the floor the puffs rise from: the alley under a roof edge), at? (0), until?, rate? (puffs / s, 3) |
    //   times?: [t…], size? (px, 46), rise? (px, 70), color? ("#cfc8b8"), alpha? (0.55), clip?: y (only drawn above this line: below a
    //   roof edge it rises into view), seed? } — soft dust puffs, each grows, rises and fades over ~1.1 s (the herd landing below).
    OBJ.dust_puffs = {
      make: (g, o, id) => { const E = { g, P: [] }; if (o.clip != null) { const cid = String(id || "dp").replace(/[^a-zA-Z0-9_-]/g, "") + "b1c"; el("rect", { x: -4000, y: -4000, width: 9920, height: 4000 + o.clip }, el("clipPath", { id: cid }, el("defs", {}, g))); E.h = el("g", { "clip-path": `url(#${cid})` }, g); } else E.h = g; for (let i = 0; i < 12; i++) E.P.push([0, 1, 2].map(() => el("ellipse", { fill: o.color || "#cfc8b8", opacity: 0 }, E.h))); return E; },
      draw: (E, o, t, on) => {
        const times = o.times || (() => { const L = [], r = rng(hash("b1dp" + (o.seed ?? 1))), rate = o.rate ?? 3, a = o.at ?? 0, b = o.until ?? a + 30; for (let tt = a; tt < b; tt += 1 / rate) L.push(tt + (r() - 0.5) * 0.5 / rate); return L; })();
        const live = on ? times.map((tt, i) => [tt, i]).filter(([tt]) => t >= tt && t < tt + 1.1).slice(-12) : [];
        E.P.forEach((P, k) => {
          const L = live[k]; if (!L) { P.forEach((e) => e.setAttribute("opacity", 0)); return; }
          const [tt, i] = L, r = rng(hash("b1dpx" + (o.seed ?? 1) + ":" + i)), x = lerp(o.x0 ?? 0, o.x1 ?? 1920, r()), u = (t - tt) / 1.1, sz = (o.size ?? 46) * (0.7 + r() * 0.6);
          P.forEach((e, j) => { const sd = j - 1; e.setAttribute("cx", fb1(x + sd * sz * (0.35 + 0.6 * u))); e.setAttribute("cy", fb1(o.y - (o.rise ?? 70) * (1 - (1 - u) * (1 - u)) * (0.8 + 0.2 * j) - sz * 0.2)); e.setAttribute("rx", fb1(sz * (0.35 + 0.65 * u) * (j === 1 ? 1.2 : 0.9))); e.setAttribute("ry", fb1(sz * (0.25 + 0.45 * u))); e.setAttribute("opacity", fb3((o.alpha ?? 0.55) * Math.min(1, u * 6) * (1 - u))); });
        });
      },
    };

    // ================================================================ (7) FALL THROUGH + OBJ glass_hole
    // OBJ glass_hole { x, y (centre on the glass), w (px), h? (w × 0.32: the pane seen from the side / above), at, color? ("#14181c") } —
    // a jagged dark hole punched in a glass roof / skylight with pale broken edges; appears at `at`. Back layer (on the plate).
    OBJ.glass_hole = {
      make: (g, o) => { const r = rng(hash("b1gh" + (o.seed ?? o.x))), n = 13, w = o.w ?? 90, h = o.h ?? w * 0.32, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, rr = (i % 2 ? 0.62 + r() * 0.2 : 0.92 + r() * 0.16); pts.push([o.x + Math.cos(a) * w / 2 * rr, o.y + Math.sin(a) * h / 2 * rr]); } const d = pts.map((p, i) => `${i ? "L" : "M"}${fb1(p[0])},${fb1(p[1])}`).join(" ") + " Z"; const G = el("g", { opacity: 0 }, g); el("path", { d, fill: o.color || "#14181c", stroke: "#e8f2f6", "stroke-width": 2.2, "stroke-linejoin": "miter" }, G); el("path", { d, fill: "none", stroke: INK, "stroke-width": 0.9, opacity: 0.8 }, G); return { G }; },
      draw: (E, o, t, on) => E.G.setAttribute("opacity", on && t >= (o.at ?? 0) ? 1 : 0),
    };
    // step fall_through { dur? (0.5), depth? (px: how far it drops while it vanishes; default its own height), pose? ("z_fall" for the dead,
    //   "jump_air"), glass?: true | false (a glass_burst round the feet + a glass_hole), hole?: { w?, h? } } — the actor drops straight
    //   down through the surface it stands on (a skylight, rotten boards, ice): cut away at the surface line as it falls, then hidden.
    function fallThrough(S, A, s) {
      const R = s.fall_through === true ? {} : s.fall_through, Z = withCur(S, () => actorAtB(A, s.t)), x = Z.st.x, y = Z.st.y, h = (R.depth ?? Z.hs * 100), dur = R.dur ?? 0.5;
      const pose = R.pose || (A.spec.kind === "zombie" ? "z_fall" : "jump_air"), out = [];
      out.push({ t: s.t, pose, blend: 0.08 }, { t: s.t, go: { to: [x, y + h * 1.4], dur, ease: "inOut", pose } }, { t: s.t, sink: { depth: 0, edge: "straight", to: 1.4, dur, at: 0 } }, { t: s.t + dur + 0.02, hide: true });
      if (R.glass !== false) {
        const w = (R.hole && R.hole.w) || Z.hs * 70, hh = (R.hole && R.hole.h) || w * 0.32;
        S._b1obj.push({ type: "glass_hole", x, y: y - hh * 0.1, w, h: hh, at: s.t + 0.03 });
        S._b1obj.push({ type: "glass_burst", box: [x - w * 0.55, y - hh * 0.9, x + w * 0.55, y + hh * 0.3], at: s.t, from: [x, y], craze: 0.04, n: 46, fall: Z.hs * 70, seed: hash(A.key || "g") % 997 });
      }
      return out;
    }

    // ================================================================ (8) gait edge_walk (rig CYCLE.edge_walk)
    if (CYCLE.edge_walk) {
      let travel = 0, prev = null; for (let k = 0; k <= 240; k++) { const J = joints(CYCLE.edge_walk(k / 240)); if (prev) for (const i of [0, 1]) travel += Math.max(0, prev[i] - J.foot[i][0]); prev = [J.foot[0][0], J.foot[1][0]]; }
      GAIT.edge_walk = { stride: (travel > 5 ? travel : 60) * REF_S, cyc: "edge_walk" }; SPEED.edge_walk = 38; RAMP_GAITS.edge_walk = 0.4;
    }

    // ================================================================ (9) OBJ tripwire + step step_over
    // { type: "tripwire", from: [x, y], to: [x, y] (the thread's ends at ankle height), tin?: u (0..1 along, 0.5) | false, drop? (px string,
    //   14 × s), s? (px per rig unit for the tin), color? ("#e2dccb"), rattle?: [t…] (the tin jolts and swings: a small sound ring), touch?:
    //   [t…] (the thread is brushed: it dips, the tin jerks), layer?: "actors" + z? } — a fine thread with an empty tin hanging from it.
    OBJ.tripwire = {
      make: (g, o) => { const E = { th: el("path", { fill: "none", stroke: o.color || "#e2dccb", "stroke-width": 1.4, "stroke-linecap": "round" }, g), st: el("path", { fill: "none", stroke: o.color || "#e2dccb", "stroke-width": 1.1 }, g), tin: el("g", {}, g), rings: [0, 1].map(() => el("path", { fill: "none", stroke: "#fff3c4", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, g)) }; if (o.tin !== false) { if (H.PROPS.tin) H.PROPS.tin(E.tin, { open: true, empty: true }); else el("rect", { x: -3, y: -8, width: 6, height: 8, fill: "#b9bfc4", stroke: INK }, E.tin); } return E; },
      draw: (E, o, t, on, S) => {
        const vis = on ? 1 : 0; for (const k of ["th", "st", "tin"]) E[k].setAttribute("opacity", vis); if (!on) { E.rings.forEach((p) => p.setAttribute("opacity", 0)); return; }
        const A0 = o.from, B0 = o.to, s = o.s || scaleAt(S.plate, Math.max(A0[1], B0[1])), u = o.tin === false ? 0.5 : (typeof o.tin === "number" ? o.tin : 0.5);
        let dip = 0, sw = 0, ring = null;
        for (const tt of o.touch || []) { const q = t - tt; if (q >= 0 && q < 1.2) { dip += 5 * s * Math.exp(-5 * q) * Math.abs(Math.sin(q * 16)); sw += 18 * Math.exp(-3.5 * q) * Math.sin(q * 13); } }
        for (const tt of [].concat(o.rattle || [])) { const q = t - tt; if (q >= 0 && q < 1.6) { sw += 24 * Math.exp(-3 * q) * Math.sin(q * 15); dip += 2 * s * Math.exp(-6 * q); if (q < 0.7) ring = q / 0.7; } }
        const P = [lerp(A0[0], B0[0], u), lerp(A0[1], B0[1], u) + 1.2 * s + dip];
        E.th.setAttribute("d", `M${fb1(A0[0])},${fb1(A0[1])} Q${fb1(P[0])},${fb1(P[1] + 0.6 * s)} ${fb1(B0[0])},${fb1(B0[1])}`); E.th.setAttribute("stroke-width", fb2(Math.max(1.3, 0.45 * s)));
        if (o.tin !== false) { const dr = o.drop ?? 14 * s, a = sw * D2R, T = [P[0] + Math.sin(a) * dr, P[1] + Math.cos(a) * dr]; E.st.setAttribute("d", `M${fb1(P[0])},${fb1(P[1])} L${fb1(T[0])},${fb1(T[1])}`); E.st.setAttribute("stroke-width", fb2(Math.max(0.8, 0.25 * s))); E.tin.setAttribute("transform", `translate(${fb1(T[0])},${fb1(T[1])}) rotate(${fb1(sw * 1.2)}) scale(${fb3(s)}) translate(0,5)`); }
        E.rings.forEach((p, j) => { if (ring == null) { p.setAttribute("opacity", 0); return; } const r = (8 + 26 * ring) * s / 2, sd = j ? 1 : -1, c = [P[0], P[1] + 10 * s]; p.setAttribute("d", `M${fb1(c[0] + sd * r * 0.8)},${fb1(c[1] - r * 0.6)} Q${fb1(c[0] + sd * r * 1.15)},${fb1(c[1])} ${fb1(c[0] + sd * r * 0.8)},${fb1(c[1] + r * 0.6)}`); p.setAttribute("opacity", fb3(0.9 * (1 - ring))); });
        o._z = o.z ?? Math.max(A0[1], B0[1]) + 2 * s;
      },
    };
    // step step_over { dur? (1.1), d? (rig units moved across, 30) } — a careful high step over a thread / a low obstacle just ahead:
    // the lead knee lifts over (step_over_a), the body moves across (step_over_b: the trail knee follows), back to the pose before.
    function stepOver(S, A, s) {
      const R = s.step_over === true ? {} : s.step_over, dur = R.dur ?? 1.1, d = R.d ?? 30, before = poseBefore(A, s.t - 0.01), f = faceBefore(A, s.t);
      return [{ t: s.t, pose: "step_over_a", blend: 0.25 * dur }, { t: s.t + 0.34 * dur, pose: "step_over_b", blend: 0.24 * dur }, { t: s.t + 0.3 * dur, slide: { d: d * 0.6, dir: f, dur: 0.32 * dur } }, { t: s.t + 0.66 * dur, slide: { d: d * 0.4, dir: f, dur: 0.28 * dur } }, { t: s.t + 0.7 * dur, pose: typeof before === "string" && !/^step_over/.test(before) ? before : "stand", blend: 0.3 * dur }];
    }

    // ================================================================ (10) step slip_off — a worn item slips off and falls
    // step slip_off { item: "<body item type>" (stethoscope …), to: [x, y] (where it first hits: the floor / grating below), end? ("clang":
    //   steel ring, the dead turn | "land"), floor? (y it rests on, default to[1]), prop? (the falling prop, default = item), rest? } — the
    //   body item is gone from t; the prop falls from the neck (a ball object, `lie: true`: it comes to rest lying flat).
    function slipOff(S, A, s) {
      const R = s.slip_off, item = R.item || "stethoscope";
      (A._b1hide ||= {})[item] = s.t;
      const x = (A.F && A.F.acc || []).find((q) => q.a && q.a.type === item);
      const hwI = !x && A.F && A.F.wear ? (A.spec.headwear || []).findIndex((w) => w.type === item) : -1; // headwear (moto_helmet …): its paths are hidden from t
      if (hwI >= 0 && !(A.F.acc || []).some((q) => q.a && q.a.type === "b1_hw_off" && q.a.i === hwI)) {
        const F = A.F, els = () => [F.wear[hwI], (F.wearBand || [])[hwI], ...(((F.wearPeak || [])[hwI]) ? [F.wearPeak[hwI].e, F.wearPeak[hwI].ln, F.wearPeak[hwI].hi] : []), ...(F.wearDeco || []).filter((d) => d.w === A.spec.headwear[hwI]).flatMap((d) => [d.sh, d.num])].filter(Boolean);
        const a = { type: "b1_hw_off", i: hwI };
        F.acc.push({ a, def: { make: () => ({}), draw: (oo, J, aa, st) => { const gone = A._b1ev15 && A._b1ev15[item] ? b1Gone15(A, item, st && st.t) : st && st.t != null && st.t >= A._b1hide[item]; els().forEach((e) => e.setAttribute("opacity", gone ? 0 : 1)); } }, o: {}, g: el("g", {}, F.g) });
      }
      if (x && !x._b1w) { const d0 = x.def; x._b1w = true; x.def = { ...d0, draw: (oo, J, a, st, F) => { const gone = A._b1ev15 && A._b1ev15[item] ? b1Gone15(A, item, st && st.t) : st && st.t != null && A._b1hide[item] != null && st.t >= A._b1hide[item]; x.g.setAttribute("opacity", gone ? 0 : 1); if (!gone) d0.draw(oo, J, a, st, F); } }; }
      const Z = withCur(S, () => actorAtB(A, s.t)), P0 = Z.P(hwI >= 0 ? Z.J.head.c : Z.J.neck ? [Z.J.neck[0] + 3, Z.J.neck[1] + 6] : Z.J.sh); // headwear falls from the head
      // H2-E037 pass C: `color` / `propArgs` reach the falling prop (rope_hank { color } …); at motion 15 it takes the worn item's colour
      const col15 = R.color ?? (A._m15 ? (x && x.a && x.a.color) || (hwI >= 0 && A.spec.headwear[hwI].color) || null : null), pa15 = col15 != null || R.propArgs ? { ...(col15 != null ? { color: col15 } : {}), ...(R.propArgs || {}) } : null;
      const bo15 = { type: "ball", from: P0, s0: Z.hs, t: s.t + 0.02, to: R.to || [P0[0], P0[1] + 300], path: "down", end: R.end || "clang", floor: R.floor ?? (R.to ? R.to[1] : undefined), prop: R.prop || item, lie: true, rest: R.rest, fxScale: R.fxScale ?? 0.7, ringScale: R.ringScale ?? 0.8, ...(pa15 ? { propArgs: pa15 } : {}) };
      Object.defineProperty(bo15, "_slip15", { value: { A, item, t: s.t } }); // wear15: hidden when the item is worn again
      S._b1obj.push(bo15);
      return [];
    }

    // ================================================================ (11) OBJ parachute + VEH bizjet
    // parachute { follow: "<actor key>", open?: t (bursts out of the pack and fills; nothing before), collapse?: t (landed: it loses its
    //   shape and settles behind), dir?: ±1 (where it settles; default behind the actor), ground?: y (where it lies; default the actor's
    //   feet at `collapse`), water?: true + sink?: t (it lies on the water, then sinks), gather?: [t0, t1] (pulled in to a bundle at the
    //   hands), color? ("#3a3e44"), cells? (7), size? (1: span ≈ 2.5 × the figure's height), sway? (1), line? ("#c9cdd1") } — a dark ram-air
    //   canopy (front-on: a wide arc of cells) high over the jumper, its lines to the shoulders, two steering lines to the hands.
    OBJ.parachute = {
      make: (g, o) => { const c = o.color || "#3a3e44"; return { G: el("g", {}, g), lines: el("path", { fill: "none", stroke: o.line || "#c9cdd1", "stroke-width": 1, "stroke-linecap": "round", opacity: 0.85 }, g), tog: el("path", { fill: "none", stroke: o.line || "#c9cdd1", "stroke-width": 1, opacity: 0.85 }, g), can: el("path", { fill: c, stroke: INK, "stroke-linejoin": "round" }, g), cells: el("path", { fill: "none", stroke: shadeHex(c, 1.5), "stroke-linecap": "round" }, g), shade: el("path", { fill: shadeHex(c, 0.78), opacity: 0.9 }, g), puff: [0, 1, 2, 3].map(() => el("ellipse", { fill: "#d7dade", opacity: 0 }, g)), ring: el("ellipse", { fill: "none", stroke: "#e9eef2", opacity: 0 }, g), sleeve: el("path", { fill: c, stroke: INK, "stroke-linejoin": "round", opacity: 0 }, g) }; },
      draw: (E, o, t, on, S) => {
        const all = [E.lines, E.tog, E.can, E.cells, E.shade, E.sleeve, E.ring, ...E.puff], off = () => all.forEach((e) => e.setAttribute("opacity", 0));
        const A = S.actors[o.follow]; if (!on || !A || o.open == null || t < o.open) return off();
        const Z = withCur(S, () => actorAtB(A, t)); if (Z.st.hidden) return off();
        const hs = Z.hs, sz = o.size || 1, W = 250 * hs * sz, tau = t - o.open, sh = Z.P(Z.J.sh), hd = [Z.P(Z.J.hand[0]), Z.P(Z.J.hand[1])];
        let cx, base, wk = 1, bul = 1, alpha = 1, lieH = 0, ripple = null;
        const swing = (o.sway ?? 1) * 3 * Math.sin(t * 1.9) * D2R, Lh = 165 * hs * sz;
        if (o.collapse != null && t >= o.collapse) {
          const Zc = withCur(S, () => actorAtB(A, o.collapse)), u = clamp((t - o.collapse) / 1.3, 0, 1), e = smooth(u), dir = o.dir ?? -Zc.f, gy = o.ground ?? Zc.st.y;
          const up0 = [Zc.P(Zc.J.sh)[0], Zc.P(Zc.J.sh)[1] - Lh];
          cx = lerp(up0[0], Zc.st.x + dir * W * 0.62, e); base = lerp(up0[1], gy - 2 * hs, e * e); wk = lerp(1, 0.72, e); bul = lerp(1, 0.3, e); lieH = e;
          if (o.gather) { const g2 = clamp((t - o.gather[0]) / Math.max(0.1, o.gather[1] - o.gather[0]), 0, 1); wk *= 1 - 0.85 * smooth(g2); cx = lerp(cx, (hd[0][0] + hd[1][0]) / 2, smooth(g2)); base = lerp(base, (hd[0][1] + hd[1][1]) / 2 + 4 * hs, smooth(g2)); if (o.gather[1] <= t && o.hideBundle) alpha = 0; }
          if (o.water && o.sink != null && t >= o.sink) { const q = clamp((t - o.sink) / 1.6, 0, 1); alpha *= 1 - smooth(q); ripple = q; base += 6 * hs * q; }
        } else { cx = sh[0] + Math.sin(swing) * Lh; base = sh[1] - Math.cos(swing) * Lh; }
        // opening: a sleeve streaks up out of the pack (0–0.18 s), then the canopy fills from a narrow crumple (to 0.7 s) with a crack
        let sleeve = 0;
        if (tau < 0.18) { sleeve = tau / 0.18; wk = 0; }
        else if (tau < 0.75) { const u = (tau - 0.18) / 0.57; wk *= lerp(0.18, 1, 1 - Math.pow(1 - u, 3)) * (1 + 0.06 * Math.sin(u * 18) * (1 - u)); bul *= lerp(0.35, 1, u); }
        const n = o.cells ?? 7, w = W * wk, hb = 38 * hs * sz * bul, hb2 = 16 * hs * sz * bul * (1 - lieH * 0.6), x0 = cx - w / 2, x1 = cx + w / 2, by = base, tilt = lieH ? 0 : swing;
        const R2 = (x, y) => { const dx = x - cx, dy = y - by; return [cx + dx * Math.cos(tilt) - dy * Math.sin(tilt), by + dx * Math.sin(tilt) + dy * Math.cos(tilt)]; };
        const f = (p) => `${fb1(p[0])},${fb1(p[1])}`, topY = (u) => by - hb2 - hb * 4 * u * (1 - u) - (lieH ? 0 : 6 * hs), botY = (u) => by - hb2 * 0.0 - 10 * hs * sz * bul * 4 * u * (1 - u) * (1 - lieH);
        const crump = lieH > 0.3 ? (u) => (Math.sin(u * 23 + 1) * 3.2 + Math.sin(u * 9 + 2) * 3.6 - 5 * Math.sin(Math.PI * u)) * hs * lieH : () => 0; // a crumpled heap of cloth once it is down
        if (w > 2) {
          let d = `M${f(R2(x0, botY(0)))}`; for (let i = 1; i <= 24; i++) { const u = i / 24; d += ` L${f(R2(lerp(x0, x1, u), topY(u) + crump(u)))}`; } for (let i = 24; i >= 0; i--) { const u = i / 24; d += ` L${f(R2(lerp(x0, x1, u), botY(u) + crump(u) * 0.6))}`; } d += " Z";
          E.can.setAttribute("d", d); E.can.setAttribute("stroke-width", fb2(Math.max(1.2, 0.9 * hs))); E.can.setAttribute("opacity", alpha);
          let cd = "", sd = ""; for (let i = 1; i < n; i++) { const u = i / n; cd += `M${f(R2(lerp(x0, x1, u), topY(u) + crump(u) + 2))} L${f(R2(lerp(x0, x1, u), botY(u) - 1))} `; } E.cells.setAttribute("d", cd); E.cells.setAttribute("stroke-width", fb2(Math.max(0.8, 0.5 * hs))); E.cells.setAttribute("opacity", alpha * (1 - lieH * 0.5));
          for (let i = 0; i < n; i += 2) { const ua = i / n, ub = (i + 1) / n; sd += `M${f(R2(lerp(x0, x1, ua), botY(ua)))} L${f(R2(lerp(x0, x1, ua), lerp(topY(ua), botY(ua), 0.55)))} L${f(R2(lerp(x0, x1, ub), lerp(topY(ub), botY(ub), 0.55)))} L${f(R2(lerp(x0, x1, ub), botY(ub)))} Z `; } E.shade.setAttribute("d", sd); E.shade.setAttribute("opacity", alpha * 0.55 * (1 - lieH));
          // lines: from the bottom edge to the shoulders (slack curves once it is down), steering lines from the tail corners to the hands
          let ld = ""; const slack = lieH * 26 * hs; for (let i = 0; i <= n; i++) { const u = i / n, p = R2(lerp(x0, x1, u), botY(u)); ld += `M${f(p)} Q${f([(p[0] + sh[0]) / 2, (p[1] + sh[1]) / 2 + slack])} ${f(sh)} `; }
          E.lines.setAttribute("d", ld); E.lines.setAttribute("stroke-width", fb2(Math.max(0.7, 0.32 * hs))); E.lines.setAttribute("opacity", alpha * (o.gather && t > o.gather[1] ? 0 : 0.8));
          const tg = lieH > 0.5 ? "" : `M${f(R2(x0 + w * 0.04, botY(0.04)))} L${f(hd[0])} M${f(R2(x1 - w * 0.04, botY(0.96)))} L${f(hd[1])}`; E.tog.setAttribute("d", tg); E.tog.setAttribute("stroke-width", fb2(Math.max(0.7, 0.3 * hs))); E.tog.setAttribute("opacity", alpha * 0.8);
        } else ["can", "cells", "shade", "lines", "tog"].forEach((k) => E[k].setAttribute("opacity", 0));
        if (sleeve > 0 && sleeve <= 1) { const top = [lerp(sh[0], cx, sleeve), lerp(sh[1], base - 20 * hs, sleeve)], q = 6 * hs; E.sleeve.setAttribute("d", `M${f([sh[0] - q * 0.5, sh[1]])} Q${f([top[0] - q, (sh[1] + top[1]) / 2])} ${f([top[0], top[1]])} Q${f([top[0] + q, (sh[1] + top[1]) / 2])} ${f([sh[0] + q * 0.5, sh[1]])} Z`); E.sleeve.setAttribute("stroke-width", fb2(0.7 * hs)); E.sleeve.setAttribute("opacity", 1); } else E.sleeve.setAttribute("opacity", 0);
        // the pack bursting at 0 and the crack of the canopy filling (~0.3 s): small pale puffs
        E.puff.forEach((p, i) => { const tt = i < 2 ? 0 : 0.3, q = (tau - tt) / 0.5, at = i < 2 ? sh : [cx, base - 18 * hs * sz]; if (q < 0 || q > 1 || (o.collapse != null && t >= o.collapse)) { p.setAttribute("opacity", 0); return; } const sd = (i % 2 ? 1 : -1); p.setAttribute("cx", fb1(at[0] + sd * (6 + 30 * q) * hs * (i < 2 ? 0.4 : 1))); p.setAttribute("cy", fb1(at[1] - 4 * hs * q)); p.setAttribute("rx", fb1((5 + 16 * q) * hs * (i < 2 ? 0.5 : 1))); p.setAttribute("ry", fb1((3 + 7 * q) * hs * (i < 2 ? 0.5 : 1))); p.setAttribute("opacity", fb3(0.55 * (1 - q))); });
        if (ripple != null && ripple < 1) { E.ring.setAttribute("cx", fb1(cx)); E.ring.setAttribute("cy", fb1(base + 4 * hs)); E.ring.setAttribute("rx", fb1(w * (0.4 + 0.5 * ripple))); E.ring.setAttribute("ry", fb1(6 * hs * (1 + ripple))); E.ring.setAttribute("stroke-width", fb2(1.5 * hs)); E.ring.setAttribute("opacity", fb3(0.6 * (1 - ripple))); } else E.ring.setAttribute("opacity", 0);
      },
    };
    // VEH bizjet — a small private business jet (≈ 17 m), nose to the right: slim fuselage, swept low wing, two engines on the rear
    // fuselage, T-tail; a row of small oval windows; the rear cabin door (`door: [[t, 1]]` = the dark open doorway, + `doorLight: true`
    // a warm cabin glow spilling out); nav lights (a steady red / green tip light, white strobes double-flashing, a red beacon) blink
    // whenever `nav` is not false. In flight: `gear: false`. Riders: seat `door` (standing in the doorway), `cabin`.
    if (!VEH.bizjet) VEH.bizjet = {
      L: 1000, color: "#eceeed", wheels: [[372, 16], [-70, 20], [-30, 20]], seats: { door: [-96, -112], cabin: [140, -110] },
      body: "M505,-148 C503,-176 482,-196 440,-204 L-260,-210 C-350,-210 -430,-204 -500,-188 L-506,-176 C-450,-150 -360,-118 -260,-104 L360,-96 C440,-98 500,-118 505,-148 Z",
      glass: "M446,-196 L486,-178 L474,-170 L432,-182 Z",
      glassFill: "#2e3a46", glassAlpha: 0.95,
      extra: [["M-300,-208 L-420,-372 L-490,-372 L-462,-196 Z", "tail"], ["M-404,-366 L-520,-344 L-536,-332 L-430,-354 Z", "tail"],
        ["M150,-104 L-60,-58 L-150,-58 L10,-112 Z", "#d9dcdc"],
        ["M-170,-226 L-340,-226 C-372,-226 -384,-212 -384,-196 C-384,-180 -372,-168 -340,-168 L-170,-168 C-150,-170 -140,-184 -140,-198 C-140,-212 -150,-224 -170,-226 Z", "#d4d8da"],
        ["M-146,-222 C-136,-212 -136,-182 -146,-172 C-152,-184 -152,-210 -146,-222 Z", "#2b2f33"], ["M-250,-168 L-270,-206 L-240,-206 L-222,-168 Z", "#c3c7c9"]],
      windowsDark: (() => { let d = ""; for (let x = -20; x <= 300; x += 54) d += `M${x},-184 C${x},-192 ${x + 18},-192 ${x + 18},-184 L${x + 18},-170 C${x + 18},-162 ${x},-162 ${x},-170 Z `; return d; })(),
      detail: "M-126,-198 L-66,-198 L-66,-112 L-126,-112 Z M380,-200 L380,-100", doorRect: [-126, -198, -66, -112],
      legs: "M372,-96 L372,-16 M-50,-104 L-50,-20", light: [500, -140], exhaust: [-388, -196], pivot: [-50, 0], vib: 0.2,
      make: (V, o) => {
        V.b1 = { glow: el("path", { d: "M-126,-198 L-66,-198 L-30,-90 L-170,-90 Z", fill: "#ffd98a", opacity: 0 }, V.body),
          tip: el("circle", { cx: -132, cy: -60, r: 6, fill: "#ff4a3a", stroke: INK, "stroke-width": 1.4 }, V.body), tipH: el("circle", { cx: -132, cy: -60, r: 26, fill: "#ff4a3a", opacity: 0.35 }, V.body),
          strobes: [[-136, -62], [-500, -186]].map(([x, y]) => el("circle", { cx: x, cy: y, r: 13, fill: "#ffffff", opacity: 0 }, V.body)), strobeH: [[-136, -62], [-500, -186]].map(([x, y]) => el("circle", { cx: x, cy: y, r: 34, fill: "#eef6ff", opacity: 0 }, V.body)), beacon: el("circle", { cx: -40, cy: -212, r: 16, fill: "#ff3b2f", opacity: 0 }, V.body) };
      },
      draw: (V, o, t) => {
        const B = V.b1; if (!B) return; const nav = o.nav !== false;
        B.glow.setAttribute("opacity", o.doorLight && clamp(keyAt(o.door, t, 0), 0, 1) > 0.5 ? 0.35 : 0);
        B.tip.setAttribute("opacity", nav ? 1 : 0.5); B.tipH.setAttribute("opacity", nav ? 0.35 : 0);
        const ph = (t * 0.9) % 1, st = nav && (ph < 0.05 || (ph > 0.11 && ph < 0.16)); B.strobes.forEach((e) => e.setAttribute("opacity", st ? 1 : 0)); B.strobeH.forEach((e) => e.setAttribute("opacity", st ? 0.35 : 0));
        B.beacon.setAttribute("opacity", nav && ((t * 1.1 + 0.4) % 1) < 0.15 ? 0.5 : 0);
      },
    };

    // ================================================================ mount: steps → poses / moves / objects; blades → bodies
    function addObjB1(S, o) {
      const inActors = o.layer === "actors", isFront = o.type === "glass_burst" || o.front === true;
      const g = el("g", {}, isFront ? S.front : inActors ? null : S.back || S.front); o._stage = S;
      const ob = { o, g, E: OBJ[o.type].make(g, o, `${S.shot.id}b1_${S.objs.length}`), sortable: inActors }; S.objs.push(ob); return ob;
    }
    function b1Mount(S) {
      const prevCur = CUR; CUR = S;
      try {
        S._b1obj = [];
        // steps that expand into other steps / objects
        for (const A of S.list) {
          if (!(A.do || []).some((s) => s.ride_line || s.cross_ladder || s.fall_through || s.step_over || s.slip_off)) continue;
          const extra = [];
          for (const s of A.do) {
            if (s.ride_line) extra.push(...rideLine(S, A, s));
            if (s.cross_ladder) extra.push(...crossLadder(S, A, s));
            if (s.fall_through) extra.push(...fallThrough(S, A, s));
            if (s.step_over) extra.push(...stepOver(S, A, s));
            if (s.slip_off) extra.push(...slipOff(S, A, s));
          }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
        for (const o of S._b1obj) addObjB1(S, o);
        const newBalls = S._b1obj.filter((o) => o.type === "ball");
        S._b1obj = null;
        // the new balls (slip_off) get their flight + clang hooks as the E031 throws do
        if (newBalls.length && H2_E031B) { for (const o of newBalls) { HIDb(o, "_bp", null); const Q = H2_E031B.ballPath(o, S); o.flight = Q.F; HIDb(o, "_bp", null); HIDb(o, "_ap", null); if (o.end === "clang" && o.turn !== false) { const P1 = Q.P1; S.crowds.forEach((c) => { const C = c.C; if (C.kind && C.kind !== "zombie") return; C.look = [...(C.look || []), { at: Q.T1 + 0.06, to: [P1[0], P1[1]], dur: 0.3, spread: 0.45 }].sort((a, b) => (a.at || 0) - (b.at || 0)); C.jerk = [...(C.jerk || []), Q.T1 + 0.02]; }); } } }
        // (1a) placed blades: actor `blades`, crowd `blades`
        for (const A of S.list) if (Array.isArray(A.blades) && A.F) for (const b of A.blades) bladesOn(A.F).push({ type: b.type || "shuriken", args: b, part: b.part || "head", angle: b.angle, world: !!b.world, depth: b.depth, scale: b.scale });
        S.crowds.forEach((c, ci) => {
          const C = c.C; if (!C.blades) return; const B = C.blades, R = rng(hash("b1bl" + (B.seed ?? ci) + (S.seed ?? S.shot.id))), n = B.n ?? Math.round(c.m.length * (B.frac ?? 1));
          const idx = c.m.map((m, i) => [i, R()]).sort((a, b) => a[1] - b[1]).slice(0, n).map((x) => x[0]);
          for (const i of idx) bladesOn(c.m[i].F).push({ type: B.type || "shuriken", args: B, part: B.part || "head", angle: (B.angle ?? 180) + (R() - 0.5) * (B.spread ?? 30), world: !!B.world, depth: B.depth, scale: B.scale });
        });
        // (1b) thrown blades: stuck in the body they hit (`stick: false` = the old pop-off), `end: "stick"` / `"skid"`
        for (const ob of S.objs) {
          const o = ob.o; if ((o.type !== "ball" && o.type !== "baseball") || o.t == null || !H2_E031B) continue;
          const blade = BLADES.has(o.prop) || o.stick === true;
          if (o.end === "stick") { HIDb(o, "_b1", "stick"); continue; }
          if (o.end === "skid") {
            HIDb(o, "_b1", "skid"); HIDb(o, "_bp", null); const Q = H2_E031B.ballPath(o, S); HIDb(o, "_bp", null);
            if (Q.B && o.hit !== false) { const a = H2_E031B.pathAt(Q, 0.97), b = H2_E031B.pathAt(Q, 1); (Q.B.do ||= []).push({ t: Q.T1, hit: { kind: "melee", pt: "head", weight: "light", down: false, stop: false, push: 2, dir: sgnb(b[0] - a[0]), ...(typeof o.hit === "object" ? o.hit : {}) } }); Q.B.do.sort((x, y) => x.t - y.t); }
            continue;
          }
          if (!blade || o.stick === false) continue;
          HIDb(o, "_bp", null); const Q = H2_E031B.ballPath(o, S); HIDb(o, "_bp", null); HIDb(o, "_ap", null);
          if (Q.end === "hit" && Q.B && Q.B.F && Q.B.spec.kind !== "animal") { HIDb(o, "_b1", "body"); bladesOn(Q.B.F).push({ obj: o, S, B: Q.B, type: o.prop || "kunai", args: o.propArgs || {}, part: Q.part === "temple" || Q.part === "face" || Q.part === "jaw" ? "head" : Q.part, from: Q.T1, depth: o.depth }); }
        }
        // (1c) melee: strike `leave: true` — the blade stays in at the contact (the hand empties)
        for (const A of S.list) {
          const extra = [];
          for (const s of A.do || []) {
            const K = s.strike; if (!K || !K.leave) continue;
            const B = S.actors[K.target]; if (!B || !B.F) continue;
            const p1 = propAtB(A, s.t - 0.01, "prop"), p2 = propAtB(A, s.t - 0.01, "prop2"), hand = K.hand ?? (p1 && BLADES.has(p1.type) ? 1 : p2 && BLADES.has(p2.type) ? 0 : 1), key = hand === 0 ? "prop2" : "prop", held = hand === 0 ? p2 : p1;
            if (!held) continue;
            extra.push({ t: s.t + 0.03, [key]: null });
            bladesOn(B.F).push({ melee: { A, hand }, S, B, type: held.type, args: held, part: typeof K.leave === "string" ? K.leave : K.pt === "temple" || K.pt === "face" || !K.pt ? "head" : K.pt, from: s.t });
          }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
        // (1d) step pull: { t, pull: "<key>" | { from: "<key>", hand? (1) } } — the last blade stuck in that body comes out into the hand
        for (const A of S.list) {
          const extra = [];
          for (const s of A.do || []) {
            if (!s.pull || (typeof s.pull !== "string" && !s.pull.from)) continue;
            const key = typeof s.pull === "string" ? s.pull : s.pull.from, hand = (typeof s.pull === "object" && s.pull.hand) ?? 1, B = S.actors[key]; if (!B || !B.F) continue;
            const list = bladesOn(B.F).filter((e) => (e.from ?? -1e9) <= s.t && e.until == null); const e = list[list.length - 1]; if (!e) continue;
            e.until = s.t + 0.14;
            const a = { ...(e.args || {}) }; delete a.part; delete a.angle; delete a.world; delete a.depth; delete a.n; delete a.frac; delete a.spread; delete a.seed;
            if (!(A.do || []).some((q) => q._b1pull && Math.abs(q.t - (s.t + 0.14)) < 1e-6)) extra.push({ t: s.t + 0.14, [hand === 0 ? "prop2" : "prop"]: { ...a, type: e.type } }); // b1Pre already put it in the hand
          }
          if (extra.length) A.do = [...A.do, ...extra].sort((a, b) => a.t - b.t);
        }
      } finally { CUR = prevCur; }
    }
    // pre-pass (before the E031 throws and the CQB draws read the steps):
    //  · step `draw_kunai: true | { hand?: 0 | 1 | "both" ("both"), to?, dur?, prop? }` and a `draw_knives` by a figure wearing
    //    `kunai_belt` (no knife_sheaths) = the CQB knife draw with kunai (the hand behind to the small of the back; the belt shows one
    //    handle fewer for each held kunai)
    //  · step `pull`: the blade is in the hand from t + 0.14 (so a later `throw` throws IT): its type / look = `pull.prop`, else the last
    //    blade thrown at / left in that target, else that target's placed `blades`, else a kunai
    function b1Pre(S) {
      for (const A of S.list) {
        if (!(A.do || []).some((s) => s.draw_kunai || s.draw_knives || (s.pull && (typeof s.pull === "string" || s.pull.from)))) continue;
        const body = (A.spec && A.spec.body) || [], belt = body.find((b) => b.type === "kunai_belt"), sheaths = body.some((b) => b.type === "knife_sheaths");
        const extra = [];
        // the draw is written out here (the E031 throw step reads the hand before the CQB kit would expand a draw_knives): the same keys
        // as the CQB draw — knife_draw_both (hands behind to the small of the back), the kunai in the hand(s) at 0.2, into `to` at 0.24
        A.do = A.do.map((s) => {
          if (!(s.draw_kunai || (s.draw_knives && belt && !sheaths))) return s;
          const D0 = s.draw_kunai || s.draw_knives, D = D0 === true ? {} : D0, k = (D.dur ?? 0.45) / 0.45, hd = D.hand ?? "both", t = s.t, kn = { type: "kunai", ...(D.prop || {}) };
          if (hd === "both") extra.push({ t, pose: "knife_draw_both", blend: 0.16 * k }, { t: t + 0.2 * k, prop: kn, prop2: kn }, { t: t + 0.24 * k, pose: D.to || "twin_guard", blend: 0.2 * k });
          else extra.push({ t, ["arm" + hd]: { pose: "knife_draw_both", blend: 0.16 * k } }, { t: t + 0.2 * k, [hd ? "prop" : "prop2"]: kn }, { t: t + 0.24 * k, ["arm" + hd]: D.to ? { pose: D.to, blend: 0.2 * k } : null, armBlend: 0.2 * k });
          const n = { ...s }; delete n.draw_kunai; delete n.draw_knives; return n;
        });
        for (const s of A.do) {
          if (!s.pull || (typeof s.pull !== "string" && !s.pull.from)) continue;
          const key = typeof s.pull === "string" ? s.pull : s.pull.from, hand = (typeof s.pull === "object" && s.pull.hand) ?? 1;
          let blade = typeof s.pull === "object" && s.pull.prop ? propOb(s.pull.prop) : null;
          if (!blade) for (const B of S.list) for (const q of B.do || []) {
            if (q.t > s.t) break;
            const to = q.throw && q.throw.to; if (to && !Array.isArray(to) && to.actor === key) { const p = q.throw.prop ? propOb(q.throw.prop) : propAtB(B, q.t - 0.01, q.throw.hand === 0 ? "prop2" : "prop") || propAtB(B, q.t - 0.01, "prop2"); if (p && BLADES.has(p.type)) blade = p; }
            if (q.strike && q.strike.leave && q.strike.target === key) { const p = propAtB(B, q.t - 0.01, q.strike.hand === 0 ? "prop2" : "prop"); if (p && BLADES.has(p.type)) blade = p; }
          }
          if (!blade) { const T = S.actors[key], bl = T && Array.isArray(T.blades) ? T.blades[T.blades.length - 1] : null; blade = bl ? { type: bl.type || "shuriken", ...(bl.points ? { points: bl.points } : {}) } : { type: "kunai" }; }
          const a = { ...blade }; delete a.hand;
          extra.push({ t: s.t + 0.14, [hand === 0 ? "prop2" : "prop"]: a, _b1pull: true });
        }
        if (extra.length) A.do = [...A.do, ...extra].sort((x, y) => x.t - y.t);
      }
    }
    HOOKS.onMount("e034_b1", { pre: b1Pre, post: b1Mount });
  }
  // ---- H2-E034 engine pass B1 END
  // ---- H2-E034 engine pass C (reviewers' items, 2026-11-12) — guides: set-pieces.md "H2-E034 engine pass C". Opt-in except (2) / (4):
  // (1) memory flash `objects` (code objects drawn in the flash, under its memory look, following its camera); (2) a prop given again in
  // a later step keeps the earlier one's LOOK options (wrap, suppressor, scope, color, points, size, short) unless it names them; (3) glow
  // `over: true` / `layer: "front"` (drawn over the figures, `blend` "screen" by default: it lights faces); (4) see the guide: a door inside
  // an occluder needs a `z` above that occluder (data, not engine — a lower measured z keeps doors behind passers-by elsewhere).
  {
    const LOOK = ["wrap", "suppressor", "scope", "color", "points", "size", "short"];
    const asObj = (p) => (p ? (typeof p === "string" ? { type: p } : p) : null);
    function cPre(S) {
      for (const A of S.list) {
        if (!(A.do || []).some((s) => s.prop !== undefined || s.prop2 !== undefined)) continue;
        const cur = { prop: asObj(A.prop), prop2: asObj(A.prop2) };
        A.do = A.do.map((s) => {
          let n = s;
          for (const k of ["prop", "prop2"]) {
            if (s[k] === undefined) continue;
            const p = asObj(s[k]), c = cur[k];
            if (p && c && p.type === c.type) { const keep = {}; for (const L of LOOK) if (c[L] !== undefined && p[L] === undefined) keep[L] = c[L]; if (Object.keys(keep).length) { if (n === s) n = { ...s }; n[k] = { ...keep, ...p }; } }
            cur[k] = asObj(n[k]);
          }
          return n;
        });
      }
    }
    // (1) flash objects: one proxy object per flash draws its own objects in the flash's svg (made like the flash figures' svg)
    OBJ.c_flash_objs = {
      make: () => ({}),
      draw: (E, o, t, on, S) => {
        const fe = o._fe, f = fe.f, a = f.at || 0, d0 = f.dur ?? 1, d = a + d0 > S.shotDur - 0.5 ? S.shotDur - a + 1 : d0, vis = on && t >= a && t < a + d;
        if (!fe.figs || !fe.figs.length) { const C = f.cam || {}, A0 = C.from || [960, 540, 1], B0 = C.to || A0, u = smooth(clamp((t - a) / d, 0, 1)), z = Math.max(1, lerp(A0[2] || 1, B0[2] || 1, u)), x = clamp(lerp(A0[0], B0[0], u), 960 / z, 1920 - 960 / z), y = clamp(lerp(A0[1], B0[1], u), 540 / z, 1080 - 540 / z); fe.sv.style.transform = `translate(${(960 - x * z).toFixed(1)}px, ${(540 - y * z).toFixed(1)}px) scale(${z.toFixed(4)})`; }
        const p0 = S.plate; S.plate = f.plate; // scale / ground lookups read the FLASH plate
        try { for (const sub of o._subs) OBJ[sub.o.type].draw(sub.E, sub.o, t, vis, S); } finally { S.plate = p0; }
      },
    };
    function flashObjs(S) {
      (S.flashEls || []).forEach((fe, k) => {
        const FO = fe.f.objects; if (!FO || !FO.length || !fe.img || !fe.el) return;
        try {
          if (!fe.sv) { const sv = el("svg", { viewBox: "0 0 1920 1080", preserveAspectRatio: "none", width: 1935, height: 1080 }); sv.setAttribute("style", "position:absolute;left:-7.5px;top:0;width:1935px;height:1080px;transform-origin:0 0;overflow:visible"); fe.el.insertBefore(sv, fe.img.nextSibling); fe.sv = sv; }
          const p0 = S.plate; S.plate = fe.f.plate;
          const subs = FO.filter((o0) => OBJ[o0.type]).map((o0, j) => { const o = { ...o0, front: false }; Object.defineProperty(o, "_stage", { value: S, writable: true, configurable: true, enumerable: false }); const g = el("g", {}, fe.sv); return { o, E: OBJ[o.type].make(g, o, `${S.shot.id}fl${k}o${j}`) }; });
          S.plate = p0;
          const po = { type: "c_flash_objs" }; Object.defineProperty(po, "_fe", { value: fe, enumerable: false }); Object.defineProperty(po, "_subs", { value: subs, enumerable: false });
          S.objs.push({ o: po, g: el("g", {}, fe.sv), E: {}, sortable: false });
        } catch (e) { /* no flash DOM (validator) */ }
      });
    }
    function cPost(S) {
      flashObjs(S);
      // (5) `soft_lie: true` on a crowd / an actor: its lying bodies' tops are drawn body-shaped (rig pass C), not the box laid flat
      S.crowds.forEach((c) => { if (c.C.soft_lie) c.m.forEach((m) => { if (m.F) m.F.softLie = true; }); });
      for (const A of S.list) if (A.soft_lie && A.F) A.F.softLie = true;
      // (3) glow over the figures: into the front layer, blended so it lights what is under it
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "glow" || !(o.over || o.layer === "front") || !S.front || !ob.g) continue;
        if (ob.g.parentNode !== S.front) S.front.appendChild(ob.g);
        if (o.blend !== false) ob.g.setAttribute("style", `mix-blend-mode:${o.blend || "screen"}`);
      }
    }
    // (4) a plate door inside an occluder: never below that occluder (its measured z lost to the occluder's copy of the closed door)
    // (4) no engine change: a measured door `z` below the occluder that holds it is the plate data (guide: set-pieces.md "pass C")
    HOOKS.onMount("e034_c", { pre: cPre, post: cPost });
  }
  // ---- H2-E034 engine pass C END
  // ---- H2-E035 engine pass A (stage, 2026-11-15) — guide/cast-items.md "Cast items (H2-E035 chef)": phone_ui `case: "<colour>" | "clear"`
  // (a case rim round the held-up phone: navy …, clear = a pale translucent rim) and `color` (the phone body, default near-black #15191c;
  // "#f2f2ee" = a white phone). Opt-in: a phone_ui without them is built exactly as before.
  {
    const mk35 = OBJ.phone_ui.make;
    OBJ.phone_ui.make = (g, o, id) => {
      const r = mk35(g, o, id);
      if (o && (o.case || o.color)) {
        const st = [g]; let body = null;
        while (st.length && !body) { const n = st.shift(); if (n.tagName === "rect" && n.getAttribute("fill") === "#15191c") body = n; else st.push(...Array.from(n.children || [])); }
        if (body) {
          const k = (+body.getAttribute("width") || 430) / 430;
          if (o.color) body.setAttribute("fill", o.color);
          if (o.case) { const cl = o.case === "clear"; body.setAttribute("stroke", cl ? "#dfeef4" : o.case); body.setAttribute("stroke-width", (cl ? 14 : 18) * k); if (cl) body.setAttribute("stroke-opacity", 0.7);
            const e = 10.4 * k, rim = el("rect", { x: +body.getAttribute("x") - e, y: +body.getAttribute("y") - e, width: +body.getAttribute("width") + 2 * e, height: +body.getAttribute("height") + 2 * e, rx: +body.getAttribute("rx") + e, fill: INK }, null); body.parentNode.insertBefore(rim, body); } // the ink line just outside the case
        }
      }
      return r;
    };
  }
  // ---- H2-E035 engine pass A END (stage)