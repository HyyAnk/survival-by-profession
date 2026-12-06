  // ================================================================ BLAST / FIRE / SMOKE PASS 2026-11-23 (motion 45) — stage side (rig: src/rig/99e_blast45.js)
  // Guide: pipeline/h2/guide/blasts-smoke.md. Owner 2026-11-23 approved: explosions in one look (the F17 flame: one burning mass, one
  // outline), blasts that throw the living, molotovs, an aftermath that stays, smoke that fills a room — NEVER a distance fade on figures
  // (owner 2026-11-23): smoke is a real layer drawn over / around them.
  // Gate S.m45 (cast.json → motion 45, or a shot's stage.motion 45; set on its own line after m37..m43 in 30_shot_runtime.js) for what changes shots already
  // built: the `explosion` look (+ the door_blast core, every sub-explosion of grenade_roll / throw_grenade / he_burst) — a fireball in the
  // F17 flame style with licking tongues, a white shock ring and a dust ring rolling out along the ground, debris that LANDS and lies, a
  // scorch, a smoke column that lingers; actors near a blast thrown / knocked down / flinching (actor `blast: false` opts out); a camera
  // shake + a short flash on a real explosion (never on blows); figures in room smoke cover the mouth / crouch. Opt-in at any level (new
  // names): steps `light_molotov`, `throw_molotov`, `throw_smoke`, objects `molotov`, `scorch`, `room_smoke`, `smoke_grenade`, `stage.aftermath`,
  // `look45: true` on an explosion. H2Stage.B45 (bangs / ignitions / fires / coughs / scars) for pipeline/h2/foley.mjs + carry.mjs.
  {
    const H45 = window.H2 || {};
    const RAG45 = (H45.BLAST45 && H45.BLAST45.RAG) || [0.2, -13.2];
    const q1 = (v) => (Math.round(v * 10) / 10).toString(), q2 = (v) => (Math.round(v * 100) / 100).toString(), q3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const fr45 = (v) => v - Math.floor(v);
    const rf45 = (k) => (hash(String(k)) % 100000) / 100000;
    const M45cast = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 45); };
    const m45Of = (o) => (o && o.look45 != null ? !!o.look45 : o && o._stage ? !!o._stage.m45 : M45cast());
    const hid45 = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const sid45 = (S) => String((S && S.shot && S.shot.id) || "x").replace(/[^a-zA-Z0-9_-]/g, "");
    const op45 = (e, v) => e.setAttribute("opacity", v <= 0.004 ? 0 : q3(Math.min(1, v)));
    const setD45 = (e, d) => { const v = d || "M0,0"; if (e.getAttribute("d") !== v) e.setAttribute("d", v); };
    const hsAt45 = (S, x, y, A) => (A && A.s ? A.s : scaleAt(S.plate, y, x)) * ((A && A.scale) || 1) * ((A && A.spec && A.spec.height) || 1);
    const put45 = (A, ...q) => { A.do = [...(A.do || []), ...q].sort((a, b) => a.t - b.t); };
    const addObj45 = (S, o, layer, sortable) => { o._stage = S; const g = el("g", {}, layer === "front" ? S.front : layer === "back" ? S.back : null); const ob = { o, g, E: OBJ[o.type].make(g, o, `${sid45(S)}b44_${S.objs.length}`), sortable: !!sortable }; S.objs.push(ob); return ob; };

    // ---------------------------------------------------------------- 1. shapes
    // a billowing cartoon cloud: n round lobes between valley points — ONE closed outline (a fireball, a smoke puff, a dust puff); `flat` = a
    // ground y the outline is squashed onto (it never digs below the floor)
    function cloudD(cx, cy, rx, ry, t, s, n, flat) {
      const V = [];
      for (let k = 0; k < n; k++) V.push([((k + 0.35 * (fr45(s * 7.31 + k * 0.618) - 0.5)) / n) * 2 * Math.PI, 0.8 + 0.07 * Math.sin(t * 2.1 + s * 11 + k * 1.7)]);
      const P = (a, r) => { const x = cx + Math.cos(a) * rx * r; let y = cy + Math.sin(a) * ry * r; if (flat != null && y > flat) y = flat + (y - flat) * 0.18; return `${q1(x)},${q1(y)}`; };
      let d = `M${P(V[0][0], V[0][1])}`;
      for (let k = 0; k < n; k++) {
        const A = V[k], B = V[(k + 1) % n], a0 = A[0], a1 = B[0] + (k + 1 === n ? 2 * Math.PI : 0), bul = 1.22 + 0.1 * Math.sin(t * 2.7 + k * 2.3 + s * 5);
        d += ` C${P(lerp(a0, a1, 0.15), bul)} ${P(lerp(a0, a1, 0.85), bul)} ${P(a1, B[1])}`;
      }
      return d + " Z";
    }
    const chunkD = (w) => `M${q1(-w)},${q1(-w * 0.5)} L${q1(w * 0.8)},${q1(-w * 0.7)} L${q1(w)},${q1(w * 0.4)} L${q1(-w * 0.6)},${q1(w * 0.6)} Z`;
    // a thin rising wisp (smoulder): an S-curve from the ground point up h px, swaying
    const wispD = (x, y, h, t, s) => { const sw = Math.sin(t * 1.3 + s * 9) * h * 0.12, sw2 = Math.sin(t * 0.9 + s * 5) * h * 0.18; return `M${q1(x)},${q1(y)} C${q1(x + sw)},${q1(y - h * 0.3)} ${q1(x - sw2)},${q1(y - h * 0.6)} ${q1(x + sw2 * 0.6)},${q1(y - h)}`; };

    // ---------------------------------------------------------------- 2. the scorch (+ debris lying, smoulder wisps, embers, a lingering column)
    // OBJ scorch { x, y (its middle on the ground), w? (px, 160), h? (w × 0.28), alpha? (0.78), color? ("#15120f"), soft? (px blur, 6),
    //   debris?: n (chunks lying round it, 0), smoulder?: true | n (thin grey wisps, 3) | false, embers?: true | false (glowing specks, true),
    //   column?: true | { h? (px, 5 × w), alpha? (0.45) } (a thin smoke column still rising), age? (s since the blast at this shot's start: the
    //   wisps, embers and the column thin out over ≈ 60 s; 0), at?, grow? (s: the char spreads in, 0), seed? } — on the ground behind the
    //   figures. The aftermath of a blast / a fire that STAYS in the later shots of the same place (stage.aftermath, carry.mjs).
    function scorchMake(g, o, id) {
      const r = rng(hash("sc45" + (o.seed ?? 0) + id)), sid = String(id).replace(/[^a-zA-Z0-9_-]/g, ""), E = { G: el("g", { opacity: 0 }, g) }, defs = el("defs", {}, E.G);
      const f = el("filter", { id: sid + "sb", x: "-40%", y: "-80%", width: "180%", height: "260%" }, defs); el("feGaussianBlur", { stdDeviation: o.soft ?? 6 }, f);
      const w = o.w ?? 160, h = o.h ?? w * 0.28;
      const rag = (k, sc) => { let d = ""; for (let i = 0; i <= 18; i++) { const a = (i / 18) * 2 * Math.PI, j = sc * (0.72 + 0.42 * fr45(Math.sin((i % 18) * 12.9898 + k) * 43758.5453)); d += `${i ? "L" : "M"}${q1(o.x + Math.cos(a) * (w / 2) * j)},${q1(o.y + Math.sin(a) * (h / 2) * j)} `; } return d + "Z"; };
      E.char = el("path", { d: rag(r() * 9, 1), fill: o.color || "#15120f", filter: `url(#${sid}sb)` }, E.G);
      E.core = el("path", { d: rag(r() * 9 + 3, 0.55), fill: "#070605", filter: `url(#${sid}sb)` }, E.G);
      E.ash = el("path", { d: rag(r() * 9 + 6, 0.38), fill: "#4a4540", opacity: 0.45, filter: `url(#${sid}sb)` }, E.G);
      E.deb = Array.from({ length: o.debris ?? 0 }, () => { const a = r() * 2 * Math.PI, d = 0.25 + 0.7 * r(), cw = (3 + r() * 6) * (w / 160); return el("path", { d: chunkD(cw), transform: `translate(${q1(o.x + Math.cos(a) * d * w * 0.62)},${q1(o.y + Math.sin(a) * d * h * 0.62)}) rotate(${q1(r() * 360)}) scale(1,0.55)`, fill: r() < 0.5 ? "#3a3532" : "#5b5550", stroke: "#141414", "stroke-width": 1.4 }, E.G); });
      const nW = o.smoulder === false ? 0 : typeof o.smoulder === "number" ? o.smoulder : 3;
      E.wisp = Array.from({ length: nW }, (_, i) => ({ e: el("path", { fill: "none", stroke: "#8b8682", "stroke-linecap": "round", opacity: 0 }, E.G), dx: (r() - 0.5) * w * 0.6, dy: (r() - 0.5) * h * 0.4, s: r(), i }));
      E.emb = o.embers === false ? [] : Array.from({ length: 6 }, () => ({ e: el("circle", { r: Math.max(1.2, w / 110), fill: "#ff8a2a", opacity: 0 }, E.G), dx: (r() - 0.5) * w * 0.55, dy: (r() - 0.5) * h * 0.5, s: r() }));
      const col = o.column ? (o.column === true ? {} : o.column) : null;
      E.col = col ? Array.from({ length: 7 }, (_, i) => ({ e: el("path", { fill: "#6d6964", stroke: "#3b3734", "stroke-width": 1.2, "stroke-opacity": 0.5, opacity: 0 }, E.G), s: r(), i })) : [];
      E.colC = col; E.w = w; E.h = h;
      return E;
    }
    function scorchDraw(E, o, t, on, k0) {
      const a = t - (o.at ?? 0), grow = o.grow ? smooth(clamp(a / o.grow, 0, 1)) : 1, k = (k0 ?? 1) * grow;
      if (!on || a < 0 || k <= 0.004) { E.G.setAttribute("opacity", 0); return; }
      E.G.setAttribute("opacity", q3(k * (o.alpha ?? 0.78)));
      const age = (o.age ?? 0) + Math.max(0, a), life = clamp(1 - age / 60, 0, 1), w = E.w, h = E.h;
      E.wisp.forEach((W) => { const per = 2.6 + W.s, u = fr45((t + W.s * per) / per), hh = w * (0.35 + 0.35 * W.s) * (0.5 + 0.8 * u); setD45(W.e, wispD(o.x + W.dx, o.y + W.dy, hh, t, W.s + Math.floor((t + W.s * per) / per) * 0.37)); W.e.setAttribute("stroke-width", q2(Math.max(1.2, w / 80) * (1 - 0.5 * u))); op45(W.e, life * 0.75 * (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85) / Math.max(0.3, o.alpha ?? 0.78)); });
      E.emb.forEach((P) => { P.e.setAttribute("cx", q1(o.x + P.dx)); P.e.setAttribute("cy", q1(o.y + P.dy)); op45(P.e, life * (0.5 + 0.5 * Math.sin(t * (3 + 4 * P.s) + P.s * 20)) / Math.max(0.3, o.alpha ?? 0.78)); });
      if (E.colC) {
        const H = E.colC.h ?? w * 5, al = (E.colC.alpha ?? 0.45) * Math.max(0.25, life);
        E.col.forEach((P) => { const per = 4.2, u = fr45((t + (P.i / E.col.length) * per) / per), cx = o.x + (P.s - 0.5) * w * 0.2 + (o.wind ?? 22) * u * per, cy = o.y - h * 0.3 - u * H, rr = w * (0.16 + 0.34 * u); setD45(P.e, cloudD(cx, cy, rr, rr * 0.8, t * 0.5, P.s + Math.floor((t + (P.i / E.col.length) * per) / per) * 0.41, 6)); op45(P.e, al * (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88) / Math.max(0.3, o.alpha ?? 0.78)); });
      }
    }
    OBJ.scorch = { make: (g, o, id) => scorchMake(g, o, id || "sc"), draw: (E, o, t, on) => scorchDraw(E, o, t, on) };

    // ---------------------------------------------------------------- 3. the fireball (motion 45 explosion look)
    // one burning MASS with ONE outline (the F17 layers: the outline of the ball and of every tongue under all the fills), tongues licking
    // up off its top, a white core; it grows fast, rises, cools into a smoke ball that becomes a lingering column; a white shock ring and a
    // dust ring rolling out along the ground (its back half behind the figures), debris thrown out that LANDS and lies, sparks, a scorch.
    function fbMake(G, Gb, o, id) {
      const sid = String(id).replace(/[^a-zA-Z0-9_-]/g, ""), defs = el("defs", {}, G), K = F13.kit(defs, sid + "x45"), r = rng(hash("fb45" + sid + (o.seed ?? 0)));
      const E = { G, Gb, K, s0: r() };
      E.smk = el("g", {}, G);
      E.ballS = el("path", { fill: "#5f5a56", stroke: "#2f2b28", "stroke-width": 2, "stroke-linejoin": "round", opacity: 0 }, E.smk);
      E.puffs = Array.from({ length: 12 }, (_, i) => ({ e: el("path", { fill: i % 3 ? "#6b6661" : "#57524e", stroke: "#34302d", "stroke-width": 1.4, "stroke-opacity": 0.6, "stroke-linejoin": "round", opacity: 0 }, E.smk), s: r(), i }));
      E.flash = el("circle", { fill: "#fffbe8", opacity: 0 }, G);
      E.fire = el("g", {}, G); E.L = F17.layers(E.fire, K);
      E.bl = el("path", { fill: "#8a200b", stroke: "#8a200b", "stroke-linejoin": "round", opacity: 0 }, E.L.line);
      E.bo = el("path", { fill: K.outer, opacity: 0 }, E.L.outer);
      E.bm = el("path", { fill: K.mid, opacity: 0 }, E.L.mid);
      E.bc = el("path", { fill: "#fff3b4", opacity: 0 }, E.L.core);
      E.U = Array.from({ length: 6 }, (_, i) => ({ U: F17.unit(E.L, K), s: r(), i }));
      E.ring = el("ellipse", { fill: "none", stroke: "#fff6e0", opacity: 0 }, G);
      E.dust = Array.from({ length: 14 }, (_, j) => { const a = ((j + 0.5 * r()) / 14) * 2 * Math.PI, back = Math.sin(a) < 0 && Gb; return { a, s: r(), e: el("path", { fill: j % 2 ? "#a39888" : "#938978", stroke: "#4c453d", "stroke-width": 1.2, "stroke-opacity": 0.55, "stroke-linejoin": "round", opacity: 0 }, back ? Gb : G) }; });
      E.deb = Array.from({ length: o.debris ?? 12 }, () => { const w = 5 + r() * 10; return { e: el("path", { d: chunkD(w), fill: r() < 0.5 ? "#3a3532" : "#5b5550", stroke: "#141414", "stroke-width": 2, "stroke-linejoin": "round", opacity: 0 }, Gb || G), vx: (r() - 0.5) * 2, vy: 0.55 + r() * 0.75, dz: (r() - 0.5) * 0.7, spin: (r() - 0.5) * 900 }; });
      E.sparks = el("path", { fill: "none", stroke: "#ffd34a", "stroke-linecap": "round", opacity: 0 }, G);
      return E;
    }
    // X = { x, y (the burst centre), gy (the ground), R (fireball radius px), at, smoke (s the smoke ball lasts), linger (0..1: the column left
    //   for the rest of the shot), wind (px/s), ring (bool), debris (bool: lying) }
    function fbDraw(E, t, on, X) {
      const a = t - X.at, R = X.R, x = X.x, y = X.y, gy = X.gy;
      const hideAll = () => { [E.ballS, E.flash, E.bl, E.bo, E.bm, E.bc, E.ring, E.sparks].forEach((e) => op45(e, 0)); E.puffs.forEach((P) => op45(P.e, 0)); E.U.forEach((u) => F17.hideU(u.U)); E.dust.forEach((D) => op45(D.e, 0)); E.deb.forEach((D) => op45(D.e, 0)); };
      if (!on || a < 0) return hideAll();
      // the flash
      E.flash.setAttribute("cx", q1(x)); E.flash.setAttribute("cy", q1(y)); E.flash.setAttribute("r", q1(R * (0.8 + 3 * a))); op45(E.flash, a < 0.12 ? 1 - a / 0.12 : 0);
      // the fireball: one mass, one outline, tongues licking up off its top
      const grow = 1 - Math.exp(-a * 11), cool = smooth(clamp((a - 0.35) / 0.85, 0, 1)), riseOf = (b) => R * 1.3 * (1 - Math.exp(-b / 2.4)), cy = y - riseOf(a);
      const rb = R * (0.32 + 0.78 * grow) * (1 + 0.1 * Math.min(a, 2)), fop = a < 1.4 ? 1 - cool : 0, s = E.s0;
      if (fop > 0.01) {
        const dO = cloudD(x, cy, rb, rb * 0.92, t, s, 9, gy);
        setD45(E.bl, dO); E.bl.setAttribute("stroke-width", q2(Math.max(2.2, R * 0.035))); op45(E.bl, fop);
        setD45(E.bo, dO); op45(E.bo, fop);
        setD45(E.bm, cloudD(x + rb * 0.04, cy + rb * 0.12, rb * 0.7, rb * 0.6, t * 1.2 + 0.7, s + 0.31, 7, gy)); op45(E.bm, fop * 0.95);
        setD45(E.bc, cloudD(x, cy + rb * 0.18, rb * 0.38, rb * 0.3, t * 1.4 + 1.3, s + 0.57, 6)); op45(E.bc, fop * 0.9 * (1 - 0.6 * cool));
        E.U.forEach((u) => { const th = -Math.PI / 2 + (u.i - 2.5) * 0.42, bx = x + Math.cos(th) * rb * 0.74, by = cy + Math.sin(th) * rb * 0.74, hh = rb * (0.5 + 0.28 * u.s) * (1 - 0.55 * cool); F17.drawU(u.U, bx, by, hh * 0.3, hh, t, u.s, Math.cos(th) * 0.9, fop); });
      } else { [E.bl, E.bo, E.bm, E.bc].forEach((e) => op45(e, 0)); E.U.forEach((u) => F17.hideU(u.U)); }
      // the cooled ball → smoke, then the column (from the ball while it rises, from the ground after)
      const sl = X.smoke ?? 6, sop = smooth(clamp((a - 0.3) / 0.6, 0, 1)) * (1 - smooth(clamp((a - 1.2) / sl, 0, 1)));
      const rs = rb * (1 + 0.2 * cool) * (1 + 0.04 * Math.min(a, 6));
      setD45(E.ballS, cloudD(x + (X.wind ?? 20) * Math.max(0, a - 0.6) * 0.6, cy - R * 0.15 * Math.max(0, a - 0.6), rs, rs * 0.86, t * 0.6, s + 0.83, 9, gy)); E.ballS.setAttribute("stroke-width", q2(Math.max(1.6, R * 0.02))); op45(E.ballS, sop * 0.8);
      const per = 3.6, nP = E.puffs.length;
      E.puffs.forEach((P) => {
        const b = a - 0.5 - (P.i / nP) * per; if (b < 0) return op45(P.e, 0);
        const cyc = Math.floor(b / per), age = b - cyc * per, born = a - age, u = age / per;
        const kE = born < 1.5 ? 1 : Math.max(X.linger ?? 0, Math.exp(-(born - 1.5) / Math.max(0.5, sl)));
        if (kE < 0.03) return op45(P.e, 0);
        const fromBall = clamp((2.2 - born) / 1.2, 0, 1), sx = x + (P.s - 0.5) * R * 0.5, sy = lerp(gy - R * 0.25, y - riseOf(born) - R * 0.3, fromBall);
        const pr = R * (0.24 + 0.42 * u) * lerp(0.55, 1, fromBall), px = sx + (X.wind ?? 20) * age, py = sy - age * R * 0.42;
        setD45(P.e, cloudD(px, py, pr, pr * 0.82, t * 0.5, P.s + cyc * 0.37, 6)); op45(P.e, kE * 0.82 * (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88));
      });
      // the shock ring + the dust ring rolling out along the ground
      if (X.ring !== false && a < 0.42) { const rx = R * (0.5 + 6 * a); E.ring.setAttribute("cx", q1(x)); E.ring.setAttribute("cy", q1(gy)); E.ring.setAttribute("rx", q1(rx)); E.ring.setAttribute("ry", q1(rx * 0.24)); E.ring.setAttribute("stroke-width", q2(Math.max(1.5, R * 0.06 * (1 - a / 0.42)))); op45(E.ring, 1 - a / 0.42); } else op45(E.ring, 0);
      const du = 1 - Math.exp(-a * 2.8), dr = R * (0.4 + 2.2 * du), dop = (a < 0.05 ? a / 0.05 : 1) * (1 - smooth(clamp((a - 0.8) / 2.6, 0, 1))) * 0.78;
      E.dust.forEach((D) => { if (dop <= 0.01) return op45(D.e, 0); const px = x + Math.cos(D.a) * dr * (0.9 + 0.2 * D.s), py = gy + Math.sin(D.a) * dr * 0.26, pr = R * (0.16 + 0.3 * du) * (0.7 + 0.5 * D.s); setD45(D.e, cloudD(px, py - pr * 0.55 - a * R * 0.06, pr * 1.2, pr * 0.72, t * 0.7, D.s, 5, py)); op45(D.e, dop); });
      // debris: thrown out, lands on the ground band round the blast and LIES there
      const g = R * 14;
      E.deb.forEach((D) => {
        const vx = D.vx * R * 3.6, vy = D.vy * R * 5.2, gyP = gy + D.dz * R * 0.5, tl = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, gyP - y))) / g, b = Math.min(a, tl);
        const px = x + vx * b, py = y - vy * b + 0.5 * g * b * b, rot = D.spin * b, land = a >= tl;
        if (land && X.debris === false) return op45(D.e, 0);
        D.e.setAttribute("transform", `translate(${q1(px)},${q1(land ? gyP : py)}) rotate(${q1(rot)}) scale(${q3(R / 160)},${q3((R / 160) * (land ? 0.55 : 1))})`); op45(D.e, 1);
      });
      if (a < 0.45) { let d = ""; for (let i = 0; i < 14; i++) { const an = i * 0.449 + 0.3, r0 = R * (0.5 + 3 * a), r1 = r0 + R * 0.35; d += `M${q1(x + Math.cos(an) * r0)},${q1(y + Math.sin(an) * r0 * 0.8)} L${q1(x + Math.cos(an) * r1)},${q1(y + Math.sin(an) * r1 * 0.8)} `; } setD45(E.sparks, d); E.sparks.setAttribute("stroke-width", q2(Math.max(1.5, R * 0.025))); op45(E.sparks, 1 - a / 0.45); } else op45(E.sparks, 0);
    }

    // the explosion object at motion 45 (every field kept: x, y, at, size, debris, ring, smoke, seed, kill) + new keys: ground? (y, default
    // y + 0.45 × size), scorch?: false, linger? (0.3: the column left for the rest of the shot; false = none), wind? (px/s, 20), shake?: false,
    // flash?: false, blast?: false | { r1, r2, r3 (figure heights), stay? } (the living near it, below)
    {
      const X0 = OBJ.explosion;
      OBJ.explosion = { ...X0,
        make(g, o, id) {
          if (!m45Of(o)) return X0.make(g, o, id);
          if (o._stage && o.front !== false && o._stage.front && g.parentNode !== o._stage.front) o._stage.front.appendChild(g); // in front (as before)
          const S = o._stage, Gb = S && S.back ? el("g", {}, S.back) : null, R = o.size ?? 160, gy = o.ground ?? o.y + R * 0.45, iid = id || `x${Math.round(o.x)}_${Math.round(o.y)}_${q1(o.at ?? 0)}`;
          const E = { m45: true, G: el("g", {}, g), Gb };
          E.sc = o.scorch === false || !Gb ? null : { o: { x: o.x, y: gy, w: R * 2.2, debris: 0, smoulder: 3, embers: true, at: (o.at ?? 0) + 0.05, grow: 0.35, seed: o.seed ?? 0 }, E: null };
          if (E.sc) E.sc.E = scorchMake(el("g", {}, Gb), E.sc.o, iid + "s");
          E.F = fbMake(E.G, Gb, o, iid);
          return E;
        },
        draw(E, o, t, on, S) {
          if (!E || !E.m45) return X0.draw(E, o, t, on, S);
          const R = o.size ?? 160, gy = o.ground ?? o.y + R * 0.45;
          if (E.sc) scorchDraw(E.sc.E, E.sc.o, t, on);
          fbDraw(E.F, t, on, { x: o.x, y: o.y, gy, R, at: o.at ?? 0, smoke: o.smoke ?? 6, linger: o.linger === false ? 0 : o.linger ?? 0.3, wind: o.wind ?? 20, ring: o.ring, debris: true });
        },
      };
    }
    // door_blast at motion 45: its round core / flash at the charge → a fireball in the same style (everything else as it was)
    {
      const D0 = OBJ.door_blast;
      if (D0) OBJ.door_blast = { ...D0,
        make(g, o, id) { const E = D0.make(g, o, id); if (m45Of(o) && E) { const R = (o.size ?? E.w * 0.9) * 0.42; E.f45 = { R, F: fbMake(el("g", {}, E.G), null, { debris: 0, seed: o.seed }, (id || "db") + "f") }; } return E; },
        draw(E, o, t, on, S) {
          D0.draw(E, o, t, on, S);
          if (!E || !E.f45) return;
          op45(E.core, 0); op45(E.flash, 0);
          const gy = Math.max(E.Q[2][1], E.Q[3][1]);
          fbDraw(E.f45.F, t, on, { x: E.ch[0], y: E.ch[1], gy, R: E.f45.R, at: o.at ?? 0, smoke: 1.5, linger: 0, wind: 10, ring: false, debris: false });
        },
      };
    }

    // ---------------------------------------------------------------- 4. the blasts of a shot (for the living, the tools, foley)
    // [{ x, y (the ground point under the burst), cy (the burst centre), t, R (fireball px), kind, o, indoor? }] — explosion (also the
    // sub-explosions of grenade_roll / throw_grenade / tank rounds), door_blast (at its charge), he_burst, floor_charge
    function blastsOf(S) {
      const out = [];
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o) continue;
        if (o.type === "explosion" && Number.isFinite(o.x)) { const R = o.size ?? 160; out.push({ x: o.x, y: o.ground ?? o.y + R * 0.45, cy: o.y, t: o.at ?? 0, R, kind: "explosion", o }); }
        else if (o.type === "door_blast" && ob.E && ob.E.ch) { const R = (o.size ?? ob.E.w * 0.9) * 0.6; out.push({ x: ob.E.ch[0], y: Math.max(ob.E.Q[2][1], ob.E.Q[3][1]), cy: ob.E.ch[1], t: o.at ?? 0, R, kind: "door", o }); }
        else if (o.type === "he_burst" && Number.isFinite(o.x) && !o._auto45) { const R = o.size ?? 140; out.push({ x: o.x, y: o.y, cy: o.y - R * 0.45, t: o.at ?? 0, R, kind: "shell", o }); }
        else if (o.type === "floor_charge" && Number.isFinite(o.x)) { const R = 46 * scaleAt(S.plate, o.y ?? 900, o.x) * (o.size ?? 1); out.push({ x: o.x, y: o.y ?? 900, cy: (o.y ?? 900) - R * 0.4, t: o.at ?? 0, R, kind: "charge", o }); }
      }
      return out.filter((b) => Number.isFinite(b.t)).sort((a, b) => a.t - b.t);
    }

    // ---------------------------------------------------------------- 5. the living near a blast (motion 45, automatic)
    // Zones in figure heights at the blast's depth (depth counts × 2.2: the ground is foreshortened): near (r1 = max(0.9, 1.3 × the
    // fireball radius)) = THROWN — up and away from it, turning (back if it faced the blast, face down if not), lands, lies a beat, gets up
    // (the dead: lie still, a dry puff); mid (r2 = max(1.8, 2.6 × R)) = KNOCKED onto the backside (or onto the front if it faced away),
    // scrambles up — the outer half of it, standing: down on one knee, the forearm over the head, back up; far (r3 = max(3.5, 5 × R)) =
    // FLINCH: the forearm up across the face (a bang ahead) / hunched with the arms over the head (behind) — standing people only (a
    // walker keeps walking: the motion-4 flinch). Explosion `blast: false | { r1, r2, r3, stay? (the thrown do not get up) }`; actor
    // `blast: false` (untouched) | "flinch" | "knock" (the most it takes). An actor with its own hit / down / fall / burn near the bang is left
    // as written; one whose later steps fall inside its reaction is reported (S._b45warn → validate).
    const ROT45 = (J, c, r) => {
      const R = (q) => { const x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; };
      return { ...J, hip: R(J.hip), neck: R(J.neck), sh: R(J.sh), up: R(J.up), knee: J.knee.map(R), foot: J.foot.map(R), toe: J.toe.map(R), elbow: J.elbow.map(R), hand: J.hand.map(R), head: { ...J.head, c: R(J.head.c), ang: J.head.ang + r / D2R } };
    };
    // the landing of a body thrown by a blast: it already turned in the air (the joints hook below) — it settles flat, no upright beat
    if (!DOWN.blast_back) { DOWN.blast_back = [["lie_back", 0.3]]; DOWN.blast_fwd = [["lie_front", 0.3]]; RISE.blast_back = RISE.back; RISE.blast_fwd = RISE.fwd; }
    const OWN45 = (q) => q.hit || q.down !== undefined || q.fall || q.fall_off || q.tumble || q.strike || q.rise || q.burn || q.climb_out || q.attach;
    const moving45 = (A, T) => (A.do || []).some((q) => q.go && q.t <= T && T < q.t + (q.go.dur || 1));
    function blastActors(S) {
      const B = blastsOf(S).filter((b) => !(b.o && b.o.blast === false) && b.kind !== "charge");
      if (!B.length) return;
      const warn = S._b45warn || hid45(S, "_b45warn", []) || S._b45warn;
      for (const A of S.list) {
        if (!A.spec || A.spec.kind === "animal" || A.blast === false || A.ride || A.hidden) continue;
        const zed = A.spec.kind === "zombie", cap = A.blast === "flinch" ? 1 : A.blast === "knock" ? 2 : 3;
        let done = -1e9;
        for (const b of B) {
          if (b.t < done) continue;
          const T = b.t, [ax, ay] = posBefore(A, T); if (!Number.isFinite(ax)) continue;
          if ((A.do || []).some((q) => OWN45(q) && q.t > T - 0.6 && q.t < T + 2.5) || (A.burn && (A.burn.at ?? A.burn) <= T + 2.5)) continue;
          const pb = poseBefore(A, T); if (typeof pb === "string" && /^(lie|z_prone|sit|dead|kneel_spent|lie_)/.test(pb)) continue;
          const Hb = 100 * scaleAt(S.plate, b.y, b.x), K = b.o && typeof b.o.blast === "object" ? b.o.blast : {}, Rf = b.R / Math.max(20, Hb);
          const r1 = K.r1 ?? Math.max(0.9, 1.3 * Rf), r2 = K.r2 ?? Math.max(1.8, 2.6 * Rf), r3 = K.r3 ?? Math.max(3.5, 5 * Rf);
          const d = Math.hypot(ax - b.x, (ay - b.y) * 2.2) / Math.max(20, Hb); if (d >= r3) continue;
          const f = faceBefore(A, T) || 1, dirX = Math.sign(ax - b.x) || (rf45(A.key + "d") < 0.5 ? -1 : 1), toward = f === -dirX, hA = hsAt45(S, ax, ay, A) * 100, mv = moving45(A, T), h = rf45(A.key + T);
          const T0 = +(T + 0.02 + 0.04 * clamp(d / r3, 0, 1)).toFixed(4), steps = [];
          let zone = d < r1 ? 3 : d < r2 ? 2 : 1; zone = Math.min(zone, cap);
          if (zone === 3) {
            const u = 1 - d / r1, dist = hA * (0.45 + 0.9 * u), arc = hA * (0.18 + 0.32 * u), fl = +(0.42 + 0.3 * u).toFixed(3);
            const ly = ay + clamp((ay - b.y) * 0.25 * u, -hA * 0.3, hA * 0.3), lx = ax + dirX * dist;
            steps.push({ t: T0, go: { to: [+lx.toFixed(1), +ly.toFixed(1)], dur: fl, arc: +arc.toFixed(1), pose: toward ? "blast_air" : "blast_air_fwd", face: f, ease: "out" } });
            steps.push({ t: +(T0 + fl).toFixed(4), down: { style: toward ? "blast_back" : "blast_fwd", dur: 0.5, alive: !zed } });
            const stay = !!(K.stay || (b.o && b.o.stay));
            if (!zed && !stay) steps.push({ t: +(T0 + fl + 1.5 + 0.9 * h).toFixed(4), rise: { dur: 1.25 } });
            hid45(A, "_b45", [...(A._b45 || []), { T0, fl, sg: toward ? -1 : 1 }]);
            if (zed) addObj45(S, { type: "bullet_hit", actor: A.key, pt: "chest", at: [+(T0 + fl + 0.06).toFixed(4)], kind: "body", size: 0.8 }, "front");
            done = T0 + fl + 2.8;
          } else if (zone === 2) {
            const u2 = 1 - (d - r1) / (r2 - r1);
            if (u2 > 0.45 || mv || zed) {
              const px = ax + dirX * hA * (0.12 + 0.18 * u2);
              steps.push({ t: T0, go: { to: [+px.toFixed(1), +ay.toFixed(1)], dur: 0.3, pose: toward ? "hit_chest" : "hit_gut", face: f, ease: "out" } });
              steps.push({ t: +(T0 + 0.28).toFixed(4), down: { style: toward ? "sit" : "fwd", dur: toward ? 0.6 : 0.5, alive: true } });
              steps.push({ t: +(T0 + 0.28 + (toward ? 0.9 : 1.2) + 0.8 * h).toFixed(4), rise: { dur: 1.1 } });
              done = T0 + 3;
            } else {
              steps.push({ t: T0, pose: "blast_kneel", blend: 0.12 }, { t: +(T0 + 1.3 + 0.4 * h).toFixed(4), pose: pb, blend: 0.55 });
              done = T0 + 2;
            }
          } else {
            if (zed || mv || (A.cycle && !(A.do || []).some((q) => q.t <= T && (q.pose || q.cycle !== undefined)))) continue;
            const front = (b.x - ax) * f > 0;
            steps.push({ t: T0, pose: front ? "shield_face" : "shield_duck", blend: 0.1 }, { t: +(T0 + 0.9 + 0.3 * h).toFixed(4), pose: pb, blend: 0.5 });
            done = T0 + 1.4;
          }
          const end = steps[steps.length - 1].t;
          const clash = (A.do || []).filter((q) => q.t > T && q.t < end && (q.go || q.pose || q.cycle !== undefined));
          if (clash.length && zone >= 2) warn.push(`${A.key}: blast at ${T.toFixed(2)} throws / knocks it down until ${end.toFixed(2)} — its own steps at ${clash.map((q) => q.t).join(", ")} fall inside (move them after, or blast: false)`);
          put45(A, ...steps);
          hid45(A, "_b45z", [...(A._b45z || []), { T: T0, zone }]);
        }
      }
    }
    HOOKS.onJoints("blast45", (A, st, t, depth, J) => {
      const L = A && A._b45; if (!L || !J || !J.hip) return J;
      for (const b of L) {
        if (t < b.T0 || t >= b.T0 + b.fl || (st.down && t >= st.down.t0)) continue;
        const u = (t - b.T0) / b.fl; return ROT45(J, J.hip, b.sg * (8 + 70 * smooth(u)) * D2R);
      }
      return J;
    });
    // a real explosion shakes the camera and flashes (never a blow): fx added once per bang unless the shot has its own near it
    function blastFx(S) {
      const st = S.shot.stage;
      for (const b of blastsOf(S)) {
        if (b.kind === "charge" || b.kind === "shell" || (b.o && b.o.shake === false)) continue;
        const fx = st.fx || {}, has = (k) => (fx[k] || []).some((r) => Array.isArray(r) && Math.abs(r[0] - b.t) < 0.35);
        const amp = +clamp(b.R / 26, 2.5, 11).toFixed(1);
        if (!has("shake")) st.fx = { ...fx, shake: [...(fx.shake || []), [b.t, b.kind === "door" ? 0.4 : 0.55, amp]] };
        const fx2 = st.fx || {};
        if (b.R >= 110 && !(b.o && b.o.flash === false) && !(fx2.flash || []).some((r) => Array.isArray(r) && Math.abs(r[0] - b.t) < 0.35)) st.fx = { ...fx2, flash: [...(fx2.flash || []), [b.t, 0.12, "#fff3d0", 0.28]] };
      }
    }

    // ---------------------------------------------------------------- 6. molotov
    // step light_molotov: true | { dur? (1.0), lighter?: false } — the bottle (prop molotov in hand 1) held up, a lighter (hand 0) to the rag;
    //   the rag catches at t + 0.6 × dur and burns (a flame riding the rag) until it is thrown.
    // step throw_molotov: { to: [x, y] (where it smashes, on the floor), dur? (flight, by distance 0.45–1.1), arc?, spread? (m, 1.6: the pool's
    //   radius), burn? (s the pool burns, 7), h? (flame height in figure units, 0.85), id? (the fire's fuel_sheet id, default molotov_<key>_<n>:
    //   a crowd `kill: { fire: id, burn: true }` sets the dead in it alight), kill?: ["<key>", …] | "auto" | false (the dead actors set
    //   alight; default "auto" = every dead actor the fire reaches), crowd?: true | false (default true: every zombie crowd gets a burn wave on
    //   the fire — only members the fire reaches catch), after? } — overhand: grenade_throw_wind → grenade_throw, released at t + 0.34; the
    //   bottle spins along the arc, its rag streaming fire; it smashes (glass + a fuel splash), the fuel pool spreads and catches at once
    //   (fuel_sheet: flames, black smoke, glow, char), dying down after `burn`. Not lit by a light_molotov before = lit already.
    // object molotov { from: [x, y], to, at (the release), …the same keys } — one thrown from off-frame / by a crowd member.
    function molotovOf(S, A, q, n) {
      const D = Array.isArray(q.throw_molotov) ? { to: q.throw_molotov } : q.throw_molotov === true ? {} : q.throw_molotov, t = q.t;
      if (!Array.isArray(D.to)) { (S._b45warn || hid45(S, "_b45warn", []) || S._b45warn).push(`${A ? A.key + ": " : ""}throw_molotov needs to: [x, y] (where it smashes)`); return null; }
      return { D, t, n };
    }
    function throwArc45(S, A, t, D, kind, n, lit) {
      const tr = +(t + 0.34).toFixed(4); let hx, hy, hs, f;
      if (A) {
        const [ax, ay] = posBefore(A, tr); f = faceBefore(A, tr) || 1; hs = hsAt45(S, ax, ay, A);
        const pb = poseBefore(A, t), gh = (H45.E032A && H45.E032A.GRENADE_HAND && H45.E032A.GRENADE_HAND.grenade_throw) || [37.6, -80];
        hx = ax + f * gh[0] * hs; hy = ay + gh[1] * hs;
        const had = (A.prop && (A.prop === kind || A.prop.type === kind)) || (A.do || []).some((r) => r.t <= t && r.prop && (r.prop === kind || r.prop.type === kind));
        const steps = [{ t, pose: "grenade_throw_wind", blend: 0.18 }, { t: +(t + 0.26).toFixed(4), pose: "grenade_throw", blend: 0.08 }, { t: tr, prop: null }, { t: +(t + 0.8).toFixed(4), pose: D.after || (typeof pb === "string" && /^(grenade|molotov)/.test(pb) ? "stand" : pb), blend: 0.35 }];
        if (!had) steps.unshift({ t: +(t - 0.001).toFixed(4), prop: kind });
        put45(A, ...steps);
      } else { [hx, hy] = D.from || [960, 300]; hs = scaleAt(S.plate, D.to[1], D.to[0]); f = Math.sign(D.to[0] - hx) || 1; }
      const fly = +(D.dur ?? clamp(Math.hypot(D.to[0] - hx, D.to[1] - hy) / 900, 0.45, 1.1)).toFixed(3), arc = D.arc ?? clamp(Math.abs(D.to[0] - hx) * 0.35, 40, 260);
      addObj45(S, { type: "__fly45", kind, lit, from: [hx, hy], to: D.to, at: tr, dur: fly, arc, s: hs, spin: (D.spin ?? 600) * (Math.sign(D.to[0] - hx) || f), z: D.to[1] + 1 }, "front");
      return { tr, land: +(tr + fly).toFixed(4), hs };
    }
    function expandMolotovs(S) {
      let n = 0;
      const jobs = [];
      for (const A of S.list) for (const q of [...(A.do || [])]) {
        if (q.light_molotov) {
          const L = q.light_molotov === true ? {} : q.light_molotov, dur = L.dur ?? 1.0, t = q.t;
          const st = [{ t, pose: "molotov_light", blend: 0.25 }, { t: +(t + dur).toFixed(4), pose: "molotov_hold", blend: 0.3 }];
          if (L.lighter !== false) st.push({ t, prop2: "lighter" }, { t: +(t + dur).toFixed(4), prop2: null });
          if (!((A.prop && (A.prop === "molotov" || A.prop.type === "molotov")) || (A.do || []).some((r) => r.t <= t && r.prop && (r.prop === "molotov" || r.prop.type === "molotov")))) st.push({ t: +(t - 0.001).toFixed(4), prop: "molotov" });
          put45(A, ...st);
          hid45(A, "_lit45", [...(A._lit45 || []), +(t + 0.6 * dur).toFixed(4)]);
        }
      }
      for (const A of S.list) for (const q of [...(A.do || [])]) if (q.throw_molotov) { const J = molotovOf(S, A, q, n++); if (J) jobs.push({ A, ...J }); }
      for (const ob of S.objs) if (ob.o.type === "molotov" && !ob.o._done45) { hid45(ob.o, "_done45", true); jobs.push({ A: null, D: ob.o, t: (ob.o.at ?? 0) - 0.34, n: n++ }); }
      for (const J of jobs) {
        const { A, D, t } = J, key = A ? A.key : "obj";
        const litAt = A && A._lit45 ? A._lit45.filter((x) => x < t).pop() : null;
        const { tr, land, hs } = throwArc45(S, A, t, D, "molotov", J.n, true);
        if (A) addObj45(S, { type: "carry_fire", actor: A.key, hand: 1, dx: RAG45[0], dy: RAG45[1] + 2.2, w: 6, h: 12, at: litAt ?? Math.min(0, t - 1), grow: litAt != null ? 0.3 : undefined, until: tr, smoke: true }, null, true);
        const id = D.id || `molotov_${key}_${J.n}`, to = D.to, H = 100 * scaleAt(S.plate, to[1], to[0]), rx = (D.spread ?? 1.6) * H / 1.8, ry = rx * 0.32, r = rng(hash(id));
        const poly = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * Math.PI, j = 0.8 + 0.35 * r(); return [+(to[0] + Math.cos(a) * rx * j).toFixed(1), +(to[1] + Math.sin(a) * ry * j).toFixed(1)]; });
        const speed = Math.max(420, rx * 3.2), burn = D.burn ?? 7;
        const fs = addObj45(S, { type: "fuel_sheet", id, poly, from: to, at: +(land - 0.02).toFixed(4), dur: 0.3, persp: 0.45, color: "#3d342b", alpha: 0.4, sheen: false, burnt: true, seed: J.n + 1,
          ignite: { at: +(land + 0.03).toFixed(4), from: to, speed, h: D.h ?? 0.85, n: D.n ?? Math.round(clamp(rx / 5, 14, 60)), low: 0.42, burn: 2.6, wind: 30, smoke: false, glow: true, front: false, die: [+(land + burn).toFixed(3), 2.5] } }, "back");
        addObj45(S, { type: "__burst45", x: to[0], y: to[1], at: land, s: hs, seed: J.n }, "front");
        if (D.smoke !== false) addObj45(S, { type: "smoke", x: to[0], y: +(to[1] - H * 0.35).toFixed(1), w: +(rx * 0.7).toFixed(1), h: +(H * 2.6).toFixed(1), n: 8, period: 3.4, drift: 50, alpha: 0.5, color: "#3e3c3d", at: +(land + 0.35).toFixed(4), fade: [+(land + burn).toFixed(3), 3] }, "back"); // a pool-sized smoke column (the sheet's own heavy smoke is for a wall of fire)
        hid45(fs.o, "_mol45", { land, by: key });
        // the dead in it catch fire (the existing actor burn: flames, a burning run, a fall, smoulder)
        const kill = D.kill ?? "auto", ign = (x, y) => { try { return OBJ.fuel_sheet.ignAt(fs.o, x, y); } catch (e) { return null; } };
        for (const B of S.list) {
          if (!B.spec || B.spec.kind !== "zombie" || B.burn || (Array.isArray(kill) ? !kill.includes(B.key) : kill !== "auto")) continue;
          const [bx, by] = posBefore(B, land + 0.3); let tb = ign(bx, by);
          if (tb == null && Array.isArray(kill)) tb = land + 0.1;
          if (tb == null || !Number.isFinite(tb)) continue;
          B.burn = { at: +(tb + 0.05).toFixed(4) };
        }
        if (D.crowd !== false) for (const cw of S.crowds) { const C = cw.C; if (C.kind === "animal" || (C.kind && C.kind !== "zombie")) continue; const ws = C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : []; if (ws.some((W) => W && W.fire === id)) continue; C.kill = [...ws, { fire: id, burn: true }]; C._kills = null; }
      }
    }
    // the flying bottle / canister: spins along its arc; a lit rag streams fire (an F17 tongue) and a smoke trail
    OBJ.__fly45 = {
      make(g, o, id) {
        const sid = String(id).replace(/[^a-zA-Z0-9_-]/g, ""), defs = el("defs", {}, g), K = F13.kit(defs, sid + "f"), E = { G: el("g", { opacity: 0 }, g) };
        E.trail = Array.from({ length: 7 }, (_, i) => ({ e: el("path", { fill: "#6b6661", stroke: "#3b3734", "stroke-width": 1, "stroke-opacity": 0.5, opacity: 0 }, E.G), i }));
        E.B = el("g", {}, E.G);
        if (o.kind === "smoke_can") { el("path", { d: "M-2.2,-4.7 L2.2,-4.7 L2.2,4.7 L-2.2,4.7 Z", fill: o.color || "#6f7a5a", stroke: "#141414", "stroke-width": 0.7 }, E.B); el("path", { d: "M-1.6,-6.3 L1.6,-6.3 L1.6,-4.7 L-1.6,-4.7 Z", fill: "#3b3d3f", stroke: "#141414", "stroke-width": 0.55 }, E.B); }
        else { el("path", { d: "M-2.6,7 L-2.6,-0.8 C-2.6,-2.2 -1.2,-2.8 -1.1,-4 L-1.1,-7.2 L1.1,-7.2 L1.1,-4 C1.2,-2.8 2.6,-2.2 2.6,-0.8 L2.6,7 Z", fill: o.color || "#5f7f4a", opacity: 0.9, stroke: "#141414", "stroke-width": 0.7, "stroke-linejoin": "round" }, E.B); el("path", { d: "M-1.3,-7 C-1.6,-8.6 -0.9,-10.2 0.2,-10.8 C1.2,-10.2 1.6,-8.6 1.3,-7 Z", fill: "#e9dfc8", stroke: "#141414", "stroke-width": 0.55 }, E.B); }
        if (o.lit) { E.L = F17.layers(el("g", {}, E.G), K); E.U = F17.unit(E.L, K); }
        return E;
      },
      draw(E, o, t, on) {
        const a = t - o.at, u = a / o.dur;
        if (!on || a < 0 || u > 1) { E.G.setAttribute("opacity", 0); if (E.U) F17.hideU(E.U); return; }
        E.G.setAttribute("opacity", 1);
        const pos = (uu) => [lerp(o.from[0], o.to[0], uu), lerp(o.from[1], o.to[1] - 3 * o.s, uu) - Math.sin(Math.PI * uu) * o.arc];
        const [x, y] = pos(u), rot = o.spin * a, sc = o.s * 1.15;
        E.B.setAttribute("transform", `translate(${q1(x)},${q1(y)}) rotate(${q1(rot)}) scale(${q3(sc)})`);
        if (E.U) { const rr = rot * D2R, tx = x + Math.sin(rr) * 9 * sc, ty = y - Math.cos(rr) * 9 * sc, [px, py] = pos(Math.max(0, u - 0.06)), vx = x - px; F17.drawU(E.U, tx, ty, 3.2 * sc, 11 * sc, t, 0.37, clamp(-vx / (8 * sc), -1, 1), 1); }
        E.trail.forEach((P) => { const uu = u - (P.i + 1) * 0.05; if (uu < 0 || !o.lit && o.kind !== "smoke_can") return op45(P.e, 0); const [px, py] = pos(uu), rr = sc * (2.2 + P.i * 0.9); setD45(P.e, cloudD(px, py - 6 * sc, rr, rr * 0.8, t, P.i * 0.31, 5)); op45(P.e, 0.55 * (1 - P.i / 7)); });
      },
    };
    // the smash: glass shards + a burst of fuel droplets + a small whoomp of fire (the pool's flames take over)
    OBJ.__burst45 = {
      make(g, o, id) {
        const r = rng(hash("bu45" + (o.seed ?? 0) + id)), E = { G: el("g", { opacity: 0 }, g) }, sid = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
        E.gl = Array.from({ length: 9 }, () => ({ e: el("path", { d: "M-1.6,-0.4 L1.8,-0.6 L1.2,0.7 L-1.2,0.5 Z", fill: r() < 0.5 ? "#a8c79a" : "#e9f3e4", stroke: "#2b3a2a", "stroke-width": 0.35 }, E.G), vx: (r() - 0.5) * 2, vy: 0.4 + r() * 0.8, sp: (r() - 0.5) * 1200 }));
        E.dr = Array.from({ length: 10 }, () => ({ e: el("circle", { r: 1, fill: r() < 0.5 ? "#ffb03a" : "#ff8a2a" }, E.G), vx: (r() - 0.5) * 2.4, vy: 0.3 + r() * 0.7 }));
        E.F = fbMake(el("g", {}, E.G), null, { debris: 0, seed: o.seed }, sid + "w");
        return E;
      },
      draw(E, o, t, on) {
        const a = t - o.at;
        if (!on || a < 0 || a > 2.5) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        const s = o.s, g = 900 * s / 1.8;
        E.gl.forEach((P) => { const b = Math.min(a, 0.55), x = o.x + P.vx * 90 * s * b, y = o.y - 4 * s - P.vy * 160 * s * b + g * b * b; P.e.setAttribute("transform", `translate(${q1(x)},${q1(Math.min(y, o.y + 6 * s))}) rotate(${q1(P.sp * b)}) scale(${q3(s * 1.4)})`); op45(P.e, a < 1.6 ? 1 : 1 - (a - 1.6) / 0.9); });
        E.dr.forEach((P) => { const b = Math.min(a, 0.45), x = o.x + P.vx * 110 * s * b, y = o.y - 3 * s - P.vy * 220 * s * b + g * 1.3 * b * b; P.e.setAttribute("cx", q1(x)); P.e.setAttribute("cy", q1(y)); P.e.setAttribute("r", q2(1.6 * s)); op45(P.e, a < 0.45 ? 1 : 0); });
        fbDraw(E.F, t, on, { x: o.x, y: o.y - 22 * s, gy: o.y, R: 26 * s, at: o.at + 0.02, smoke: 0.8, linger: 0, wind: 12, ring: false, debris: false });
      },
    };
    OBJ.molotov = { make: () => ({}), draw: () => {} };

    // ---------------------------------------------------------------- 7. smoke: a room filling from the ceiling, a smoke grenade
    // OBJ room_smoke { box: [x0, y0 (the ceiling), x1, y1 (the floor line)], at? (0), fill? (s, 8: the layer comes down to `low`), low? (y: its
    //   bottom edge at the end, default y0 + 0.55 × (y1 − y0)), from?: [x, y] (where it pours in: it runs along the ceiling from there first),
    //   color? ("#4f4b47"), alpha? (0.74), haze? (0.28: a thinner band under the edge), roll? (px/s the billows roll, 18), clear?: [t, dur] (it
    //   thins away), react?: false, seed? } — a REAL layer drawn over the figures (never a fade by distance): a dense dark top with a billowing
    //   lower edge that comes down over time. At motion 45 the people it reaches cover the mouth and nose (smoke_cover) and crouch under it
    //   (smoke_crouch) when it comes below the chest; they cough (foley). A walker keeps its gait (write a low gait yourself: crawl / sneak).
    const rsEdge = (o, t) => { const [x0, y0, x1, y1] = o.box, low = o.low ?? y0 + 0.55 * (y1 - y0), a = t - (o.at ?? 0), F = o.fill ?? 8, spread = o.from ? 0.3 : 0; return { y: y0 + (low - y0) * smooth(clamp((a - spread * F) / ((1 - spread) * F), 0, 1)), span: o.from ? clamp(a / Math.max(0.1, spread * F), 0, 1) : 1, a }; };
    OBJ.room_smoke = {
      make(g, o, id) {
        if (o._stage && o._stage.front && o.layer !== "back" && o.front !== false && g.parentNode !== o._stage.front) o._stage.front.appendChild(g); // OVER the figures (a layer, never a fade)
        const r = rng(hash("rs45" + (o.seed ?? 0) + id)), E = { G: el("g", { opacity: 0 }, g) }, [x0, , x1] = o.box || [0, 0, 1920, 1080], n = Math.max(6, Math.round((x1 - x0) / 140));
        E.body = el("path", { fill: o.color || "#4f4b47" }, E.G);
        // H2-E045 pass D (motion 55 or `soft`): the layer's box edges are soft — the dense top, its sides and the haze band blurred
        // (`soft`: px, 34; false = the old hard box) so a box narrower than the frame never reads as a grey rectangle
        const sf = o.soft ?? (o._stage && o._stage.m55 ? true : false);
        if (sf) { const sd = sf === true ? 34 : +sf || 34, [bx0, by0, bx1, by1] = o.box || [0, 0, 1920, 1080], fid = "rs45s" + String(id).replace(/[^a-zA-Z0-9_-]/g, ""), F = el("filter", { id: fid, filterUnits: "userSpaceOnUse", x: bx0 - 4 * sd, y: by0 - 4 * sd - 60, width: bx1 - bx0 + 8 * sd, height: by1 - by0 + 8 * sd + 60 }, el("defs", {}, E.G)); el("feGaussianBlur", { stdDeviation: sd }, F); E.softF = `url(#${fid})`; E.body.setAttribute("filter", E.softF); }
        // H2-E045 pass E (soft layers only): the billows along the edge are soft too — no outline, blurred, each its own size, height and
        // drift (look2 S2 28:21: a rigid row of identical scalloped cartoon puffs along the top of the frame)
        let lobeF = null; if (E.softF) { const sd = sf === true ? 34 : +sf || 34, lid = "rs45l" + String(id).replace(/[^a-zA-Z0-9_-]/g, ""), F2 = el("filter", { id: lid, x: "-60%", y: "-60%", width: "220%", height: "220%" }, el("defs", {}, E.G)); el("feGaussianBlur", { stdDeviation: Math.max(4, Math.round(sd * 0.45)) }, F2); lobeF = `url(#${lid})`; }
        E.softL = !!lobeF;
        E.lobes = Array.from({ length: n }, (_, i) => ({ e: el("path", lobeF ? { fill: o.color || "#4f4b47", filter: lobeF } : { fill: o.color || "#4f4b47", stroke: "#2c2926", "stroke-width": 1.6, "stroke-opacity": 0.55, "stroke-linejoin": "round" }, E.G), i, s: r() }));
        if (lobeF) for (const P of E.lobes) { P.s2 = (P.s * 7.137 + P.i * 0.618) % 1; P.s3 = (P.s * 13.71 + P.i * 0.382) % 1; } // derived: the rng sequence stays as before
        E.haze = el("path", { fill: o.color || "#4f4b47", opacity: 0 }, E.G);
        if (E.softF) E.haze.setAttribute("filter", E.softF);
        E.n = n;
        return E;
      },
      draw(E, o, t, on) {
        const [x0, y0, x1] = o.box || [0, 0, 1920, 1080], K = rsEdge(o, t);
        if (!on || K.a < 0) { E.G.setAttribute("opacity", 0); return; }
        const clr = o.clear ? 1 - smooth(clamp((t - o.clear[0]) / (o.clear[1] ?? 3), 0, 1)) : 1;
        E.G.setAttribute("opacity", q3((o.alpha ?? 0.74) * clr * smooth(clamp(K.a / 0.8, 0, 1))));
        const fx = o.from ? o.from[0] : (x0 + x1) / 2, half = ((x1 - x0) / 2 + 200) * K.span, L = Math.max(x0, fx - half - ((x1 - x0) / 2) * K.span), Rr = Math.min(x1, fx + half + ((x1 - x0) / 2) * K.span);
        const yb = Math.max(y0 + 30, K.y), lw = (x1 - x0) / E.n, roll = (o.roll ?? 18) * t;
        setD45(E.body, `M${q1(L)},${q1(y0 - 40)} L${q1(Rr)},${q1(y0 - 40)} L${q1(Rr)},${q1(yb - lw * 0.25)} L${q1(L)},${q1(yb - lw * 0.25)} Z`);
        E.lobes.forEach((P) => { let cx = x0 + ((P.i + 0.5) * lw + roll + P.s * lw) % (x1 - x0 + lw) - lw * 0.25; if (cx < L - lw * 0.3 || cx > Rr + lw * 0.3) return op45(P.e, 0); if (E.softL) { const rr = lw * (0.45 + 0.55 * P.s2) , dy = (P.s3 - 0.35) * lw * 0.9 + Math.sin(t * (0.35 + 0.3 * P.s) + P.s * 9) * lw * 0.12; setD45(P.e, cloudD(cx, yb + dy - rr * 0.15, rr * (0.9 + 0.5 * P.s3), rr * (0.5 + 0.3 * P.s2), t * 0.3, P.s, 6)); op45(P.e, 0.55 + 0.45 * P.s2); return; } const rr = lw * (0.62 + 0.18 * P.s); setD45(P.e, cloudD(cx, yb - rr * 0.15, rr, rr * 0.62, t * 0.4, P.s, 6)); op45(P.e, 1); });
        const hz = o.haze ?? 0.28, hb = yb + lw * 0.9;
        setD45(E.haze, `M${q1(L)},${q1(yb)} L${q1(Rr)},${q1(yb)} L${q1(Rr)},${q1(hb)} C${q1(lerp(L, Rr, 0.7))},${q1(hb + lw * 0.25 * Math.sin(t * 0.7))} ${q1(lerp(L, Rr, 0.3))},${q1(hb - lw * 0.2)} ${q1(L)},${q1(hb)} Z`); op45(E.haze, hz);
      },
    };
    // OBJ smoke_grenade { x, y (where the canister lies), at (it starts pouring), dur? (12: the emission), color? ("#d8d6d0"; a coloured one
    //   "#d06a3a" / "#6a8fd0"), spread? (m, 4: how far the cloud spreads along the ground), dir? (±1: the jet's side, 1), can?: false, seed? } —
    //   the canister on the floor, a jet hissing out sideways, billows piling up and rolling out along the ground into a wall that hides what
    //   is behind it, lingering after `dur` and thinning over 6 s. Sorted with the figures at its y (a body in front of it stands in front).
    OBJ.smoke_grenade = {
      make(g, o, id) {
        const r = rng(hash("sg45" + (o.seed ?? 0) + id)), E = { G: el("g", { opacity: 0 }, g) }, c = o.color || "#d8d6d0";
        E.P = Array.from({ length: 22 }, (_, i) => ({ e: el("path", { fill: i % 3 ? c : shade45(c, 0.88), stroke: shade45(c, 0.55), "stroke-width": 1.3, "stroke-opacity": 0.6, "stroke-linejoin": "round", opacity: 0 }, E.G), i, s: r(), ang: (r() - 0.5) * 2 }));
        E.jet = el("path", { fill: c, opacity: 0 }, E.G);
        E.can = o.can === false ? null : el("path", { d: "M-4.7,-2.2 L4.7,-2.2 L4.7,2.2 L-4.7,2.2 Z", fill: "#6f7a5a", stroke: "#141414", "stroke-width": 0.7 }, E.G);
        return E;
      },
      draw(E, o, t, on, S) {
        const a = t - (o.at ?? 0), s = scaleAt((S || o._stage || {}).plate, o.y, o.x) || 1, Hp = 100 * s, dur = o.dur ?? 12, sp = (o.spread ?? 4) * Hp / 1.8, dir = o.dir ?? 1;
        if (!on) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1); o._z = o.z ?? o.y;
        if (E.can) E.can.setAttribute("transform", `translate(${q1(o.x)},${q1(o.y - 2.2 * s)}) scale(${q3(s)})`);
        if (a < 0) { op45(E.jet, 0); E.P.forEach((P) => op45(P.e, 0)); return; }
        const emit = a < dur ? 1 : 0, fade = 1 - smooth(clamp((a - dur) / 6, 0, 1)), jl = 26 * s * (0.8 + 0.2 * Math.sin(t * 23));
        setD45(E.jet, emit ? `M${q1(o.x + dir * 4 * s)},${q1(o.y - 3 * s)} Q${q1(o.x + dir * jl * 0.6)},${q1(o.y - 7 * s)} ${q1(o.x + dir * jl)},${q1(o.y - 5 * s)} Q${q1(o.x + dir * jl * 0.6)},${q1(o.y - 1 * s)} ${q1(o.x + dir * 4 * s)},${q1(o.y - 1.5 * s)} Z` : "");
        op45(E.jet, emit * 0.8);
        const grow = smooth(clamp(a / Math.min(dur, 3.5), 0, 1));
        E.P.forEach((P) => { const born = (P.i / E.P.length) * Math.min(dur, 3.5); if (a < born) return op45(P.e, 0); const age = a - born, k = clamp(age / 1.8, 0, 1), cx = o.x + dir * 20 * s + P.ang * sp * (0.25 + 0.75 * grow) * (0.4 + 0.6 * k) + Math.sin(t * 0.4 + P.s * 9) * 10 * s, rr = Hp * (0.22 + 0.5 * k) * (0.7 + 0.5 * P.s), cy = o.y - rr * 0.55 - P.s * Hp * 0.9 * k - (P.i % 4) * Hp * 0.22 * grow; setD45(P.e, cloudD(cx, cy, rr, rr * 0.78, t * 0.45, P.s, 6, o.y + 4 * s)); op45(P.e, 0.92 * fade * smooth(clamp(age / 0.6, 0, 1))); });
      },
    };
    function shade45(hex, k) { const n = parseInt(String(hex).replace("#", ""), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`; }
    // step throw_smoke: { to: [x, y], dur? (flight), color?, pour? (12 s), spread? (m, 4) } — the same overhand throw (a smoke_can in hand 1), the
    //   canister lands, rolls a little, and pours (smoke_grenade at the landing + 0.3 s)
    function expandSmokeThrows(S) {
      let n = 0;
      for (const A of S.list) for (const q of [...(A.do || [])]) {
        if (!q.throw_smoke) continue;
        const D = Array.isArray(q.throw_smoke) ? { to: q.throw_smoke } : q.throw_smoke; if (!Array.isArray(D.to)) continue;
        const { land } = throwArc45(S, A, q.t, D, "smoke_can", n, false);
        addObj45(S, { type: "smoke_grenade", x: D.to[0], y: D.to[1], at: +(land + 0.3).toFixed(4), dur: D.pour ?? 12, color: D.color, spread: D.spread, dir: Math.sign(D.to[0] - (posBefore(A, q.t)[0])) || 1, seed: n++ }, null, true);
      }
    }
    // the people the room smoke reaches (motion 45): cover the mouth, then crouch under it; [{ key, t, k: "cover" | "crouch" }] for foley
    function smokeReact(S) {
      const R = S._b45smoke || hid45(S, "_b45smoke", []) || S._b45smoke;
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "room_smoke" || o.react === false || !o.box) continue;
        const [x0, , x1, y1] = o.box, a0 = o.at ?? 0, F = o.fill ?? 8;
        for (const A of S.list) {
          if (!A.spec || A.spec.kind !== "human" && A.spec.kind != null || A.ride || A.smoke === false) continue;
          const tt = (k) => { for (let tq = a0; tq <= a0 + F + 0.01; tq += 0.1) { const [ax, ay] = posBefore(A, tq); if (ax < x0 || ax > x1 || ay > y1 + 40) continue; const hA = hsAt45(S, ax, ay, A) * 100, yb = rsEdge(o, tq).y; if (yb >= ay - k * hA) return { t: +tq.toFixed(2), x: ax, y: ay }; } return null; };
          const T1 = tt(0.9), T2 = tt(0.55); if (!T1) continue;
          R.push({ key: A.key, t: T1.t, k: "cover" }); if (T2) R.push({ key: A.key, t: T2.t, k: "crouch" });
          if (!S.m45) continue;
          const busy = (A.do || []).some((q) => q.t >= T1.t - 0.3 && (q.go || q.strike || q.hit || q.down !== undefined || q.cycle !== undefined || q.pose)) || moving45(A, T1.t);
          if (busy) continue;
          put45(A, { t: T1.t, pose: "smoke_cover", blend: 0.5 });
          if (T2) put45(A, { t: Math.max(T2.t, T1.t + 0.8), pose: "smoke_crouch", blend: 0.6 });
        }
      }
    }

    // ---------------------------------------------------------------- 8. the aftermath that stays: stage.aftermath
    // stage.aftermath: [{ x, y (the ground point), size (the blast's fireball px, or the fire's width), kind?: "blast" | "fire", age? (s since
    //   it happened at this shot's start), debris? (n, kind blast: 10), column?: true | false (a thin smoke column still rising: while age < 90 s)
    //   }] — a scorch (+ debris lying, smoulder wisps, embers, the thin column) on the ground behind the figures. h2-merge's carry pass writes it
    //   into the next shots of the same place after a blast / a molotov (motion 45); write it yourself for a place seen again later.
    function aftermathMount(S) {
      const L = S.shot.stage.aftermath; if (!Array.isArray(L) || !L.length) return;
      L.forEach((q, i) => {
        if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.y)) return;
        const blast = (q.kind || "blast") === "blast", w = blast ? (q.size ?? 120) * 2.2 : (q.size ?? 160), age = q.age ?? 20;
        addObj45(S, { type: "scorch", x: q.x, y: q.y, w, debris: q.debris ?? (blast ? 10 : 0), smoulder: q.smoulder ?? (age < 120 ? 3 : 0), embers: age < 90, column: (q.column ?? age < 90) ? { alpha: clamp(0.45 * (1 - age / 120), 0.12, 0.45) } : false, age, seed: q.seed ?? i + 1 }, "back");
      });
    }

    // ---------------------------------------------------------------- 9. mount hooks
    function pre(S) {
      try {
        for (const ob of S.objs) { const o = ob.o; if (o.type === "explosion" && ob.E && ob.E.m45 && o.front !== true && o.layer !== "front") { ob.sortable = true; hid45(o, "_z", o.z ?? (o.ground ?? o.y + (o.size ?? 160) * 0.45) + 1); } } // the fireball stands at its ground line: a figure nearer the camera is in front of it
        expandMolotovs(S);
        expandSmokeThrows(S);
        aftermathMount(S);
      } catch (e) { (S._b45warn || hid45(S, "_b45warn", []) || S._b45warn).push(`blast pass: ${e.message}`); }
    }
    function post(S) {
      try {
        smokeReact(S);
        if (!S.m45) return;
        blastActors(S);
        blastFx(S);
      } catch (e) { (S._b45warn || hid45(S, "_b45warn", []) || S._b45warn).push(`blast pass: ${e.message}`); }
    }
    HOOKS.onMount("blast45", { pre, post });

    // ---------------------------------------------------------------- 10. for the tools (foley.mjs, carry.mjs, validate)
    // bangs: every blast; ignitions: when a fire catches (fuel_sheet ignite — molotov pools, path_fire, spills —, flame_jet bursts, a rag lit);
    // fires: [{ x, y, w (px), t0, t1 }] the fires burning on screen (fire, fuel_sheet ignite, bonfire, path sheets, burning actors);
    // smashes: molotov landings; coughs: room-smoke reactions; scars: what a shot leaves on the ground (for stage.aftermath, by carry.mjs).
    const B45 = {
      bangs: (S) => blastsOf(S).map((b) => ({ t: b.t, x: b.x, y: b.cy, R: b.R, kind: b.kind })),
      ignitions(S) {
        const out = [];
        for (const ob of S.objs || []) {
          const o = ob.o; if (!o) continue;
          if (o.type === "fuel_sheet" && o.ignite && Number.isFinite(o.ignite.at)) { const bb = (o.poly || []).reduce((m, p) => [Math.min(m[0], p[0]), Math.max(m[1], p[0])], [1e9, -1e9]); out.push({ t: o.ignite.at, x: (o.ignite.from || o.from || [960])[0], y: (o.ignite.from || o.from || [0, 800])[1], w: bb[1] - bb[0], kind: o._mol45 ? "molotov" : "sheet" }); }
          if (o.type === "flame_jet") for (const bu of o.bursts || (o.at != null ? [[o.at, o.until ?? o.at + 1]] : [])) if (Array.isArray(bu)) out.push({ t: bu[0], x: null, y: null, w: 120, kind: "jet", actor: o.actor });
        }
        for (const A of S.list || []) for (const T of A._lit45 || []) out.push({ t: T, x: null, y: null, w: 10, kind: "rag", actor: A.key });
        return out.sort((a, b) => a.t - b.t);
      },
      fires(S, dur) {
        const out = [], end = (dur ?? S.shotDur ?? 4) + 1;
        for (const ob of S.objs || []) {
          const o = ob.o; if (!o) continue;
          if (o.type === "fire" && Number.isFinite(o.x)) out.push({ x: o.x, y: o.y, w: (o.w ?? 60) * (o.gas ? 0.3 : 1), t0: o.at ?? 0, t1: o.until ?? end });
          else if (o.type === "fuel_sheet" && o.ignite) { const bb = (o.poly || []).reduce((m, p) => [Math.min(m[0], p[0]), Math.max(m[1], p[0]), m[2] + p[1] / o.poly.length], [1e9, -1e9, 0]); out.push({ x: (bb[0] + bb[1]) / 2, y: bb[2], w: bb[1] - bb[0], t0: o.ignite.at ?? 0, t1: o.ignite.die ? o.ignite.die[0] + (o.ignite.die[1] ?? 2) : end }); }
          else if (o.type === "bonfire" && Number.isFinite(o.x)) out.push({ x: o.x, y: o.y, w: o.w ?? 120, t0: o.at ?? 0, t1: o.until ?? end });
        }
        return out;
      },
      smashes: (S) => (S.objs || []).filter((ob) => ob.o && ob.o.type === "__burst45").map((ob) => ({ t: ob.o.at, x: ob.o.x, y: ob.o.y })),
      throws: (S) => (S.objs || []).filter((ob) => ob.o && ob.o.type === "__fly45").map((ob) => ({ t: ob.o.at, x: ob.o.from[0], y: ob.o.from[1], kind: ob.o.kind, lit: !!ob.o.lit })),
      smokes: (S) => (S.objs || []).filter((ob) => ob.o && ob.o.type === "smoke_grenade").map((ob) => ({ t: ob.o.at ?? 0, x: ob.o.x, y: ob.o.y, dur: ob.o.dur ?? 12 })),
      coughs: (S) => (S._b45smoke || []).slice(),
      warn: (S) => (S._b45warn || []).slice(),
      // what this shot leaves on the ground at its end: [{ x, y, size, kind, t }] (kind blast / fire)
      scars(S) {
        const out = [];
        for (const b of blastsOf(S)) if (b.kind === "explosion" || b.kind === "shell") out.push({ x: Math.round(b.x), y: Math.round(b.y), size: Math.round(b.R), kind: "blast", t: b.t });
        for (const ob of S.objs || []) { const o = ob.o; if (o && o.type === "fuel_sheet" && o.ignite && o.burnt !== false && o._mol45) { const bb = (o.poly || []).reduce((m, p) => [Math.min(m[0], p[0]), Math.max(m[1], p[0]), m[2] + p[1] / o.poly.length], [1e9, -1e9, 0]); out.push({ x: Math.round((bb[0] + bb[1]) / 2), y: Math.round(bb[2]), size: Math.round(bb[1] - bb[0]), kind: "fire", t: o.ignite.at }); } }
        return out;
      },
    };
    window.H2Stage.B45 = B45;
  }
