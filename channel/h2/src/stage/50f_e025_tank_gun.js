  // ==== H2-E025 GUN BEGIN
  // ================================================================ H2-E025 v03.1 (2026-11-03): the tank's main gun fires HE into
  // the dead, and the tank runs them over. Guide: H2_SHOT_GUIDE "Main gun + run-over (v03.1)". Pieces here:
  //   OBJ main_gun   (also `gunfire { vehicle, weapon: "main" }`) a round from the 120 mm gun: muzzle fireball + blast wave + smoke
  //                  ring/cloud + dust off the ground, the tube recoils, the tank rocks back, a shell streak to `target`, an HE burst
  //   OBJ he_burst   the HE burst on the ground (also alone: "seen from the target end"): explosion + dust ring + soil + scorch;
  //                  crowds inside r are thrown back and lie still, eyes closed; between r and r2 knocked onto their backsides
  //                  and get up. `explosion { kill: { r, r2 } }` does the same crowd kill.
  //   crowd crush    C.crush = { vehicle } — the members in the tank's path go down under the hull nose as it reaches them and
  //                  lie flattened behind it; the ones just off the path are shoved down and get up; the hull bumps over them
  //   fence crush    fence { crush: { vehicle } } — the fence goes flat when the tank's nose reaches it (sideways in side view)
  // Hooks outside this block (small): drawCrowd asks C._e25 (per-member events), drawFence takes o.fallX (falls sideways).
  {
    let G25N = 0; const gid = (p) => `g25${p}${++G25N}`;
    const grad = (defs, id, stops) => { const g = el("radialGradient", { id }, defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, g); return `url(#${id})`; };
    const fx = (v) => (Math.round(v * 10) / 10).toString();
    const hsh = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const TKG = { gp: [80, -118], glen: 290, nose: 214, tail: -216, wf: 152, wr: -160, half: 103 };
    // H2-E036 F08 (motion 13): crowd `crush { vehicle }` / `flat { vehicle }` under a TRUCK (swat_truck, box_truck, army_truck, lorry, any
    // side-view road vehicle): the hull geometry comes from the vehicle's own drawing (nose / tail / wheels / under-body height) instead
    // of the tank's. A tank, and every vehicle below motion 13, keeps TKG exactly as before.
    const GEO25 = (vo) => {
      if (!vo || vo.kind === "tank" || !M13() || !VEH[vo.kind]) return TKG;
      if (vo._geo25) return vo._geo25;
      const M = VEH[vo.kind], L = M.L || 360, ws = (M.wheels || []).map((w) => w[0]), G = M.crushGeo || {};
      return (vo._geo25 = { ...TKG, nose: G.nose ?? L / 2 + 14, tail: G.tail ?? -L / 2 - 8, wf: G.wf ?? (ws.length ? Math.max(...ws) : L * 0.33), wr: G.wr ?? (ws.length ? Math.min(...ws) : -L * 0.33),
        half: G.half ?? 100, cl: G.cl ?? L / 2, ch: G.ch ?? 46, truck: true });
    };
    const firstT = (fn, t0, t1, dt) => { for (let t = t0; t <= t1 + 1e-6; t += dt || 1 / 60) if (fn(t)) return t; return null; };
    const objById = (S, id) => { const ob = S.objs.find((q) => q.o.id === id); return ob ? ob.o : null; };
    const isMainGun = (o) => o.type === "main_gun" || (o.type === "gunfire" && o.weapon === "main");

    // ---- the gun's muzzle at time t: point, screen direction of the bore, how much the bore lies in the picture plane (fs: 1 =
    // broadside, 0 = straight at / away from the camera), px per rig unit, the ground under the tank
    function muzzleAt(S, vo, t) {
      const [x, y] = tractorAt(vo, t), s = vo.s || scaleAt(S.plate, y, M13() ? x : undefined);
      if (vo.view === "front") { const e0 = clamp(keyAt(vo.elev, t, -3), -20, 10), my = TKG.gp[1] + TKG.glen * Math.sin(e0 * D2R); return { p: [x, y + my * s], dir: [0, 1], fs: 0, k: s, f: 1, ground: y, x, front: true }; }
      const G = VEH.tank.gunAt(vo, t, S, "main"), yaw = keyAt(vo.turret, t, 0), c = Math.cos(yaw * D2R), a = G.ang * D2R;
      return { p: G.p, dir: [Math.cos(a), Math.sin(a)], fs: Math.abs(c), k: G.k, f: G.f, ground: y, x, toward: Math.sin(yaw * D2R) };
    }
    // the rounds of one main_gun object: [{ t, target, tb (burst time) }]
    function roundsOf(o) {
      if (o._rounds) return o._rounds;
      const ts = o.shots || (o.at != null ? [o.at] : [0]), T = o.target, multi = Array.isArray(T) && Array.isArray(T[0]);
      return (o._rounds = ts.map((t, i) => { const tg = multi ? T[Math.min(i, T.length - 1)] : T || null; return { t, target: tg, tb: t + (o.flight ?? 0.1) }; }));
    }
    // recoil of the tube (rig units back along the bore) and the hull's rock, from the rounds that name this tank
    function recoilAt(vo, t) { let r = 0; for (const g of vo._g25 || []) { const u = t - g.t; if (u < 0 || u > 0.9) continue; r = Math.max(r, u < 0.05 ? 26 * (u / 0.05) : 26 * (1 - smooth((u - 0.05) / 0.8))); } return r; }
    function rockAt(vo, t) {
      if (vo.view === "front") return 0;
      let a = 0;
      for (const g of vo._g25 || []) { const u = t - g.t; if (u >= 0 && u < 2.4) a += -(g.amp ?? 2.2) * g.c * Math.exp(-u * 2.6) * Math.sin(2 * Math.PI * 1.35 * u); }
      for (const b of vo._b25 || []) { const u = t - b.t; if (u >= 0 && u < 0.9) a += b.sg * (b.amp ?? 0.9) * (u < 0.3 ? Math.sin((Math.PI * u) / 0.3) : -0.35 * Math.exp(-(u - 0.3) * 6) * Math.sin(((u - 0.3) * Math.PI) / 0.2)); }
      return a;
    }

    // ---- the tank: split the 120 mm tube from the mantlet (it slides back under it), rock on the suspension, front-view hop
    {
      const T = VEH.tank, mk0 = T.make, dr0 = T.draw, rk0 = T.rock;
      T.make = function (V, o, P) {
        const r = mk0.call(this, V, o, P);
        if (V.gun && !V.tube) { const kids = Array.from(V.gun.children || V.gun.childNodes || []), mant = kids[0]; V.tube = el("g", {}, V.gun); kids.slice(1).forEach((k) => V.tube.appendChild(k)); if (mant) V.gun.appendChild(mant); }
        return r;
      };
      T.draw = function (V, o, t, k) {
        const r = dr0.call(this, V, o, t, k), rec = recoilAt(o, t);
        if (V.tube) V.tube.setAttribute("transform", rec > 0.01 ? `translate(${(-rec).toFixed(2)},0)` : "");
        if (o.view === "front" && V.fbore) {
          const hop = Math.min(1, rec / 26) * 3.2;
          V.body.setAttribute("transform", `translate(0,${((k.vib || 0) - hop).toFixed(2)})`);
          if (rec > 0.01) V.fbore.setAttribute("transform", V.fbore.getAttribute("transform") + ` scale(${(1 - 0.22 * rec / 26).toFixed(3)})`);
        }
        return r;
      };
      T.rock = (o, t) => (rk0 ? rk0(o, t) : 0) + rockAt(o, t);
    }

    // ---- OBJ main_gun: { vehicle, at | shots: [t…], target?: [x, y] | [[x, y]…] (per shot), flight? (0.1 s: burst = t + flight),
    //   size? (1: muzzle blast), smoke? (true), dust? (true), streak? (true), burst?: false | { size, r, r2, … he_burst fields },
    //   shake?: true | amp, flash?: true, rock? (deg, 2.2) }
    function makeMainGun(g, o) {
      const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
      const E = { g }, id = gid("m"), defs = el("defs", {}, g);
      const smk = grad(defs, id + "s", [[0, "#d6d0c4", 1], [0.5, "#c4bdaf", 0.92], [0.8, "#aea696", 0.45], [1, "#a39b8b", 0]]);
      const dst = grad(defs, id + "d", [[0, "#cdb994", 0.9], [0.6, "#bba57e", 0.6], [1, "#a9946d", 0]]);
      const hal = grad(defs, id + "h", [[0, "#fff8d8", 0.95], [0.35, "#ffcf5a", 0.6], [1, "#ff8a2a", 0]]);
      E.dust = Array.from({ length: 16 }, () => el("circle", { fill: dst, opacity: 0 }, g));
      E.smoke = Array.from({ length: 22 }, () => el("circle", { fill: smk, opacity: 0 }, g));
      E.trail = el("path", { fill: "none", stroke: "#dcd6ca", "stroke-linecap": "round", opacity: 0 }, g);
      E.wave = el("ellipse", { fill: "none", stroke: "#fffbe8", opacity: 0 }, g);
      E.halo = el("circle", { fill: hal, opacity: 0 }, g);
      E.fire = el("path", { fill: "#ff9a2a", stroke: "#b8361a", "stroke-linejoin": "round", opacity: 0 }, g);
      E.star = el("path", { fill: "#ffd84a", opacity: 0 }, g);
      E.core = el("path", { fill: "#fffdf2", opacity: 0 }, g);
      E.trO = el("path", { fill: "none", stroke: "#ff9a3a", "stroke-linecap": "round", opacity: 0 }, g);
      E.trI = el("path", { fill: "none", stroke: "#fffbe0", "stroke-linecap": "round", opacity: 0 }, g);
      return E;
    }
    function drawMainGun(E, o, t, on, S) {
      const off = () => { [E.trail, E.wave, E.halo, E.fire, E.star, E.core, E.trO, E.trI].forEach((e) => e.setAttribute("opacity", 0)); E.dust.forEach((e) => e.setAttribute("opacity", 0)); E.smoke.forEach((e) => e.setAttribute("opacity", 0)); };
      const vo = on ? objById(S, o.vehicle) : null;
      if (!vo) return off();
      const R = roundsOf(o); let ri = -1; for (let i = 0; i < R.length; i++) if (R[i].t <= t) ri = i;
      if (ri < 0) return off();
      const rd = R[ri], a = t - rd.t, M = muzzleAt(S, vo, rd.t), S0 = (o.size ?? 1) * M.k, d = M.dir, pp = [-d[1], d[0]], fs = M.fs, h = (i, k) => hsh(i + ri * 31, k);
      const at = (c, al, ac) => [c[0] + d[0] * al + pp[0] * ac, c[1] + d[1] * al + pp[1] * ac];
      // fireball: a spiky star stretched along the bore (round when the gun points at the camera), yellow inside, a white core
      if (a < 0.12) {
        const g0 = 0.65 + 0.35 * Math.min(1, a / 0.03), fade = a < 0.05 ? 1 : 1 - (a - 0.05) / 0.07, c = at(M.p, (8 + 10 * fs) * S0, 0), N = 11;
        const star = (k, j) => { let s = ""; for (let i = 0; i < N * 2; i++) { const th = (i / (N * 2)) * Math.PI * 2, out = i % 2 === 0, fw = Math.max(0, Math.cos(th)); const r = (out ? 1 + 3.6 * fs * fw * fw + 0.35 * h(i, j) : 0.55 + 1.1 * fs * fw) * (24 + 30 * (1 - fs)) * S0 * k * g0; const q = at(c, Math.cos(th) * r, Math.sin(th) * r * (0.62 + 0.38 * (1 - fs))); s += (i ? " L" : "M") + fx(q[0]) + "," + fx(q[1]); } return s + " Z"; };
        E.fire.setAttribute("d", star(1, 1)); E.fire.setAttribute("stroke-width", fx(1.2 * S0)); E.fire.setAttribute("opacity", fade.toFixed(3));
        E.star.setAttribute("d", star(0.62, 2)); E.star.setAttribute("opacity", fade.toFixed(3));
        E.core.setAttribute("d", star(0.3, 3)); E.core.setAttribute("opacity", Math.min(1, fade * 1.3).toFixed(3));
        E.halo.setAttribute("cx", fx(c[0])); E.halo.setAttribute("cy", fx(c[1])); E.halo.setAttribute("r", fx((100 + 130 * (1 - fs)) * S0)); E.halo.setAttribute("opacity", (0.75 * fade).toFixed(3));
      } else [E.fire, E.star, E.core, E.halo].forEach((e) => e.setAttribute("opacity", 0));
      // blast wave: a thin white ring racing out from the muzzle
      if (a < 0.32) { const u = a / 0.32, rx = (24 + 270 * Math.sqrt(u)) * S0; E.wave.setAttribute("cx", fx(M.p[0] + d[0] * fs * 20 * S0)); E.wave.setAttribute("cy", fx(M.p[1] + d[1] * fs * 20 * S0)); E.wave.setAttribute("rx", fx(rx)); E.wave.setAttribute("ry", fx(rx * (0.5 + 0.5 * (1 - fs)))); E.wave.setAttribute("stroke-width", fx((2.6 * (1 - u) + 0.4) * S0)); E.wave.setAttribute("opacity", (0.85 * Math.pow(1 - u, 1.5)).toFixed(3)); }
      else E.wave.setAttribute("opacity", 0);
      // smoke: a ring of puffs round the bore (edge-on in side view, a full ring head-on) racing forward, + a forward cloud; drifts up
      const life = o.smokeLife ?? 4.5, wind = o.wind ?? 10;
      E.smoke.forEach((c, i) => {
        if (o.smoke === false || a > life) return c.setAttribute("opacity", 0);
        const e1 = 1 - Math.exp(-a * 8), e2 = 1 - Math.exp(-a * 4.5), w = 0.75 + 0.5 * h(i, 4);
        let q, r;
        if (i < 12) { const ph = (i / 12) * Math.PI * 2 + 0.3, rr = (52 * e1 + 14 * a) * S0, cen = at(M.p, (10 + 60 * e2) * fs * S0, 0); q = [cen[0] + pp[0] * Math.cos(ph) * rr + d[0] * Math.sin(ph) * rr * (0.22 + 0.78 * (1 - fs)), cen[1] + pp[1] * Math.cos(ph) * rr + d[1] * Math.sin(ph) * rr * (0.22 + 0.78 * (1 - fs))]; if (fs < 0.3) q = [cen[0] + Math.cos(ph) * rr, cen[1] + Math.sin(ph) * rr * 0.9]; r = (12 + 21 * Math.sqrt(a)) * S0 * w; }
        else { const k2 = i - 12, dist = (30 + (110 + 90 * h(i, 5)) * e2) * S0 * Math.max(fs, 0.15), lat = (h(i, 6) - 0.5) * 90 * e2 * S0 * (1 + (1 - fs)); q = at(M.p, dist, lat); r = (20 + (34 + 8 * (k2 % 3)) * Math.sqrt(a)) * S0 * w; }
        q = [q[0] + wind * a * (0.6 + h(i, 7)), q[1] - (6 + 12 * h(i, 8)) * a * S0];
        const al = (i < 12 ? 0.85 : 0.8) * Math.min(1, a / 0.03) * Math.pow(1 - a / life, 1.1);
        c.setAttribute("cx", fx(q[0])); c.setAttribute("cy", fx(q[1])); c.setAttribute("r", fx(r)); c.setAttribute("opacity", al.toFixed(3));
      });
      // dust kicked up off the ground under the gun (side view: under and ahead of the muzzle; head-on: both sides of the hull)
      E.dust.forEach((c, i) => {
        const b = a - 0.03 - 0.02 * h(i, 9), lf = 3.2;
        if (o.dust === false || b < 0 || b > lf) return c.setAttribute("opacity", 0);
        const e = 1 - Math.exp(-b * 3.2), w = 0.7 + 0.6 * h(i, 10); let x, y;
        if (M.front) { const sd = i % 2 ? 1 : -1; x = M.x + sd * (TKG.half * 1.05 + (20 + 150 * h(i, 11)) * e) * S0 / (o.size ?? 1); y = M.ground + (2 + 10 * h(i, 12)) * S0 - (6 + 26 * h(i, 13)) * e * S0; }
        else { const ux = M.p[0] - d[0] * 40 * S0 * fs, sp = (h(i, 11) - 0.35) * 2; x = ux + sp * (60 + 250 * e) * S0 * Math.max(0.5, fs); y = M.ground - (4 + 36 * h(i, 13) * e) * S0 + (h(i, 12) - 0.5) * 10 * S0; }
        c.setAttribute("cx", fx(x + wind * b)); c.setAttribute("cy", fx(y)); c.setAttribute("r", fx((12 + 32 * Math.sqrt(b)) * S0 * w)); c.setAttribute("opacity", (0.72 * Math.min(1, b / 0.06) * Math.pow(1 - b / lf, 1.2)).toFixed(3));
      });
      // the shell streak: muzzle → target in `flight` s (no target: straight on out of frame), then a thin fading trail
      const fl = o.flight ?? 0.1, T = rd.target, p0 = at(M.p, 6 * S0 * fs, 0), stk = o.streak !== false && !(M.front && !T); // head-on with no target: the round comes at the camera (no streak)
      const end = T || [p0[0] + d[0] * 2600, p0[1] + d[1] * 2600];
      if (stk && a <= fl) {
        const u = clamp(a / fl, 0, 1), hd = Math.min(1, u * 1.05 + 0.08), tl = Math.max(0, hd - 0.42), P = (v) => [p0[0] + (end[0] - p0[0]) * v, p0[1] + (end[1] - p0[1]) * v];
        const dd = `M${fx(P(tl)[0])},${fx(P(tl)[1])} L${fx(P(hd)[0])},${fx(P(hd)[1])}`;
        E.trO.setAttribute("d", dd); E.trI.setAttribute("d", dd); E.trO.setAttribute("stroke-width", fx(3.6 * S0)); E.trI.setAttribute("stroke-width", fx(1.5 * S0)); E.trO.setAttribute("opacity", 0.9); E.trI.setAttribute("opacity", 1);
      } else { E.trO.setAttribute("opacity", 0); E.trI.setAttribute("opacity", 0); }
      if (stk && a > fl * 0.5 && a < fl + 0.6) { E.trail.setAttribute("d", `M${fx(p0[0])},${fx(p0[1])} L${fx(end[0])},${fx(end[1])}`); E.trail.setAttribute("stroke-width", fx(1.6 * S0)); E.trail.setAttribute("opacity", (0.5 * clamp(1 - (a - fl) / 0.6, 0, 1)).toFixed(3)); }
      else E.trail.setAttribute("opacity", 0);
    }
    OBJ.main_gun = { make: (g, o) => makeMainGun(g, o), draw: (E, o, t, on, S) => drawMainGun(E, o, t, on, S) };
    { const gm = OBJ.gunfire.make, gd = OBJ.gunfire.draw; OBJ.gunfire = { ...OBJ.gunfire, make: (g, o) => (o.weapon === "main" ? makeMainGun(g, o) : gm(g, o)), draw: (E, o, t, on, S) => (o.weapon === "main" ? drawMainGun(E, o, t, on, S) : gd(E, o, t, on, S)) }; }

    // ---- OBJ he_burst: { x, y (the ground where it lands), at, size? (1 = fireball ≈ 2.3 m at that depth; px = 120 × scale),
    //   r? (kill radius px along the ground, 1.15 × fireball), r2? (knock-down radius, 2.1 ×), flat? (2.2: depth weighs that much
    //   more), crowds?: false | [crowd indices], debris?, smoke? (s, 6), scorch? (true), shake?: true | amp, flash?: true, seed? }
    // Sorted with the actors at its ground y (the dead in front of it stay in front of the fireball); the scorch lies on the ground.
    const burstR = (S, o) => (o.size ?? 1) * 120 * (o.s || scaleAt(S.plate, o.y));
    function makeBurst(g, o) {
      const S = o._stage, R = burstR(S, o), E = { g, R }, id = gid("b"), defs = el("defs", {}, g), r = rng(hash("he" + (o.seed ?? 0) + (o.x | 0) + (o.y | 0)));
      const dst = grad(defs, id + "d", [[0, "#c8b38c", 0.9], [0.6, "#b49e78", 0.55], [1, "#a38e69", 0]]);
      E.scorchG = el("g", {}, S && S.back ? S.back : g);
      const sc = grad(el("defs", {}, E.scorchG), id + "c", [[0, "#17130f", 1], [0.55, "#221c17", 0.85], [0.8, "#2c2520", 0.5], [1, "#3a312a", 0]]);
      E.scorch = el("ellipse", { cx: o.x, cy: o.y, rx: fx(R * 0.85), ry: fx(R * 0.2), fill: sc, opacity: 0 }, E.scorchG);
      E.low = Array.from({ length: 7 }, (_, i) => ({ c: el("ellipse", { fill: dst, opacity: 0 }, g), dx: (i - 3) * 0.32 + (r() - 0.5) * 0.2, w: 0.8 + r() * 0.5 }));
      E.subG = el("g", {}, g);
      E.x = { x: o.x, y: o.y - R * 0.45, at: o.at ?? 0, size: R, debris: o.debris ?? 7, ring: true, smoke: o.smoke ?? 4.5, seed: o.seed ?? 0, front: false, _stage: S };
      E.X = OBJ.explosion.make(E.subG, E.x);
      E.ring = Array.from({ length: 18 }, (_, i) => ({ c: el("circle", { fill: dst, opacity: 0 }, g), ph: (i / 18) * Math.PI * 2 + r() * 0.3, w: 0.7 + r() * 0.6 }));
      E.soil = Array.from({ length: 16 }, () => ({ c: el("path", { d: "M-1,-0.7 L0.9,-1 L1.1,0.6 L-0.8,0.9 Z", fill: "#3e3226", stroke: INK, "stroke-width": 0.2, opacity: 0 }, g), vx: (r() - 0.5) * 2.6, vy: 1.2 + r() * 1.8, sz: 3 + r() * 5, sp: (r() - 0.5) * 900, land: (r() - 0.3) * 0.25 }));
      E.spray = el("path", { fill: "none", stroke: "#4a3b2c", "stroke-linecap": "round", opacity: 0 }, g);
      o._z = o.y;
      return E;
    }
    function drawHeBurst(E, o, t, on) { // own name: a block-level drawBurst replaced the debris-burst helper above (sloppy-mode hoisting)
      const a = t - (o.at ?? 0), R = E.R, x = o.x, y = o.y;
      E.scorch.setAttribute("opacity", on && o.scorch !== false && a > 0.04 ? (0.95 * Math.min(1, (a - 0.04) / 0.15)).toFixed(3) : 0);
      o._z = o.z ?? y;
      OBJ.explosion.draw(E.X, E.x, t, on);
      const live = on && a >= 0;
      E.low.forEach((L, i) => { const b = a - 0.08 - i * 0.03, lf = o.smoke ?? 6; if (!live || b < 0 || b > lf) return L.c.setAttribute("opacity", 0); const e = 1 - Math.exp(-b * 2.2), rx = R * L.w * (0.5 + 1.1 * e); L.c.setAttribute("cx", fx(x + L.dx * R * (1 + 1.6 * e) + 12 * b)); L.c.setAttribute("cy", fx(y - R * 0.12 * (0.5 + e))); L.c.setAttribute("rx", fx(rx)); L.c.setAttribute("ry", fx(rx * 0.36)); L.c.setAttribute("opacity", (0.6 * Math.min(1, b / 0.12) * Math.pow(1 - b / lf, 1.1)).toFixed(3)); });
      E.ring.forEach((P, i) => { if (!live || a > 3.2) return P.c.setAttribute("opacity", 0); const e = 1 - Math.exp(-a * 3.6), rho = R * (0.35 + 1.9 * e); P.c.setAttribute("cx", fx(x + Math.cos(P.ph) * rho + 8 * a)); P.c.setAttribute("cy", fx(y + Math.sin(P.ph) * rho * 0.22 - R * 0.1 * e)); P.c.setAttribute("r", fx(R * P.w * (0.16 + 0.26 * Math.sqrt(a)))); P.c.setAttribute("opacity", (0.7 * Math.min(1, a / 0.05) * Math.pow(1 - a / 3.2, 1.2)).toFixed(3)); });
      const k = R / 150, g = 2400 * k;
      E.soil.forEach((D) => { if (!live || a > 2.4) return D.c.setAttribute("opacity", 0); const vx = D.vx * 380 * k, vy = D.vy * 520 * k, tl = (2 * vy) / g, b = Math.min(a, tl); const px = x + vx * b, py = y - R * 0.2 - vy * b + 0.5 * g * b * b + (a > tl ? D.land * R * 0.2 : 0); D.c.setAttribute("transform", `translate(${fx(px)},${fx(Math.min(py, y + D.land * R * 0.2))}) rotate(${fx(D.sp * b)}) scale(${fx(D.sz * k * 1.6)})`); D.c.setAttribute("opacity", a > 1.8 ? ((2.4 - a) / 0.6).toFixed(3) : 1); });
      if (live && a > 0.05 && a < 0.5) { let d = ""; for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (i - 2.5) * 0.3, L = R * (0.6 + 0.9 * Math.sin(Math.min(1, (a - 0.05) / 0.3) * Math.PI / 2)) * (0.7 + 0.3 * hsh(i, 3)), L0 = L * Math.max(0, (a - 0.15) / 0.35); d += `M${fx(x + Math.cos(an) * L0 * 0.5)},${fx(y - R * 0.2 + Math.sin(an) * L0)} L${fx(x + Math.cos(an) * L * 0.5)},${fx(y - R * 0.2 + Math.sin(an) * L)} `; } E.spray.setAttribute("d", d); E.spray.setAttribute("stroke-width", fx(2.6 * k)); E.spray.setAttribute("opacity", (0.85 * (1 - a / 0.5)).toFixed(3)); }
      else E.spray.setAttribute("opacity", 0);
    }
    OBJ.he_burst = { make: (g, o) => makeBurst(g, o), draw: (E, o, t, on) => drawHeBurst(E, o, t, on) };

    // ---- per-member crowd events (C._e25ev[i] = sorted [{ t (crowd clock), kind: kill|knock|crush, … }]; drawCrowd asks C._e25)
    const addEv = (C, i, e) => { (C._e25ev[i] ||= []).push(e); };
    const zJ0 = (z) => joints(z ? POSE.z_stand() : POSE.stand());
    const faceOf = (m, cs) => (cs.mv && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.phased && cs.P.face !== undefined ? phaseFace(cs.P, cs.x, m.face) : cs.dir || m.face);
    const SHUT = { eyes: "closed", mouth: "none", noBlink: true };
    function groundPuff(F, show, tau, w) {
      if (!F._d25) F._d25 = el("ellipse", { cx: 0, cy: 0, fill: "#cdbf9e" }, F.g);
      if (!show || tau < 0 || tau > 0.8) return F._d25.setAttribute("opacity", 0);
      F._d25.setAttribute("cx", fx(w || 0)); F._d25.setAttribute("rx", fx(12 + 30 * tau)); F._d25.setAttribute("ry", fx(3 + 7 * tau)); F._d25.setAttribute("cy", fx(-2 - 7 * tau)); F._d25.setAttribute("opacity", (0.6 * (1 - tau / 0.8)).toFixed(3));
    }
    // r6 (owner 2026-11-03: "crushed bodies poke out at the track ends"): the x extent of a pose (figure units, face 1), and a clip
    // that cuts a crushed body away inside the tank's ground footprint (x0..x1, from ytop down; stage px) — set in the member's own
    // units (its transform is translate + scale only), so a head or feet never show under the raised idler / sprocket while the
    // hull covers the rest; outside the footprint (in front of the nose, behind the tail) the body shows
    const spanX = (J) => { let a = 1e9, b = -1e9; const P = (q) => { if (q) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); } }; [J.hip, J.neck, J.sh].forEach(P); ["knee", "foot", "toe", "elbow", "hand"].forEach((k) => (J[k] || []).forEach(P)); if (J.head && J.head.c) { a = Math.min(a, J.head.c[0] - 11); b = Math.max(b, J.head.c[0] + 11); } return [a - 3, b + 3]; };
    function footClip(F, x0, x1, ytop) {
      const g = F.g, tr = g.getAttribute("transform") || ""; let tx = 0, ty = 0, sx = 1, sy = 1, ok = true;
      tr.replace(/(translate|scale|rotate|matrix|skewX|skewY)\(([^)]*)\)/g, (_, k, a) => { const v = a.split(/[\s,]+/).filter(Boolean).map(Number); if (k === "translate") { tx += sx * v[0]; ty += sy * (v[1] || 0); } else if (k === "scale") { sx *= v[0]; sy *= v.length > 1 ? v[1] : v[0]; } else ok = false; return ""; });
      if (!ok || !sx || !sy || !isFinite(tx + ty + x0 + x1 + ytop)) { g.removeAttribute("clip-path"); return; }
      if (!F._cp25) { F._cp25 = gid("cp"); const cp = el("clipPath", { id: F._cp25 }, el("defs", {}, g)); F._cpp25 = el("path", { "clip-rule": "evenodd" }, cp); }
      const a = (x0 - tx) / sx, b = (x1 - tx) / sx, c = (ytop - ty) / sy, d = (ytop + 1e4 - ty) / sy, B = 1e6;
      F._cpp25.setAttribute("d", `M${-B},${-B} H${B} V${B} H${-B} Z M${fx(Math.min(a, b))},${fx(Math.min(c, d))} H${fx(Math.max(a, b))} V${fx(Math.max(c, d))} H${fx(Math.min(a, b))} Z`);
      g.setAttribute("clip-path", `url(#${F._cp25})`);
    }
    function memberHook(C, m, mi, tz, plate, z) {
      const ev = C._e25ev[mi];
      if (!ev) return null;
      if (m.F._cp25) m.F.g.removeAttribute("clip-path"); // drawCrushed sets it again while it is crushed
      let sh = 0, dx = 0, dy = 0;
      for (const e of ev) {
        if (e.kind === "flat") { drawFlat(C, m, e, plate, z, tz); return true; }
        if (e.kind === "flatDead") { if (e.t0 === undefined) flatDeadAt(C, m, mi, e); if (e.t0 == null || tz < e.t0) return null; drawFlat(C, m, e, plate, z, tz); return true; }
        if (tz < e.t) break;
        const cs = crowdState(C, m, e.t - sh), p0 = [cs.x + dx, cs.y + dy], f0 = faceOf(m, cs), ms = scaleAt(plate, p0[1], p0[0], C.ground) * (C.scale || 1), tau = tz - e.t;
        if (e.kind === "knock") { const D = e.fall + e.sit + e.rise; if (tau < D) { drawKnock(m, e, tau, p0, f0, ms, z); return true; } sh += D; dx += e.px; dy += e.py; continue; }
        if (e.kind === "kill") drawThrown(m, e, tau, p0, f0, ms, z);
        else drawCrushed(C, m, e, tau, p0, f0, ms, z, tz);
        return true;
      }
      if (m.F._d25) m.F._d25.setAttribute("opacity", 0);
      return sh || dx || dy ? { tz: tz - sh, dx, dy } : null;
    }
    // r6: crowd `flat: { lie?: "lie_back"|"lie_side"|"lie_front" (or lies: [per member]), vehicle?: "<tank id>" }` — the dead ALREADY
    // run over (a later shot of a crush): lying flattened (×1.05 / ×0.7) where they stand, eyes closed, still. With `vehicle` a body
    // the tank's footprint still touches stays hidden under it, and shows (dust puff) once the tank has wholly left it.
    // H2-E036 fix pass (motion 13): crowd `crush: { vehicle, dead: true }` — the members ALREADY killed (a fire / a kill wave) where the
    // truck's footprint rolls over the spot they lie on: hidden under it from that moment, then shown flattened (dust puff) once it has
    // left — never driven through as if not there. Resolved at the first draw (the kill times need the shot's objects).
    function flatDeadAt(C, m, mi, e) {
      e.t0 = null; const KL = C.kill ? crowdKills(C, e.mem) : null, Kk = KL && KL[mi]; if (!Kk) return;
      const cs = crowdState(C, m, Kk.t), vo = e.vo, f = vo.face || 1, T1 = e.S.shotDur + 0.5, K = e.K;
      e.x = cs.x; e.y = cs.y; e.face = cs.mv && cs.mv.u < 1 ? (cs.mv.tx > cs.mv.sx ? 1 : -1) : cs.dir || m.face || 1;
      const tc = firstT((t) => { if (crowdClock(C, t) < Kk.t) return false; const [vx, vy] = tractorAt(vo, t), vs = vo.s || scaleAt(e.S.plate, vy, vx), dy = e.y - vy;
        if (dy < -(K.band ?? 60 * vs) || dy > (K.near ?? 10 * vs)) return false;
        return (vx + f * GEO25(vo).nose * vs - (e.x - f * 8 * vs)) * f >= 0 && (e.x - (vx + f * GEO25(vo).tail * vs)) * f >= 0; }, 0, T1);
      if (tc != null) e.t0 = crowdClock(C, tc);
    }
    function drawFlat(C, m, e, plate, z, tz) {
      const cs = e.x != null ? null : crowdState(C, m, 0), x = e.x ?? cs.x, y = e.y ?? cs.y, f0 = e.face || m.face || 1, ms = scaleAt(plate, y, x, C.ground) * (C.scale || 1), J = joints(POSE[e.lie] ? POSE[e.lie]() : POSE.lie_back()); // e.x / e.y / e.face: flatDead (H2-E036)
      const sp = spanX(J), k = f0 * ms * 1.05, b0 = x + Math.min(k * sp[0], k * sp[1]), b1 = x + Math.max(k * sp[0], k * sp[1]);
      const foot = (t) => { const [vx, vy] = tractorAt(e.vo, t), vs = e.vo.s || scaleAt(e.S.plate, vy, M13() ? vx : undefined), hw = (e.vo.view === "front" ? (GEO25(e.vo).truck ? GEO25(e.vo).half : 104) : (GEO25(e.vo).cl ?? 206)) * vs; return { c0: vx - hw, c1: vx + hw, vy, vs, on: vx + hw > b0 - 20 * ms && vx - hw < b1 + 20 * ms }; };
      let F = null; if (e.vo) { F = foot(tz); if (e.tRev === undefined) { e.tRev = null; let was = false; for (let t = 0; t <= e.S.shotDur + 0.5; t += 1 / 60) { const q = foot(t).on; if (was && !q) { e.tRev = t; break; } was = was || q; } } }
      m.cy = F && F.on ? Math.min(y, F.vy - 1) : y;
      draw(m.F, { x, y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", exprOver: SHUT, t: tz, noShadow: false });
      m.F.g.setAttribute("transform", m.F.g.getAttribute("transform") + " scale(1.050,0.700)");
      if (m.F._puff) bodyPuff(m.F, null, -1, false);
      groundPuff(m.F, e.tRev != null, tz - (e.tRev ?? 1e9), (sp[0] + sp[1]) / 2);
      if (F) footClip(m.F, F.on ? Math.min(F.c0, b0 - 20 * ms) : F.c0, F.on ? Math.max(F.c1, b1 + 20 * ms) : F.c1, F.on ? Math.min(F.vy - (GEO25(e.vo).ch ?? 62) * F.vs, y - 50 * ms) : F.vy - (GEO25(e.vo).ch ?? 62) * F.vs);
    }
    // knocked down (the edge of a blast, shoved aside by the hull): driven back, sits down hard, eyes open, scrambles up
    function drawKnock(m, e, tau, p0, f0, ms, z) {
      const u = smooth(clamp(tau / 0.45, 0, 1)), x = p0[0] + e.px * u, y = p0[1] + e.py * u;
      let J;
      if (tau < e.fall + e.sit) J = downJ("sit", tau, zJ0(z), e.fall);
      else { const v = clamp((tau - e.fall - e.sit) / e.rise, 0, 1), A0 = joints(RISE.sit[0]), B = joints(RISE.sit[1]), Cc = joints(POSE.crouch()), Z = zJ0(z); J = v < 0.4 ? blendJ(A0, B, smooth(v / 0.4)) : v < 0.72 ? blendJ(B, Cc, smooth((v - 0.4) / 0.32)) : blendJ(Cc, Z, smooth((v - 0.72) / 0.28)); }
      m.cy = y;
      draw(m.F, { x, y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", t: tau, noShadow: false });
      bodyPuff(m.F, J, tau, e.puff !== false);
      groundPuff(m.F, true, tau - e.fall * 0.7, 0);
    }
    // killed by the HE burst: lifted off the feet and thrown back away from it, tumbling, lands flat, a bounce, lies still
    function drawThrown(m, e, tau, p0, f0, ms, z) {
      const s0 = e.u0, hh = e.h, Dx = (30 + 150 * s0) * ms * (0.8 + 0.4 * hh) * (e.thr ?? 1), H = (20 + 80 * s0) * ms * (0.7 + 0.6 * hh), fl = 0.4 + 0.35 * s0, face = -e.dir;
      const spin = 80 + (s0 > 0.55 ? 360 : 0) + 30 * hh;
      let x, y, J, lift = 0;
      const lie = joints(POSE[e.lie]());
      if (tau < fl) {
        const u = tau / fl, ee = 1 - Math.pow(1 - u, 1.7);
        x = p0[0] + e.dir * Dx * ee; y = p0[1] + e.dy * ee; lift = H * 4 * u * (1 - u);
        const fb = joints({ ...POSE.fall_back(), rot: -spin * ee, pivot: [0, -50] });
        J = u > 0.75 && spin < 200 ? blendJ(fb, lie, smooth((u - 0.75) / 0.25)) : fb;
        if (spin >= 200 && u > 0.8) J = blendJ(fb, lie, smooth((u - 0.8) / 0.2));
      } else {
        const b = tau - fl; x = p0[0] + e.dir * Dx; y = p0[1] + e.dy; lift = b < 0.22 ? Math.sin((b / 0.22) * Math.PI) * 6 * ms * (0.5 + s0) : 0; J = lie;
      }
      m.cy = y;
      draw(m.F, { x, y: y - lift, s: ms, face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.12 ? SHUT : null, t: tau, noShadow: tau < fl });
      bodyPuff(m.F, J, tau, true);
      groundPuff(m.F, true, tau - fl, -10);
    }
    // run over: the hull nose catches it (it folds back / forward under the front), it lies flattened under and behind the tracks
    function drawCrushed(C, m, e, tau, p0, f0, ms, z, tz) {
      const vo = e.vo, S = e.S, tS = e.tc + tau; // shot time (≈ crowd clock past the hit)
      const [vx, vy] = tractorAt(vo, tS), vs = vo.s || scaleAt(S.plate, vy, M13() ? vx : undefined), fT = e.f;
      let x = p0[0], y = p0[1];
      if (e.front) { // head-on: drops below the hull front, then it is under the tank
        const J = downJ("fold", tau, zJ0(z), 0.35);
        // r6: under a TURNING tank (e.foot from block "COAX+TURN"): it is dragged wholly inside the hull's current footprint as it
        // folds (never a head or feet out past the track ends) and cut away under it
        const Ft = e.foot ? e.foot(tS) : null;
        if (Ft) { const sp = spanX(J), k = f0 * ms, lo = Math.min(k * sp[0], k * sp[1]), hi = Math.max(k * sp[0], k * sp[1]), m2 = 8 * ms; let xc = x; if (xc + hi > Ft.x1 - m2) xc = Ft.x1 - m2 - hi; if (xc + lo < Ft.x0 + m2) xc = Ft.x0 + m2 - lo; x = lerp(x, xc, smooth(clamp(tau / 0.35, 0, 1))); }
        m.cy = Math.min(y, vy - 1);
        draw(m.F, { x, y: y + Math.min(1, tau / 0.35) * 6 * ms, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.18 ? SHUT : null, t: tau, noShadow: false });
        bodyPuff(m.F, J, tau, true); groundPuff(m.F, false, -1);
        if (Ft) footClip(m.F, Ft.x0, Ft.x1, Ft.y);
        return;
      }
      // r6: it comes to rest WHOLLY under the hull (its leading end behind the idler) by the time it lies flat — dragged under as
      // it folds — and is cut away inside the track footprint, so it shows only as the sprocket rolls off it, flat behind the tank
      const G25 = GEO25(vo), FOLD = 0.42, CL = G25.cl ?? 206, lieK = e.style === "fwd" ? "lie_front" : e.style === "fold" ? "lie_side" : "lie_back";
      const nose = vx + fT * G25.nose * vs, push = clamp((nose - e.nose0) * fT, 0, 24 * ms);
      if (e.rx == null) {
        const sp = spanX(joints(POSE[lieK]())), k = f0 * ms * 1.05, tR = e.tc + FOLD, [qx, qy] = tractorAt(vo, tR), qs = vo.s || scaleAt(S.plate, qy, M13() ? qx : undefined);
        const x0 = p0[0] + fT * clamp((qx + fT * G25.nose * qs - e.nose0) * fT, 0, 24 * ms), lead = Math.max(fT * (x0 + k * sp[0]), fT * (x0 + k * sp[1])), lim = fT * (qx + fT * (CL - 14) * qs);
        e.rx = x0 - fT * Math.max(0, lead - lim);
        // it shows again only once the rear of the footprint has passed ALL of it (never half out under the sprocket): tR2, with a
        // dust puff round its middle (e.mid, figure units)
        e.bx = [e.rx + Math.min(k * sp[0], k * sp[1]), e.rx + Math.max(k * sp[0], k * sp[1])]; e.mid = (sp[0] + sp[1]) / 2;
        const far = Math.max(fT * e.bx[0], fT * e.bx[1]);
        e.tR2 = firstT((t) => { const w = tractorAt(vo, t), s2 = vo.s || scaleAt(S.plate, w[1], M13() ? w[0] : undefined); return fT * (w[0] - fT * CL * s2) >= far + 4 * ms; }, e.tc, S.shotDur + 0.5);
      }
      x = tau < FOLD ? lerp(p0[0] + fT * push, e.rx, smooth(tau / FOLD)) : e.rx;
      if (y > e.vy0 - 6 * ms) y = lerp(y, e.vy0 - 6 * ms, smooth(clamp(tau / 0.4, 0, 1))); // one in front of the track line is dragged under it
      const J = tau < FOLD ? downJ(e.style, tau, zJ0(z), FOLD) : joints(POSE[lieK]());
      const tail = vx + fT * G25.tail * vs, under = (x - tail) * fT > -10 * ms && (nose - x) * fT > -30 * ms;
      m.cy = under ? Math.min(y, vy - 1) : y;
      draw(m.F, { x, y, s: ms, face: f0, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.2 ? SHUT : null, t: tau, noShadow: false });
      if (tau > 0.38) { const k = smooth(clamp((tau - 0.38) / 0.25, 0, 1)), tr = m.F.g.getAttribute("transform"); m.F.g.setAttribute("transform", tr + ` scale(${(1 + 0.05 * k).toFixed(3)},${(1 - 0.3 * k).toFixed(3)})`); }
      bodyPuff(m.F, J, tau, true);
      groundPuff(m.F, e.tR2 != null, tS - (e.tR2 ?? 1e9), e.mid);
      { let c0 = vx - CL * vs, c1 = vx + CL * vs, yt = vy - (G25.ch ?? 62) * vs; if (tau >= FOLD && (e.tR2 == null || tS < e.tR2)) { c0 = Math.min(c0, e.bx[0] - 20 * ms); c1 = Math.max(c1, e.bx[1] + 20 * ms); yt = Math.min(yt, y - 50 * ms); } footClip(m.F, c0, c1, yt); }
    }

    // ---- mount: rounds → bursts → crowd kills; crush timing; fences; shake / flash; the tank's recoil + bumps
    function gunMount(S) {
      const st = S.shot.stage;
      const fxAdd = (k, v) => { st.fx = st.fx || {}; (st.fx[k] = st.fx[k] || []).push(v); };
      // 1) main gun rounds: recoil / rock on the tank, a burst object per round with a target
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (!isMainGun(o)) continue;
        const vo = objById(S, o.vehicle); if (!vo) continue;
        for (const rd of roundsOf(o)) {
          const yaw = keyAt(vo.turret, rd.t, 0);
          (vo._g25 ||= []).push({ t: rd.t, c: Math.cos(yaw * D2R), amp: o.rock ?? 3 });
          if (o.shake) fxAdd("shake", [rd.t, 0.3, (typeof o.shake === "number" ? o.shake : 7) * 0.7]);
          if (o.flash) fxAdd("flash", [rd.t, 0.1, "#fff3d0", 0.3]);
          if (rd.target && o.burst !== false) {
            const bo = { type: "he_burst", x: rd.target[0], y: rd.target[1], at: rd.tb, shake: o.shake, flash: o.flash, seed: (o.seed ?? 0) + rd.t, ...(typeof o.burst === "object" ? o.burst : {}), _auto: true };
            bo._stage = S; const g = el("g", {}, null);
            S.objs.push({ o: bo, g, E: OBJ.he_burst.make(g, bo, `${S.shot.id}hb${S.objs.length}`), sortable: true });
          }
        }
      }
      // 2) bursts and explosions with `kill` → crowd events (thrown / knocked)
      const blasts = [];
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "he_burst" && o.layer !== "back" && o.front !== true) ob.sortable = true; // sorted with the actors at its ground y
        if (o.type === "he_burst") { const R = burstR(S, o); blasts.push({ x: o.x, y: o.y, t: o.at ?? 0, r: o.r ?? R * 1.15, r2: o.r2 ?? R * 2.1, flat: o.flat ?? 2.2, crowds: o.crowds, thr: o.throw ?? 1, dir: o.dir }); if (o.shake) fxAdd("shake", [o.at ?? 0, 0.5, typeof o.shake === "number" ? o.shake : 9]); if (o.flash) fxAdd("flash", [o.at ?? 0, 0.14, "#fff3d0", 0.35]); }
        else if (o.type === "explosion" && o.kill) { const R = o.size ?? 160, K = o.kill === true ? {} : o.kill; blasts.push({ x: o.x, y: K.y ?? o.y + R * 0.45, t: o.at ?? 0, r: K.r ?? R * 1.1, r2: K.r2 ?? R * 2, flat: K.flat ?? 2.2, crowds: K.crowds, thr: K.throw ?? 1, dir: K.dir }); }
      }
      S.crowds.forEach((cw, ci) => {
        const C = cw.C, mem = cw.m; if (C.kind === "animal") return;
        C._e25ev = C._e25ev || [];
        if (C.flat) { const Fk = C.flat === true ? {} : C.flat, vf = Fk.vehicle ? objById(S, Fk.vehicle) : null; mem.forEach((m, i) => addEv(C, i, { kind: "flat", t: -1e9, lie: (Fk.lies && Fk.lies[i % Fk.lies.length]) || Fk.lie || "lie_back", vo: vf, S })); return; }
        for (const B of blasts) {
          if (B.crowds === false || (Array.isArray(B.crowds) && !B.crowds.includes(ci))) continue;
          const tz = crowdClock(C, B.t);
          mem.forEach((m, i) => {
            const p = crowdState(C, m, tz), d = Math.hypot(p.x - B.x, (p.y - B.y) * B.flat), hh = hsh(i, ci + 7);
            if (d >= B.r2) return;
            const dir = B.dir || (Math.abs(p.x - B.x) < B.r * 0.12 ? (hh < 0.5 ? -1 : 1) : Math.sign(p.x - B.x)), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1);
            if (d < B.r) addEv(C, i, { kind: "kill", t: tz + (d / B.r2) * 0.06, dir, u0: 1 - d / B.r, h: hh, thr: B.thr ?? 1, dy: (p.y - B.y) * 0.25 * (1 - d / B.r), lie: hh < 0.6 ? "lie_back" : "lie_side" });
            else { const u = 1 - (d - B.r) / (B.r2 - B.r); addEv(C, i, { kind: "knock", t: tz + (d / B.r2) * 0.08, fall: 0.6, sit: 1.0 + 1.4 * hh, rise: 1.1, px: dir * (14 + 30 * u) * ms, py: (p.y - B.y) * 0.08 }); }
          });
        }
        // 3) run over: C.crush = { vehicle, band? (px of ground depth the hull covers behind its track line; 60 × scale), near? (px in
        //    front of it, 10 × scale), shove? (px either side: knocked aside, 40 × scale), bump? (deg, 0.9) }
        const K = C.crush; if (!K) return;
        const vo = objById(S, K.vehicle || K); if (!vo) return;
        const front = vo.view === "front", f = vo.face || 1, T1 = S.shotDur + 0.5;
        const deadK = K.dead && M13() && !front && C.kill ? (C.kill.fire ? [C.kill] : [].concat(C.kill)) : null; // H2-E036 fix pass: crush.dead (flatDeadAt)
        mem.forEach((m, i) => {
          if (deadK) { addEv(C, i, { kind: "flatDead", t: -1e9, vo, S, K, mem, lie: hsh(i, ci + 5) < 0.5 ? "lie_back" : "lie_side" }); return; }
          const pos = (t) => crowdState(C, m, crowdClock(C, t)), V = (t) => { const [x, y] = tractorAt(vo, t); return { x, y, s: vo.s || scaleAt(S.plate, y, M13() ? x : undefined) }; };
          const inBand = (t) => { const p = pos(t), v = V(t), dy = p.y - v.y; if (front) { const ax = Math.abs(p.x - v.x); return ax < GEO25(vo).half * 0.95 * v.s ? 2 : ax < GEO25(vo).half * 0.95 * v.s + (K.shove ?? 40 * v.s) ? 1 : 0; } const tw = VEH[vo.kind] && VEH[vo.kind].twoW, band = K.band ?? (tw ? 14 : 60) * v.s, near = K.near ?? (tw ? 8 : 10) * v.s, sh = K.shove ?? (tw ? 30 : 40) * v.s; return dy >= -band && dy <= near ? 2 : dy >= -band - sh && dy <= near + sh ? 1 : 0; };
          const reached = (t) => { const p = pos(t), v = V(t); if (front) return v.y >= p.y - 3 * v.s && v.y <= p.y + 60 * v.s; return (v.x + f * GEO25(vo).nose * v.s - (p.x - f * 8 * v.s)) * f >= 0 && (p.x - (v.x + f * GEO25(vo).tail * v.s)) * f >= 0; };
          const tc = firstT((t) => reached(t) && inBand(t) > 0, 0, T1); if (tc == null) return;
          const kind = inBand(tc), p = pos(tc), v = V(tc), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), hh = hsh(i, ci + 3);
          if (kind === 1) { const out = front ? Math.sign(p.x - v.x) : 0; addEv(C, i, { kind: "knock", t: crowdClock(C, tc), fall: 0.5, sit: 0.9 + 1.2 * hh, rise: 1.1, px: front ? out * (24 + 16 * hh) * ms : f * (22 + 18 * hh) * ms, py: front ? 10 * ms : (p.y - v.y > 0 ? 34 : -14) * ms }); return; }
          if (VEH[vo.kind] && VEH[vo.kind].twoW) { // motion 27 fix: a two-wheeler never runs a body flat — it is flung aside off the bike's line (fast)
            // or knocked down and gets up (slow: a bicycle, a walking pace); the machine wobbles at the hit (tw27Dyn reads vo._h27)
            const w1 = V(tc + 0.04), w0 = V(tc - 0.04), spd = Math.hypot(w1.x - w0.x, w1.y - w0.y) / 0.08 / Math.max(0.05, v.s), side = front ? Math.sign(p.x - v.x) || (hh < 0.5 ? -1 : 1) : Math.sign(p.y - v.y) || (hh < 0.5 ? -1 : 1);
            (vo._h27 ||= []).push({ t: tc, sd: side, amp: clamp(spd / 260, 0.35, 1.2) });
            if (spd < (K.throwAt ?? 140)) { addEv(C, i, { kind: "knock", t: crowdClock(C, tc), fall: 0.45, sit: 1.0 + 1.2 * hh, rise: 1.1, px: front ? side * (26 + 14 * hh) * ms : f * (26 + 20 * hh) * ms, py: front ? 12 * ms : side * (18 + 12 * hh) * ms }); return; }
            const u0 = clamp(0.12 + spd / 900, 0.2, 0.45); // a light machine: a short low fling (a truck's blast-sized throw read as a cannon shot)
            addEv(C, i, { kind: "kill", t: crowdClock(C, tc), dir: front ? side : f, u0, h: hh, thr: front ? 0.7 : 0.9, dy: front ? 18 * ms : side * (26 + 26 * hh) * ms, lie: hh < 0.5 ? "lie_back" : "lie_side" });
            return;
          }
          const cs = crowdState(C, m, crowdClock(C, tc)), fm = faceOf(m, cs);
          const e = { kind: "crush", t: crowdClock(C, tc), tc, vo, S, f, front, nose0: v.x + f * GEO25(vo).nose * v.s, vy0: v.y, style: hh < 0.3 ? "fold" : fm === -f ? "back" : "fwd" };
          if (!front) {
            const at = (q) => firstT((t) => { const w = V(t); return (w.x + f * q * w.s - p.x) * f >= 0; }, tc, T1);
            e.tRear = at(GEO25(vo).tail + 10); const tw = at(GEO25(vo).wf), tr = at(GEO25(vo).wr), amp = (K.bump ?? 0.9) * (0.75 + 0.5 * hh);
            if (tw != null) (vo._b25 ||= []).push({ t: tw, sg: -1, amp }); if (tr != null) (vo._b25 ||= []).push({ t: tr, sg: 1, amp: amp * 0.8 });
          }
          addEv(C, i, e);
        });
      });
      S.crowds.forEach((cw) => { const C = cw.C; if (C._e25ev && C._e25ev.some(Boolean)) { C._e25ev.forEach((L) => L && L.sort((a, b) => a.t - b.t)); C._e25 = memberHook; } });
      // 4) fences flattened by the tank: fence { crush: { vehicle, dur? (0.5) } }
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "fence" || !o.crush) continue;
        const vo = objById(S, o.crush.vehicle || o.crush); if (!vo) continue;
        const front = vo.view === "front", f = vo.face || 1, a = o.from, b = o.to, fxm = (a[0] + b[0]) / 2, fym = Math.max(a[1], b[1]);
        const tc = firstT((t) => { const [x, y] = tractorAt(vo, t), s = vo.s || scaleAt(S.plate, y, M13() ? x : undefined); return front ? y >= fym - 2 * s : (x + f * GEO25(vo).nose * s - Math.min(a[0], b[0]) * (f > 0 ? 1 : 0) - Math.max(a[0], b[0]) * (f > 0 ? 0 : 1)) * f >= 0; }, 0, S.shotDur + 0.5);
        if (tc == null) continue;
        const du = o.crush.dur ?? 0.5;
        o.lean = [[tc - 0.01, 0], [tc + 0.12, 0.3]]; o.fall = [[tc + 0.1, 0], [tc + 0.1 + du, 1]];
        if (front) o.dir = 1; else o.fallX = f;
        o._crushT = tc; o._crushV = vo; void fxm;
      }
    }
    HOOKS.onMount("e025_gun", { post: gunMount });
    if (H2_E025) H2_E025._g25 = { memberHook, hsh, firstT, rockAt }; // for block "H2-E025 COAX+TURN"
    // a flattened fence lies under the tank: sorted behind it from the moment the nose reaches it
    { const d0 = OBJ.fence.draw; OBJ.fence.draw = (E, o, t, on, S) => { const r = d0(E, o, t, on, S); if (o._crushV && t >= o._crushT) { const vy = tractorAt(o._crushV, t)[1]; o._z = Math.min(o._z, vy - 2); } return r; }; }
  }
  // ==== H2-E025 GUN END
  // ==== H2-E025 COAX+TURN BEGIN
  // ================================================================ H2-E025 owner fix (2026-11-03): the tank's COAXIAL machine gun
  // and the tank TURNING between side view and front view. Guide: H2_SHOT_GUIDE "Coax MG + turning (H2-E025 fix)". Opt-in only:
  // a tank without `coax` / a coax gunfire / `turn` draws exactly as before. Hooks: VEH.tank._k (tank block), H2_E025._g25 (GUN
  // block), the vehicle ride code passes t to seatFor(o, sk, t).
  //   coax     a 7.62 mm machine gun in the mantlet beside the 120 mm gun (a short barrel stub over the main tube, moving with
  //            `turret` / `elev`); `gunfire { vehicle, weapon: "coax", bursts | shots, target?: "<actor>" | [x, y], targets? }`
  //            fires from it: flash, tracers, brass thrown out of the turret side onto the deck; an actor target takes a bullet
  //            hit (kill by default; `hit` adds fields, e.g. down: "drape"); [x, y] targets kick up ground spurts by themselves.
  //   turn     tank key `turn: [[t, "side"|"front"], …]` — between two keys with different views the hull swings round: the side
  //            drawing squashes toward the hull centre and shears into depth while the front drawing grows in (cross-fade), the
  //            tracks run, dust at the track ends, a slight rock; riders move between their side and front seats; crowd `crush`
  //            on a turning tank uses its turning footprint (members under it fold and lie under the hull).
  //   DOWN.drape  a kill fall that ends bent double over something waist-high (the sandbags), still.
  {
    const T = VEH.tank, K = T && T._k, G = H2_E025 && H2_E025._g25;
    if (K && G) {
      const { TK, tankPt, makeFront, drawFront, FRONT_SEATS, FRONT_RIM, fMuzzleY } = K;
      const W = 206, L = 430, CX = { x0: 22, x1: 64, y: -8.5 }, CF = [-15, -114]; // coax: gun-local stub; front-view port
      let NT = 0;
      const kids = (n) => Array.from((n && (n.children || n.childNodes)) || []), lastKid = (n) => { const k = kids(n); return k[k.length - 1] || null; };
      const sib = (n, d) => { const k = kids(n.parentNode), i = k.indexOf(n); return i < 0 ? null : k[i + d] || null; };
      FIRE.coax = { gap: 0.075, flash: 0.045, size: 0.85, brass: [2.4, 0.9], recoil: { lean: 0, ht: 0, dur: 0.05 }, smoke: 0.3, tracerEvery: 2 };
      DOWN.drape = [[{ lean: 34, bob: 6, ht: 20, legs: [{ a: 18, k: 24 }, { a: -14, k: 16 }], arms: [{ a: 60, e: 30 }, { a: 40, e: 40 }] }, 0.1],
        [{ lean: 70, bob: 4, ht: 26, legs: [{ a: 10, k: 8 }, { a: -8, k: 6 }], arms: [{ a: 40, e: 10 }, { a: 24, e: 16 }] }, 0.4],
        [{ lean: 96, bob: 2, ht: 34, legs: [{ a: 8, k: 2 }, { a: -6, k: 4 }], arms: [{ a: 14, e: 8 }, { a: 4, e: 14 }] }, 0.8]];
      const kdOf = (o) => o.turnDepth ?? 0.29;
      const shOf = (o) => o.turnShear ?? 0.1; // the drawings' shear into depth while turning (kept small: a bigger one sinks the nose) // screen-y px of ground depth per unit (the side view's 60-unit band over the 206-unit width)
      // ---- the turn: phi (deg) 0 = side view, 90 = front view
      const turnKeys = (o) => o._tk || (o._tk = (o.turn || []).map(([t, v]) => [+t, v === "front" ? 1 : 0]).sort((a, b) => a[0] - b[0]));
      function phiAt(o, t) {
        const Kk = turnKeys(o);
        if (!Kk.length) return o.view === "front" ? 90 : 0;
        if (t < Kk[0][0]) return Kk[0][1] * 90;
        let v = Kk[0][1];
        for (let i = 0; i < Kk.length; i++) if (t >= Kk[i][0]) { const n = Kk[i + 1]; if (n && t < n[0] && n[1] !== Kk[i][1]) return 90 * lerp(Kk[i][1], n[1], smooth(seg(t, Kk[i][0], n[0]))); v = Kk[i][1]; }
        return v * 90;
      }
      // the active turn now: { u (0..1), a (s since it ended; null while turning), dir } or null
      function turnNow(o, t) {
        const Kk = turnKeys(o);
        for (let i = 0; i + 1 < Kk.length; i++) { const a = Kk[i], b = Kk[i + 1]; if (a[1] === b[1]) continue; if (t >= a[0] && t < b[0]) return { u: (t - a[0]) / (b[0] - a[0]), dur: b[0] - a[0] }; if (t >= b[0] && t < b[0] + 1.4) return { u: 1, a: t - b[0], dur: b[0] - a[0] }; }
        return null;
      }
      const turnRock = (o, t) => { const n = o.turn ? turnNow(o, t) : null; if (!n) return 0; const A = o.turnRock ?? 1; return n.a == null ? A * 0.9 * Math.sin(Math.PI * n.u) * Math.sin(2 * Math.PI * 1.6 * n.u) : -A * 1.1 * Math.exp(-n.a * 3.2) * Math.sin(2 * Math.PI * 1.3 * n.a); };
      const trackTravel = (o, t) => (o.turn ? (phiAt(o, t) * D2R) * (W / 2) * 1.6 : 0); // pivot turn: the tracks run against each other
      // r6 (owner 2026-11-03: "two tanks on top of each other mid-turn"): ONE drawing at a time. The outgoing view squashes to a
      // narrow width (side ×0.4 ≈ 172 units, sheared into depth), the views SWAP in one frame at phi = turnSwap (52°) when both
      // are the same narrow width, under a dust burst from the pivoting tracks, and the incoming view expands (front ×0.84 → 1).
      const PHS = (o) => o.turnSwap ?? 52;
      const sxS = (o, ph) => 1 - 0.6 * (1 - Math.cos(clamp(ph / PHS(o), 0, 1) * Math.PI / 2)); // side drawing x-scale
      const sxF = (o, ph) => 0.84 + 0.16 * Math.sin(clamp((ph - PHS(o)) / (90 - PHS(o)), 0, 1) * Math.PI / 2); // front drawing x-scale
      // the swap times (s) of every turn: the burst peaks there
      const swapTimes = (o) => o._tsw || (o._tsw = (() => {
        const Kk = turnKeys(o), out = [];
        for (let i = 0; i + 1 < Kk.length; i++) { const a = Kk[i], b = Kk[i + 1]; if (a[1] === b[1]) continue; const goal = b[1] ? PHS(o) / 90 : 1 - PHS(o) / 90; let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (smooth(m) < goal) lo = m; else hi = m; } out.push(a[0] + (b[0] - a[0]) * (lo + hi) / 2); }
        return out;
      })());
      // riders: a quick blend across the swap (≈ 2 frames)
      const frontW = (o, ph) => smooth(clamp((ph - PHS(o) + 4) / 8, 0, 1));
      // a seat (rig units) on the turning tank: its place on the squashed side drawing (sheared) blended into its place on the
      // front drawing (sheared) across the swap
      function turnSeat(o, sk, t) {
        const ph = phiAt(o, t), p = ph * D2R, c = Math.cos(p), s = Math.sin(p), kd = shOf(o), w = frontW(o, ph), a = sxS(o, ph), b = sxF(o, ph);
        const Sd = T.seats[sk] || T.seats.hatch, F = FRONT_SEATS[sk] || [Sd[0] * 0.1, Sd[1]];
        return [lerp(Sd[0] * a, F[0] * b, w), lerp(Sd[1] + Sd[0] * s * kd, F[1] - F[0] * c * kd, w)];
      }

      // ---- make: coax stub (+ front port), the front drawing for a turning tank
      const mk0 = T.make, mt0 = T.makeTop, dr0 = T.draw, rk0 = T.rock, ga0 = T.gunAt, sf0 = T.seatFor, rc0 = T.riderCut;
      const tones = (o) => { const col = o.color || "#5b6340"; return { col, dk: shadeHex(col, 0.72), dk2: shadeHex(col, 0.55), lt: shadeHex(col, 1.18) }; };
      const painters = (par) => [(d, fill, w, p2) => el("path", { d, fill, stroke: INK, "stroke-width": w ?? 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, p2 || par), (d, stroke, w, p2) => el("path", { d, fill: "none", stroke, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, p2 || par)];
      const coaxPort = (par, dk2) => { const g = el("g", { opacity: 0 }, par); el("circle", { cx: CF[0], cy: CF[1], r: 3.6, fill: dk2, stroke: INK, "stroke-width": 1.6 }, g); el("circle", { cx: CF[0], cy: CF[1], r: 1.7, fill: "#0c0d0b" }, g); return g; };
      T.make = function (V, o, P) {
        if (o.turn) { delete o.view; o._tk = null; }
        const r = mk0.call(this, V, o, P), C = tones(o);
        if (o.view === "front") V.coaxF = coaxPort(V.body, C.dk2);
        else if (V.gun) { // the coax stub: over the main tube, out of the mantlet face (the mantlet hides its root)
          const g = (V.coax = el("g", { opacity: 0 }, null)), mant = lastKid(V.gun);
          el("path", { d: `M${CX.x0},${CX.y - 2.2} L${CX.x1 - 4},${CX.y - 1.8} L${CX.x1 - 4},${CX.y + 1.8} L${CX.x0},${CX.y + 2.2} Z`, fill: "#2b2e31", stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }, g);
          el("path", { d: `M${CX.x1 - 5},${CX.y - 2.6} L${CX.x1},${CX.y - 2.6} L${CX.x1},${CX.y + 2.6} L${CX.x1 - 5},${CX.y + 2.6} Z`, fill: "#1c1e20", stroke: INK, "stroke-width": 1.2 }, g);
          el("path", { d: `M${CX.x0 + 4},${CX.y - 0.6} L${CX.x1 - 7},${CX.y - 0.5}`, fill: "none", stroke: "#5a5f63", "stroke-width": 0.9 }, g);
          if (mant && mant !== V.tube) V.gun.insertBefore(g, mant); else V.gun.appendChild(g);
        }
        if (o.turn) {
          V.sh0 = sib(V.body, -1);
          V.sideG = el("g", {}, null); V.body.parentNode.insertBefore(V.sideG, V.body); V.sideG.appendChild(V.body);
          V.frontG = el("g", {}, null); { const nx = sib(V.sideG, 1); if (nx) V.sideG.parentNode.insertBefore(V.frontG, nx); else V.sideG.parentNode.appendChild(V.frontG); }
          V.F = { body: el("g", {}, V.frontG), g: V.frontG };
          const [P2, Ln2] = painters(V.F.body);
          makeFront(V.F, o, C.col, C.dk, C.dk2, C.lt, P2, Ln2);
          V.coaxF = coaxPort(V.F.body, C.dk2);
          // pivot dust at the track ends (unsquashed)
          const fid = "tkt" + String(o.id || "t").replace(/[^a-zA-Z0-9_-]/g, "") + ++NT, gd = el("g", {}, null);
          V.frontG.parentNode.insertBefore(gd, V.frontG);
          const fl = el("filter", { id: fid, x: "-60%", y: "-60%", width: "220%", height: "220%" }, el("defs", {}, gd)); el("feGaussianBlur", { stdDeviation: 4 }, fl);
          const soft = el("g", { filter: `url(#${fid})` }, gd);
          V.tdust = Array.from({ length: 16 }, () => el("circle", { fill: "#b9ad95", opacity: 0 }, soft));
          // r6: the swap burst — in FRONT of both drawings (over the tracks and lower hull) at the one-frame swap
          const fb = fid + "b", flb = el("filter", { id: fb, x: "-80%", y: "-150%", width: "260%", height: "400%" }, el("defs", {}, gd)); el("feGaussianBlur", { stdDeviation: 9 }, flb);
          const gb = (V.tbG = el("g", { filter: `url(#${fb})`, opacity: 0 }, null)); { const nx = sib(V.frontG, 1); if (nx) V.frontG.parentNode.insertBefore(gb, nx); else V.frontG.parentNode.appendChild(gb); }
          V.tburst = Array.from({ length: 11 }, (_, i) => ({ c: el("ellipse", { fill: i % 2 ? "#b5a688" : "#a8987b" }, gb), h1: G.hsh(i, 41), h2: G.hsh(i, 43), h3: G.hsh(i, 47) }));
        }
        return r;
      };
      T.makeTop = function (V, o) {
        const n0 = kids(V.g).length, r = mt0 ? mt0.call(this, V, o) : undefined;
        if (V.sideG && kids(V.g).length > n0) V.sideG.appendChild(lastKid(V.g)); // mud lip / dust / start smoke squash with the side drawing
        return r;
      };
      T.draw = function (V, o, t, k) {
        const r = dr0.call(this, V, o, t, k);
        const on = !!(o.coax || o._coax);
        if (V.coax) V.coax.setAttribute("opacity", on ? 1 : 0);
        if (V.coaxF) V.coaxF.setAttribute("opacity", on ? 1 : 0);
        if (!V.sideG) return r;
        const p = phiAt(o, t) * D2R, c = Math.cos(p), s = Math.sin(p), kd = kdOf(o), sh = shOf(o), ph = p / D2R;
        const fr = ph >= PHS(o), xa = sxS(o, ph), xb = sxF(o, ph), af = fr ? 1 : 0; // r6: ONE drawing at a time (swap in one frame)
        V.sideG.setAttribute("transform", `matrix(${xa.toFixed(4)},${(s * sh).toFixed(4)},0,1,0,0)`);
        V.sideG.setAttribute("opacity", fr ? 0 : 1); V.sideG.style && (V.sideG.style.display = fr ? "none" : "");
        V.frontG.setAttribute("transform", `matrix(${xb.toFixed(4)},${(-c * sh).toFixed(4)},0,1,0,0)`);
        V.frontG.setAttribute("opacity", fr ? 1 : 0); V.frontG.style && (V.frontG.style.display = fr ? "" : "none");
        if (V.sh0 && V.sh0.setAttribute) V.sh0.setAttribute("rx", (0.52 * (fr ? W * xb : L * xa)).toFixed(1));
        // tracks: the belt and wheels also run for the turn; the front view's links too
        const [x, y] = tractorAt(o, t), d = ((x - o.x) * (o.face || 1)) / k.s + ((y - o.y) / k.s) / kd * s, tr = trackTravel(o, t), dd = d + tr;
        if (V.tw) V.tw.forEach((w) => w.sp.setAttribute("transform", `rotate(${(dd / w.r / D2R).toFixed(2)})`));
        [V.belt2, V.belt3].forEach((q) => q && q.setAttribute("stroke-dashoffset", (-dd).toFixed(2)));
        if (af > 0.002) {
          drawFront(V.F, o, t, k);
          V.F.body.setAttribute("transform", `translate(0,${(k.vib || 0).toFixed(2)})`);
          const fo = (y - o.y) / k.s * 3 + tr; V.F.fl.forEach((q) => q.setAttribute("stroke-dashoffset", (-fo).toFixed(2)));
        }
        // pivot dust at both track ends while the hull swings (and while it moves in front view)
        const n = turnNow(o, t), sp = n ? (n.a == null ? Math.sin(Math.PI * Math.min(1, n.u * 1.15)) : Math.max(0, 1 - n.a / 0.9) * 0.5) : 0, ext = fr ? W / 2 * xb : L / 2 * xa;
        V.tdust.forEach((q, i) => {
          const side = i % 2 ? 1 : -1, u = (t * 1.1 + i / 16) % 1, k3 = i % 4, x0 = k3 === 3 ? (((i * 37) % 100) / 100 - 0.5) * ext * 1.6 : side * ext * (0.8 + 0.08 * k3);
          q.setAttribute("cx", (x0 + (k3 === 3 ? 0 : side) * u * 60).toFixed(1)); q.setAttribute("cy", (-6 - u * 40).toFixed(1));
          q.setAttribute("r", (12 + u * 44).toFixed(1)); q.setAttribute("opacity", o.dust === false ? 0 : ((0.5 + 0.25 * Math.exp(-Math.pow((ph - PHS(o)) / 12, 2))) * sp * (1 - u)).toFixed(3));
        });
        // r6: the swap burst — a thick wash of dust over the tracks + lower hull, up over ~0.12 s before the swap, thinning over 0.5 s after
        if (V.tburst) {
          let dt = 1e9; for (const ts of swapTimes(o)) if (Math.abs(t - ts) < Math.abs(dt)) dt = t - ts;
          const I = o.dust === false ? 0 : dt < -0.1 || dt > 0.32 ? 0 : dt < 0 ? smooth(1 + dt / 0.1) : 1 - smooth(dt / 0.32), g = Math.max(0, dt + 0.1);
          V.tbG.setAttribute("opacity", (0.8 * I).toFixed(3)); V.tbG.style && (V.tbG.style.display = I > 0 ? "" : "none"); // one soft cloud (opaque blobs, group alpha: no scallops)
          if (I > 0) V.tburst.forEach((B, i) => { // even = big billows thrown up at the two track ends, odd = a low band along the ground
            const hw = 86 + 60 * g, end = i % 2 === 0, sd = (i >> 1) % 2 ? 1 : -1, r = end ? 30 + 18 * B.h3 + 46 * g : 20 + 12 * B.h3 + 30 * g;
            B.c.setAttribute("cx", (end ? sd * (hw * (0.82 + 0.2 * B.h1) + g * 40) : (i / (V.tburst.length - 1) - 0.5) * 1.7 * hw + (B.h1 - 0.5) * 16).toFixed(1));
            B.c.setAttribute("cy", (end ? -22 - 30 * B.h2 - g * 46 : -6 - 10 * B.h2 - g * 10).toFixed(1));
            B.c.setAttribute("rx", r.toFixed(1)); B.c.setAttribute("ry", (r * (end ? 0.8 : 0.5)).toFixed(1));
          });
        }
        return r;
      };
      T.rock = (o, t) => (rk0 ? rk0(o, t) : 0) + (o.turn ? turnRock(o, t) : 0);
      T.seatFor = (o, sk, t) => (o.turn ? turnSeat(o, sk, t ?? 0) : sf0 ? sf0(o, sk, t) : null);
      T.riderCut = (o, sk, t) => {
        if (!o.turn) return rc0 ? rc0(o, sk, t) : null;
        const ph = phiAt(o, t);
        if (ph < 8) return null;
        const sp = turnSeat(o, sk, t), w = frontW(o, ph), fr = ph >= PHS(o);
        if (!FRONT_SEATS[sk] && sk) return fr ? { y: -2000 } : { y: sp[1] + 60 }; // deck / glacis: hidden behind the turret once it faces you
        const off = sk === "driver" ? lerp(-85, -73, w) : lerp(-48, -50, w);
        return { y: sp[1] + off, holes: ph > 75 ? [[0, fMuzzleY(o, t), 10.4]] : [], pose: fr ? (sk === "driver" ? "stand_front" : FRONT_RIM) : undefined };
      };

      // ---- the coax as a mounted weapon (gunfire { vehicle, weapon: "coax" })
      function coaxAt(o, t, S) {
        const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, ph = o.turn ? phiAt(o, t) : o.view === "front" ? 90 : 0;
        if (ph >= (o.turn ? PHS(o) : 45)) { // head-on: the port on the mantlet; the burst comes at the camera (aim it with a target)
          const P = (q) => [x + f * q[0] * s, y + q[1] * s];
          return { p: P(CF), eject: P([CF[0] + 30, -104]), grip: P(CF), ang: 90, k: s, f, floor: y };
        }
        const yaw = keyAt(o.turret, t, 0), c = Math.cos(yaw * D2R), sx = K.turretSx(o, t), gk = (Math.abs(c) < 0.1 ? Math.sign(c || 1) * 0.1 : c) / sx, r = keyAt(o.elev, t, -3) * D2R;
        const at = (q) => tankPt(o, t, S, [TK.gp[0] + q[0] * gk * Math.cos(r) - q[1] * Math.sin(r), TK.gp[1] + q[0] * gk * Math.sin(r) + q[1] * Math.cos(r)], true);
        const p = at([CX.x1, CX.y]), p0 = at([CX.x1 - 20, CX.y]);
        return { p: p.slice(0, 2), eject: tankPt(o, t, S, [72, -112], true).slice(0, 2), grip: p0.slice(0, 2), ang: Math.atan2(p[1] - p0[1], p[0] - p0[0]) / D2R, k: p[2], f: p[3], floor: tankPt(o, t, S, [72, -101]).slice(0, 2)[1] };
      }
      T.gunAt = (o, t, S, weapon) => (weapon === "coax" ? coaxAt(o, t, S) : ga0(o, t, S, weapon));
      { const gm = OBJ.gunfire.make; OBJ.gunfire = { ...OBJ.gunfire, make: (g, o) => { if (o.weapon === "coax" && !o.kind) o.kind = "coax"; return gm(g, o); } }; }

      // ---- mount: coax rounds → hits / ground spurts; crush under a turning tank
      function coaxMount(S) {
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "gunfire" || o.weapon !== "coax" || !o.vehicle) continue;
          const vob = S.objs.find((q) => q.o.id === o.vehicle); if (!vob || vob.o.kind !== "tank") continue;
          const vo = vob.o; vo._coax = true;
          if (o.target == null && !o.targets) continue;
          const ts = shotTimes(o), tg = (o._tg = gunTargets(o)), dead = new Set(), spurts = [];
          ts.forEach((Tm, i) => {
            const g = tg[i]; if (g == null) return;
            const M = coaxAt(vo, Tm, S), B = typeof g === "string" ? S.actors[g] : null;
            let tx, ty;
            if (B) { const [bx, by] = posBefore(B, Tm), hb = (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1), fb = faceBefore(B, Tm), q = bodyPt(joints(poseOf(poseBefore(B, Tm))), o.pt || "head"); tx = bx + fb * q[0] * hb; ty = by + q[1] * hb; }
            else if (Array.isArray(g)) [tx, ty] = g; else return;
            const fly = Math.max(0.02, (Math.hypot(tx - M.p[0], ty - M.p[1]) - 60) / 5200);
            if (B) {
              if (o.hit === false || dead.has(g) || B._shotDead) return;
              const kill = o.kill !== false; if (kill) { dead.add(g); B._shotDead = true; }
              (B.do ||= []).push({ t: Tm + fly, hit: { kind: "bullet", weight: kill ? "kill" : "light", pt: o.pt || "head", down: kill ? "back" : false, dir: Math.sign(tx - M.p[0]) || 1, stop: kill, fx: false, ...(o.hit || {}) } });
              B.do.sort((a, b) => a.t - b.t);
            } else if (o.spurts !== false) spurts.push({ x: tx, y: ty, t: Tm + fly });
          });
          spurts.forEach((q, j) => { const bo = { type: "bullet_hit", x: q.x, y: q.y, at: q.t, kind: o.spurtKind || "ground", _stage: S }; const g = el("g", {}, S.front); S.objs.push({ o: bo, g, E: OBJ.bullet_hit.make(g, bo, `${S.shot.id}cx${j}`), sortable: false }); });
        }
      }
      // r6: the turning hull's ground footprint on screen now (the drawing on show: squashed side ±206 or front ±104 units; from 62
      // units above the track line down) — a body crushed under it is dragged inside it and cut away there (block GUN drawCrushed)
      const turnFoot = (vo, S) => (t) => { const [x, y] = tractorAt(vo, t), s = vo.s || scaleAt(S.plate, y, M13() ? x : undefined), ph = phiAt(vo, t), hw = ph >= PHS(vo) ? 104 * sxF(vo, ph) : 206 * sxS(vo, ph); return { x0: x - hw * s, x1: x + hw * s, y: y - 62 * s }; };
      function turnCrushMount(S, stash) {
        for (const { C, ci, mem, K: Kc } of stash) {
          const vo = (S.objs.find((q) => q.o.id === (Kc.vehicle || Kc)) || {}).o; if (!vo) continue;
          C._e25ev = C._e25ev || [];
          const kd = kdOf(vo), f = vo.face || 1, T1 = S.shotDur + 0.5, mar = Kc.shove ?? 40;
          const V = (t) => { const [x, y] = tractorAt(vo, t), s = vo.s || scaleAt(S.plate, y, M13() ? x : undefined), p = phiAt(vo, t) * D2R; return { x, y, s, c: Math.cos(p), n: Math.sin(p) }; };
          const where = (P, v) => { const cy = v.y - (W / 2 * v.c + L / 2 * v.n) * kd * v.s, dx = (P.x - v.x) / v.s, dd = (P.y - cy) / (kd * v.s), al = dx * f * v.c + dd * v.n, ac = -dx * f * v.n + dd * v.c; return Math.abs(al) <= L / 2 - (Kc.deep ?? 60) && Math.abs(ac) <= W / 2 - 10 ? 2 : Math.abs(al) <= L / 2 + mar && Math.abs(ac) <= W / 2 + mar ? 1 : 0; };
          mem.forEach((m, i) => {
            const pos = (t) => crowdState(C, m, crowdClock(C, t));
            const tc = G.firstT((t) => where(pos(t), V(t)) > 0, 0, T1); if (tc == null) return;
            const p = pos(tc), v = V(tc), ms = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), hh = G.hsh(i, ci + 3);
            const t2 = G.firstT((t) => where(pos(t), V(t)) === 2, tc, Math.min(T1, tc + 0.45));
            if (t2 == null) { const out = Math.sign(p.x - v.x) || 1; (C._e25ev[i] ||= []).push({ kind: "knock", t: crowdClock(C, tc), fall: 0.5, sit: 0.9 + 1.2 * hh, rise: 1.1, px: out * (24 + 16 * hh) * ms, py: 8 * ms }); return; }
            const pc = pos(t2), vc = V(t2);
            (C._e25ev[i] ||= []).push({ kind: "crush", t: crowdClock(C, t2), tc: t2, vo, S, f, front: true, nose0: vc.x, vy0: vc.y, style: "fold", foot: turnFoot(vo, S) });
            (vo._b25 ||= []).push({ t: t2 + 0.05, sg: -1, amp: (Kc.bump ?? 0.9) * (0.75 + 0.5 * hh) }); void pc;
          });
          if (C._e25ev.some(Boolean)) { C._e25ev.forEach((Lq) => Lq && Lq.sort((a, b) => a.t - b.t)); C._e25 = G.memberHook; }
        }
      }
      HOOKS.onMount("e025_coaxTurn", {
        pre: (S) => {
          const stash = [];
          S.crowds.forEach((cw, ci) => { const C = cw.C, Kc = C.crush; if (!Kc || C.kind === "animal") return; const vo = (S.objs.find((q) => q.o.id === (Kc.vehicle || Kc)) || {}).o; if (vo && vo.kind === "tank" && vo.turn) { stash.push({ C, ci, mem: cw.m, K: Kc }); delete C.crush; } });
          S._e25stash = stash;
        },
        post: (S) => {
          coaxMount(S);
          turnCrushMount(S, S._e25stash || []);
          delete S._e25stash;
        },
      });
    }
  }
  // ==== H2-E025 COAX+TURN END